import { loadState, saveState, loadSyncQueue, saveSyncQueue } from './app-storage.js';
import * as appSync from './app-sync.js';

let state = loadState() || { workoutSessions: [], runs: [], syncConfig: {}, theme: 'dark' };
state.workoutSessions = Array.isArray(state.workoutSessions) ? state.workoutSessions : [];
state.runs = Array.isArray(state.runs) ? state.runs : [];
state.syncConfig = state.syncConfig && typeof state.syncConfig === 'object' ? state.syncConfig : {};

const msgEl = document.getElementById('sync-msg');
let expandedDate = null;

async function pullSafe(currentState, onStatus) {
  if (typeof appSync.pullFromAppsScript === 'function') {
    return appSync.pullFromAppsScript(currentState, onStatus);
  }
  if (typeof onStatus === 'function') {
    onStatus('Pull indisponível neste app-sync.js.');
  }
  return { ok: false, error: 'pullFromAppsScript não exportado' };
}

async function flushSafe(currentState, onStatus) {
  if (typeof appSync.flushSyncQueue === 'function') {
    return appSync.flushSyncQueue(currentState, onStatus);
  }
  const queue = loadSyncQueue();
  if (!queue.length) {
    if (typeof onStatus === 'function') onStatus('Nenhuma pendência na fila.');
    return { ok: true, sentCount: 0 };
  }
  if (typeof onStatus === 'function') {
    onStatus(`Envio automático indisponível (${queue.length} na fila).`);
  }
  saveSyncQueue(queue);
  return { ok: false, sentCount: 0 };
}

function shortWorkoutLabel(name) {
  const n = String(name || '').toLowerCase();
  if (n.includes('superior a')) return 'Sup A';
  if (n.includes('inferior a')) return 'Inf A';
  if (n.includes('superior b')) return 'Sup B';
  if (n.includes('inferior b')) return 'Inf B';
  return String(name || 'Treino').slice(0, 6);
}

function formatDateBr(iso) {
  const parts = String(iso || '').split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : (iso || 'Sem data');
}

function parseSummaryLoadKg(summary) {
  const text = String(summary || '');
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
  if (!match) return 0;
  const val = Number(match[1].replace(',', '.'));
  return Number.isFinite(val) ? val : 0;
}

function renderVolumeSvg(sessions) {
  const svg = document.getElementById('chart-volume');
  if (!svg) return;

  const points = (sessions || [])
    .map((s) => {
      let vol = 0;
      for (const ex of s.exercises || []) {
        if (ex.id === 'core_prancha') continue;
        for (const st of ex.sets || []) {
          vol += (Number(st.kg) || 0) * (Number(st.reps) || 0);
        }
      }
      if (vol <= 0) {
        const fallbackKg = Number(s.maxLoadKg) || parseSummaryLoadKg(s.summary);
        if (fallbackKg > 0) vol = fallbackKg * 10;
      }
      const dateShort = String(s.date || '').slice(5).split('-').reverse().join('/');
      return {
        label: dateShort || 'Sessão',
        subLabel: shortWorkoutLabel(s.workoutName),
        vol: Math.round(vol)
      };
    })
    .filter((p) => p.vol > 0)
    .slice(-8);

  if (!points.length) {
    svg.innerHTML = '<text x="300" y="106" text-anchor="middle" fill="#94a3b8" font-size="13">Sem sessões com séries detalhadas para plotar</text>';
    return;
  }

  const maxVal = Math.max(...points.map((p) => p.vol), 1);
  const areaWidth = 520;
  const barStep = areaWidth / points.length;
  const gridLines = [0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const y = 148 - Math.round(ratio * 112);
      return `<line x1="40" y1="${y}" x2="565" y2="${y}" stroke="#1e293b" stroke-width="1" stroke-dasharray="4 4" />`;
    })
    .join('');

  const bars = points
    .map((p, i) => {
      const h = Math.max(10, Math.round((p.vol / maxVal) * 112));
      const w = Math.min(48, Math.max(18, barStep * 0.65));
      const x = 40 + i * barStep + (barStep - w) / 2;
      const y = 148 - h;
      const cx = x + w / 2;
      return `
        <text x="${cx}" y="${y - 7}" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700">${p.vol.toLocaleString('pt-BR')}</text>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#38bdf8" opacity="0.92" />
        <text x="${cx}" y="168" text-anchor="middle" fill="#cbd5e1" font-size="10" font-weight="600">${p.subLabel}</text>
        <text x="${cx}" y="184" text-anchor="middle" fill="#64748b" font-size="10">${p.label}</text>
      `;
    })
    .join('');

  svg.innerHTML = `
    ${gridLines}
    <line x1="40" y1="148" x2="565" y2="148" stroke="#334155" stroke-width="1.5" />
    ${bars}
  `;
}

function computeVolume(sessions) {
  let total = 0;
  for (const s of sessions || []) {
    for (const ex of s.exercises || []) {
      if (ex.id === 'core_prancha') continue;
      for (const st of ex.sets || []) {
        total += (Number(st.kg) || 0) * (Number(st.reps) || 0);
      }
    }
  }
  return Math.round(total);
}

function computePRs(sessions) {
  const map = new Map();
  for (const s of sessions || []) {
    const exList = Array.isArray(s.exercises) ? s.exercises : [];
    if (exList.length) {
      for (const ex of exList) {
        const maxKg = Math.max(0, ...(ex.sets || []).map((st) => Number(st.kg) || 0));
        if (maxKg <= 0) continue;
        const prev = map.get(ex.id);
        if (!prev || maxKg > prev.kg) {
          map.set(ex.id, { name: ex.name, kg: maxKg, date: s.date });
        }
      }
    } else {
      const fallbackKg = Number(s.maxLoadKg) || parseSummaryLoadKg(s.summary);
      if (fallbackKg > 0) {
        const key = s.workoutName || 'Sessão';
        const prev = map.get(key);
        if (!prev || fallbackKg > prev.kg) {
          map.set(key, { name: key, kg: fallbackKg, date: s.date });
        }
      }
    }
  }
  return [...map.values()].sort((a, b) => b.kg - a.kg);
}

function dedupeSessions(sessions) {
  const seen = new Set();
  const out = [];
  for (const s of sessions || []) {
    if (!s) continue;
    const key =
      s.sheetKey ||
      s.id ||
      `${s.date || ''}|${s.workoutName || ''}|${s.summary || ''}|${s.maxLoadKg ?? ''}|${(s.exercises || []).length}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

function renderHistoryByDate() {
  const listEl = document.getElementById('history-list');
  const countEl = document.getElementById('history-count');
  if (!listEl || !countEl) return;

  const byDate = new Map();
  const ensureDay = (date) => {
    const key = date || 'sem-data';
    if (!byDate.has(key)) byDate.set(key, { date: key, workouts: [], runs: [] });
    return byDate.get(key);
  };

  for (const s of dedupeSessions(state.workoutSessions)) ensureDay(s.date).workouts.push(s);
  for (const r of state.runs || []) ensureDay(r.date).runs.push(r);

  const days = [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
  countEl.textContent = `${days.length} dia(s)`;

  if (!days.length) {
    listEl.innerHTML = '<p class="text-xs text-slate-400">Nenhum treino ou corrida registrada ainda.</p>';
    return;
  }

  listEl.innerHTML = days.map((d) => {
    const open = expandedDate === d.date;
    const chips = [
      ...d.workouts.map((w) => w.workoutName || 'Treino'),
      ...d.runs.map((r) => `${r.type || 'Corrida'} ${r.distanceKm || 0}km`)
    ];

    const workoutDetails = d.workouts.map((w) => {
      const exHtml = (w.exercises || []).length
        ? w.exercises.map((ex) => {
            const setsTxt = (ex.sets || []).map((st, idx) => `S${idx + 1}: ${st.kg || 0}kg×${st.reps || 0}`).join(' · ');
            return `<li class="text-slate-300"><strong class="text-white">${ex.name}</strong>${setsTxt ? ` — ${setsTxt}` : ''}</li>`;
          }).join('')
        : `<li class="text-slate-400">${w.summary || (w.maxLoadKg ? `Carga máx: ${w.maxLoadKg} kg` : 'Resumo sincronizado da planilha')}</li>`;

      return `
        <div class="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold text-lime-300 text-xs">${w.workoutName || 'Treino'}</span>
            ${w.notes ? `<span class="text-[11px] text-slate-400 truncate">${w.notes}</span>` : ''}
          </div>
          <ul class="text-xs space-y-1 pl-3 list-disc">${exHtml}</ul>
        </div>
      `;
    }).join('');

    const runDetails = d.runs.map((r) => `
      <div class="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="font-bold text-sky-300">${r.type || 'Corrida'}</span>
          <span class="text-slate-300 ml-2">${r.distanceKm || 0} km · ${r.durationMin || 0} min</span>
        </div>
        <span class="text-slate-400">RPE ${r.rpe ?? '-'}</span>
      </div>
    `).join('');

    return `
      <div class="rounded-xl bg-slate-950/80 border border-slate-800 overflow-hidden">
        <button type="button" data-history-date="${d.date}" class="history-toggle w-full p-3 flex items-center justify-between gap-3 text-left hover:bg-slate-900/60 transition">
          <div>
            <p class="text-sm font-bold text-white">${formatDateBr(d.date)}</p>
            <p class="text-xs text-slate-400">${chips.join(' · ')}</p>
          </div>
          <span class="text-xs font-semibold text-sky-300 shrink-0">${open ? 'Fechar' : 'Ver'}</span>
        </button>
        ${open ? `<div class="px-3 pb-3 space-y-2 border-t border-slate-800/80 pt-2.5">${workoutDetails}${runDetails}</div>` : ''}
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('.history-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dt = btn.dataset.historyDate;
      expandedDate = expandedDate === dt ? null : dt;
      renderHistoryByDate();
    });
  });
}

function setActiveSubTab(target) {
  ['prs', 'fichas', 'historico'].forEach((s) => {
    const el = document.getElementById(`sub-${s}`);
    if (el) el.classList.toggle('hidden', s !== target);
  });
  document.querySelectorAll('.sub-btn').forEach((b) => {
    const active = b.dataset.sub === target;
    b.className = active
      ? 'sub-btn px-3.5 py-2 rounded-xl bg-sky-500/15 border border-sky-400 text-sky-300 text-xs font-bold whitespace-nowrap shrink-0'
      : 'sub-btn px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold whitespace-nowrap shrink-0';
  });
  if (target === 'fichas') renderVolumeSvg(state.workoutSessions);
  if (target === 'historico') renderHistoryByDate();
}

function renderAll() {
  const queue = loadSyncQueue();
  const totalKm = (state.runs || []).reduce((acc, r) => acc + (Number(r.distanceKm) || 0), 0);

  document.getElementById('kpi-sessions').textContent = (state.workoutSessions || []).length;
  document.getElementById('kpi-volume').textContent = computeVolume(state.workoutSessions).toLocaleString('pt-BR');
  document.getElementById('kpi-km').textContent = totalKm.toFixed(1);
  document.getElementById('kpi-queue').textContent = queue.length;

  const prs = computePRs(state.workoutSessions);
  const prsList = document.getElementById('prs-list');
  document.getElementById('prs-status').textContent = prs.length ? `${prs.length} registros` : 'Sem cargas detalhadas';
  prsList.innerHTML = prs.length
    ? prs.map((p) => `
        <div class="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
          <div>
            <p class="font-bold text-white text-sm">${p.name}</p>
            <p class="text-slate-400">${p.date}</p>
          </div>
          <span class="px-2.5 py-1 rounded-lg bg-lime-500/15 text-lime-300 font-extrabold text-sm whitespace-nowrap">${p.kg} kg</span>
        </div>
      `).join('')
    : '<p class="text-xs text-slate-400">Registre uma sessão de força no Treino para calcular PRs automáticos.</p>';

  const byWorkout = new Map();
  for (const s of state.workoutSessions || []) {
    const key = s.workoutName || 'Sessão';
    byWorkout.set(key, (byWorkout.get(key) || 0) + 1);
  }
  const fichasList = document.getElementById('fichas-list');
  fichasList.innerHTML = byWorkout.size
    ? [...byWorkout.entries()].map(([name, count]) => `
        <div class="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-sm">
          <span class="font-semibold text-white">${name}</span>
          <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300 whitespace-nowrap">${count} sessão(ões)</span>
        </div>
      `).join('')
    : '<p class="text-xs text-slate-400">Nenhuma sessão registrada ainda.</p>';

  renderVolumeSvg(state.workoutSessions);
  renderHistoryByDate();
}

function applyTheme() {
  const isDark = state.theme !== 'light';
  document.documentElement.classList.toggle('dark', isDark);
  document.body.className = isDark
    ? 'bg-slate-950 text-slate-100 h-[100dvh] overflow-hidden flex flex-col selection:bg-sky-500/30'
    : 'bg-slate-100 text-slate-900 h-[100dvh] overflow-hidden flex flex-col selection:bg-sky-500/20';
  document.getElementById('icon-sun')?.classList.toggle('hidden', !isDark);
  document.getElementById('icon-moon')?.classList.toggle('hidden', isDark);
}

function bindEvents() {
  document.querySelectorAll('.sub-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      setActiveSubTab(btn.dataset.sub);
    });
  });

  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    saveState(state);
    applyTheme();
  });

  document.getElementById('pull-btn')?.addEventListener('click', async () => {
    if (msgEl) msgEl.textContent = 'Consultando planilha...';
    const res = await pullSafe(state, (t) => { if (msgEl) msgEl.textContent = t; });
    state = loadState() || state;
    state.workoutSessions = Array.isArray(state.workoutSessions) ? state.workoutSessions : [];
    state.runs = Array.isArray(state.runs) ? state.runs : [];
    renderAll();
    if (msgEl) {
      msgEl.textContent = res?.ok
        ? `Sincronizado: ${state.workoutSessions.length} sessão(ões) · ${state.runs.length} corrida(s).`
        : (res?.error || 'Falha ao puxar do Sheets.');
    }
  });

  document.getElementById('flush-btn')?.addEventListener('click', async () => {
    await flushSafe(state, (t) => { if (msgEl) msgEl.textContent = t; });
    state = loadState() || state;
    state.workoutSessions = Array.isArray(state.workoutSessions) ? state.workoutSessions : [];
    state.runs = Array.isArray(state.runs) ? state.runs : [];
    renderAll();
  });
}

function init() {
  bindEvents();
  applyTheme();
  renderAll();

  if (navigator.onLine && state.syncConfig?.endpointUrl && state.syncConfig?.token) {
    pullSafe(state, (t) => { if (msgEl) msgEl.textContent = t; })
      .then((res) => {
        state = loadState() || state;
        state.workoutSessions = Array.isArray(state.workoutSessions) ? state.workoutSessions : [];
        state.runs = Array.isArray(state.runs) ? state.runs : [];
        renderAll();
        if (msgEl && res?.ok === false) {
          msgEl.textContent = res.error || 'Falha ao puxar do Sheets.';
        }
      })
      .catch((err) => {
        if (msgEl) msgEl.textContent = `Erro no pull: ${String(err)}`;
        renderAll();
      });
  }
  
}

init();
