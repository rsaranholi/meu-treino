import {
  loadState,
  saveState,
  loadSyncQueue,
  saveSyncQueue
} from './app-storage.js';

const PLAN_BY_LABEL = {
  'superior a': 'supA',
  'supa': 'supA',
  'inferior a': 'infA',
  'infa': 'infA',
  'superior b': 'supB',
  'supb': 'supB',
  'inferior b': 'infB',
  'infb': 'infB'
};

function normalizeDateIso(raw) {
  if (!raw) return '';
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? str : parsed.toISOString().slice(0, 10);
}

function resolveWorkoutPlan(sessaoRaw) {
  const clean = String(sessaoRaw || '').trim().toLowerCase();
  if (PLAN_BY_LABEL[clean]) {
    const workoutId = PLAN_BY_LABEL[clean];
    const names = {
      supA: 'Superior A',
      infA: 'Inferior A',
      supB: 'Superior B',
      infB: 'Inferior B'
    };
    return { workoutId, workoutName: names[workoutId] };
  }
  for (const [key, workoutId] of Object.entries(PLAN_BY_LABEL)) {
    if (clean.includes(key)) {
      return { workoutId, workoutName: String(sessaoRaw).trim() };
    }
  }
  return null;
}

function parseNumber(val, fallback = 0) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  const cleaned = String(val ?? '').replace(',', '.').match(/-?\d+(\.\d+)?/);
  return cleaned ? Number(cleaned[0]) : fallback;
}

function normalizeExerciseId(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'exercicio';
}

function parseSetsFromRow(cargaRaw, repsRaw, fallbackSetsCount = 1) {
  const kg = parseNumber(cargaRaw, 0);
  const repsText = String(repsRaw ?? '').trim();

  // Formato "3x12"
  const multMatch = repsText.toLowerCase().match(/(\d+)\s*x\s*(\d+)/);
  if (multMatch) {
    const count = Math.min(10, Math.max(1, Number(multMatch[1]) || 1));
    const reps = Number(multMatch[2]) || 0;
    return Array.from({ length: count }, () => ({ kg, reps }));
  }

  // Listas separadas por vírgula, ponto e vírgula ou barra (ex.: "12, 12, 12")
  if (/[,;/]/.test(repsText) && !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(repsText)) {
    const parts = repsText
      .split(/[,;/]+/)
      .map((p) => parseNumber(p, NaN))
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 200);
    if (parts.length > 1) {
      return parts.map((reps) => ({ kg, reps }));
    }
  }

  // Evita que uma data/ano solto do Sheets (ex.: "2012" ou "12/12/2012") vire 2012 reps
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(repsText)) {
    const parts = repsText.split('/').map((n) => Number(n));
    if (parts.some((n) => n >= 1900 && n <= 2100)) {
      return kg > 0 ? [{ kg, reps: 0 }] : [];
    }
  }

  const reps = parseNumber(repsText, 0);
  const safeReps = reps > 200 ? 0 : reps;
  if (kg > 0 || safeReps > 0) {
    return [{ kg, reps: safeReps }];
  }
  return fallbackSetsCount > 1
    ? Array.from({ length: fallbackSetsCount }, () => ({ kg, reps: 0 }))
    : [];
}

function normalizeRunId(date, distanceKm, sessaoRaw) {
  const cleanSessao = String(sessaoRaw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  return `sheet-run-${date}-${Number(distanceKm) || 0}-${cleanSessao}`;
}

export function syncRunsFromSheetRows(state, rows = []) {
  const currentRuns = Array.isArray(state.runs) ? [...state.runs] : [];
  const localOnly = currentRuns.filter((r) => !r.fromSheet);
  const sheetRunsByKey = new Map();

  const normalizeRunKey = (date, distanceKm, label) => {
    const cleanLabel = String(label || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
    const dist = Number(distanceKm) || 0;
    return `${normalizeDateIso(date)}|${dist.toFixed(1)}|${cleanLabel}`;
  };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] || {};
    const sessaoRaw = String(row.sessao ?? row.Sessao ?? row.tipo ?? '').trim();
    const lowerSessao = sessaoRaw.toLowerCase();

    const isRun =
      lowerSessao.includes('corrida') ||
      lowerSessao.includes('rodagem') ||
      lowerSessao.includes('tiro') ||
      lowerSessao.includes('run') ||
      lowerSessao.includes('cardio') ||
      lowerSessao.includes('esteira') ||
      lowerSessao.includes('caminhada');
    if (!isRun) continue;

    const date = normalizeDateIso(row.data ?? row.Data);
    if (!date) continue;

    const rowIndex = row.rowIndex ?? row.linha ?? i + 2;
    const exercicio = String(row.exercicio ?? row.Exercicio ?? sessaoRaw).trim();
    const paceRaw = String(row.cargaOuPace ?? row.pace ?? '').trim();
    const duracaoRaw = String(row.repsOuDuracao ?? row.duracao ?? '').trim();
    const obs = String(row.observacoes ?? row.obs ?? '').trim();

    const distanceMatch = `${exercicio} ${duracaoRaw} ${obs}`
      .replace(',', '.')
      .match(/(\d+(?:\.\d+)?)\s*km/i);
    const distanceKm = distanceMatch ? Number(distanceMatch[1]) : parseNumber(duracaoRaw, 0);

    const semanticKey = normalizeRunKey(date, distanceKm, sessaoRaw || exercicio);
    const mapKey = `${semanticKey}|row-${rowIndex}`;

    sheetRunsByKey.set(mapKey, {
      id: `sheet-run-${date}-${rowIndex}`,
      date,
      type: sessaoRaw || 'Corrida',
      title: exercicio || sessaoRaw || 'Corrida',
      distanceKm,
      pace: paceRaw,
      duration: duracaoRaw,
      durationMin: parseNumber(duracaoRaw, 0),
      notes: obs,
      rowIndex,
      fromSheet: true
    });
  }

  // Coleta as chaves semânticas que já vieram da planilha
  const sheetSemanticKeys = new Set(
    Array.from(sheetRunsByKey.values()).map((r) =>
      normalizeRunKey(r.date, r.distanceKm, r.type || r.title)
    )
  );

  const merged = new Map();
  // Só mantém corrida local se ela ainda não existir na planilha
  for (const run of localOnly) {
    const semKey = normalizeRunKey(run.date, run.distanceKm, run.type || run.title);
    if (sheetSemanticKeys.has(semKey)) continue;
    merged.set(`local-${run.id || semKey}`, run);
  }

  for (const [key, run] of sheetRunsByKey.entries()) {
    merged.set(key, run);
  }

  state.runs = Array.from(merged.values()).sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );
  return state.runs;
}

function buildLastLoadsMap(sessions = []) {
  const lastLoads = {};
  const sorted = [...sessions].sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );
  for (const s of sorted) {
    for (const ex of s.exercises || []) {
      const sets = Array.isArray(ex.sets) ? ex.sets : [];
      const maxKg = Math.max(0, ...sets.map((st) => Number(st.kg) || 0));
      if (maxKg <= 0) continue;
      const lastSet = sets[sets.length - 1] || { kg: maxKg, reps: 0 };
      const key = ex.id || normalizeExerciseId(ex.name);
      lastLoads[key] = {
        name: ex.name,
        kg: maxKg,
        reps: Number(lastSet.reps) || 0,
        date: s.date,
        sets
      };
    }
  }
  return lastLoads;
}

export function syncSessionsFromSheetRows(state, rows = []) {
  const currentSessions = Array.isArray(state.workoutSessions) ? [...state.workoutSessions] : [];
  // 1) Separa o que já veio da planilha do que é puramente local
  const localOnly = currentSessions.filter((s) => !s.fromSheet);
  const sheetSessionsByKey = new Map();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] || {};
    const sessaoRaw = row.sessao ?? row.Sessao ?? row.tipo ?? '';
    if (String(sessaoRaw).toLowerCase().includes('corrida')) continue;

    const plan = resolveWorkoutPlan(sessaoRaw);
    if (!plan && !String(sessaoRaw).toLowerCase().includes('treino')) continue;

    const date = normalizeDateIso(row.data ?? row.Data);
    if (!date) continue;

    const rowIndex = row.rowIndex ?? row.linha ?? i + 2;
    const exercicio = String(row.exercicio ?? row.Exercicio ?? '').trim();
    const carga = String(row.cargaOuPace ?? row.carga ?? '').trim();
    const repsDur = String(row.repsOuDuracao ?? row.reps ?? '').trim();
    const obs = String(row.observacoes ?? row.obs ?? '').trim();

    const workoutId = plan?.workoutId || 'custom';
    const workoutName = plan?.workoutName || String(sessaoRaw).trim() || 'Treino';
    const sessionKey = `${date}|${workoutId}`;

    let session = sheetSessionsByKey.get(sessionKey);
    if (!session) {
      session = {
        id: `sheet-sess-${sessionKey}`,
        date,
        workoutId,
        workoutName,
        notes: '',
        maxLoadKg: 0,
        summary: '',
        exercises: [],
        rowIndices: [],
        sheetKey: sessionKey,
        fromSheet: true
      };
      sheetSessionsByKey.set(sessionKey, session);
    }

    session.rowIndices.push(rowIndex);

    // 2) Evita repetir "Registrado via Web App" várias vezes
    if (obs && !session.notes.includes(obs)) {
      session.notes = session.notes ? `${session.notes} · ${obs}` : obs;
    }

    const kgVal = parseNumber(carga, 0);
    if (kgVal > (session.maxLoadKg || 0)) {
      session.maxLoadKg = kgVal;
    }

    if (exercicio) {
      const exId = normalizeExerciseId(exercicio);
      const sets = parseSetsFromRow(carga, repsDur);
      const existingEx = session.exercises.find((e) => e.id === exId);
      if (existingEx) {
        existingEx.sets.push(...sets);
      } else {
        session.exercises.push({
          id: exId,
          name: exercicio,
          sets
        });
      }
    }

    const lineSummary = [exercicio, carga, repsDur].filter(Boolean).join(' · ');
    if (lineSummary) {
      session.summary = session.summary ? `${session.summary} | ${lineSummary}` : lineSummary;
    }
  }

  // 3) Se a mesma sessão (data + ficha) já veio da planilha, ela substitui a cópia local
  const merged = new Map();
  for (const sess of localOnly) {
    const key = `${normalizeDateIso(sess.date)}|${sess.workoutId || sess.workoutName}`;
    merged.set(key, sess);
  }
  for (const [key, sess] of sheetSessionsByKey.entries()) {
    merged.set(key, sess);
  }

  state.workoutSessions = Array.from(merged.values()).sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );
  state.lastLoads = buildLastLoadsMap(state.workoutSessions);
  return state.workoutSessions;
}

export async function testAppsScriptConnection(syncConfig) {
  const endpointUrl = syncConfig?.endpointUrl;
  const token = syncConfig?.token;
  if (!endpointUrl || !token) {
    return { ok: false, error: 'URL ou token não configurados' };
  }

  const url = new URL(endpointUrl);
  url.searchParams.set('token', token);
  url.searchParams.set('action', 'list');

  const resp = await fetch(url.toString(), { method: 'GET' });
  return await resp.json();
}

export function enqueueSheetRow(row, onStatus) {
  const queue = loadSyncQueue();
  queue.push({
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    payload: row
  });
  saveSyncQueue(queue);
  if (typeof onStatus === 'function') {
    onStatus(`Na fila (${queue.length} pendente(s)).`);
  }
  return queue;
}

export async function flushSyncQueue(currentState, onStatus) {
  const baseState = currentState || loadState();
  const { endpointUrl, token } = baseState.syncConfig || {};
  const queue = loadSyncQueue();

  if (!queue.length) {
    if (typeof onStatus === 'function') onStatus('Nenhuma pendência na fila.');
    return { ok: true, sentCount: 0 };
  }
  if (!endpointUrl || !token) {
    if (typeof onStatus === 'function') onStatus('Salve URL e Token para enviar.');
    return { ok: false, sentCount: 0 };
  }

  const remaining = [];
  let sentCount = 0;

  for (const item of queue) {
    const payload = item.payload ?? item;
    try {
      const resp = await fetch(endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          token,
          action: 'append',
          item: payload
        })
      });
      const data = await resp.json().catch(() => null);
      if (resp.ok && data && data.ok === true) {
        sentCount += 1;
      } else {
        console.warn('Falha ao enviar item para o Sheets:', { status: resp.status, data, payload });
        remaining.push(item);
      }
    } catch (err) {
      console.warn('Erro de rede no POST do Sheets:', err);
      remaining.push(item);
    }
  }

  saveSyncQueue(remaining);
  if (typeof onStatus === 'function') {
    onStatus(
      remaining.length
        ? `Restam ${remaining.length} pendente(s) (verifique token/resposta do Apps Script).`
        : 'Fila enviada com sucesso.'
    );
  }
  return { ok: remaining.length === 0, sentCount, remainingCount: remaining.length };
}

export async function pullFromAppsScript(currentState, onStatus) {
  const baseState = currentState || loadState();
  const { endpointUrl, token } = baseState.syncConfig || {};
  if (!endpointUrl || !token) {
    return { ok: false, error: 'URL ou token não configurados' };
  }

  const url = new URL(endpointUrl);
  url.searchParams.set('token', token);
  url.searchParams.set('action', 'list');

  if (typeof onStatus === 'function') onStatus('Consultando planilha...');
  const resp = await fetch(url.toString(), { method: 'GET' });
  const data = await resp.json();

  if (!data || !data.ok) {
    return { ok: false, error: data?.error || 'Resposta inválida do Apps Script' };
  }

  const rows = Array.isArray(data.rows) ? data.rows : [];
  syncSessionsFromSheetRows(baseState, rows);

  if (typeof syncRunsFromSheetRows === 'function') {
    syncRunsFromSheetRows(baseState, rows);
  }

  baseState.syncConfig.lastSyncAt = new Date().toISOString();
  baseState.syncConfig.lastStatus = 'Sincronizado';
  saveState(baseState);

  return { ok: true, rows };
}

export async function deleteSheetRowOnServer(syncConfig, rowIndex) {
  const endpointUrl = syncConfig?.endpointUrl;
  const token = syncConfig?.token;
  if (!endpointUrl || !token || !rowIndex) return { ok: false, skipped: true };

  try {
    const resp = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        token,
        action: 'delete',
        rowIndex: Number(rowIndex)
      })
    });
    return await resp.json();
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}
