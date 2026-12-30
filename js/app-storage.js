export const STORAGE_KEY = 'treino_corrida_upper_lower_v1';
export const SYNC_QUEUE_KEY = 'treino_corrida_pending_sync_v1';

export function createSeedData() {
  return {
    theme: 'dark',
    activeWorkout: 'infA',
    mobilityChecks: {},
    deletedSheetRunKeys: [],
    syncConfig: {
      endpointUrl: '',
      token: '',
      lastSyncAt: null,
      lastStatus: 'Não configurado'
    },
    sheetRows: [],
    workoutSessions: [],
    runs: [],
    transitionWeek: [
      { date: '2026-12-29', day: 'Terça', title: 'Supino, tríceps, ombros + 15 min bike', kind: 'Força', status: 'Concluído' },
      { date: '2026-12-30', day: 'Quarta', title: 'Inferior A + Mobilidade', kind: 'Força', status: 'Pendente' },
      { date: '2026-12-31', day: 'Quinta', title: 'Corrida Z2', kind: 'Cardio', status: 'Pendente' },
      { date: '2027-01-01', day: 'Sexta', title: 'Superior B', kind: 'Força', status: 'Pendente' },
      { date: '2027-01-02', day: 'Sábado', title: 'Inferior B', kind: 'Força', status: 'Pendente' },
      { date: '2027-01-03', day: 'Domingo', title: 'Descanso', kind: 'Recovery', status: 'Pendente' }
    ]
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw);
    const seed = createSeedData();
    return {
      ...seed,
      ...parsed,
      deletedSheetRunKeys: Array.isArray(parsed.deletedSheetRunKeys) ? parsed.deletedSheetRunKeys : [],
      syncConfig: { ...seed.syncConfig, ...(parsed.syncConfig || {}) }
    };
  } catch (err) {
    console.error('Erro ao carregar localStorage:', err);
    return createSeedData();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadSyncQueue() {
  try {
    return JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveSyncQueue(queue) {
  localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
}

export function normalizeSheetDate(raw) {
  const s = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return '';
}
