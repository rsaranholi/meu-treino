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

export function syncSessionsFromSheetRows(state, rows = []) {
  const currentSessions = Array.isArray(state.workoutSessions) ? [...state.workoutSessions] : [];
  const byKey = new Map();

  for (const sess of currentSessions) {
    const key = sess.sheetKey || `${normalizeDateIso(sess.date)}|${sess.workoutId || sess.workoutName}|${sess.rowIndex || ''}`;
    byKey.set(key, sess);
  }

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
    const sheetKey = `${date}|${plan?.workoutId || sessaoRaw}|${exercicio}|${rowIndex}`;

    const existing = byKey.get(sheetKey);
    const hydrated = {
      id: existing?.id || `sheet-sess-${sheetKey}`,
      date,
      workoutId: plan?.workoutId || existing?.workoutId || 'custom',
      workoutName: plan?.workoutName || String(sessaoRaw).trim() || 'Treino',
      notes: obs || existing?.notes || '',
      maxLoadKg: parseNumber(carga, existing?.maxLoadKg || 0),
      summary: [exercicio, carga, repsDur].filter(Boolean).join(' · '),
      exercises: Array.isArray(existing?.exercises) ? existing.exercises : [],
      rowIndex,
      sheetKey,
      fromSheet: true
    };

    byKey.set(sheetKey, { ...existing, ...hydrated });
  }

  state.workoutSessions = Array.from(byKey.values()).sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );
  return state.workoutSessions;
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

  // Mantém a reidratação de corridas que você já usa, sem descartar workoutSessions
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
        action: 'deleteRow',
        rowIndex
      })
    });
    return await resp.json();
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}
