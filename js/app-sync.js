import {
  loadSyncQueue,
  saveSyncQueue,
  saveState,
  normalizeSheetDate
} from './app-storage.js';

export function enqueueSheetRow(item, onStatus) {
  const queue = loadSyncQueue();
  queue.push({
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    item
  });
  saveSyncQueue(queue);
  onStatus?.(`Item adicionado à fila offline (${queue.length} pendentes).`);
  return queue;
}

export function syncRunsFromSheetRows(state, rows) {
  if (!Array.isArray(rows)) return false;
  const deletedSet = new Set(state.deletedSheetRunKeys || []);
  let changed = false;

  rows.forEach((r) => {
    const sessao = String(r.sessao || '').toLowerCase();
    if (!sessao.includes('corrida')) return;

    const date = normalizeSheetDate(r.data);
    const type = String(r.exercicio || 'Z2 Leve').trim();
    const detail = String(r.repsOuDuracao || '');
    const kmMatch = detail.match(/([\d.,]+)\s*km/i);
    const minMatch = detail.match(/([\d.,]+)\s*min/i);
    const distanceKm = kmMatch ? Number(kmMatch[1].replace(',', '.')) : 0;
    const durationMin = minMatch ? Number(minMatch[1].replace(',', '.')) : 0;
    const rpeMatch = String(r.rpeRir || '').match(/([\d.,]+)/);
    const rpe = rpeMatch ? Number(rpeMatch[1].replace(',', '.')) : 6;

    if (!date || (!distanceKm && !durationMin)) return;
    const runKey = `${date}|${type}|${distanceKm}|${durationMin}`;
    if (deletedSet.has(runKey)) return;

    const exists = state.runs.some(
      (x) =>
        x.date === date &&
        x.type === type &&
        Number(x.distanceKm) === distanceKm &&
        Number(x.durationMin) === durationMin
    );
    if (!exists) {
      state.runs.push({
        id: `sheet-run-${r.rowIndex || Date.now()}`,
        rowIndex: r.rowIndex || null,
        sheetKey: runKey,
        date,
        type,
        durationMin,
        distanceKm,
        rpe
      });
      changed = true;
    }
  });

  if (changed) saveState(state);
  return changed;
}

export function syncSessionsFromSheetRows(state, rows) {
  if (!Array.isArray(rows)) return false;
  let changed = false;

  rows.forEach((r) => {
    const sessao = String(r.sessao || '').trim();
    if (!sessao || sessao.toLowerCase().includes('corrida')) return;

    const date = normalizeSheetDate(r.data);
    if (!date) return;

    const exists = state.workoutSessions.some(
      (s) => s.date === date && (s.workoutName === sessao || s.sheetRowIndex === r.rowIndex)
    );
    if (!exists) {
      state.workoutSessions.push({
        id: `sheet-sess-${r.rowIndex || Date.now()}`,
        sheetRowIndex: r.rowIndex || null,
        date,
        workoutId: 'supA',
        workoutName: sessao,
        notes: String(r.observacoes || 'Importado do Sheets'),
        exercises: []
      });
      changed = true;
    }
  });

  if (changed) saveState(state);
  return changed;
}

export async function deleteSheetRowOnServer(syncConfig, rowIndex) {
  const { endpointUrl, token } = syncConfig || {};
  if (!endpointUrl || !token || !rowIndex || !navigator.onLine) return false;
  try {
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token, action: 'delete', rowIndex: Number(rowIndex) })
    });
    const data = await res.json();
    return Boolean(data && data.ok);
  } catch {
    return false;
  }
}

export async function testAppsScriptConnection(syncConfig) {
  const { endpointUrl, token } = syncConfig || {};
  if (!endpointUrl || !token || !navigator.onLine) return { ok: false, error: 'Configuração ou rede indisponível' };
  const sep = endpointUrl.includes('?') ? '&' : '?';
  const url = `${endpointUrl}${sep}token=${encodeURIComponent(token)}`;
  const res = await fetch(url, { method: 'GET' });
  return res.json();
}

export async function pullFromAppsScript(state, onStatus) {
  const { endpointUrl, token } = state.syncConfig || {};
  if (!endpointUrl || !token || !navigator.onLine) return { ok: false, changed: false };

  const sep = endpointUrl.includes('?') ? '&' : '?';
  const url = `${endpointUrl}${sep}token=${encodeURIComponent(token)}`;
  const res = await fetch(url, { method: 'GET' });
  const data = await res.json();

  if (data && data.ok && Array.isArray(data.rows)) {
    state.sheetRows = data.rows;
    state.syncConfig.lastStatus = 'Sincronizado';
    state.syncConfig.lastSyncAt = new Date().toISOString();
    saveState(state);

    const runsChanged = syncRunsFromSheetRows(state, data.rows);
    const sessionsChanged = syncSessionsFromSheetRows(state, data.rows);
    onStatus?.(`Histórico atualizado (${data.rows.length} linhas do Sheets).`);
    return { ok: true, rows: data.rows, changed: runsChanged || sessionsChanged };
  }
  return { ok: false, error: data?.error || 'resposta inválida' };
}

export async function flushSyncQueue(state, onStatus) {
  const { endpointUrl, token } = state.syncConfig || {};
  let queue = loadSyncQueue();
  if (!endpointUrl || !token || !navigator.onLine || !queue.length) {
    return { sentCount: 0, remaining: queue.length };
  }

  const remaining = [];
  let sentCount = 0;

  for (const entry of queue) {
    try {
      const res = await fetch(endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ token, item: entry.item })
      });
      const data = await res.json();
      if (data && data.ok) sentCount++;
      else remaining.push(entry);
    } catch {
      remaining.push(entry);
    }
  }

  saveSyncQueue(remaining);
  if (sentCount > 0) {
    state.syncConfig.lastStatus = remaining.length === 0 ? 'Sincronizado' : 'Parcial';
    state.syncConfig.lastSyncAt = new Date().toISOString();
    saveState(state);
  }
  onStatus?.(
    remaining.length === 0
      ? `Fila enviada com sucesso (${sentCount} registro(s)).`
      : `${sentCount} enviado(s), ${remaining.length} ainda pendente(s).`
  );
  return { sentCount, remaining: remaining.length };
}
