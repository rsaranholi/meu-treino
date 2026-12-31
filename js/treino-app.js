import {
  createSeedData,
  loadState,
  saveState,
  loadSyncQueue,
  saveSyncQueue
} from './app-storage.js';
import * as appSync from './app-sync.js';

const DRAFT_STORAGE_KEY = 'treino_corrida_draft_v1';

const WORKOUT_PLANS = {
  supA: {
    id: 'supA',
    name: 'Superior A',
    durationLabel: '~55,7 min',
    focus: 'Empurrar / Ombro / Core',
    mobility: {
      time: '5 min',
      items: [
        'Rotação torácica no solo (cada lado)',
        'Dislocação de ombros com bastão ou elástico'
      ]
    },
    exercises: [
      { id: 'sup_incl_halt', name: 'Supino inclinado com halteres', sets: 4, minReps: 8, maxReps: 12, restSec: 120, stepKg: 2, tag: 'Principal' },
      { id: 'rem_neutra_art', name: 'Remada neutra articulada', sets: 4, minReps: 8, maxReps: 12, restSec: 120, stepKg: 2.5, tag: 'Principal' },
      { id: 'elev_lat_uni', name: 'Elevação lateral unilateral', sets: 3, minReps: 12, maxReps: 15, restSec: 90, stepKg: 1, tag: 'Acessório' },
      { id: 'crucifixo_inv', name: 'Crucifixo inverso na polia/máquina', sets: 3, minReps: 12, maxReps: 15, restSec: 90, stepKg: 2.5, tag: 'Acessório' },
      { id: 'triceps_corda', name: 'Tríceps pulley com corda', sets: 3, minReps: 10, maxReps: 12, restSec: 90, stepKg: 2.5, tag: 'Acessório' },
      { id: 'core_prancha', name: 'Core Prancha abdominal', sets: 3, minReps: 30, maxReps: 45, restSec: 60, stepKg: 0, unit: 'seg', tag: 'Core' }
    ]
  },
  infA: {
    id: 'infA',
    name: 'Inferior A',
    durationLabel: '~54,5 min',
    focus: 'Quadríceps / Mobilidade',
    mobility: {
      time: '6 min (+3 min descompressão final)',
      items: [
        'Mobilidade de tornozelo na parede',
        '90/90 de quadril',
        'Descompressão final (3 min)'
      ]
    },
    exercises: [
      { id: 'agachamento', name: 'Agachamento', sets: 4, minReps: 8, maxReps: 10, restSec: 150, stepKg: 5, tag: 'Principal' },
      { id: 'cadeira_flexora', name: 'Cadeira flexora', sets: 4, minReps: 10, maxReps: 12, restSec: 90, stepKg: 2.5, tag: 'Principal' },
      { id: 'leg_horiz', name: 'Leg press horizontal', sets: 3, minReps: 10, maxReps: 12, restSec: 120, stepKg: 10, tag: 'Acessório' },
      { id: 'cad_adutora', name: 'Cadeira adutora', sets: 3, minReps: 12, maxReps: 15, restSec: 90, stepKg: 5, tag: 'Acessório' },
      { id: 'pant_vert', name: 'Panturrilha vertical', sets: 3, minReps: 12, maxReps: 15, restSec: 60, stepKg: 5, tag: 'Acessório' }
    ]
  },
  supB: {
    id: 'supB',
    name: 'Superior B',
    durationLabel: '~54,5 min',
    focus: 'Puxar / Braços / Core',
    mobility: {
      time: '5 min',
      items: [
        'Gato-vaca (coluna torácica e lombar)',
        'Retração escapular ativa'
      ]
    },
    exercises: [
      { id: 'puxador_frente', name: 'Puxador frente aberto pronado', sets: 4, minReps: 8, maxReps: 12, restSec: 120, stepKg: 2.5, tag: 'Principal' },
      { id: 'sup_decl_art', name: 'Supino declinado articulado', sets: 4, minReps: 8, maxReps: 12, restSec: 120, stepKg: 2.5, tag: 'Principal' },
      { id: 'rem_baixa_polia', name: 'Remada baixa na polia', sets: 3, minReps: 10, maxReps: 12, restSec: 90, stepKg: 2.5, tag: 'Acessório' },
      { id: 'rosca_direta', name: 'Rosca direta', sets: 3, minReps: 10, maxReps: 12, restSec: 90, stepKg: 2, tag: 'Acessório' },
      { id: 'rosca_martelo', name: 'Rosca martelo com halteres', sets: 3, minReps: 10, maxReps: 12, restSec: 90, stepKg: 2, tag: 'Acessório' },
      { id: 'core_pallof', name: 'Core Pallof Press / Supra na polia', sets: 3, minReps: 12, maxReps: 15, restSec: 60, stepKg: 2.5, tag: 'Core' }
    ]
  },
  infB: {
    id: 'infB',
    name: 'Inferior B',
    durationLabel: '~56,7 min',
    focus: 'Posterior / Glúteo / Mobilidade',
    mobility: {
      time: '6 min',
      items: [
        'Dobradiça de quadril (hip hinge sem carga)',
        'Mobilidade de tornozelo'
      ]
    },
    exercises: [
      { id: 'stiff_barra', name: 'Stiff com barra', sets: 4, minReps: 8, maxReps: 10, restSec: 150, stepKg: 5, tag: 'Principal' },
      { id: 'ext_unilateral', name: 'Cadeira extensora unilateral', sets: 4, minReps: 10, maxReps: 12, restSec: 90, stepKg: 2.5, tag: 'Principal' },
      { id: 'afundo_halt', name: 'Afundo/avanço com halteres', sets: 3, minReps: 8, maxReps: 10, restSec: 120, stepKg: 2, unit: 'reps/perna', tag: 'Acessório' },
      { id: 'elev_pelvica', name: 'Elevação pélvica na máquina/barra', sets: 3, minReps: 10, maxReps: 12, restSec: 120, stepKg: 5, tag: 'Acessório' },
      { id: 'pant_sentada', name: 'Panturrilha sentado/vertical', sets: 3, minReps: 12, maxReps: 15, restSec: 60, stepKg: 5, tag: 'Acessório' }
    ]
  }
};

const STANDARD_WEEK = [
  { day: 'Segunda', focus: 'Superior A + Core', tag: 'Força' },
  { day: 'Terça', focus: 'Inferior A + Mobilidade', tag: 'Força' },
  { day: 'Quarta', focus: 'Corrida Z2 Leve (30–40 min)', tag: 'Cardio' },
  { day: 'Quinta', focus: 'Superior B + Core', tag: 'Força' },
  { day: 'Sexta', focus: 'Inferior B + Mobilidade', tag: 'Força' },
  { day: 'Sábado', focus: 'Corrida de rua (Rodagem/Tiros)', tag: 'Cardio' },
  { day: 'Domingo', focus: 'Descanso / Caminhada leve', tag: 'Recovery' }
];

const STATUS_CYCLE = ['Concluído', 'Pendente', 'Ajustado', 'Pulado'];

let state = loadState() || createSeedData();
let syncQueue = loadSyncQueue();
let draftSets = {};
let draftDoneExercises = {};
const rowTimers = {};
let isSyncing = false;
let timerSeconds = 90;
let timerMode = 'countdown';
let timerInterval = null;

function enqueueSheetRowSafe(row, onStatus) {
  if (typeof appSync.enqueueSheetRow === 'function') {
    return appSync.enqueueSheetRow(row, onStatus);
  }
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
}

function deleteSheetRowSafe(syncConfig, rowIndex) {
  if (typeof appSync.deleteSheetRowOnServer === 'function') {
    return appSync.deleteSheetRowOnServer(syncConfig, rowIndex);
  }
  return Promise.resolve({ ok: false, skipped: true });
}

function persistState() {
  try {
    saveState(state);
  } catch {
    showToast('Erro ao salvar localmente.');
  }
}

function readAllDrafts() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveDraftForWorkout(workoutId) {
  if (!workoutId) return;
  const all = readAllDrafts();
  all[workoutId] = {
    updatedAt: Date.now(),
    sets: draftSets,
    doneExercises: draftDoneExercises
  };
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(all));
  } catch {}
}

function clearDraftForWorkout(workoutId) {
  if (!workoutId) return;
  const all = readAllDrafts();
  delete all[workoutId];
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(all));
  } catch {}
}

function clearMobilityChecksForWorkout(workoutId) {
  if (!workoutId || !state.mobilityChecks || typeof state.mobilityChecks !== 'object') return;
  const prefix = `${workoutId}:`;
  for (const key of Object.keys(state.mobilityChecks)) {
    if (key.startsWith(prefix)) {
      delete state.mobilityChecks[key];
    }
  }
}

function showToast(msg) {
  const el = document.getElementById('toast');
  document.getElementById('toast-text').textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

function updateSyncStatusUI(customMsg) {
  syncQueue = loadSyncQueue();
  const online = navigator.onLine;
  const pending = syncQueue.length;
  const configured = Boolean(state.syncConfig?.endpointUrl && state.syncConfig?.token);

  const dot = document.getElementById('sync-header-dot');
  const label = document.getElementById('sync-header-label');
  const netBadge = document.getElementById('sync-net-badge');
  const statusText = document.getElementById('sync-status-text');
  const queueBadge = document.getElementById('sync-queue-badge');
  const lastMsg = document.getElementById('sync-last-msg');

  if (dot) {
    dot.className = 'h-2 w-2 rounded-full ' + (
      !online ? 'bg-amber-400' :
      isSyncing ? 'bg-sky-400 animate-pulse' :
      pending > 0 ? 'bg-amber-400' :
      configured ? 'bg-lime-400' : 'bg-slate-500'
    );
  }
  if (label) {
    label.textContent = !online ? 'Offline' : pending > 0 ? `Sync (${pending})` : configured ? 'Sync OK' : 'Sync';
  }
  if (netBadge) {
    netBadge.textContent = online ? 'Online' : 'Offline';
    netBadge.className = online
      ? 'px-2 py-0.5 rounded-full bg-lime-500/15 text-lime-300 border border-lime-500/30 font-semibold'
      : 'px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold';
  }
  if (queueBadge) queueBadge.textContent = `${pending} pendentes`;
  if (statusText) {
    if (isSyncing) statusText.textContent = 'Sincronizando...';
    else if (!configured) statusText.textContent = 'Configure URL e Token';
    else if (pending > 0) statusText.textContent = 'Aguardando envio';
    else statusText.textContent = state.syncConfig.lastStatus || 'Sincronizado';
  }
  if (customMsg && lastMsg) lastMsg.textContent = customMsg;
}

async function handleTestSync() {
  const { endpointUrl, token } = state.syncConfig || {};
  if (!endpointUrl || !token) {
    updateSyncStatusUI('Preencha a URL (/exec) e o Token antes de testar.');
    return;
  }
  if (!navigator.onLine) {
    updateSyncStatusUI('Sem conexão com a internet no momento.');
    return;
  }
  if (typeof appSync.testAppsScriptConnection !== 'function') {
    updateSyncStatusUI('Teste GET indisponível neste app-sync.js.');
    return;
  }
  isSyncing = true;
  updateSyncStatusUI('Testando conexão GET...');
  try {
    const data = await appSync.testAppsScriptConnection(state.syncConfig);
    isSyncing = false;
    if (data && data.ok) {
      state.syncConfig.lastStatus = 'Conectado';
      state.syncConfig.lastSyncAt = new Date().toISOString();
      persistState();
      updateSyncStatusUI(`Conexão OK! ${Array.isArray(data.rows) ? data.rows.length : 0} linhas na planilha.`);
      showToast('Conexão com Google Sheets OK!');
    } else {
      state.syncConfig.lastStatus = 'Erro de token/resposta';
      persistState();
      updateSyncStatusUI(`Falha no teste: ${data?.error || 'resposta inválida'}`);
    }
  } catch (err) {
    isSyncing = false;
    updateSyncStatusUI(`Erro de rede/CORS no GET: ${String(err)}`);
  }
}

async function handlePullSync(silent = false) {
  const { endpointUrl, token } = state.syncConfig || {};
  if (!endpointUrl || !token || !navigator.onLine) return;
  if (typeof appSync.pullFromAppsScript !== 'function') return;
  isSyncing = true;
  updateSyncStatusUI('Puxando histórico da planilha...');
  try {
    const res = await appSync.pullFromAppsScript(state, (msg) => updateSyncStatusUI(msg));
    isSyncing = false;
    state = loadState();
   if (res.ok) {
      const currentPlan = WORKOUT_PLANS[state.activeWorkout] || WORKOUT_PLANS.infA;
      initDraftSets(currentPlan, false);
      renderTreinoTab();
      renderRuns();
      renderAgenda();
      updateSyncStatusUI(`Histórico atualizado (${Array.isArray(res.rows) ? res.rows.length : 0} linhas do Sheets).`);
      if (!silent) showToast('Histórico e cargas atualizados!');
    } else {
      updateSyncStatusUI(`Falha ao puxar: ${res.error || 'erro desconhecido'}`);
    }
  } catch (err) {
    isSyncing = false;
    updateSyncStatusUI(`Erro ao puxar do Sheets: ${String(err)}`);
  }
}

async function handleFlushQueue(silent = false) {
  const { endpointUrl, token } = state.syncConfig || {};
  if (!endpointUrl || !token) {
    updateSyncStatusUI('Salve URL e Token para enviar pendências.');
    return;
  }
  if (!navigator.onLine) {
    updateSyncStatusUI('Offline: itens permanecem na fila pendingSync.');
    return;
  }
  if (typeof appSync.flushSyncQueue !== 'function') return;
  syncQueue = loadSyncQueue();
  if (!syncQueue.length) {
    updateSyncStatusUI('Nenhuma pendência na fila.');
    return;
  }
  isSyncing = true;
  updateSyncStatusUI(`Enviando ${syncQueue.length} pendência(s)...`);
  const res = await appSync.flushSyncQueue(state, (msg) => updateSyncStatusUI(msg));
  syncQueue = loadSyncQueue();
  state = loadState();
  isSyncing = false;
  updateSyncStatusUI();
  if (!silent && res?.sentCount > 0) showToast(`${res.sentCount} registro(s) sincronizado(s)!`);
}

function applyTheme() {
  const isDark = state.theme !== 'light';
  document.documentElement.classList.toggle('dark', isDark);
  document.body.className = isDark
    ? 'bg-slate-950 text-slate-100 h-[100dvh] overflow-hidden flex flex-col selection:bg-sky-500/30'
    : 'bg-slate-100 text-slate-900 h-[100dvh] overflow-hidden flex flex-col selection:bg-sky-500/20';
  document.getElementById('icon-sun').classList.toggle('hidden', !isDark);
  document.getElementById('icon-moon').classList.toggle('hidden', isDark);
}

function switchTab(tabName) {
  ['treino', 'corridas', 'agenda'].forEach((t) => {
    const el = document.getElementById(`tab-${t}`);
    if (el) el.classList.toggle('hidden', t !== tabName);
  });
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.className = active
      ? 'nav-btn flex flex-col items-center justify-center py-2 rounded-xl text-sky-400 bg-sky-500/10 font-semibold text-xs transition'
      : 'nav-btn flex flex-col items-center justify-center py-2 rounded-xl text-slate-400 hover:text-slate-200 font-medium text-xs transition';
  });
  if (window.location.hash !== `#${tabName}`) {
    history.replaceState(null, '', `#${tabName}`);
  }
  if (tabName === 'corridas') renderRuns();
  if (tabName === 'agenda') renderAgenda();
}

function applyHashTab() {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (['treino', 'corridas', 'agenda'].includes(hash)) {
    switchTab(hash);
  }
}

window.addEventListener('hashchange', applyHashTab);

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(s / 60)).padStart(2, '0');
  const r = String(s % 60).padStart(2, '0');
  return `${m}:${r}`;
}

function formatShortRest(sec) {
  const s = Math.max(0, Number(sec) || 0);
  if (s >= 60) {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  }
  return `${s}s`;
}

function updateTimerUI() {
  document.getElementById('timer-display').textContent = formatTime(timerSeconds);
  const badge = document.getElementById('timer-mode-badge');
  badge.textContent = timerMode === 'countdown' ? 'Descanso' : 'Cronômetro ↑';
  document.getElementById('timer-start-btn').textContent = timerInterval ? 'Pausar' : 'Iniciar';
}

function startRestTimer(seconds) {
  clearInterval(timerInterval);
  timerInterval = null;
  timerMode = 'countdown';
  timerSeconds = seconds;
  updateTimerUI();
  toggleTimer();
}

window.startRestTimer = startRestTimer;

function updateRestButtonDom(buttonKey, remaining, active) {
  const btn = document.querySelector(`.rest-btn[data-rest-key="${CSS.escape(buttonKey)}"]`);
  if (!btn) return;
  const baseSec = Number(btn.dataset.restSec) || remaining;
  btn.textContent = active ? formatShortRest(remaining) : `${baseSec}s`;
  btn.classList.toggle('bg-sky-500/25', active);
  btn.classList.toggle('border-sky-400', active);
  btn.classList.toggle('text-sky-200', active);
  btn.classList.toggle('tabular-nums', active);
  btn.classList.toggle('bg-slate-800', !active);
  btn.classList.toggle('border-slate-700', !active);
  btn.classList.toggle('text-sky-300', !active);
}

function startInlineRestTimer(buttonKey, seconds) {
  const total = Math.max(1, Number(seconds) || 60);
  if (rowTimers[buttonKey]?.intervalId) {
    clearInterval(rowTimers[buttonKey].intervalId);
  }

  startRestTimer(total);
  rowTimers[buttonKey] = { remaining: total, intervalId: null };
  updateRestButtonDom(buttonKey, total, true);

  rowTimers[buttonKey].intervalId = setInterval(() => {
    const current = rowTimers[buttonKey];
    if (!current) return;
    current.remaining -= 1;

    if (current.remaining <= 0) {
      clearInterval(current.intervalId);
      delete rowTimers[buttonKey];
      updateRestButtonDom(buttonKey, total, false);
      return;
    }
    updateRestButtonDom(buttonKey, current.remaining, true);
  }, 1000);
}

function toggleTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    updateTimerUI();
    return;
  }
  timerInterval = setInterval(() => {
    if (timerMode === 'countdown') {
      if (timerSeconds <= 1) {
        timerSeconds = 0;
        clearInterval(timerInterval);
        timerInterval = null;
        showToast('Descanso concluído! Próxima série.');
      } else {
        timerSeconds -= 1;
      }
    } else {
      timerSeconds += 1;
    }
    updateTimerUI();
  }, 1000);
  updateTimerUI();
}

function normalizeExerciseKey(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getLastExerciseEntry(exOrId) {
  const exerciseId = typeof exOrId === 'string' ? exOrId : exOrId?.id;
  const exerciseName = typeof exOrId === 'object' ? exOrId?.name : '';
  const nameKey = normalizeExerciseKey(exerciseName);

  for (let i = state.workoutSessions.length - 1; i >= 0; i--) {
    const s = state.workoutSessions[i];
    const found = (s.exercises || []).find((e) => {
      if (exerciseId && e.id === exerciseId) return true;
      if (nameKey && normalizeExerciseKey(e.name) === nameKey) return true;
      return false;
    });
    if (found && Array.isArray(found.sets) && found.sets.length > 0) {
      return { date: s.date, sets: found.sets };
    }
  }

  // Fallback: mapa lastLoads hidratado pelo app-sync.js ao puxar do Sheets
  const lastLoads = state.lastLoads || {};
  const fromMap = (exerciseId && lastLoads[exerciseId]) || (nameKey && lastLoads[nameKey]);
  if (fromMap && Array.isArray(fromMap.sets) && fromMap.sets.length > 0) {
    return { date: fromMap.date || '', sets: fromMap.sets };
  }
  return null;
}

function getProgressionSuggestion(ex) {
  const last = getLastExerciseEntry(ex);
  if (!last) {
    return { text: 'Linha de base: registre carga e reps', tone: 'text-slate-400 bg-slate-800/80' };
  }
  const validSets = last.sets.filter((s) => Number(s.reps) > 0);
  if (!validSets.length) {
    return { text: 'Sem reps válidas anteriores', tone: 'text-slate-400 bg-slate-800/80' };
  }
  const hitCeiling = validSets.every((s) => Number(s.reps) >= ex.maxReps);
  const maxKg = Math.max(...validSets.map((s) => Number(s.kg) || 0));
  if (hitCeiling) {
    const nextKg = ex.stepKg > 0 ? maxKg + ex.stepKg : maxKg;
    return {
      text: ex.stepKg > 0 ? `Subir carga → ${nextKg} kg` : 'Aumentar tempo/alvo',
      tone: 'text-lime-300 bg-lime-500/15 border border-lime-500/30'
    };
  }
  return {
    text: `Manter ${maxKg} kg · buscar ${ex.maxReps} reps`,
    tone: 'text-sky-300 bg-sky-500/15 border border-sky-500/30'
  };
}

function initDraftSets(plan, forceFresh = false) {
  const saved = !forceFresh ? readAllDrafts()[plan.id] : null;
  draftSets = {};
  draftDoneExercises = saved?.doneExercises ? { ...saved.doneExercises } : {};

  plan.exercises.forEach((ex) => {
    const savedExSets = saved?.sets?.[ex.id];
    if (Array.isArray(savedExSets) && savedExSets.length === ex.sets) {
      draftSets[ex.id] = savedExSets.map((s) => ({
        kg: s.kg ?? '',
        reps: s.reps ?? ex.minReps
      }));
      return;
    }

   const last = getLastExerciseEntry(ex);
    const baseKg = last ? (last.sets[0]?.kg ?? '') : '';
    const baseReps = last ? (last.sets[0]?.reps ?? ex.minReps) : ex.minReps;
    draftSets[ex.id] = Array.from({ length: ex.sets }, (_, idx) => ({
      kg: last?.sets[idx]?.kg ?? baseKg,
      reps: last?.sets[idx]?.reps ?? baseReps
    }));
  });
}

function markAgendaCompletedForDate(dateStr) {
  if (!dateStr || !Array.isArray(state.transitionWeek)) return false;
  let changed = false;
  state.transitionWeek.forEach((item) => {
    if (item.date === dateStr && item.status !== 'Concluído') {
      item.status = 'Concluído';
      changed = true;
    }
  });
  return changed;
}

function renderWorkoutSelector() {
  const container = document.getElementById('workout-selector');
  container.innerHTML = Object.values(WORKOUT_PLANS)
    .map((plan) => {
      const active = plan.id === state.activeWorkout;
      return `
        <button type="button" data-plan="${plan.id}" class="plan-btn text-left p-3 rounded-2xl border transition ${
          active
            ? 'bg-sky-500/15 border-sky-400 text-white shadow-md'
            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
        }">
          <div class="flex items-center justify-between">
            <span class="font-bold text-sm">${plan.name}</span>
            <span class="text-[11px] font-semibold ${active ? 'text-sky-300' : 'text-slate-400'}">${plan.durationLabel}</span>
          </div>
          <p class="text-[11px] text-slate-400 mt-0.5 truncate">${plan.focus}</p>
        </button>
      `;
    })
    .join('');

  container.querySelectorAll('.plan-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeWorkout = btn.dataset.plan;
      persistState();
      initDraftSets(WORKOUT_PLANS[state.activeWorkout]);
      renderTreinoTab();
    });
  });
}

function renderMobility(plan) {
  document.getElementById('mobility-subtitle').textContent = `Duração estimada: ${plan.mobility.time}`;
  const list = document.getElementById('mobility-list');
  const keyPrefix = `${plan.id}:`;
  let doneCount = 0;

  list.innerHTML = plan.mobility.items
    .map((item, idx) => {
      const key = keyPrefix + idx;
      const checked = Boolean(state.mobilityChecks[key]);
      if (checked) doneCount++;
      return `
        <label class="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 cursor-pointer">
          <input type="checkbox" data-mob-key="${key}" ${checked ? 'checked' : ''} class="mob-check w-4 h-4 accent-lime-400 rounded" />
          <span class="text-xs sm:text-sm ${checked ? 'line-through text-slate-500' : 'text-slate-200'}">${item}</span>
        </label>
      `;
    })
    .join('');

  document.getElementById('mobility-progress').textContent = `${doneCount}/${plan.mobility.items.length}`;

  list.querySelectorAll('.mob-check').forEach((chk) => {
    chk.addEventListener('change', () => {
      state.mobilityChecks[chk.dataset.mobKey] = chk.checked;
      persistState();
      renderMobility(plan);
    });
  });
}

function renderExercises(plan) {
  const container = document.getElementById('exercises-container');
  container.innerHTML = plan.exercises
    .map((ex) => {
      const prog = getProgressionSuggestion(ex);
      const repLabel = ex.unit ? `${ex.minReps}–${ex.maxReps} ${ex.unit}` : `${ex.minReps}–${ex.maxReps} reps`;
      const restMin = ex.restSec >= 60 ? `${(ex.restSec / 60).toFixed(ex.restSec % 60 === 0 ? 0 : 1)} min` : `${ex.restSec}s`;
      const sets = draftSets[ex.id] || [];
      const exDone = Boolean(draftDoneExercises[ex.id]);

      const setRows = sets
        .map((s, i) => {
          const timerKey = `${plan.id}:${ex.id}:${i}`;
          const activeRest = rowTimers[timerKey];
          const btnLabel = activeRest ? formatShortRest(activeRest.remaining) : `${ex.restSec}s`;
          const btnCls = activeRest
            ? 'bg-sky-500/25 border-sky-400 text-sky-200 tabular-nums'
            : 'bg-slate-800 border-slate-700 text-sky-300 hover:bg-sky-500/20';

          return `
            <div class="grid grid-cols-12 gap-1.5 items-center text-xs">
              <span class="col-span-2 text-slate-400 font-semibold">S${i + 1}</span>
              <input type="number" step="0.5" min="0" value="${s.kg ?? ''}" data-ex="${ex.id}" data-set="${i}" data-field="kg" placeholder="kg" class="set-input col-span-4 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-white text-center" />
              <input type="number" min="0" value="${s.reps ?? ''}" data-ex="${ex.id}" data-set="${i}" data-field="reps" placeholder="reps/seg" class="set-input col-span-4 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-white text-center" />
              <button type="button" data-rest-key="${timerKey}" data-rest-sec="${ex.restSec}" class="rest-btn col-span-2 py-1.5 rounded-lg border font-semibold text-[11px] transition ${btnCls}" title="Iniciar descanso">
                ${btnLabel}
              </button>
            </div>
          `;
        })
        .join('');

      return `
        <div class="rounded-2xl bg-slate-900/90 border ${exDone ? 'border-lime-500/40' : 'border-slate-800'} p-4 space-y-3 transition">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">${ex.tag}</span>
                <span class="text-xs text-slate-400">${ex.sets}x ${repLabel} · Desc. ${restMin}</span>
              </div>
              <h3 class="text-sm sm:text-base font-bold mt-1 ${exDone ? 'text-lime-200' : 'text-white'}">${ex.name}</h3>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full ${prog.tone}">${prog.text}</span>
              <button type="button" data-toggle-ex="${ex.id}" class="px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                exDone
                  ? 'bg-lime-400/20 border-lime-400/50 text-lime-300'
                  : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
              }">
                ${exDone ? '✓ Feito' : 'Concluir'}
              </button>
            </div>
          </div>
          <div class="grid grid-cols-12 gap-1.5 text-[10px] uppercase tracking-wider text-slate-500 font-semibold px-0.5">
            <span class="col-span-2">Série</span>
            <span class="col-span-4 text-center">Carga (kg)</span>
            <span class="col-span-4 text-center">Reps/Seg</span>
            <span class="col-span-2 text-center">Timer</span>
          </div>
          <div class="space-y-1.5">${setRows}</div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('.set-input').forEach((inp) => {
    inp.addEventListener('input', () => {
      const { ex, set, field } = inp.dataset;
      draftSets[ex][Number(set)][field] = inp.value === '' ? '' : Number(inp.value);
      saveDraftForWorkout(plan.id);
    });
  });

  container.querySelectorAll('[data-toggle-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const exId = btn.dataset.toggleEx;
      draftDoneExercises[exId] = !draftDoneExercises[exId];
      saveDraftForWorkout(plan.id);
      renderExercises(plan);
    });
  });

  container.querySelectorAll('.rest-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      startInlineRestTimer(btn.dataset.restKey, Number(btn.dataset.restSec) || 60);
    });
  });
}

function renderTreinoTab() {
  const plan = WORKOUT_PLANS[state.activeWorkout] || WORKOUT_PLANS.infA;
  renderWorkoutSelector();
  renderMobility(plan);
  renderExercises(plan);
}

function computePace(durationMin, distanceKm) {
  const d = Number(distanceKm);
  const t = Number(durationMin);
  if (!d || !t || d <= 0 || t <= 0) return '--:-- /km';
  const pace = t / d;
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  return `${String(mins).padStart(2, '0')}:${String(secs === 60 ? 0 : secs).padStart(2, '0')} /km`;
}

function renderRecoveryAlert() {
  const runDate = document.getElementById('run-date').value || '2026-12-31';
  const nextDay = new Date(`${runDate}T12:00:00`);
  nextDay.setDate(nextDay.getDate() + 1);
  const nextIso = nextDay.toISOString().slice(0, 10);

  const agendaMatch = (state.transitionWeek || []).find((d) => d.date === nextIso);
  const hasLowerTomorrow = agendaMatch && agendaMatch.title.toLowerCase().includes('inferior');
  const alertEl = document.getElementById('recovery-alert');

  if (hasLowerTomorrow) {
    alertEl.className = 'rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200';
    alertEl.innerHTML = `<strong>Alerta de recuperação:</strong> Há treino de <strong>${agendaMatch.title}</strong> amanhã (${nextIso.split('-').reverse().join('/')}). Priorize Z2 leve e evite tiros pesados.`;
  } else {
    alertEl.className = 'rounded-2xl border border-lime-500/30 bg-lime-500/10 p-4 text-sm text-lime-200';
    alertEl.innerHTML = '<strong>Janela livre:</strong> Sem treino de Inferior programado para amanhã. Bom dia para rodagem ou tiros controlados.';
  }
}

function renderRuns() {
  renderRecoveryAlert();
  const list = document.getElementById('runs-history');
  document.getElementById('runs-count-badge').textContent = `${state.runs.length} registros`;

  if (!state.runs.length) {
    list.innerHTML = '<p class="text-xs text-slate-400">Nenhuma corrida registrada ainda.</p>';
    return;
  }

  list.innerHTML = [...state.runs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((r) => `
      <div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold text-sky-400">${r.type}</span>
            <span class="text-xs text-slate-400">${r.date}</span>
          </div>
          <p class="text-sm font-semibold text-white mt-0.5">${r.distanceKm} km · ${r.durationMin} min · <span class="text-lime-400">${computePace(r.durationMin, r.distanceKm)}</span></p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs px-2 py-1 rounded-lg bg-slate-900 text-slate-300">RPE ${r.rpe}</span>
          <button type="button" data-del-run="${r.id}" class="del-run-btn text-xs text-rose-400 hover:text-rose-300 px-2 py-1">Excluir</button>
        </div>
      </div>
    `)
    .join('');

  list.querySelectorAll('.del-run-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.delRun;
      const runObj = state.runs.find((r) => r.id === targetId);
      if (runObj) {
        const key = runObj.sheetKey || `${runObj.date}|${runObj.type}|${runObj.distanceKm}|${runObj.durationMin}`;
        state.deletedSheetRunKeys = Array.from(new Set([...(state.deletedSheetRunKeys || []), key]));
        if (runObj.rowIndex) {
          deleteSheetRowSafe(state.syncConfig, runObj.rowIndex);
        }
      }
      state.runs = state.runs.filter((r) => r.id !== targetId);
      persistState();
      renderRuns();
      showToast('Corrida removida.');
    });
  });
}

function statusBadgeClass(status) {
  if (status === 'Concluído') return 'bg-lime-500/20 text-lime-300 border-lime-500/40';
  if (status === 'Ajustado') return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
  if (status === 'Pulado') return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  return 'bg-slate-800 text-slate-300 border-slate-700';
}

function renderAgenda() {
  const tList = document.getElementById('transition-week-list');
  tList.innerHTML = (state.transitionWeek || [])
    .map((item, idx) => {
      const dateBr = item.date.split('-').reverse().slice(0, 2).join('/');
      return `
        <div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
          <div>
            <p class="text-xs text-slate-400 font-semibold">${item.day} · ${dateBr} <span class="text-slate-500">(${item.kind})</span></p>
            <p class="text-sm font-semibold text-white">${item.title}</p>
          </div>
          <button type="button" data-week-idx="${idx}" class="week-status-btn shrink-0 text-xs font-bold px-3 py-1.5 rounded-full border ${statusBadgeClass(item.status)}">
            ${item.status}
          </button>
        </div>
      `;
    })
    .join('');

  tList.querySelectorAll('.week-status-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.weekIdx);
      const cur = state.transitionWeek[idx].status;
      const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(cur) + 1) % STATUS_CYCLE.length];
      state.transitionWeek[idx].status = next;
      persistState();
      renderAgenda();
    });
  });

  const sList = document.getElementById('standard-week-list');
  sList.innerHTML = STANDARD_WEEK
    .map((d) => `
      <div class="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
        <div>
          <p class="text-xs font-bold text-sky-400">${d.day}</p>
          <p class="text-sm text-white font-medium">${d.focus}</p>
        </div>
        <span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">${d.tag}</span>
      </div>
    `)
    .join('');
}

function bindEvents() {
  document.getElementById('sync-open-btn').addEventListener('click', () => {
    document.getElementById('sync-url-input').value = state.syncConfig.endpointUrl || '';
    document.getElementById('sync-token-input').value = state.syncConfig.token || '';
    document.getElementById('sync-modal').classList.remove('hidden');
    document.getElementById('sync-modal').classList.add('flex');
    updateSyncStatusUI();
  });

  document.getElementById('sync-close-btn').addEventListener('click', () => {
    document.getElementById('sync-modal').classList.add('hidden');
    document.getElementById('sync-modal').classList.remove('flex');
  });

  document.getElementById('sync-save-btn').addEventListener('click', () => {
    state.syncConfig.endpointUrl = document.getElementById('sync-url-input').value.trim();
    state.syncConfig.token = document.getElementById('sync-token-input').value.trim();
    state.syncConfig.lastStatus = state.syncConfig.endpointUrl && state.syncConfig.token ? 'Configurado' : 'Incompleto';
    persistState();
    updateSyncStatusUI('Configuração salva no aparelho.');
    showToast('Configuração de sync salva!');
  });

  document.getElementById('sync-test-btn').addEventListener('click', handleTestSync);
  document.getElementById('sync-pull-btn').addEventListener('click', () => handlePullSync(false));
  document.getElementById('sync-flush-btn').addEventListener('click', () => handleFlushQueue(false));

  window.addEventListener('online', () => {
    updateSyncStatusUI('Conexão restaurada. Sincronizando fila...');
    handleFlushQueue(true);
  });
  window.addEventListener('offline', () => updateSyncStatusUI('Modo offline ativado.'));

  document.getElementById('theme-toggle').addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    persistState();
    applyTheme();
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('timer-start-btn').addEventListener('click', toggleTimer);
  document.getElementById('timer-reset-btn').addEventListener('click', () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerSeconds = timerMode === 'countdown' ? 90 : 0;
    updateTimerUI();
  });
  document.querySelectorAll('.timer-preset').forEach((btn) => {
    btn.addEventListener('click', () => startRestTimer(Number(btn.dataset.preset)));
  });
  document.getElementById('timer-stopwatch-btn').addEventListener('click', () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerMode = 'stopwatch';
    timerSeconds = 0;
    updateTimerUI();
    toggleTimer();
  });

document.getElementById('save-session-btn').addEventListener('click', () => {
    const plan = WORKOUT_PLANS[state.activeWorkout] || WORKOUT_PLANS.infA;
    const date = document.getElementById('session-date').value || new Date().toISOString().slice(0, 10);
    const notes = document.getElementById('session-notes').value.trim();

    const session = {
      id: `sess-${Date.now()}`,
      date,
      workoutId: plan.id,
      workoutName: plan.name,
      notes,
      exercises: plan.exercises.map((ex) => ({
        id: ex.id,
        name: ex.name,
        done: Boolean(draftDoneExercises[ex.id]),
        sets: (draftSets[ex.id] || []).map((s) => ({
          kg: Number(s.kg) || 0,
          reps: Number(s.reps) || 0
        }))
      }))
    };

    state.workoutSessions.push(session);
    markAgendaCompletedForDate(date);
    clearDraftForWorkout(plan.id);
    clearMobilityChecksForWorkout(plan.id);
    initDraftSets(plan, true);
    persistState();

  session.exercises.forEach((ex) => {
      const validSets = (ex.sets || []).filter((st) => Number(st.kg) > 0 || Number(st.reps) > 0);
      if (!validSets.length) return;
      const maxKg = Math.max(0, ...validSets.map((st) => Number(st.kg) || 0));
      const repsList = validSets.map((st) => Number(st.reps) || 0).join(', ');
      enqueueSheetRowSafe({
        data: session.date,
        semana: 'Transição/Base',
        sessao: plan.name,
        exercicio: ex.name,
        cargaOuPace: `${maxKg} kg`,
        repsOuDuracao: repsList,
        rpeRir: '',
        observacoes: notes || 'Registrado via Web App'
      }, (msg) => updateSyncStatusUI(msg));
    });

    document.getElementById('session-notes').value = '';
    showToast(`${plan.name} salvo no histórico!`);
    renderMobility(plan);
    renderExercises(plan);
    renderAgenda();
    handleFlushQueue(true);
  });

['run-duration', 'run-distance'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => {
      const t = document.getElementById('run-duration').value;
      const d = document.getElementById('run-distance').value;
      document.getElementById('run-pace-preview').textContent = computePace(t, d);
    });
  });

  document.getElementById('run-date').addEventListener('change', renderRecoveryAlert);

  document.getElementById('run-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const run = {
      id: `run-${Date.now()}`,
      date: document.getElementById('run-date').value,
      type: document.getElementById('run-type').value,
      durationMin: Number(document.getElementById('run-duration').value),
      distanceKm: Number(document.getElementById('run-distance').value),
      rpe: Number(document.getElementById('run-rpe').value) || 6
    };
    state.runs.push(run);
    markAgendaCompletedForDate(run.date);
    persistState();

    enqueueSheetRowSafe({
      data: run.date,
      semana: 'Transição/Base',
      sessao: 'Corrida de Rua',
      exercicio: run.type,
      cargaOuPace: computePace(run.durationMin, run.distanceKm),
      repsOuDuracao: `${run.distanceKm} km · ${run.durationMin} min`,
      rpeRir: `RPE ${run.rpe}`,
      observacoes: 'Registrado via Web App'
    }, (msg) => updateSyncStatusUI(msg));

    e.target.reset();
    document.getElementById('run-date').value = '2026-12-30';
    document.getElementById('run-pace-preview').textContent = '--:-- /km';
    renderRuns();
    renderAgenda();
    showToast('Corrida registrada!');
    handleFlushQueue(true);
  });
}

function init() {
  state.workoutSessions = Array.isArray(state.workoutSessions) ? state.workoutSessions : [];
  state.runs = Array.isArray(state.runs) ? state.runs : [];
  state.transitionWeek = Array.isArray(state.transitionWeek) ? state.transitionWeek : [];
  state.mobilityChecks = state.mobilityChecks && typeof state.mobilityChecks === 'object' ? state.mobilityChecks : {};

  document.getElementById('session-date').value = '2026-12-30';
  document.getElementById('run-date').value = '2026-12-31';

  bindEvents();
  applyTheme();

  const plan = WORKOUT_PLANS[state.activeWorkout] || WORKOUT_PLANS.infA;
  state.activeWorkout = plan.id;
  try {
    initDraftSets(plan, false);
  } catch {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    initDraftSets(plan, true);
  }

  renderTreinoTab();
  renderRuns();
  renderAgenda();
  updateTimerUI();
  updateSyncStatusUI();
  applyHashTab();

  if (navigator.onLine && state.syncConfig?.endpointUrl && state.syncConfig?.token) {
    handleFlushQueue(true).catch(() => {});
    handlePullSync(true).catch(() => {});
  }
}

init();
