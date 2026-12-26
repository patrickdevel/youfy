'use strict';
const API = '/api/music';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const YOUFY_APP_PACKAGE = 'com.patrick.youfy';
const YOUFY_APP_HOST = 'youfymusic.vercel.app';
const isInsideYoufyApp = () => Boolean(window.YoufyAndroid || window.AndroidMedia);
const isDevPreviewHost = () => /^(localhost|127\.0\.0\.1)$/i.test(location.hostname) || /\.run\.app$/i.test(location.hostname);
const isMobileBrowser = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')
  || (/Macintosh/i.test(navigator.userAgent || '') && (navigator.maxTouchPoints || 0) > 1);
function hasDevBrowserPreview() {
  if (!isDevPreviewHost()) return false;
  try {
    const sp = new URLSearchParams(location.search);
    if (sp.get('mobile') === '1') {
      sessionStorage.setItem('youfy.devPreview', '1');
      return true;
    }
    return sessionStorage.getItem('youfy.devPreview') === '1';
  } catch (_) { return false; }
}
const shouldRedirectToPc = !isInsideYoufyApp() && !isMobileBrowser() && !hasDevBrowserPreview();
window.__youfyAppBlocked = shouldRedirectToPc || (!isInsideYoufyApp() && !hasDevBrowserPreview());
if (window.__youfyAppBlocked) {
  document.documentElement.classList.add('app-only-locked');
}
if (shouldRedirectToPc) {
  location.replace('/pc.html' + (location.search || '') + (location.hash || ''));
}

/* ---------- Icons ---------- */
const P = {
  home:'<path d="M3.5 11 12 4l8.5 7v8a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6h-5v6H5A1.5 1.5 0 0 1 3.5 19z"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  library:'<path d="M5 4v16M10 4v16M14.5 5l5 14.5"/>',
  queue:'<path d="M4 6h16M4 11h16M4 16h8M16 14v6l5-3z"/>',
  play:'<path class="f" d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  pause:'<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3.4"/>',
  prev:'<path d="M6 5.5v13"/><path d="M18 6v12l-9-6z" fill="currentColor"/>',
  next:'<path d="M18 5.5v13"/><path d="M6 6v12l9-6z" fill="currentColor"/>',
  shuffle:'<path d="M4 6h3l10 12h3M4 18h3l3-3.6M14 9.6 17 6h3M18 3.5 20.5 6 18 8.5M18 15.500 20.500 18 18 20.500"/>',
  repeat:'<path d="m17 3 3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/>',
  heart:'<path d="M12 20s-8-4.8-8-10.500A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.500C20 15.200 12 20 12 20z"/>',
  more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.2"/>',
  moreV:'<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3.2"/>',
  down:'<path d="m6 9 6 6 6-6"/>', back:'<path d="M19 12H5m6-6-6 6 6 6"/>', chev:'<path d="m9 5 7 7-7 7"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>', plus:'<path d="M12 5v14M5 12h14"/>',
  clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  check:'<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  plusCircle:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  checkCircle:'<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="m8 12.2 2.8 2.8L16.5 9.2" stroke="#000" stroke-width="2.3"/>',
  share:'<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  verified:'<path d="M12 2l2.4 2 3.1-.3 1.1 2.9 2.7 1.6-.6 3.1 1.6 2.7-2.2 2.2.2 3.1-3 .7-1.9 2.5-2.9-1-2.9 1-1.9-2.5-3-.7.2-3.1L2 14l1.6-2.7-.6-3.1 2.7-1.6 1.1-2.9 3.1.3z" fill="currentColor" stroke="none"/><path d="m8.8 12.2 2.2 2.2 4.3-4.6" stroke="#000" stroke-width="2.1"/>',
  grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/>',
  list:'<path d="M4 7h2M9 7h11M4 12h2M9 12h11M4 17h2M9 17h11"/>',
  sort:'<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>',
  pin:'<path d="M16 3l5 5-1.4 1.4-1-.6-3.2 3.2 1 3.6-1.4 1.4-3.6-3.6L5.5 19.3l-.8-.8 5.9-5.9L7 9l1.4-1.4 3.6 1 3.2-3.2-.6-1z" fill="currentColor" stroke="none"/>',
  music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  expand:'<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  signal:'<path d="M5 20v-4M10 20V10M15 20V6M20 20V13"/>',
  eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff:'<path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-5.5 0-9.5-5-10-8a11.7 11.7 0 0 1 3.74-5.74M9.9 4.24A9.1 9.1 0 0 1 12 4c5.5 0 9.5 5 10 8a11.8 11.8 0 0 1-2.16 3.55M14.12 14.12a3 3 0 1 1-4.24-4.24M3 3l18 18"/>',
  speaker:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',
  lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  sliders:'<path d="M4 6h16M4 12h16M4 18h16M8 4v4M15 10v4M10 16v4"/>',
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4M12 8h.01"/>',
  timer:'<path d="M10 2h4M12 2v3.5M18 7.5l1.4-1.4"/><circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.8l2.5 1.5"/>',
  timerFill:'<path d="M9.5 2h5M12 2v3.5M18 7.5l1.4-1.4"/><circle cx="12" cy="13.5" r="8" fill="currentColor" stroke="none"/><path d="M12 9.6v4.1l2.6 1.5" stroke="#18181f" stroke-width="2.1"/>',
  shareNodes:'<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="m8.7 13.3 6.6 3.9M15.3 6.8l-6.6 3.9"/>',
  menu:'<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  userPlus:'<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>',
  playSpin:'<circle cx="12" cy="12" r="8.5" stroke-width="2.6" stroke-dasharray="38 18" stroke-linecap="round"/>',
  connect:'<rect x="2.5" y="4" width="12.5" height="9" rx="1.7"/><path d="M2 16h12"/><rect x="16" y="8.5" width="5.8" height="11" rx="1.4"/><path d="M18.4 17.2h1"/>',
  laptop:'<rect x="3" y="4.5" width="18" height="11.5" rx="2"/><path d="M2 19.5h20"/>',
  smartphone:'<rect x="6.5" y="2.5" width="11" height="19" rx="2.4"/><path d="M11 18.2h2"/>',
  speakerBadge:'<circle cx="12" cy="12" r="9.5"/><path d="M10.2 9 7.8 11H6v2h1.8l2.4 2z" fill="currentColor" stroke="none"/><path d="M13.3 9.6a3.4 3.4 0 0 1 0 4.8M15.4 7.8a6 6 0 0 1 0 8.4"/>',
  translate:'<path d="M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1"/><path d="M22 22l-5-10-5 10M14 18h6"/>',
  jam:'<circle cx="9" cy="8.5" r="3"/><path d="M3 19.5c0-3 2.7-4.8 6-4.8s6 1.8 6 4.8"/><circle cx="17" cy="9.5" r="2.2"/><path d="M16 14.8c2.8.3 5 1.8 5 4.7"/>',
  send:'<path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4z"/>',
  up:'<path d="m6 15 6-6 6 6"/>',
  logOut:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  grip:'<circle cx="9" cy="6" r="1.35" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.35" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.35" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.35" fill="currentColor" stroke="none"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(e => e.innerHTML = ic(e.dataset.icon));
document.querySelector('.back').innerHTML = ic('back');
$('spTopMore').innerHTML = ic('moreV');
$('libSearchBtn').innerHTML = ic('search');
$('newBtn').innerHTML = ic('plus'); $('qClear').innerHTML = ic('close'); $('qBack').innerHTML = ic('back'); $('qIc').innerHTML = ic('search');

/* ---------- Speicher ---------- */
const KEY = 'youfy.v1';
const PLAY_KEY = 'youfy.playback.v1';
const LISTEN_CACHE_KEY = 'youfy.listening.v1';
const LISTEN_PENDING_KEY = 'youfy.pendingListen.v1';
const DEF_SET = { dataSaver:false, autoplay:true, privateSession:false, lyricsCard:true, artistCard:true, coverQuality:'high', keepAlive:true, reduceMotion:false };
const DEF = { liked:[], follows:[], saved:[], own:[], history:[], recent:[], shuffle:false, repeat:'off', settings:{ ...DEF_SET } };
let db = { ...DEF, settings:{ ...DEF_SET } };
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
  for (const k in DEF) {
    if (k === 'settings' && raw.settings && typeof raw.settings === 'object') {
      for (const sk in DEF_SET) if (typeof raw.settings[sk] === typeof DEF_SET[sk]) db.settings[sk] = raw.settings[sk];
    } else if (raw[k] !== undefined && Array.isArray(raw[k]) === Array.isArray(DEF[k]) && typeof raw[k] === typeof DEF[k]) db[k] = raw[k];
  }
} catch (_) {}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) { toast('Speichern nicht möglich – Speicher voll?'); }
  window.YoufyFB?.scheduleSync?.();
}
function applyRuntimeSettings() { document.body.classList.toggle('reduce-motion', !!db.settings.reduceMotion); }
applyRuntimeSettings();

/* ---------- Hörzeit (Gesamt & Quartale) ---------- */
const getCurQuarterIdx = (d = new Date()) => Math.min(3, Math.max(0, Math.floor(d.getMonth() / 3)));
function sanitizeListenStats(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const fallbackYear = new Date().getFullYear();
  const year = Math.max(2024, Math.min(2100, Math.round(Number(raw.year || fallbackYear))));
  return {
    totalSeconds: Math.max(0, Math.round(Number(raw.totalSeconds || 0))),
    year,
    q1Seconds: Math.max(0, Math.round(Number(raw.q1Seconds || 0))),
    q2Seconds: Math.max(0, Math.round(Number(raw.q2Seconds || 0))),
    q3Seconds: Math.max(0, Math.round(Number(raw.q3Seconds || 0))),
    q4Seconds: Math.max(0, Math.round(Number(raw.q4Seconds || 0)))
  };
}
function sanitizePendingListen(raw) {
  const nowYear = new Date().getFullYear();
  const year = Math.max(2024, Math.min(2100, Math.round(Number(raw?.year || nowYear))));
  const qRaw = Array.isArray(raw?.q) ? raw.q : [0, 0, 0, 0];
  const q = [0, 1, 2, 3].map(i => Math.max(0, Math.round(Number(qRaw[i] || 0))));
  const qSum = q[0] + q[1] + q[2] + q[3];
  const total = Math.max(qSum, Math.max(0, Math.round(Number(raw?.total || 0))));
  return { total, year, q };
}
let remoteListenStats = (() => {
  try { return sanitizeListenStats(JSON.parse(localStorage.getItem(LISTEN_CACHE_KEY) || 'null')); } catch (_) { return null; }
})();
let pendingListen = (() => {
  try { return sanitizePendingListen(JSON.parse(localStorage.getItem(LISTEN_PENDING_KEY) || 'null')); } catch (_) { return { total: 0, year: new Date().getFullYear(), q: [0, 0, 0, 0] }; }
})();
let listenCarrySec = 0;
let lastListenTickMs = 0;
let lastListenFlushAt = 0;
let listenFlushBusy = false;
function saveRemoteListen(st) {
  remoteListenStats = sanitizeListenStats(st);
  try {
    if (remoteListenStats) localStorage.setItem(LISTEN_CACHE_KEY, JSON.stringify(remoteListenStats));
    else localStorage.removeItem(LISTEN_CACHE_KEY);
  } catch (_) {}
}
function savePendingListen() {
  try {
    if (pendingListen.total > 0) localStorage.setItem(LISTEN_PENDING_KEY, JSON.stringify(pendingListen));
    else localStorage.removeItem(LISTEN_PENDING_KEY);
  } catch (_) {}
}
function getCombinedListeningStats() {
  const nowYear = new Date().getFullYear();
  const base = remoteListenStats ? { ...remoteListenStats } : {
    totalSeconds: 0, year: nowYear, q1Seconds: 0, q2Seconds: 0, q3Seconds: 0, q4Seconds: 0
  };
  let total = base.totalSeconds;
  let q = base.year === nowYear
    ? [base.q1Seconds, base.q2Seconds, base.q3Seconds, base.q4Seconds]
    : [0, 0, 0, 0];
  if (pendingListen.total > 0) {
    total += pendingListen.total;
    if (pendingListen.year === nowYear) {
      q = q.map((v, i) => v + (pendingListen.q[i] || 0));
    }
  }
  return {
    totalSeconds: total,
    year: nowYear,
    q1Seconds: q[0],
    q2Seconds: q[1],
    q3Seconds: q[2],
    q4Seconds: q[3]
  };
}
function fmtListenDuration(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  if (s === 0) return '0 Min.';
  if (s < 60) return `${s} Sek.`;
  const totalMins = Math.floor(s / 60);
  if (totalMins < 60) return `${totalMins} Min.`;
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hours} Std. ${mins} Min.` : `${hours} Std.`;
}
function renderListeningStatsCardInner() {
  const st = getCombinedListeningStats();
  const curQ = getCurQuarterIdx();
  const qs = [st.q1Seconds, st.q2Seconds, st.q3Seconds, st.q4Seconds];
  return `<div class="spListenHead">
      <b>Bisher gehört</b>
      <span>${esc(fmtListenDuration(st.totalSeconds))}</span>
    </div>
    <div class="spListenQTitle">Quartale ${esc(String(st.year))}</div>
    <div class="spListenQGrid">${qs.map((sec, idx) => `<div class="spListenQ${idx === curQ ? ' cur' : ''}"><span>Q${idx + 1}</span><b>${esc(fmtListenDuration(sec))}</b></div>`).join('')}</div>`;
}
function renderListeningStatsCard() {
  return `<div class="spListenCard" id="listenStatsCard">${renderListeningStatsCardInner()}</div>`;
}
function paintListeningStatsCard() {
  const card = $('listenStatsCard');
  if (card && $('sheet')?.classList.contains('on')) {
    card.innerHTML = renderListeningStatsCardInner();
  }
}
function isLocallyPlayingAudio() {
  if (typeof isConnectRemoteActive === 'function' && isConnectRemoteActive()) return false;
  const t = typeof cur === 'function' ? cur() : null;
  if (!t || loadedId !== t.id || !wantPlay || userPaused || trackLoading) return false;
  if (activeEngine === 'local') {
    return Boolean(localAudioEl && !localAudioEl.paused && !localAudioEl.ended && localAudioEl.readyState >= 2);
  }
  if (activeEngine === 'yt') {
    return Boolean(typeof YT !== 'undefined' && yt?.getPlayerState?.() === YT.PlayerState.PLAYING);
  }
  return false;
}
async function flushListeningTime(force = false) {
  if (listenFlushBusy) return false;
  if (pendingListen.total <= 0) return true;
  if (!force && pendingListen.total < 20 && Date.now() - lastListenFlushAt < 25000) return false;
  const recorder = window.YoufyFB?.recordListeningTime;
  if (typeof recorder !== 'function') return false;
  const snap = {
    total: pendingListen.total,
    year: pendingListen.year,
    q: pendingListen.q.slice()
  };
  listenFlushBusy = true;
  try {
    const ok = await recorder(snap);
    if (ok) {
      lastListenFlushAt = Date.now();
      pendingListen.total = Math.max(0, pendingListen.total - snap.total);
      if (pendingListen.year === snap.year) {
        for (let i = 0; i < 4; i++) {
          pendingListen.q[i] = Math.max(0, pendingListen.q[i] - (snap.q[i] || 0));
        }
      }
      const qSum = pendingListen.q[0] + pendingListen.q[1] + pendingListen.q[2] + pendingListen.q[3];
      if (pendingListen.total < qSum) pendingListen.total = qSum;
      savePendingListen();
      paintListeningStatsCard();
      return true;
    }
    return false;
  } finally {
    listenFlushBusy = false;
  }
}
function tickListeningTime() {
  const now = Date.now();
  if (!isLocallyPlayingAudio()) {
    lastListenTickMs = 0;
    return;
  }
  if (!lastListenTickMs) {
    lastListenTickMs = now;
    return;
  }
  const deltaMs = now - lastListenTickMs;
  lastListenTickMs = now;
  if (deltaMs <= 0) return;
  listenCarrySec += Math.min(3, deltaMs / 1000);
  const wholeSec = Math.floor(listenCarrySec);
  if (wholeSec < 1) return;
  listenCarrySec -= wholeSec;

  const nowYear = new Date().getFullYear();
  const qIdx = getCurQuarterIdx();
  if (pendingListen.year !== nowYear) {
    pendingListen.year = nowYear;
    pendingListen.q = [0, 0, 0, 0];
  }
  pendingListen.total += wholeSec;
  pendingListen.q[qIdx] += wholeSec;
  savePendingListen();
  paintListeningStatsCard();

  if (pendingListen.total >= 20 || (now - lastListenFlushAt >= 25000 && pendingListen.total >= 5)) {
    flushListeningTime(false);
  }
}

/* Alles, was gerendert wird, landet hier und ist per ID wiederfindbar */
const items = new Map();
const reg = o => { items.set(o.id, o); return o.id; };
const lists = {};   // Name -> Songliste (für „ab hier abspielen“)

/* ---------- API ---------- */
const mem = new Map();
async function api(params) {
  const url = API + '?' + new URLSearchParams(params);
  const hit = mem.get(url);
  if (hit && Date.now() - hit.t < 36e5) return hit.d;
  const t0 = performance.now();
  let r;
  try { r = await fetch(url); } catch (_) {
    window.YoufyNet?.reportNetworkError?.();
    throw new Error('Keine Verbindung.');
  }
  window.YoufyNet?.reportApiTiming?.(performance.now() - t0);
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw new Error(d?.error || 'Server nicht erreichbar.');
  mem.set(url, { t: Date.now(), d });
  return d;
}

/* ---------- Bausteine ---------- */
const BLANK_COVER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";
const img = (src, extra = '') => `<img ${extra} src="${esc(src || BLANK_COVER)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
window.addEventListener('error', e => {
  const el = e.target;
  if (!el || el.tagName !== 'IMG' || el.onerror || el.dataset.covFallback) return;
  const s = el.getAttribute('src') || '';
  if (!s || s === 'icon.svg' || s.startsWith('data:')) return;
  el.dataset.covFallback = '1';
  el.src = BLANK_COVER;
}, true);
function trackRow(t, listName, i, opts = {}) {
  reg(t);
  const liked = db.liked.some(x => x.id === t.id);
  const drag = Boolean(opts.drag);
  return `<div class="row slim${drag ? ' qRow' : ''}${uiCur()?.id === t.id ? ' playing' : ''}" role="button" tabindex="0" data-act="playList" data-list="${listName}" data-i="${i}"${drag ? ` data-q-idx="${i}"` : ''} data-tid="${esc(t.id)}">
    ${img(t.cover)}<div class="meta"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div>
    <button class="iconBtn${liked ? ' liked' : ''}" data-act="like" data-id="${esc(t.id)}" aria-label="Gefällt mir">${ic('heart')}</button>
    <button class="iconBtn" data-act="more" data-id="${esc(t.id)}" data-list="${listName}" data-i="${i}" aria-label="Mehr">${ic('more')}</button>
    ${drag ? `<button type="button" class="qDragHandle" data-q-drag="1" aria-label="Reihenfolge verschieben">${ic('grip')}</button>` : ''}</div>`;
}
const trackList = (arr, name) => { lists[name] = arr; return arr.map((t, i) => trackRow(t, name, i)).join(''); };
const listRow = p => `<button class="row" data-act="playlist" data-id="${esc(reg(p))}">${img(p.cover)}<div class="meta"><b>${esc(p.title)}</b><span>${esc(p.subtitle || 'Playlist')}</span></div>${ic('chev')}</button>`;
const tile = p => `<button class="spTile" data-act="playlist" data-id="${esc(reg(p))}">${img(p.cover)}<b>${esc(p.title)}</b><span>${esc(p.subtitle || '')}</span></button>`;
const circle = a => `<button class="circle" data-act="artist" data-id="${esc(reg(a))}">${img(a.cover)}<b>${esc(a.name)}</b></button>`;
const section = (title, body, right = '') => `<div class="secHead"><h2>${esc(title)}</h2>${right}</div>${body}`;
const skel = n => '<div class="skel"></div>'.repeat(n);
const tileSkel = n => `<div class="scroller">${'<div class="spTile"><div class="spQuickSkel" style="height:144px;border-radius:6px"></div></div>'.repeat(n)}</div>`;
const errBox = (e, act) => `<p class="hint">${esc(e.message)}</p>${act ? `<button class="btn" data-act="${act}">Erneut versuchen</button>` : ''}`;

/* ---------- Start ---------- */
const GENRES = [
  { n:'Workout',   q:'workout',          a:'Eminem|NF|Daft Punk|Skillet', c:'#e8590c', k:['workout','gym','fitness','training','motivation','pump','running'] },
  { n:'Phonk',     q:'phonk',            a:'Kordhell|INTERWORLD|Ghostface Playa|DVRST', c:'#7048e8', k:['phonk','drift','mc orsen','shadowraze','lxst cxntury'] },
  { n:'Hip Hop',   q:'hip hop hits',     a:'Kendrick Lamar|Drake|Travis Scott|50 Cent', c:'#c2255c', k:['hip hop','rap','kanye','metro boomin','future','21 savage','playboi','carti','j cole','snoop','nas'] },
  { n:'EDM',       q:'edm',              a:'Tiësto|David Guetta|Martin Garrix|Avicii', c:'#1c7ed6', k:['edm','dance','house','electronic','calvin harris','alan walker','skrillex','fred again','kygo','zedd'] },
  { n:'Pop',       q:'pop hits',         a:'The Weeknd|Taylor Swift|Dua Lipa|Billie Eilish', c:'#d6336c', k:['pop','olivia rodrigo','ariana grande','harry styles','ed sheeran','bruno mars','sabrina carpenter','tate mcrae','lady gaga'] },
  { n:'Deutschrap',q:'deutschrap',       a:'Apache 207|Luciano|Ufo361|Bonez MC', c:'#2b8a3e', k:['deutschrap','german rap','raf camora','gzuz','pashanim','reezy','ski aggu','makko','ayliva','nina chuba','capital','kollegah','kontra k','shirin','bausa','cro'] },
  { n:'Rock',      q:'rock klassiker',   a:'Linkin Park|AC/DC|Queen|Imagine Dragons', c:'#c92a2a', k:['rock','metal','punk','nirvana','metallica','green day','red hot chili','foo fighters','rammstein','system of a down','arctic monkeys','slipknot'] },
  { n:'Chill',     q:'chill lofi',       a:'Lofi Girl|Joji|Cigarettes After Sex|ODESZA', c:'#0c8599', k:['chill','lofi','lo-fi','ambient','study','sleep','frank ocean','lana del rey','mac miller','daniel caesar'] },
  { n:'Techno',    q:'techno',           a:'Charlotte de Witte|Amelie Lens|Boris Brejcha|Paul Kalkbrenner', c:'#5f3dc4', k:['techno','rave','club','trance','i hate models','999999999','klangkuenstler','marlon hoffstadt'] },
  { n:'Hardtekk & Hardstyle', q:'hardtekk hardstyle', a:'Headhunterz|Sub Zero Project|Sefa|Brennan Heart', c:'#a61e4d', k:['hardtekk','hardstyle','uptempo','tekk','komacasper','angernoizer','da tweekaz','ran-d','hardcore','frenchcore'] }
];
const GENRE_HITS_KEY = 'youfy.genreHits';
let genre = 'Alle', homeObs = null, homeRenderSeq = 0, homeMixLabel = 'Für dich gemixt', lastHomeTasteSig = '';

function getGenreHits() {
  try { return JSON.parse(localStorage.getItem(GENRE_HITS_KEY) || '{}') || {}; } catch (_) { return {}; }
}
function bumpGenreHit(name) {
  if (!name || name === 'Alle') return;
  try {
    const hits = getGenreHits();
    hits[name] = (Number(hits[name]) || 0) + 1;
    localStorage.setItem(GENRE_HITS_KEY, JSON.stringify(hits));
  } catch (_) {}
}
function buildTasteProfile() {
  const artistMap = new Map();
  const addArtist = (raw, weight, artistId = '') => {
    for (const name of splitArtists(raw)) {
      const k = name.toLowerCase();
      if (!k || k === 'unbekannter künstler') continue;
      const curA = artistMap.get(k) || { name, score: 0, id: '' };
      curA.score += weight;
      if (artistId && !curA.id) curA.id = artistId;
      artistMap.set(k, curA);
    }
  };
  (db.follows || []).forEach((a, i) => addArtist(a?.name, Math.max(4.5, 7 - i * 0.2), a?.id || ''));
  (db.recent || []).slice(0, 20).forEach((t, i) => addArtist(t?.artist, Math.max(1.4, 4.6 - i * 0.16)));
  (db.liked || []).slice(0, 40).forEach((t, i) => addArtist(t?.artist, Math.max(1.5, 3 - i * 0.04)));
  const ownTracks = (db.own || []).flatMap(p => Array.isArray(p?.tracks) ? p.tracks : []);
  ownTracks.slice(0, 50).forEach(t => addArtist(t?.artist, 1.4));

  const topArtists = [...artistMap.values()].sort((a, b) => b.score - a.score);
  const seedTrack = db.recent?.[0] || db.liked?.[0] || ownTracks[0] || null;
  const seedArtist = topArtists[0] || null;
  const secondArtist = topArtists[1] || null;

  const hits = getGenreHits();
  const textSignals = [
    ...(db.recent || []).slice(0, 20).map(t => ({ text: `${t?.title || ''} ${t?.artist || ''}`.toLowerCase(), w: 1.8 })),
    ...(db.liked || []).slice(0, 30).map(t => ({ text: `${t?.title || ''} ${t?.artist || ''}`.toLowerCase(), w: 1.5 })),
    ...(db.saved || []).map(p => ({ text: `${p?.title || ''} ${p?.subtitle || ''}`.toLowerCase(), w: 2.2 })),
    ...(db.own || []).map(p => ({ text: `${p?.name || ''}`.toLowerCase(), w: 1.8 })),
    ...(db.history || []).slice(0, 15).map(h => ({ text: String(h || '').toLowerCase(), w: 2.1 }))
  ];

  const scoredGenres = GENRES.map((g, idx) => {
    let sc = Math.min(Number(hits[g.n]) || 0, 12) * 1.6;
    const tokens = new Set([
      g.n.toLowerCase(),
      ...g.q.toLowerCase().split(/\s+/).filter(w => w.length > 2),
      ...g.a.split('|').map(x => x.trim().toLowerCase()),
      ...(g.k || [])
    ]);
    for (const a of topArtists) {
      const al = a.name.toLowerCase();
      for (const tok of tokens) {
        if (tok && (al.includes(tok) || tok.includes(al))) { sc += a.score * 1.9; break; }
      }
    }
    for (const sig of textSignals) {
      for (const tok of tokens) {
        if (tok.length > 2 && sig.text.includes(tok)) { sc += sig.w; break; }
      }
    }
    return { g, sc, idx };
  });
  scoredGenres.sort((a, b) => (b.sc - a.sc) || (a.idx - b.idx));
  const rankedGenres = scoredGenres.map(x => x.g);
  const topGenre = scoredGenres[0]?.sc > 0 ? scoredGenres[0].g : null;
  const hasPersonalization = topArtists.length > 0 || Boolean(seedTrack) || db.saved.length > 0 || db.history.length > 0 || Boolean(topGenre);
  return { topArtists, seedTrack, seedArtist, secondArtist, rankedGenres, topGenre, hasPersonalization };
}
function getTasteSignature() {
  const t = buildTasteProfile();
  return [
    t.topArtists.slice(0, 3).map(a => a.name).join(','),
    t.topGenre?.n || '',
    t.seedTrack?.id || '',
    db.follows.length,
    db.liked.length,
    db.saved.length
  ].join('|');
}
function buildHomeArtistNames(taste, forGenre = null) {
  const out = [], seen = new Set();
  const pushName = (name) => {
    const clean = String(name || '').trim();
    const k = clean.toLowerCase();
    if (!clean || seen.has(k)) return;
    seen.add(k);
    out.push(clean);
  };
  if (forGenre) {
    const gTokens = [...forGenre.a.split('|').map(x => x.trim().toLowerCase()), ...(forGenre.k || [])];
    for (const a of (taste?.topArtists || [])) {
      if (out.length >= 2) break;
      const al = a.name.toLowerCase();
      if (gTokens.some(tok => tok && (al.includes(tok) || tok.includes(al)))) pushName(a.name);
    }
    for (const n of forGenre.a.split('|')) pushName(n);
    return out.slice(0, 8).join('|');
  }
  if (taste?.hasPersonalization) {
    for (const a of taste.topArtists.slice(0, 4)) pushName(a.name);
    if (taste.topGenre) for (const n of taste.topGenre.a.split('|')) if (out.length < 7) pushName(n);
    for (const g of taste.rankedGenres.slice(0, 3)) for (const n of g.a.split('|')) if (out.length < 8) pushName(n);
  }
  for (const n of ['Eminem', 'Daft Punk', 'The Weeknd', 'Linkin Park', 'NF', 'Tiësto', 'Apache 207', 'Billie Eilish']) {
    if (out.length < 8) pushName(n);
  }
  return out.slice(0, 8).join('|');
}

function buildQuickItems(extra = []) {
  const seen = new Set(), out = [];
  if (genre === 'Alle') {
    out.push(`<button class="spQuick" data-act="openLiked"><span class="spQuickHeart">${ic('heart')}</span><span>Lieblingssongs</span></button>`);
    for (const p of db.own) {
      if (out.length >= 8 || seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(`<button class="spQuick" data-act="own" data-id="${esc(p.id)}">${img(p.tracks[0]?.cover)}<span>${esc(p.name)}</span></button>`);
    }
    for (const p of db.saved) {
      if (out.length >= 8 || seen.has(p.id)) continue;
      seen.add(p.id); reg(p);
      out.push(`<button class="spQuick" data-act="playlist" data-id="${esc(p.id)}">${img(p.cover)}<span>${esc(p.title)}</span></button>`);
    }
    for (const a of db.follows) {
      if (out.length >= 8 || seen.has(a.id)) continue;
      seen.add(a.id); reg(a);
      out.push(`<button class="spQuick" data-act="artist" data-id="${esc(a.id)}">${img(a.cover)}<span>${esc(a.name)}</span></button>`);
    }
    if (db.recent.length && lists.recent) {
      db.recent.forEach((t, i) => {
        if (out.length >= 8 || seen.has(t.id)) return;
        seen.add(t.id); reg(t);
        out.push(`<button class="spQuick" data-act="playList" data-list="recent" data-i="${i}">${img(t.cover)}<span>${esc(t.title)}</span></button>`);
      });
    }
  }
  for (const x of extra) {
    if (out.length >= 8 || !x?.id || seen.has(x.id)) continue;
    seen.add(x.id); reg(x);
    if (x.title) out.push(`<button class="spQuick" data-act="playlist" data-id="${esc(x.id)}">${img(x.cover)}<span>${esc(x.title)}</span></button>`);
    else if (x.name) out.push(`<button class="spQuick" data-act="artist" data-id="${esc(x.id)}">${img(x.cover)}<span>${esc(x.name)}</span></button>`);
  }
  while (out.length < 8 && !extra.length) out.push('<div class="spQuickSkel"></div>');
  return out.join('');
}

function pickDifferent(arr, excludeVal, getKey) {
  if (!arr?.length) return null;
  const filtered = excludeVal ? arr.filter(x => getKey(x) !== excludeVal) : arr;
  const pool = filtered.length ? filtered : arr;
  return pool[Math.floor(Math.random() * pool.length)];
}

function renderSpotlight(p, spotLabel = '') {
  const box = $('homeSpot');
  if (!box || !p) return;
  reg(p);
  try { localStorage.setItem('youfy_last_spot_id', p.id); } catch (_) {}
  const sub = p.subtitle || `${spotLabel && genre === 'Alle' ? `${spotLabel} · ` : genre !== 'Alle' ? `${genre} · ` : ''}Für dich empfohlen`;
  const saved = db.saved.some(x => x.id === p.id);
  box.innerHTML = `<div class="spSpot">
    <div class="spSpotTop" role="button" tabindex="0" data-act="playlist" data-id="${esc(p.id)}">
      ${img(p.cover)}
      <div class="meta"><b>${esc(p.title)}</b><span>${esc(sub)}</span></div>
      <button class="spMoreBtn" data-act="spotMenu" data-id="${esc(p.id)}" aria-label="Mehr">${ic('moreV')}</button>
    </div>
    <p class="spSpotDesc">${spotLabel && genre === 'Alle' ? `${esc(spotLabel)} – ` : ''}Ausgewählte Tracks aus ${esc(p.title)} – direkt starten oder in deiner Mediathek speichern.</p>
    <div class="spSpotFoot">
      <button class="spSpotPill" data-act="enqueuePlNow" data-id="${esc(p.id)}">${ic('queue')}Zur Queue</button>
      <div class="spSpotR">
        <button class="spIconBtn${saved ? ' saved' : ''}" data-act="savePl" data-id="${esc(p.id)}" aria-label="Speichern">${ic(saved ? 'checkCircle' : 'plusCircle')}</button>
        <button class="spSpotPlay" data-act="playPlNow" data-id="${esc(p.id)}" aria-label="Abspielen">${ic('play')}</button>
      </div>
    </div>
  </div>`;
}

let lastHomeExtra = [];
function paintHomeRecent(preserveScroll = false) {
  const slot = $('homeRecentSlot'), vHome = $('v-home');
  if (!slot) return;
  const prevTop = vHome ? vHome.scrollTop : 0;
  const prevH = slot.offsetHeight;
  if (genre === 'Alle' && db.recent.length) {
    lists.recent = db.recent;
    slot.innerHTML = section('Zuletzt gehört', `<div class="scroller">${db.recent.slice(0, 12).map((t, i) => `<button class="spTile" data-act="playList" data-list="recent" data-i="${i}">${img(t.cover)}<b>${esc(t.title)}</b><span>${esc(t.artist)}</span></button>`).join('')}</div>`);
  } else {
    slot.innerHTML = '';
  }
  if (preserveScroll && vHome && prevTop > 0) {
    const diff = slot.offsetHeight - prevH;
    if (diff !== 0) vHome.scrollTop = Math.max(0, prevTop + diff);
  }
  const qBox = $('homeQuick');
  if (qBox) qBox.innerHTML = buildQuickItems(lastHomeExtra);
}

let homeOfflineLoadedWhenOnline = true;
function renderHome() {
  const seq = ++homeRenderSeq;
  const expectedGenre = genre;
  const taste = buildTasteProfile();
  lastHomeTasteSig = getTasteSignature();
  const orderedGenres = taste.rankedGenres;
  const chipsEl = $('chips');
  if (chipsEl) chipsEl.innerHTML = ['Alle', ...orderedGenres.map(g => g.n)].map(n => `<button class="chip${n === genre ? ' on' : ''}" data-act="genre" data-name="${esc(n)}">${esc(n)}</button>`).join('');
  homeObs?.disconnect();
  lastHomeExtra = [];
  const shown = genre === 'Alle' ? orderedGenres : orderedGenres.filter(g => g.n === genre);
  if (db.recent.length) lists.recent = db.recent;
  homeOfflineLoadedWhenOnline = !window.YoufyNet?.isOffline?.();

  let html = `<div class="spQuickGrid" id="homeQuick">${buildQuickItems()}</div><div id="homeSpot"></div><div id="homeRecentSlot"></div>`;
  if (genre === 'Alle' && taste.hasPersonalization) {
    html += `<div id="homeForYouSlot">${section('Für dich empfohlen', tileSkel(3))}</div>`;
    if (taste.seedTrack) html += `<div id="homeMixSlot">${section(`Mix zu „${taste.seedTrack.title}“`, tileSkel(3))}</div>`;
    if (taste.seedArtist) html += `<div id="homeMoreArtistSlot"></div>`;
  }
  html += section(genre === 'Alle' && taste.hasPersonalization ? 'Künstler für dich' : 'Beliebte Künstler', `<div class="scroller" id="homeArtists">${'<div class="circle"><div class="skel" style="height:112px;border-radius:50%"></div></div>'.repeat(4)}</div>`);
  html += shown.map(g => section(genre === 'Alle' ? g.n : `${g.n} Playlists`, `<div data-genre="${esc(g.n)}">${tileSkel(3)}</div>`,
    genre === 'Alle' ? `<button class="link" style="color:#a7a7b0" data-act="openGenre" data-name="${esc(g.n)}">Alle anzeigen</button>` : '')).join('');
  $('homeBody').innerHTML = html;
  paintHomeRecent(false);

  let spotTarget = shown[0];
  if (genre === 'Alle') {
    if (taste.hasPersonalization) {
      const topPool = taste.rankedGenres.slice(0, 3);
      let lastG = '';
      try { lastG = localStorage.getItem('youfy_last_spot_g') || ''; } catch (_) {}
      spotTarget = pickDifferent(topPool, lastG, x => x.n) || shown[0];
      try { localStorage.setItem('youfy_last_spot_g', spotTarget.n); } catch (_) {}
    } else {
      let lastG = '';
      try { lastG = localStorage.getItem('youfy_last_spot_g') || ''; } catch (_) {}
      spotTarget = pickDifferent([...GENRES, ...SEARCH_CATS], lastG, x => x.n) || shown[0];
      try { localStorage.setItem('youfy_last_spot_g', spotTarget.n); } catch (_) {}
    }
  }
  homeArtists(spotTarget, taste, seq, expectedGenre);
  if (genre === 'Alle' && taste.hasPersonalization && taste.seedTrack) {
    loadPersonalizedMix(taste, seq, expectedGenre);
  }
  homeObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { homeObs.unobserve(e.target); loadGenre(e.target, seq, expectedGenre); } }), { root: $('v-home'), rootMargin: '300px' });
  $('homeBody').querySelectorAll('[data-genre]').forEach(el => homeObs.observe(el));
}

async function loadPersonalizedMix(taste, seq, expectedGenre) {
  const slot = $('homeMixSlot');
  if (!slot || !taste.seedTrack?.id) return;
  try {
    const d = await api({ mode:'radio', id: taste.seedTrack.id });
    if (seq !== homeRenderSeq || genre !== expectedGenre || !slot.isConnected) return;
    const mix = (d.tracks || []).filter(t => t.id !== taste.seedTrack.id).slice(0, 12);
    if (!mix.length) { slot.innerHTML = ''; return; }
    lists.homeMix = mix;
    homeMixLabel = `Mix zu „${taste.seedTrack.title}“`;
    slot.innerHTML = section(
      homeMixLabel,
      `<div class="scroller">${mix.map((t, i) => `<button class="spTile" data-act="playList" data-list="homeMix" data-i="${i}">${img(t.cover)}<b>${esc(t.title)}</b><span>${esc(t.artist)}</span></button>`).join('')}</div>`,
      `<button class="link" style="color:#1ed760" data-act="playAll" data-list="homeMix">Abspielen</button>`
    );
  } catch (_) {
    if (seq === homeRenderSeq && slot.isConnected) slot.innerHTML = '';
  }
}

async function homeArtists(g, taste, seq, expectedGenre) {
  const box = $('homeArtists');
  const isPersonal = expectedGenre === 'Alle' && taste?.hasPersonalization;
  const names = buildHomeArtistNames(taste, expectedGenre === 'Alle' ? null : g);
  const mainQ = isPersonal
    ? (taste.seedArtist ? `${taste.seedArtist.name} mix` : (taste.topGenre?.q || g.q))
    : g.q;
  const subQ = isPersonal
    ? (taste.secondArtist ? `${taste.secondArtist.name} playlist` : (taste.topGenre && taste.topGenre.q !== mainQ ? taste.topGenre.q : ''))
    : '';
  try {
    const [d, dSub] = await Promise.all([
      api({ mode:'home', q: mainQ, artists: names }),
      subQ ? api({ mode:'home', q: subQ }).catch(() => null) : Promise.resolve(null)
    ]);
    if (seq !== homeRenderSeq || genre !== expectedGenre || !box.isConnected) return;

    let artists = d.artists || [];
    const mergeUnique = (arr, keyFn) => {
      const out = [], seen = new Set();
      for (const item of arr) {
        if (!item?.id) continue;
        const k = keyFn(item);
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(item);
      }
      return out;
    };

    const allPl = mergeUnique([...(d.playlists || []), ...(dSub?.playlists || [])], x => x.id);
    const savedIds = new Set(db.saved.map(p => p.id));
    const freshPl = allPl.filter(p => !savedIds.has(p.id));
    const spotPool = freshPl.length ? freshPl : allPl;

    let spotId = '';
    if (spotPool.length && !$('homeSpot')?.firstChild) {
      let lastId = '';
      try { lastId = localStorage.getItem('youfy_last_spot_id') || ''; } catch (_) {}
      const spot = pickDifferent(spotPool, lastId, p => p.id);
      if (spot) {
        spotId = spot.id;
        const spotCtx = isPersonal
          ? (taste.seedArtist ? `Basierend auf ${taste.seedArtist.name}` : `Für dich · ${taste.topGenre?.n || g.n}`)
          : g.n;
        renderSpotlight(spot, spotCtx);
      }
    }

    const forYouSlot = $('homeForYouSlot');
    const forYouList = spotPool.filter(p => p.id !== spotId).slice(0, 10);
    if (forYouSlot && isPersonal) {
      forYouSlot.innerHTML = forYouList.length
        ? section('Für dich empfohlen', `<div class="scroller">${forYouList.map(tile).join('')}</div>`)
        : '';
    }

    box.innerHTML = artists.map(circle).join('') || '<p class="hint">Keine Künstler gefunden.</p>';
    lastHomeExtra = [...forYouList, ...artists];
    const qBox = $('homeQuick');
    if (qBox) qBox.innerHTML = buildQuickItems(lastHomeExtra);

    if (isPersonal && taste.seedArtist) {
      const seedName = taste.seedArtist.name.toLowerCase();
      const matchedArtist = taste.seedArtist.id
        ? { id: taste.seedArtist.id }
        : pickMatchingArtist(artists, taste.seedArtist.name);
      if (matchedArtist?.id) {
        api({ mode:'artist', id: matchedArtist.id }).then(ad => {
          if (seq !== homeRenderSeq || genre !== expectedGenre) return;
          if (ad?.related?.length && box.isConnected) {
            const blended = mergeUnique([...artists.slice(0, 4), ...ad.related, ...artists.slice(4)], x => x.id).slice(0, 10);
            box.innerHTML = blended.map(circle).join('');
            lastHomeExtra = [...forYouList, ...blended];
            if ($('homeQuick')) $('homeQuick').innerHTML = buildQuickItems(lastHomeExtra);
          }
          const moreSlot = $('homeMoreArtistSlot');
          if (moreSlot) {
            const shownIds = new Set([spotId, ...forYouList.map(x => x.id)]);
            const moreCards = mergeUnique([...(ad?.albums || []), ...(d.playlists || [])], x => x.id)
              .filter(x => !shownIds.has(x.id))
              .slice(0, 8);
            moreSlot.innerHTML = moreCards.length >= 2
              ? section(`Mehr wie ${taste.seedArtist.name}`, `<div class="scroller">${moreCards.map(tile).join('')}</div>`,
                  `<button class="link" style="color:#a7a7b0" data-act="artist" data-id="${esc(matchedArtist.id)}">Zum Künstler</button>`)
              : '';
          }
        }).catch(() => {});
      }
    }
  } catch (e) {
    if (seq !== homeRenderSeq) return;
    if (box.isConnected) box.innerHTML = `<p class="hint">${esc(e.message)}</p>`;
    if ($('homeForYouSlot') && isPersonal) $('homeForYouSlot').innerHTML = '';
  }
}
async function loadGenre(el, seq = homeRenderSeq, expectedGenre = genre) {
  const g = GENRES.find(x => x.n === el.dataset.genre);
  try {
    const d = await api({ mode:'home', q:g.q });
    if (seq !== homeRenderSeq || genre !== expectedGenre || !el.isConnected) return;
    el.innerHTML = d.playlists.length
      ? (genre === 'Alle'
        ? `<div class="scroller">${d.playlists.slice(0, 8).map(tile).join('')}</div>`
        : `<div class="spTileGrid">${d.playlists.slice(0, 10).map(tile).join('')}</div>`)
      : '<p class="hint">Keine Playlists gefunden.</p>';
    if (genre !== 'Alle') {
      if (d.playlists.length) lastHomeExtra = d.playlists;
      const qBox = $('homeQuick');
      if (qBox && d.playlists.length) qBox.innerHTML = buildQuickItems(lastHomeExtra);
      if (d.playlists?.length) {
        let lastId = '';
        try { lastId = localStorage.getItem('youfy_last_spot_id') || ''; } catch (_) {}
        const spot = pickDifferent(d.playlists, lastId, p => p.id);
        if (spot) renderSpotlight(spot, g.n);
      }
    }
  } catch (e) { if (seq === homeRenderSeq && el.isConnected) el.innerHTML = errBox(e, 'reloadHome'); }
}

/* ---------- Suche (Spotify-Design) ---------- */
const SEARCH_CATS = [
  { n:'Charts',         q:'charts deutschland', a:'Apache 207|Luciano|Taylor Swift|The Weeknd', c:'#dc148c', top:true },
  { n:'Neuerscheinungen', q:'new music friday deutschland', a:'Billie Eilish|Dua Lipa|Travis Scott|Ayliva', c:'#537aa1', top:true },
  { n:'Für dich erstellt', q:'top hits mix', a:'The Weeknd|Daft Punk|Linkin Park|Eminem', c:'#8d67ab', top:true },
  { n:'Sommer & Party', q:'party hits deutschland', a:'David Guetta|Tiësto|Calvin Harris|Robin Schulz', c:'#8400e7', top:true },
  { n:'Gaming',         q:'gaming musik phonk', a:'Kordhell|INTERWORLD|Imagine Dragons|League of Legends', c:'#1e3264', top:true },
  { n:'Gym & Workout',  q:'gym workout motivation', a:'Eminem|NF|Skillet|DVRST', c:'#777777', top:true }
];
const findGenre = name => GENRES.find(x => x.n === name) || SEARCH_CATS.find(x => x.n === name) || GENRES[0];
const catCovers = new Map();
let searchSeq = 0, typeTimer = 0, showAllSearchGenres = false;

function catCardHtml(g) {
  const cov = catCovers.get(g.n) || '';
  return `<button class="spCat" style="background:${g.c}" data-act="browse" data-name="${esc(g.n)}">
    <b>${esc(g.n)}</b>
    <img class="spCatThumb" data-cat-cover="${esc(g.n)}" src="${esc(cov || 'icon.svg')}" alt="" loading="lazy" referrerpolicy="no-referrer" style="opacity:${cov ? 1 : .28}">
  </button>`;
}

function hydrateCatCovers(list) {
  for (const g of list) {
    if (catCovers.has(g.n)) continue;
    api({ mode:'home', q:g.q }).then(d => {
      const src = d.playlists?.[0]?.cover || '';
      if (!src) return;
      catCovers.set(g.n, src);
      document.querySelectorAll(`[data-cat-cover="${CSS.escape(g.n)}"]`).forEach(el => {
        el.src = src; el.style.opacity = '1';
      });
    }).catch(() => {});
  }
}

function renderSearchRecent() {
  searchSeq++;
  const hasRecent = db.recent.length > 0, hasHist = db.history.length > 0;
  if (!hasRecent && !hasHist) {
    const picks = [...new Set([...db.follows.map(a => a.name), 'Eminem', 'Daft Punk', 'The Weeknd', 'Linkin Park', 'Apache 207', 'Kordhell'])].slice(0, 8);
    $('searchBody').innerHTML = `<div class="spHistHead"><h2>Zuletzt</h2></div>
      <p class="hint" style="margin-bottom:14px">Suche nach Songs, Künstlern oder Playlists.</p>
      <div class="secHead"><h2>Vorschläge</h2></div>
      <div class="scroller">${picks.map(n => `<button class="chip" data-act="searchFor" data-q="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
    return;
  }
  lists.searchRecent = db.recent.slice(0, 12);
  const trackRows = lists.searchRecent.map((t, i) => {
    reg(t);
    const liked = db.liked.some(x => x.id === t.id);
    return `<div class="spHistRow">
      <div class="spHistMain" role="button" tabindex="0" data-act="playList" data-list="searchRecent" data-i="${i}">
        ${img(t.cover)}
        <div class="meta"><b>${esc(t.title)}</b><span>Song · ${esc(t.artist)}</span></div>
      </div>
      <button class="spCheck${liked ? ' liked' : ''}" data-act="like" data-id="${esc(t.id)}" aria-label="Gefällt mir">${ic(liked ? 'checkCircle' : 'plusCircle')}</button>
      <button class="spHistDel" data-act="delRecent" data-id="${esc(t.id)}" aria-label="Aus Verlauf entfernen">${ic('close')}</button>
    </div>`;
  }).join('');
  const histRows = db.history.map(h => `<div class="spHistRow">
    <button class="spHistMain" data-act="searchFor" data-q="${esc(h)}">
      <span class="spHistIc">${ic('clock')}</span>
      <div class="meta"><b>${esc(h)}</b><span>Suchanfrage</span></div>
    </button>
    <button class="spHistDel" data-act="delHist" data-q="${esc(h)}" aria-label="Aus Verlauf entfernen">${ic('close')}</button>
  </div>`).join('');
  $('searchBody').innerHTML = `<div class="spHistHead"><h2>Zuletzt</h2>${hasHist ? '<button class="link" style="color:#a7a7b0" data-act="clearHist">Suche löschen</button>' : ''}</div>${trackRows}${histRows}`;
}

function searchIdle() {
  if ($('v-search').classList.contains('searching')) return renderSearchRecent();
  searchSeq++;
  const topCats = SEARCH_CATS.slice(0, 6);
  const recCats = GENRES.slice(0, 4);
  const genreCats = showAllSearchGenres ? GENRES : GENRES.slice(4);
  $('searchBody').innerHTML =
    `<div class="spCatGrid">${topCats.map(catCardHtml).join('')}</div>` +
    section('Playlists zum Entdecken', `<div class="spReelRow" id="searchReels">${'<div class="spReelCard"><div class="spReelInner spQuickSkel"></div></div>'.repeat(3)}</div>`) +
    section('Mehr Empfehlungen für dich', `<div class="spCatGrid">${recCats.map(catCardHtml).join('')}</div>`) +
    section('Genres', `<div class="spCatGrid">${genreCats.map(catCardHtml).join('')}</div>`,
      `<button class="link" style="color:#a7a7b0" data-act="toggleAllSearchGenres">${showAllSearchGenres ? 'Weniger' : 'Alle anzeigen'}</button>`);

  hydrateCatCovers([...topCats, ...recCats, ...genreCats]);
  const box = $('searchReels');
  api({ mode:'home', q:'charts deutschland' }).then(d => {
    if (!box.isConnected) return;
    box.innerHTML = d.playlists.slice(0, 8).map(p => `<button class="spReelCard" data-act="playlist" data-id="${esc(reg(p))}">
      <div class="spReelInner">${img(p.cover)}<span class="spReelTitle">${esc(p.title)}</span></div>
    </button>`).join('') || '<p class="hint">Keine Playlists gefunden.</p>';
  }).catch(e => { if (box.isConnected) box.innerHTML = `<p class="hint">${esc(e.message)}</p>`; });
}

function enterSearch(focusInput = true) {
  $('v-search').classList.add('searching');
  if (!$('q').value.trim()) renderSearchRecent();
  syncTopHeadScroll();
  if (focusInput) setTimeout(() => $('q').focus(), 40);
}

function exitSearch() {
  clearTimeout(typeTimer);
  $('q').value = '';
  $('qClear').hidden = true;
  $('q').blur();
  $('v-search').classList.remove('searching');
  $('v-search').scrollTop = 0;
  searchIdle();
  syncTopHeadScroll();
}

async function doSearch(q, remember) {
  q = q.trim();
  if (!q) return searchIdle();
  $('v-search').classList.add('searching');
  if (remember && !db.settings.privateSession) { db.history = [q, ...db.history.filter(h => h.toLowerCase() !== q.toLowerCase())].slice(0, 12); save(); }
  const seq = ++searchSeq;
  $('searchBody').innerHTML = `<div style="margin-top:16px">${skel(5)}</div>`;
  try {
    const d = await api({ mode:'search', q });
    if (seq !== searchSeq) return;
    const artistsHtml = (d.artists || []).length
      ? section('Künstler*innen', d.artists.slice(0, 6).map(a => `<button class="spResArtist" data-act="artist" data-id="${esc(reg(a))}">
          ${img(a.cover)}
          <div class="meta"><div class="spResVerified"><b>${esc(a.name)}</b>${a.isCommunity ? '' : ic('verified')}</div><span>${esc(a.subtitle || 'Künstler*in')}</span></div>
        </button>`).join(''))
      : '';
    const tracksHtml = (d.tracks || []).length ? section('Songs', spTrackList(d.tracks, 'search')) : '';
    const plHtml = (d.playlists || []).length
      ? section('Playlists', d.playlists.map(p => `<button class="spLibRow" data-act="playlist" data-id="${esc(reg(p))}">
          <span class="spLibArt">${img(p.cover)}</span>
          <div class="meta"><b>${esc(p.title)}</b><div class="spLibSub"><span>Playlist · ${esc(p.subtitle || 'Youfy')}</span></div></div>
        </button>`).join(''))
      : '';
    $('searchBody').innerHTML = (artistsHtml + tracksHtml + plHtml) || `<p class="hint" style="margin-top:20px">Keine Ergebnisse für „${esc(q)}“.</p>`;
  } catch (e) { if (seq === searchSeq) $('searchBody').innerHTML = `<div style="margin-top:20px">${errBox(e, 'retrySearch')}</div>`; }
}
$('q').addEventListener('focus', () => enterSearch(false));
$('searchForm').addEventListener('click', () => { if (!$('v-search').classList.contains('searching')) enterSearch(true); });
$('q').addEventListener('input', () => {
  const v = $('q').value; $('qClear').hidden = !v;
  $('v-search').classList.add('searching');
  clearTimeout(typeTimer);
  typeTimer = setTimeout(() => v.trim().length > 1 ? doSearch(v, false) : renderSearchRecent(), 420);
});
$('qClear').addEventListener('click', e => {
  e.stopPropagation();
  clearTimeout(typeTimer);
  $('q').value = '';
  $('qClear').hidden = true;
  $('v-search').classList.add('searching');
  renderSearchRecent();
  $('q').focus();
});
$('searchForm').addEventListener('submit', e => { e.preventDefault(); clearTimeout(typeTimer); $('q').blur(); doSearch($('q').value, true); });

/* ---------- Bibliothek (Spotify-Design) ---------- */
let libTab = 'Alle';
let libView = localStorage.getItem('youfy.libView') || 'list';
let libSort = localStorage.getItem('youfy.libSort') || 'recent';
function renderLibrary() {
  $('libChips').innerHTML = ['Alle', 'Playlists', 'Künstler'].map(n => `<button class="chip${n === libTab ? ' on' : ''}" data-act="lib" data-name="${n}">${n}</button>`).join('');
  const entries = [];
  const active = !!uiCur();
  if (libTab === 'Alle' || libTab === 'Playlists') {
    entries.push({
      pinned: true,
      playing: active && playSrc?.type === 'liked',
      title: 'Lieblingssongs',
      sub: `Playlist · ${db.liked.length} ${db.liked.length === 1 ? 'Song' : 'Songs'}`,
      heart: true,
      act: 'openLiked',
      data: ''
    });
    for (const p of db.own) {
      entries.push({
        playing: active && playSrc?.type === 'own' && playSrc?.id === p.id,
        title: p.name,
        sub: `Playlist · ${p.tracks.length} ${p.tracks.length === 1 ? 'Song' : 'Songs'}`,
        cover: p.tracks[0]?.cover || '',
        act: 'own',
        data: `data-id="${esc(p.id)}"`
      });
    }
    for (const p of db.saved) {
      entries.push({
        playing: active && playSrc?.type === 'playlist' && playSrc?.id === p.id,
        title: p.title,
        sub: `Playlist · ${p.subtitle || 'Gespeichert'}`,
        cover: p.cover,
        act: 'playlist',
        data: `data-id="${esc(reg(p))}"`
      });
    }
  }
  if (libTab === 'Alle' || libTab === 'Künstler') {
    for (const a of db.follows) {
      entries.push({
        playing: active && playSrc?.type === 'artist' && playSrc?.id === a.id,
        title: a.name,
        sub: 'Künstler · Gefolgt',
        cover: a.cover,
        round: true,
        act: 'artist',
        data: `data-id="${esc(reg(a))}"`
      });
    }
  }
  const rest = entries.filter(x => !x.pinned);
  if (libSort === 'alpha') rest.sort((a, b) => a.title.localeCompare(b.title, 'de'));
  const ordered = [...entries.filter(x => x.pinned), ...rest];

  const bar = `<div class="spLibBar">
    <button class="spLibSort" data-act="toggleLibSort">${ic('sort')}<span>${libSort === 'recent' ? 'Zuletzt' : 'A–Z'}</span></button>
    <button class="spLibViewBtn" data-act="toggleLibView" aria-label="Ansicht wechseln">${ic(libView === 'list' ? 'grid' : 'list')}</button>
  </div>`;
  const artHtml = x => `<span class="spLibArt${x.round ? ' round' : ''}">${x.heart ? `<span class="spLibHeart">${ic('heart')}</span>` : (x.cover ? img(x.cover) : `<span class="spLibEmpty">${ic('music')}</span>`)}</span>`;
  const subHtml = x => `<div class="spLibSub">${x.pinned ? `<span class="spPin">${ic('pin')}</span>` : ''}<span>${esc(x.sub)}</span></div>`;

  const body = libView === 'grid'
    ? `<div class="spLibGrid">${ordered.map(x => `<button class="spLibCard" data-act="${x.act}" ${x.data}>
        ${artHtml(x)}
        <b${x.playing ? ' class="spLibTitleGreen"' : ''}>${esc(x.title)}</b>
        ${subHtml(x)}
      </button>`).join('')}</div>`
    : ordered.map(x => `<button class="spLibRow" data-act="${x.act}" ${x.data}>
        ${artHtml(x)}
        <div class="meta">
          <b${x.playing ? ' class="spLibTitleGreen"' : ''}>${esc(x.title)}</b>
          ${subHtml(x)}
        </div>
      </button>`).join('');

  $('libBody').innerHTML = bar + body;
}

/* ---------- Detailseiten (Playlist & Künstler im Spotify-Stil) ---------- */
let detail = null, detailStack = [], veilSeq = 0;    // { type, id, data, tab, expanded, bioOpen, origin }
let activeDetailMorph = null;
const DETAIL_OPEN_MS = 540;
const DETAIL_CLOSE_MS = 560;
const detailLerp = (a, b, t) => a + (b - a) * t;

function cubicBezierAt(x, x1, y1, x2, y2) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1;
  const ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1;
  let t = x;
  for (let i = 0; i < 6; i++) {
    const dx = ((ax * t + bx) * t + cx) * t - x;
    const ddx = (3 * ax * t + 2 * bx) * t + cx;
    if (Math.abs(dx) < 1e-4) break;
    if (Math.abs(ddx) > 1e-5) t -= dx / ddx;
    else break;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  return ((ay * t + by) * t + cy) * t;
}

function reduceMotionEnabled() {
  return Boolean(db?.settings?.reduceMotion) || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function getMainViewportBounds() {
  const host = $('detail')?.offsetParent || document.querySelector('main');
  if (host) {
    const r = host.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return r;
  }
  return { left: 0, top: 0, width: innerWidth, height: innerHeight };
}

function findDetailCoverInfo(el) {
  if (!el || typeof el.closest !== 'function') return null;
  const card = el.closest('.spQuick, .spTile, .spSpotTop, .spLibCard, .spLibRow, .circle, .row, .spRelease, .spResArtist, .spCat');
  if (!card) return null;
  let target = null, hideEl = null, cover = null;
  if (card.classList.contains('spCat')) {
    target = hideEl = card;
    cover = { kind: 'color', color: getComputedStyle(card).backgroundColor || '#23232a' };
  } else {
    const heart = card.querySelector('.spQuickHeart, .spLibHeart');
    const libArt = card.querySelector('.spLibArt');
    const emptyArt = card.querySelector('.spLibEmpty');
    const imgEl = (libArt ? libArt.querySelector('img') : null) || card.querySelector('img');
    if (heart) {
      target = hideEl = libArt || heart;
      cover = { kind: 'heart' };
    } else if (emptyArt && !imgEl) {
      target = hideEl = libArt || emptyArt;
      cover = { kind: 'empty' };
    } else if (imgEl) {
      target = hideEl = libArt || imgEl;
      const src = imgEl.currentSrc || imgEl.getAttribute('src') || '';
      cover = (src && src !== BLANK_COVER) ? { kind: 'img', src } : { kind: 'empty' };
    } else {
      return null;
    }
  }
  return { card, target, hideEl, cover };
}

function measureDetailRect(el) {
  if (!el || !el.isConnected) return null;
  const mr = getMainViewportBounds();
  const r = el.getBoundingClientRect();
  if (r.width < 12 || r.height < 12) return null;
  if (r.right <= mr.left + 2 || r.left >= mr.left + mr.width - 2 || r.bottom <= mr.top + 2 || r.top >= mr.top + mr.height - 2) {
    return null;
  }
  const cs = getComputedStyle(el);
  let radius = parseFloat(cs.borderTopLeftRadius) || 0;
  if (String(cs.borderTopLeftRadius).includes('%')) radius = Math.min(r.width, r.height) * (radius / 100);
  if (el.classList?.contains('round') || radius >= Math.min(r.width, r.height) * 0.45) {
    radius = Math.min(r.width, r.height) / 2;
  }
  return { x: r.left - mr.left, y: r.top - mr.top, w: r.width, h: r.height, radius };
}

function captureDetailOrigin(originEl, type, id) {
  const info = findDetailCoverInfo(originEl);
  if (!info) return null;
  const rect = measureDetailRect(info.target);
  if (!rect) return null;
  return { el: info.target, hideEl: info.hideEl, card: info.card, rect, type, id, cover: info.cover };
}

function findOriginByMeta(type, id) {
  const bgView = document.querySelector('main > .view.on:not(#detail):not(#v-settings)');
  if (!bgView) return null;
  let card = null;
  if (type === 'liked') card = bgView.querySelector('[data-act="openLiked"]');
  else if (type === 'own' && id) card = bgView.querySelector(`[data-act="own"][data-id="${CSS.escape(id)}"]`);
  else if (type === 'playlist' && id) card = bgView.querySelector(`[data-act="playlist"][data-id="${CSS.escape(id)}"]`);
  else if (type === 'artist' && id) card = bgView.querySelector(`[data-act="artist"][data-id="${CSS.escape(id)}"]`);
  else if (type === 'genre' && id) card = bgView.querySelector(`[data-act="browse"][data-name="${CSS.escape(id)}"]`);
  return card ? captureDetailOrigin(card, type, id) : null;
}

function detailCached(type, id) {
  if (type === 'own' || type === 'liked' || type === 'shared') return null;
  const params = type === 'genre'
    ? (() => { const g = findGenre(id); return { mode: 'home', q: g.q, artists: g.a }; })()
    : { mode: type, id };
  const url = API + '?' + new URLSearchParams(params);
  const hit = mem.get(url);
  return (hit && Date.now() - hit.t < 36e5) ? hit.d : null;
}

function renderDetailMorphCover(cover) {
  const box = $('detailMorphCover');
  if (!box) return false;
  if (!cover) {
    box.innerHTML = '';
    box.classList.remove('on');
    return false;
  }
  if (cover.kind === 'heart') {
    box.innerHTML = `<div class="detailMorphHeart">${ic('heart')}</div>`;
  } else if (cover.kind === 'color') {
    box.innerHTML = `<div class="detailMorphColor" style="background:${esc(cover.color || '#23232a')}"></div>`;
  } else if (cover.kind === 'img' && cover.src) {
    box.innerHTML = `<img src="${esc(cover.src)}" alt="" referrerpolicy="no-referrer">`;
  } else {
    box.innerHTML = `<div class="detailMorphEmpty">${ic('music')}</div>`;
  }
  box.classList.add('on');
  return true;
}

function restoreDetailMorphHide(morph) {
  if (!morph || morph.hideRestored) return;
  morph.hideRestored = true;
  if (morph.hideEl && morph.hideEl.style) morph.hideEl.style.opacity = '';
}

function cancelDetailMorph(keepOpen) {
  const m = activeDetailMorph;
  if (m) {
    if (m.raf) cancelAnimationFrame(m.raf);
    restoreDetailMorphHide(m);
    activeDetailMorph = null;
  }
  const detailEl = $('detail'), scrim = $('detailScrim'), coverEl = $('detailMorphCover'), bodyEl = $('detailBody');
  if (detailEl) {
    detailEl.classList.remove('morphing', 'morph-closing');
    detailEl.style.transform = '';
    detailEl.style.clipPath = '';
    detailEl.style.opacity = '';
    if (!keepOpen) {
      detailEl.classList.remove('on');
      $('spTop')?.classList.remove('scrolled');
      if ($('spTopMore')) $('spTopMore').hidden = false;
    }
  }
  if (bodyEl) bodyEl.style.transform = '';
  if (scrim) {
    scrim.classList.remove('on');
    scrim.style.opacity = '';
  }
  if (coverEl) {
    coverEl.classList.remove('on');
    coverEl.style.opacity = '';
    coverEl.style.width = '';
    coverEl.style.height = '';
    coverEl.innerHTML = '';
  }
}

function startDetailMorph(dir, origin, startRect = null) {
  const detailEl = $('detail'), scrim = $('detailScrim'), coverEl = $('detailMorphCover'), bodyEl = $('detailBody');
  if (!detailEl || !scrim || !coverEl) return;

  if (reduceMotionEnabled()) {
    cancelDetailMorph(dir === 'open');
    if (dir === 'open') detailEl.classList.add('on');
    return;
  }

  const mr = getMainViewportBounds();
  const W = mr.width || innerWidth || 390;
  const H = mr.height || innerHeight || 844;
  const fullRect = { x: 0, y: 0, w: W, h: H, radius: 0 };
  const fbW = W * 0.84, fbH = H * 0.84;
  const fallbackRect = { x: (W - fbW) / 2, y: (H - fbH) / 2, w: fbW, h: fbH, radius: 26 };

  let cardRect = null;
  let hideEl = null;
  let cover = origin?.cover || null;
  if (origin) {
    if (origin.el && origin.el.isConnected) {
      cardRect = measureDetailRect(origin.el);
      hideEl = origin.hideEl || origin.el;
    }
    if (!cardRect && origin.type) {
      const fresh = findOriginByMeta(origin.type, origin.id);
      if (fresh) {
        cardRect = fresh.rect;
        hideEl = fresh.hideEl || fresh.el;
        cover = cover || fresh.cover;
      }
    }
    if (!cardRect && dir === 'open' && origin.rect) {
      cardRect = origin.rect;
      hideEl = origin.hideEl || origin.el;
    }
  }

  const hasCardOrigin = Boolean(cardRect);
  const targetCardRect = cardRect || fallbackRect;
  const fromRect = dir === 'open' ? targetCardRect : (startRect || fullRect);
  const toRect = dir === 'open' ? fullRect : targetCardRect;

  let duration = dir === 'open' ? DETAIL_OPEN_MS : DETAIL_CLOSE_MS;
  if (dir === 'close' && startRect) {
    const ratio = Math.min(1, Math.max(0.45, startRect.w / Math.max(1, W)));
    duration = Math.max(250, Math.round(DETAIL_CLOSE_MS * ratio));
  }

  const prevScroll = dir === 'close' ? detailEl.scrollTop : 0;
  detailEl.classList.add('on', 'morphing');
  detailEl.classList.toggle('morph-closing', dir === 'close');
  detailEl.scrollTop = 0;
  if (bodyEl) {
    bodyEl.style.transition = '';
    bodyEl.style.transform = prevScroll > 0 ? `translate3d(0,${(-prevScroll).toFixed(2)}px,0)` : '';
  }

  scrim.classList.add('on');
  const hasCover = hasCardOrigin && renderDetailMorphCover(cover);
  if (!hasCover) {
    coverEl.classList.remove('on');
    coverEl.style.opacity = '0';
  }

  if (hideEl && hasCardOrigin) hideEl.style.opacity = '0';

  const morph = {
    dir,
    raf: 0,
    hideEl: hasCardOrigin ? hideEl : null,
    hideRestored: false,
    curRect: { ...fromRect }
  };
  activeDetailMorph = morph;

  const applyFrame = (p) => {
    const e = dir === 'open'
      ? cubicBezierAt(p, 0.36, 0.06, 0.20, 1.0)
      : cubicBezierAt(p, 0.28, 0.08, 0.16, 1.0);

    const bx = detailLerp(fromRect.x, toRect.x, e);
    const by = detailLerp(fromRect.y, toRect.y, e);
    const bw = Math.max(16, detailLerp(fromRect.w, toRect.w, e));
    const bh = Math.max(16, detailLerp(fromRect.h, toRect.h, e));
    const baseR = detailLerp(fromRect.radius, toRect.radius, e);
    const midR = hasCardOrigin ? 26 * Math.sin(Math.PI * p) : 0;
    const br = Math.max(0, Math.min(Math.min(bw, bh) / 2, baseR + midR));

    morph.curRect = { x: bx, y: by, w: bw, h: bh, radius: br };

    const s = Math.max(0.05, Math.max(bw / W, bh / H));
    const localW = Math.min(W, bw / s);
    const localH = Math.min(H, bh / s);
    const clipR = Math.max(0, W - localW);
    const clipB = Math.max(0, H - localH);
    const brLocal = br / s;

    detailEl.style.transform = `translate3d(${bx.toFixed(2)}px,${by.toFixed(2)}px,0) scale(${s.toFixed(5)})`;
    detailEl.style.clipPath = `inset(0px ${clipR.toFixed(2)}px ${clipB.toFixed(2)}px 0px round ${brLocal.toFixed(2)}px)`;

    if (dir === 'open') {
      scrim.style.opacity = String(Math.min(1, p / 0.32));
      if (hasCover) {
        coverEl.style.width = `${localW.toFixed(2)}px`;
        coverEl.style.height = `${localH.toFixed(2)}px`;
        coverEl.style.opacity = String(p >= 0.34 ? 0 : Math.max(0, 1 - p / 0.34));
      }
      detailEl.style.opacity = hasCardOrigin ? '1' : String(Math.min(1, p / 0.42));
    } else {
      scrim.style.opacity = String(Math.max(0, 1 - Math.pow(p, 0.90)));
      if (hasCover) {
        coverEl.style.width = `${localW.toFixed(2)}px`;
        coverEl.style.height = `${localH.toFixed(2)}px`;
        coverEl.style.opacity = String(p <= 0.48 ? 0 : Math.min(1, (p - 0.48) / 0.42));
      }
      if (!hasCardOrigin) {
        detailEl.style.opacity = String(Math.max(0, 1 - Math.pow(p, 0.88)));
      } else if (p >= 0.90) {
        restoreDetailMorphHide(morph);
        detailEl.style.opacity = String(Math.max(0, 1 - (p - 0.90) / 0.10));
      } else {
        detailEl.style.opacity = '1';
      }
    }
  };

  applyFrame(0);
  const t0 = performance.now();
  const step = (now) => {
    if (activeDetailMorph !== morph) return;
    const p = Math.min(1, (now - t0) / duration);
    applyFrame(p);
    if (p < 1) {
      morph.raf = requestAnimationFrame(step);
    } else {
      activeDetailMorph = null;
      restoreDetailMorphHide(morph);
      cancelDetailMorph(dir === 'open');
    }
  };
  morph.raf = requestAnimationFrame(step);
}

function swapScreen(fn) {
  const seq = ++veilSeq, v = $('veil');
  v.classList.remove('out');
  v.getBoundingClientRect();
  v.classList.add('in');
  setTimeout(() => {
    if (seq !== veilSeq) return;
    fn();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (seq !== veilSeq) return;
      v.classList.remove('in');
      v.classList.add('out');
    }));
  }, 75);
}
function detailReq(type, id) {
  if (type === 'own' || type === 'liked' || type === 'shared') return null;
  if (type === 'genre') {
    const g = findGenre(id);
    return api({ mode:'home', q:g.q, artists:g.a });
  }
  return api({ mode:type, id });
}
function popDetail() {
  const prev = detailStack.pop();
  if (!prev) return closeDetail();
  cancelDetailMorph(false);
  detail = prev;
  swapScreen(() => {
    $('spTop').classList.remove('scrolled');
    $('spTopMore').hidden = prev.type === 'genre';
    $('detail').classList.add('on');
    $('detail').scrollTop = 0;
    if (prev.data) paintDetailView(); else renderDetail();
  });
}
function openDetail(type, id, replace, originEl = null) {
  const el = $('detail');
  if (activeDetailMorph?.dir === 'close') cancelDetailMorph(false);
  const wasOpen = el.classList.contains('on');
  const origin = !wasOpen ? captureDetailOrigin(originEl, type, id) : null;
  if (!replace) {
    if (wasOpen && detail) { detailStack.push(detail); pushLayer(popDetail); }
    else if (!wasOpen) { detailStack = []; pushLayer(closeDetail); }
  }
  const me = { type, id, data: null, tab: 'Musik', expanded: false, bioOpen: false, filterQuery: '', origin };
  detail = me;
  if (type === 'own') {
    const p = db.own.find(x => x.id === id);
    if (p) me.data = p;
  } else if (type === 'liked') {
    me.data = { name:'Lieblingssongs', tracks: db.liked };
  } else {
    const cached = detailCached(type, id);
    if (cached) me.data = cached;
  }
  const req = me.data ? null : detailReq(type, id);
  const applyDetailContent = () => {
    if (detail !== me) return;
    $('spTop').classList.remove('scrolled');
    $('spTopTitle').textContent = '';
    $('spTopMore').hidden = type === 'genre';
    el.classList.add('on');
    el.scrollTop = 0;
    if (me.data) {
      paintDetailView();
    } else {
      const preview = items.get(id);
      const seedCover = preview?.cover || me.origin?.cover?.src || '';
      const seedTitle = preview?.title || preview?.name || '';
      $('detailBody').innerHTML = type === 'genre'
        ? `<div class="spGenreHero"><h1>${esc(id)}</h1><p>Playlists & Künstler</p></div>${skel(4)}`
        : `<div class="spHero">${seedCover ? img(seedCover) : ''}<div>${seedTitle ? `<h1>${esc(seedTitle)}</h1>` : ''}</div></div>${skel(5)}`;
    }
  };
  if (wasOpen) {
    swapScreen(applyDetailContent);
  } else {
    cancelDetailMorph(false);
    applyDetailContent();
    startDetailMorph('open', origin);
  }
  if (req) {
    req.then(d => {
      if (detail !== me) return;
      me.data = d;
      if ($('detail').classList.contains('on')) paintDetailView();
    }).catch(e => {
      if (detail === me) $('detailBody').innerHTML = `<div style="padding-top:90px">${errBox(e, 'retryDetail')}</div>`;
    });
  }
  return { me, req };
}
function closeDetail() {
  const closingDetail = detail;
  const startRect = activeDetailMorph?.dir === 'open' ? activeDetailMorph.curRect : null;
  let closingOrigin = closingDetail?.origin || detailStack[0]?.origin || null;
  if (closingDetail?.type === 'own' && !db.own.some(x => x.id === closingDetail.id)) {
    closingOrigin = null;
  } else if (!closingOrigin && closingDetail?.type) {
    closingOrigin = findOriginByMeta(closingDetail.type, closingDetail.id);
  }
  if (activeDetailMorph) {
    if (activeDetailMorph.raf) cancelAnimationFrame(activeDetailMorph.raf);
    restoreDetailMorphHide(activeDetailMorph);
    activeDetailMorph = null;
  }
  detail = null;
  detailStack = [];
  if (!$('detail').classList.contains('on')) {
    cancelDetailMorph(false);
    return;
  }
  startDetailMorph('close', closingOrigin, startRect);
}
$('detail').addEventListener('scroll', () => {
  $('spTop').classList.toggle('scrolled', $('detail').scrollTop > (detail?.type === 'genre' ? 80 : 170));
});

function spTrackRow(t, listName, i, num = null) {
  reg(t);
  const liked = db.liked.some(x => x.id === t.id);
  return `<div class="spTrack${uiCur()?.id === t.id ? ' playing' : ''}" role="button" tabindex="0" data-act="playList" data-list="${listName}" data-i="${i}" data-tid="${esc(t.id)}">
    ${num !== null ? `<span class="spNum">${num}</span>` : ''}
    ${img(t.cover)}
    <div class="meta"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div>
    <button class="spCheck${liked ? ' liked' : ''}" data-act="like" data-id="${esc(t.id)}" aria-label="Gefällt mir">${ic(liked ? 'checkCircle' : 'plusCircle')}</button>
    <button class="spMoreBtn" data-act="more" data-id="${esc(t.id)}" data-list="${listName}" data-i="${i}" aria-label="Mehr">${ic('moreV')}</button>
  </div>`;
}
function spTrackList(arr, name, numbered = false) {
  lists[name] = arr;
  return arr.map((t, i) => spTrackRow(t, name, i, numbered ? i + 1 : null)).join('');
}
function spReleaseRow(p) {
  return `<button class="spRelease" data-act="playlist" data-id="${esc(reg(p))}">${img(p.cover)}<div class="meta"><b>${esc(p.title)}</b><span>${esc(p.subtitle || 'Album')}</span></div></button>`;
}

function filterPlaylistTracks(tracks, query) {
  const raw = String(query || '').trim().toLowerCase();
  if (!raw) return tracks.map((t, i) => ({ t, i }));
  const terms = raw.split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    const hay = `${t.title || ''} ${t.artist || ''}`.toLowerCase();
    if (terms.every(term => hay.includes(term))) out.push({ t, i });
  }
  return out;
}

function renderFilteredDetailTracks(tracks, query, emptyHint = '') {
  if (!tracks.length) return emptyHint;
  const matched = filterPlaylistTracks(tracks, query);
  if (!matched.length) {
    return `<div class="spPlFilterEmpty"><p class="hint">Keine Songs gefunden für „${esc(String(query || '').trim())}“.</p><div class="spCenter"><button class="spOutlineBtn" data-act="clearDetailFilter">Filter zurücksetzen</button></div></div>`;
  }
  return matched.map(({ t, i }) => spTrackRow(t, 'detail', i)).join('');
}

function buildPlaylistFilterBar(tracks, query) {
  if (!Array.isArray(tracks) || tracks.length < 5) return '';
  const q = String(query || '');
  const trimmed = q.trim();
  const matchedLen = trimmed ? filterPlaylistTracks(tracks, q).length : tracks.length;
  return `<div class="spPlFilterWrap">
    <div class="spPlFilterBox">
      <span class="spPlFilterIc">${ic('search')}</span>
      <input id="detailFilterIn" type="search" value="${esc(q)}" placeholder="In Playlist suchen" autocomplete="off" enterkeyhint="search" aria-label="In Playlist suchen">
      <span class="spPlFilterCount" id="detailFilterCount"${trimmed ? '' : ' hidden'}>${matchedLen} / ${tracks.length}</span>
      <button type="button" class="spPlFilterClear" id="detailFilterClear" aria-label="Filter löschen"${q ? '' : ' hidden'}>${ic('close')}</button>
    </div>
  </div>`;
}

function wireDetailFilter(tracks, emptyHint = '') {
  const inp = $('detailFilterIn');
  const clr = $('detailFilterClear');
  const cnt = $('detailFilterCount');
  const listBox = $('detailTrackList');
  if (!inp || !listBox) return;
  const apply = (val) => {
    if (detail) detail.filterQuery = val;
    const trimmed = val.trim();
    if (clr) clr.hidden = !val;
    if (cnt) {
      cnt.hidden = !trimmed;
      if (trimmed) cnt.textContent = `${filterPlaylistTracks(tracks, val).length} / ${tracks.length}`;
    }
    listBox.innerHTML = renderFilteredDetailTracks(tracks, val, emptyHint);
  };
  inp.oninput = () => apply(inp.value);
  inp.onkeydown = (e) => {
    if (e.key === 'Escape' && inp.value) {
      e.stopPropagation();
      inp.value = '';
      apply('');
    }
  };
  if (clr) {
    clr.onclick = () => {
      inp.value = '';
      apply('');
      inp.focus();
    };
  }
}

function paintDetailView() {
  if (!detail || !detail.data) return;
  const me = detail, d = me.data, box = $('detailBody');
  $('spTopMore').hidden = me.type === 'genre';
  if (me.type === 'genre') {
    const g = findGenre(me.id);
    $('spTopTitle').textContent = g.n;
    box.innerHTML = `<div class="spGenreHero" style="background:linear-gradient(160deg,${g.c}cc 0%,${g.c}38 58%,var(--bg) 100%)">
        <h1>${esc(g.n)}</h1>
        <p>${d.playlists.length} Playlists · Beliebte Künstler</p>
      </div>`
      + (d.artists?.length ? section('Beliebte Künstler', `<div class="scroller">${d.artists.map(circle).join('')}</div>`) : '')
      + section(`${g.n} Playlists`, d.playlists.length
        ? `<div class="spTileGrid">${d.playlists.map(tile).join('')}</div>`
        : '<p class="hint">Keine Playlists gefunden.</p>');
    return;
  }
  if (me.type === 'liked') {
    $('spTopTitle').textContent = 'Lieblingssongs';
    lists.detail = db.liked;
    const emptyLiked = '<p class="hint">Noch keine Lieblingssongs. Tippe bei einem Song auf + bzw. das Herz, dann erscheint er hier.</p>';
    box.innerHTML = `<div class="spHero spLikedHero"><span class="spLikedHeroHeart">${ic('heart')}</span><div><h1>Lieblingssongs</h1></div></div>
      <div class="spMeta">
        <div class="spCreator"><img src="icon.svg" alt=""><span>Youfy · Immer verfügbar</span></div>
        <div class="spStats">${db.liked.length} ${db.liked.length === 1 ? 'Song' : 'Songs'}</div>
      </div>
      <div class="spActions">
        <div class="spActL">
          <span class="spThumbHeart">${ic('heart')}</span>
          <button class="spIconBtn" data-act="shareDetail" aria-label="Teilen">${ic('share')}</button>
          <button class="spIconBtn" data-act="detailMenu" aria-label="Mehr">${ic('moreV')}</button>
        </div>
        <div class="spActR">
          <button class="spIconBtn${db.shuffle ? ' on' : ''}" data-act="toggleDetailShuffle" aria-label="Zufällig">${ic('shuffle')}</button>
          <button class="spPlayFab" data-act="playDetailFab" data-list="detail" aria-label="Abspielen">${ic('play')}</button>
        </div>
      </div>
      <div class="spPills">
        <button class="spPill" data-act="enqueueAll" data-list="detail">${ic('queue')}Zur Queue</button>
        <button class="spPill" data-act="playNextAll" data-list="detail">${ic('next')}Als Nächstes</button>
      </div>
      ${buildPlaylistFilterBar(db.liked, me.filterQuery)}
      <div id="detailTrackList">${renderFilteredDetailTracks(db.liked, me.filterQuery, emptyLiked)}</div>`;
    wireDetailFilter(db.liked, emptyLiked);
    return;
  }
  if (me.type === 'own') {
    const p = d;
    $('spTopTitle').textContent = p.name;
    const cover = p.tracks[0]?.cover || 'icon.svg';
    lists.detail = p.tracks;
    const emptyOwn = '<p class="hint">Noch leer. Über ⋮ bei einem Song kannst du ihn hinzufügen.</p>';
    box.innerHTML = `<div class="spHero">${img(cover)}<div><h1>${esc(p.name)}</h1></div></div>
      <div class="spMeta">
        <div class="spCreator"><img src="icon.svg" alt=""><span>Youfy · Eigene Playlist</span></div>
        <div class="spStats">${p.tracks.length} ${p.tracks.length === 1 ? 'Song' : 'Songs'}</div>
      </div>
      <div class="spActions">
        <div class="spActL">
          ${img(cover, 'class="spThumb"')}
          <button class="spIconBtn" data-act="shareDetail" aria-label="Teilen">${ic('share')}</button>
          <button class="spIconBtn" data-act="listMenu" data-id="${esc(p.id)}" aria-label="Playlist bearbeiten">${ic('moreV')}</button>
        </div>
        <div class="spActR">
          <button class="spIconBtn${db.shuffle ? ' on' : ''}" data-act="toggleDetailShuffle" aria-label="Zufällig">${ic('shuffle')}</button>
          <button class="spPlayFab" data-act="playDetailFab" data-list="detail" aria-label="Abspielen">${ic('play')}</button>
        </div>
      </div>
      <div class="spPills">
        <button class="spPill" data-act="enqueueAll" data-list="detail">${ic('queue')}Zur Queue</button>
        <button class="spPill" data-act="rename" data-id="${esc(p.id)}">${ic('library')}Umbenennen</button>
        <button class="spPill" data-act="delList" data-id="${esc(p.id)}">${ic('close')}Löschen</button>
      </div>
      ${buildPlaylistFilterBar(p.tracks, me.filterQuery)}
      <div id="detailTrackList">${renderFilteredDetailTracks(p.tracks, me.filterQuery, emptyOwn)}</div>`;
    wireDetailFilter(p.tracks, emptyOwn);
    return;
  }

  if (me.type === 'artist') {
    const on = db.follows.some(a => a.id === me.id);
    reg({ id:me.id, name:d.name, cover:d.cover });
    $('spTopTitle').textContent = d.name;
    const likedArtist = db.liked.filter(t => t.artist.toLowerCase().includes(d.name.toLowerCase()));
    lists.likedArtist = likedArtist;
    lists.detail = d.tracks;

    const topVisible = me.expanded ? d.tracks : d.tracks.slice(0, 5);
    const relVisible = me.tab === 'Alben' ? d.albums : d.albums.slice(0, 4);

    let tabBody = '';
    if (me.tab === 'Musik') {
      tabBody = (likedArtist.length ? `<button class="spLikedRow" data-act="playAll" data-list="likedArtist">
          <div class="spLikedAv">${img(d.cover)}<span class="spLikedBadge">${ic('heart')}</span></div>
          <div class="meta"><b>Lieblingssongs</b><span>${likedArtist.length} ${likedArtist.length === 1 ? 'Song' : 'Songs'} · ${esc(d.name)}</span></div>
          ${ic('chev')}
        </button>` : '')
        + (d.tracks.length ? `<div class="secHead" style="margin-top:8px"><h2>Beliebt</h2></div>`
          + spTrackList(topVisible, 'detail', true)
          + (d.tracks.length > 5 ? `<div class="spCenter"><button class="spOutlineBtn" data-act="toggleArtistMore">${me.expanded ? 'Weniger anzeigen' : 'Mehr anzeigen'}</button></div>` : '') : '')
        + (d.albums.length ? `<div class="secHead"><h2>Beliebte Veröffentlichungen</h2><button class="link" style="color:#a7a7b0" data-act="artistTab" data-tab="Alben">Alle anzeigen</button></div>`
          + relVisible.map(spReleaseRow).join('') : '')
        + renderArtistInfoCard(d, me, on)
        + (d.related.length ? section('Ähnliche Künstler', `<div class="scroller">${d.related.map(circle).join('')}</div>`) : '');
    } else if (me.tab === 'Alben') {
      tabBody = d.albums.length
        ? `<div class="secHead" style="margin-top:6px"><h2>Veröffentlichungen</h2></div>` + d.albums.map(spReleaseRow).join('')
        : '<p class="hint">Keine Veröffentlichungen gefunden.</p>';
    } else {
      tabBody = renderArtistInfoCard(d, me, on)
        + (d.related.length ? section('Ähnliche Künstler', `<div class="scroller">${d.related.map(circle).join('')}</div>`) : '');
    }

    box.innerHTML = `<div class="spHero">${img(d.cover)}<div>
        <h1>${esc(d.name)}</h1>
        <div class="spVerified">${ic(d.isCommunity ? 'info' : 'verified')}<span>${d.isCommunity ? 'Community-Profil' : 'Verifizierter Künstler'}</span></div>
      </div></div>
      <div class="spMeta">
        <div class="spStats">${esc(d.subscribers ? d.subscribers + ' Abonnenten' : `${d.tracks.length} Top-Songs · ${d.albums.length} Releases`)}</div>
      </div>
      <div class="spActions">
        <div class="spActL">
          ${img(d.tracks[0]?.cover || d.cover, 'class="spThumb"')}
          <button class="spFollowBtn${on ? ' on' : ''}" data-act="follow" data-id="${esc(me.id)}">${on ? 'Gefolgt' : 'Folgen'}</button>
          <button class="spIconBtn" data-act="detailMenu" aria-label="Mehr">${ic('moreV')}</button>
        </div>
        <div class="spActR">
          <button class="spIconBtn${db.shuffle ? ' on' : ''}" data-act="toggleDetailShuffle" aria-label="Zufällig">${ic('shuffle')}</button>
          <button class="spPlayFab" data-act="playDetailFab" data-list="detail" aria-label="Abspielen">${ic('play')}</button>
        </div>
      </div>
      <div class="spTabs">
        ${['Musik', 'Alben', 'Infos'].map(t => `<button class="spTab${me.tab === t ? ' on' : ''}" data-act="artistTab" data-tab="${t}">${t}</button>`).join('')}
      </div>
      ${tabBody}`;
    return;
  }

  // Playlist / Album / Geteilte Playlist
  const isShared = me.type === 'shared';
  const on = !isShared && db.saved.some(p => p.id === me.id);
  if (!isShared && !items.has(me.id)) reg({ id:me.id, title:d.title, cover:d.cover, subtitle:d.subtitle });
  $('spTopTitle').textContent = d.title;
  lists.detail = d.tracks;
  box.innerHTML = `<div class="spHero">${img(d.cover)}<div><h1>${esc(d.title)}</h1></div></div>
    <div class="spMeta">
      ${d.description ? `<p class="spDesc">${esc(d.description)}</p>` : ''}
      <div class="spCreator"><img src="icon.svg" alt=""><span>${esc(d.subtitle || 'Youfy')}</span></div>
      <div class="spStats">${d.tracks.length} ${d.tracks.length === 1 ? 'Song' : 'Songs'}</div>
    </div>
    <div class="spActions">
      <div class="spActL">
        ${img(d.cover, 'class="spThumb"')}
        ${isShared ? '' : `<button class="spIconBtn${on ? ' saved' : ''}" data-act="savePl" data-id="${esc(me.id)}" aria-label="Speichern">${ic(on ? 'checkCircle' : 'plusCircle')}</button>`}
        <button class="spIconBtn" data-act="shareDetail" aria-label="Teilen">${ic('share')}</button>
        <button class="spIconBtn" data-act="detailMenu" aria-label="Mehr">${ic('moreV')}</button>
      </div>
      <div class="spActR">
        <button class="spIconBtn${db.shuffle ? ' on' : ''}" data-act="toggleDetailShuffle" aria-label="Zufällig">${ic('shuffle')}</button>
        <button class="spPlayFab" data-act="playDetailFab" data-list="detail" aria-label="Abspielen">${ic('play')}</button>
      </div>
    </div>
    <div class="spPills">
      <button class="spPill" data-act="enqueueAll" data-list="detail">${ic('queue')}Zur Queue</button>
      <button class="spPill" data-act="playNextAll" data-list="detail">${ic('next')}Als Nächstes</button>
      <button class="spPill" data-act="dupPlaylist">${ic('dup')}Duplizieren</button>
    </div>
    ${buildPlaylistFilterBar(d.tracks, me.filterQuery)}
    <div id="detailTrackList">${renderFilteredDetailTracks(d.tracks, me.filterQuery)}</div>`;
  wireDetailFilter(d.tracks);
}

function renderArtistInfoCard(d, me, on) {
  return `<div class="secHead"><h2>Infos</h2></div>
    <div class="spInfoCard">
      ${img(d.cover)}
      <div class="spInfoBody">
        <div class="spInfoTop">
          <div class="spInfoName"><span>${esc(d.name)}</span>${d.isCommunity ? '' : ic('verified')}</div>
          <button class="spFollowBtn${on ? ' on' : ''}" data-act="follow" data-id="${esc(me.id)}">${on ? 'Gefolgt' : 'Folgen'}</button>
        </div>
        <div class="spInfoSub">${esc([d.subscribers ? d.subscribers + ' Abonnenten' : '', d.monthlyListeners || ''].filter(Boolean).join(' · ') || (d.isCommunity ? 'Community-Profil auf Youfy' : 'Künstler auf Youfy'))}</div>
        ${d.description ? `<p class="spInfoDesc${me.bioOpen ? '' : ' clamp'}">${esc(d.description)}</p>
          <button class="link" style="color:#fff;margin-top:4px" data-act="toggleBio">${me.bioOpen ? 'weniger anzeigen' : 'mehr anzeigen'}</button>` : ''}
      </div>
    </div>`;
}

async function renderDetail() {
  if (!detail) return;
  const me = detail, box = $('detailBody');
  $('spTopMore').hidden = me.type === 'genre';
  if (me.type === 'own') {
    const p = db.own.find(x => x.id === me.id);
    if (!p) return;
    me.data = p;
    paintDetailView();
    return;
  }
  if (me.type === 'liked') {
    me.data = { name:'Lieblingssongs', tracks: db.liked };
    paintDetailView();
    return;
  }
  box.innerHTML = me.type === 'genre'
    ? `<div class="spGenreHero"><h1>${esc(me.id)}</h1><p>Playlists & Künstler</p></div>${skel(4)}`
    : `<div class="spHero"><div></div></div>${skel(5)}`;
  try {
    const d = await detailReq(me.type, me.id);
    if (detail !== me) return;
    me.data = d;
    paintDetailView();
  } catch (e) { if (detail === me) box.innerHTML = `<div style="padding-top:90px">${errBox(e, 'retryDetail')}</div>`; }
}

/* ---------- Ebenen & Android-Zurücktaste ---------- */
const layers = [];
function pushLayer(close) { layers.push(close); history.pushState({ n: layers.length }, ''); }
addEventListener('popstate', () => { layers.pop()?.(); });
const goBack = () => { if (layers.length) history.back(); };

/* ---------- Sheet & Toast ---------- */
let toastTimer = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600); }
let openFriendId = null;
let connectSheetOpen = false;
function openSheet(html, opts = {}) {
  const s = $('sheet');
  openFriendId = opts.friendId || null;
  connectSheetOpen = !!opts.connect;
  s.innerHTML = '<div class="grab"></div>' + html;
  if (!s.classList.contains('on')) { s.classList.add('on'); $('scrim').classList.add('on'); pushLayer(closeSheet); }
}
function closeSheet() {
  openFriendId = null;
  connectSheetOpen = false;
  $('sheet').classList.remove('on');
  if (!document.body.classList.contains('create-open') && !document.body.classList.contains('login-alert-open')) $('scrim').classList.remove('on');
}
function openCreateNav() {
  if (document.body.classList.contains('create-open')) return;
  if (document.body.classList.contains('login-alert-open')) $('loginAlertCloseBtn')?.click();
  document.body.classList.add('create-open');
  $('navCreatePanel')?.setAttribute('aria-hidden', 'false');
  $('createTabBtn')?.setAttribute('aria-expanded', 'true');
  $('scrim')?.classList.add('on');
  pushLayer(closeCreateNav);
}
function closeCreateNav() {
  if (!document.body.classList.contains('create-open')) return;
  document.body.classList.remove('create-open');
  $('navCreatePanel')?.setAttribute('aria-hidden', 'true');
  $('createTabBtn')?.setAttribute('aria-expanded', 'false');
  if (!$('sheet')?.classList.contains('on') && !document.body.classList.contains('login-alert-open')) $('scrim')?.classList.remove('on');
  if (typeof syncNavIndicator === 'function') syncNavIndicator();
}
const item = (act, icon, label, data = '', cls = '') => `<button class="item ${cls}" data-act="${act}" ${data}>${ic(icon)}<span>${esc(label)}</span></button>`;

function sleepMenuRow() {
  if (sleepMode === 'timer' && sleepEndAt > Date.now()) {
    const mins = Math.max(1, Math.ceil((sleepEndAt - Date.now()) / 60000));
    return item('openSleepTimer', 'timerFill', `Sleeptimer - ${mins} Min. verbleibend`, '', 'timerOn');
  }
  if (sleepMode === 'end') {
    return item('openSleepTimer', 'timerFill', 'Sleeptimer - Ende des Songs', '', 'timerOn');
  }
  return item('openSleepTimer', 'timer', 'Sleeptimer');
}

function trackMenu(t, listName, i, opts = {}) {
  const d = `data-id="${esc(t.id)}"`;
  const own = detail?.type === 'own' && listName === 'detail';
  openSheet(`<div class="spSheetHead">${img(t.cover)}<div class="meta"><b>${esc(t.title)}</b><span>by ${esc(t.artist)}</span></div></div>`
    + `<div class="sheetGrid">`
      + item('playNext', 'next', 'Als Nächstes spielen', d)
      + item('pickList', 'plus', 'Zu Playlist hinzufügen', d)
      + item('enqueue', 'queue', 'Zur Queue hinzufügen', d)
      + item('shareTrack', 'share', 'Teilen', d)
    + `</div>`
    + (opts.fromPlayer ? sleepMenuRow() : '')
    + item('toArtist', 'search', 'Zum Künstler', d)
    + (own ? item('removeFromList', 'close', 'Aus Playlist entfernen', `data-i="${i}"`, 'danger') : '')
    + (listName === 'queue' ? item('removeQueue', 'close', 'Aus Queue entfernen', `data-i="${i}"`, 'danger') : ''));
}
function pickList(t) {
  const liked = db.liked.some(x => x.id === t.id);
  openSheet(`<div class="spPickTop"><button class="link" style="color:#fff" data-act="back">Abbrechen</button><button class="link" style="color:#fff" data-act="back">Fertig</button></div>
    <div class="spPickHead"><h2>Gespeichert in</h2><button class="link" style="color:#1ed760" data-act="newList" data-id="${esc(t.id)}">Neue Playlist</button></div>
    <button class="spPickRow" data-act="togglePickLiked" data-id="${esc(t.id)}">
      <span class="spLibArt" style="width:48px;height:48px"><span class="spLibHeart">${ic('heart')}</span></span>
      <div class="meta"><b>Lieblingssongs</b></div>
      <span class="spCheck${liked ? ' liked' : ''}">${ic(liked ? 'checkCircle' : 'plusCircle')}</span>
    </button>
    ${db.own.map(p => {
      const has = p.tracks.some(x => x.id === t.id);
      return `<button class="spPickRow" data-act="togglePickPl" data-id="${esc(t.id)}" data-pid="${esc(p.id)}">
        <span class="spLibArt" style="width:48px;height:48px">${p.tracks[0]?.cover ? img(p.tracks[0].cover) : `<span class="spLibEmpty">${ic('music')}</span>`}</span>
        <div class="meta"><b>${esc(p.name)}</b><span>${p.tracks.length} ${p.tracks.length === 1 ? 'Song' : 'Songs'}</span></div>
        <span class="spCheck${has ? ' liked' : ''}">${ic(has ? 'checkCircle' : 'plusCircle')}</span>
      </button>`;
    }).join('')}
    <button class="spPickDone" data-act="back">Fertig</button>`);
}
function nameSheet(title, value, onDone) {
  openSheet(`<h2>${esc(title)}</h2><form id="nameForm"><input id="nameIn" maxlength="40" placeholder="Name der Playlist" value="${esc(value)}" required><button class="btn primary">Speichern</button></form>`);
  $('nameForm').onsubmit = e => { e.preventDefault(); const n = $('nameIn').value.trim(); if (n) { onDone(n); goBack(); refresh(); } };
  setTimeout(() => $('nameIn')?.focus(), 350);
}
let createDone = null;
function openCreatePlaylistModal(onDone) {
  createDone = onDone;
  const m = $('createModal'), inp = $('createIn'), sub = $('createSubmit');
  inp.value = `Meine Playlist Nr. ${db.own.length + 1}`;
  sub.disabled = false;
  inp.oninput = () => { sub.disabled = !inp.value.trim(); };
  if (!m.classList.contains('on')) { m.classList.add('on'); pushLayer(closeCreateModal); }
  setTimeout(() => { inp.focus(); inp.select(); }, 60);
}
function closeCreateModal() {
  $('createModal').classList.remove('on');
  createDone = null;
}
$('createForm').onsubmit = e => {
  e.preventDefault();
  const n = $('createIn').value.trim();
  const fn = createDone;
  if (!n || !fn) return;
  if ($('createModal').classList.contains('on') && layers.length) {
    addEventListener('popstate', () => fn(n), { once: true });
    history.back();
  } else {
    closeCreateModal();
    fn(n);
  }
};

/* ---------- Player ---------- */
let queue = [], pos = 0, unshuffled = null, yt = null, wantPlay = false, userPaused = false, seeking = false, triedAlt = false, loadedId = null, fails = 0, radioBusy = false, bgTimers = [], lastBgKick = 0, playSrc = null;
let pendingSeek = 0, restoredDur = 0, resumeSeek = 0, seekHoldSec = 0, seekHoldUntil = 0, lastExplicitZeroSeekAt = 0, lastPlaybackSaveAt = 0;
let trackLoading = false, activeEngine = 'yt', localLoadSeq = 0;
const localAudioEl = $('localAudio');
const cur = () => queue[pos];
let appVol = (() => {
  try {
    const raw = localStorage.getItem('youfy.vol');
    if (raw === null || raw === '') return 100;
    const v = Number(raw);
    return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 100;
  } catch (_) { return 100; }
})();

/* ---------- Cross-Device Connect State ---------- */
let connectState = null;
let connectDevices = [];
let connectMyUid = '';
let connectOwner = false;
let lastLocalClaimAt = 0;
let lastHandledCommandId = '';
let connectFirstCommandSnap = true;
let remoteOptimisticPlaying = null;
let remoteOptimisticUntil = 0;
let remoteOptimisticPos = null;
let remoteOptimisticPosUntil = 0;
let lastRemoteDisplayedId = '';
let remoteSlideDir = 0;
let lastConnectAudioSrc = null;

/* ---------- Youfy Jam (Gemeinsam live hören) ---------- */
let activeJamData = null;
let jamItemsList = [];
let jamApplyingSync = false;
let jamSyncSuppressUntil = 0;
let jamSkipNextPublish = false;
let jamPublishTimer = 0;

const isJamActive = () => Boolean(activeJamData && activeJamData.status === 'live');
const isJamHost = () => {
  const myId = window.YoufyFB?.getAccount?.()?.accountId || '';
  return Boolean(isJamActive() && myId && activeJamData.hostAccountId === myId);
};
function markSeekHold(sec, ms = 2600) {
  const s = Math.max(0, Number(sec) || 0);
  if (s > 0) {
    seekHoldSec = s;
    seekHoldUntil = Date.now() + ms;
  } else {
    seekHoldSec = 0;
    seekHoldUntil = 0;
  }
}
function getAuthoritativePositionSec() {
  const t = cur();
  if (!t) return 0;
  if (loadedId !== t.id) return Math.max(0, pendingSeek || 0);
  const raw = Math.max(0, Number(getCurTime()) || 0);
  if (resumeSeek > 0 && (raw < 0.8 || trackLoading || Math.abs(raw - resumeSeek) > 1.8)) {
    return resumeSeek;
  }
  if (pendingSeek > 0 && (!wantPlay || userPaused) && (raw < 0.8 || Math.abs(raw - pendingSeek) > 1.8)) {
    return pendingSeek;
  }
  if (seekHoldUntil > Date.now() && seekHoldSec > 0 && (raw < 0.8 || Math.abs(raw - seekHoldSec) > 1.8)) {
    return seekHoldSec;
  }
  if (raw < 0.5 && isJamActive() && activeJamData?.track?.id === t.id && Date.now() - lastExplicitZeroSeekAt > 3000) {
    const ytSt = activeEngine === 'yt' ? yt?.getPlayerState?.() : null;
    const notStarted = activeEngine === 'yt' ? (!yt || ytSt === -1 || ytSt === 5 || ytSt === 3) : (!localAudioEl?.src || localAudioEl.readyState < 2);
    if (notStarted) {
      const base = Math.max(0, Number(activeJamData.positionSec) || 0);
      const elapsed = activeJamData.playing && activeJamData.updatedMs ? Math.max(0, (Date.now() - activeJamData.updatedMs) / 1000) : 0;
      const dur = Math.max(0, Number(activeJamData.durationSec) || getCurDur() || 0);
      const est = dur > 0 ? Math.min(Math.max(0, dur - 0.5), base + elapsed) : (base + elapsed);
      if (est > 0.5) return est;
    }
  }
  return raw;
}
function getJamSeedSnapshot() {
  const t = cur();
  return {
    playing: Boolean(t && wantPlay && !userPaused),
    track: t,
    queue,
    pos,
    positionSec: getAuthoritativePositionSec(),
    durationSec: getCurDur() || restoredDur || 0,
    shuffle: db.shuffle,
    repeat: db.repeat
  };
}
function publishJamAfterAction(actionLabel = 'sync', immediate = true) {
  if (jamApplyingSync || !isJamActive()) return;
  clearTimeout(jamPublishTimer);
  const run = () => {
    if (!isJamActive()) return;
    window.YoufyFB?.publishJamState?.(getJamSeedSnapshot(), actionLabel);
  };
  if (immediate) run();
  else jamPublishTimer = setTimeout(run, 180);
}

function isConnectSessionOnline(uid) {
  if (!uid) return false;
  if (uid === connectMyUid) return true;
  const d = connectDevices.find(x => x.uid === uid);
  return Boolean(d && d.lastSeenMs && Date.now() - d.lastSeenMs < 4 * 60 * 1000);
}
function isConnectRemoteActive() {
  if (isJamActive()) return false;
  if (!connectState?.track?.id || !connectState.activeDeviceId) return false;
  if (connectMyUid && connectState.activeDeviceId === connectMyUid) return false;
  const age = connectState.updatedMs ? (Date.now() - connectState.updatedMs) : 0;
  if (!connectState.playing && age > 12 * 3600 * 1000) return false;
  return true;
}
function isRemoteTargetOnlineForAutoPlay() {
  if (!isConnectRemoteActive()) return false;
  if (isConnectSessionOnline(connectState.activeDeviceId)) return true;
  const age = connectState.updatedMs ? (Date.now() - connectState.updatedMs) : (Date.now() - (connectState.syncedAt || 0));
  return Boolean(connectState.playing && age < 3 * 60 * 1000);
}
function guessDeviceKind(label) {
  const s = String(label || '').toLowerCase();
  if (/youfy app|android|ios|iphone|ipad|mobile|smartphone|handy/.test(s)) return 'mobile';
  return 'desktop';
}
const uiCur = () => isConnectRemoteActive() ? connectState.track : cur();
const uiQueue = () => isConnectRemoteActive() ? (Array.isArray(connectState.queue) && connectState.queue.length ? connectState.queue : (connectState.track ? [connectState.track] : [])) : queue;
const uiPos = () => {
  if (!isConnectRemoteActive()) return pos;
  const q = uiQueue();
  return q.length ? Math.max(0, Math.min(q.length - 1, Math.floor(Number(connectState.pos) || 0))) : 0;
};
function uiIsPlaying() {
  if (!isConnectRemoteActive()) return Boolean(cur() && wantPlay && !userPaused);
  if (Date.now() < remoteOptimisticUntil && remoteOptimisticPlaying !== null) return remoteOptimisticPlaying;
  return Boolean(connectState?.playing);
}
function uiCurDur() {
  if (isConnectRemoteActive()) return Math.max(0, Number(connectState?.durationSec) || 0);
  return getCurDur() || restoredDur || 0;
}
function uiCurTime() {
  if (!isConnectRemoteActive()) return getAuthoritativePositionSec();
  if (Date.now() < remoteOptimisticPosUntil && remoteOptimisticPos !== null) return remoteOptimisticPos;
  const base = Math.max(0, Number(connectState?.positionSec) || 0);
  const playingNow = Boolean(connectState?.playing);
  const elapsed = playingNow && connectState?.syncedAt ? Math.max(0, (Date.now() - connectState.syncedAt) / 1000) : 0;
  const dur = uiCurDur();
  return dur > 0 ? Math.min(dur, base + elapsed) : (base + elapsed);
}
const uiShuffle = () => isConnectRemoteActive() ? Boolean(connectState?.shuffle) : db.shuffle;
const uiRepeat = () => isConnectRemoteActive() ? (connectState?.repeat || 'off') : db.repeat;
const uiVolume = () => {
  if (!isConnectRemoteActive()) return appVol;
  const raw = connectState?.volume;
  if (raw === null || raw === undefined || raw === '') return 100;
  const v = Number(raw);
  return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 100;
};

function getConnectSnapshotPayload() {
  const t = cur();
  return {
    isOwner: Boolean(connectOwner && t && connectMyUid),
    playing: Boolean(t && wantPlay && !userPaused),
    track: t,
    queue,
    pos,
    positionSec: getAuthoritativePositionSec(),
    durationSec: getCurDur() || restoredDur || 0,
    volume: appVol,
    shuffle: db.shuffle,
    repeat: db.repeat
  };
}
function pauseLocalForRemote() {
  connectOwner = false;
  trackLoading = false;
  wantPlay = false;
  userPaused = true;
  cancelSleepFade(true);
  try { yt?.pauseVideo?.(); } catch (_) {}
  try { localAudioEl?.pause?.(); } catch (_) {}
  keep(false);
}
function sendRemoteCmd(type, extra = {}) {
  if (!connectState?.activeDeviceId) return;
  window.YoufyFB?.sendConnectCommand?.({
    targetDeviceId: connectState.activeDeviceId,
    type,
    ...extra
  });
}
function setRemoteOptimisticPlay(val) {
  remoteOptimisticPlaying = Boolean(val);
  remoteOptimisticUntil = Date.now() + 2600;
  setPlaying();
  if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
}
function setRemoteOptimisticSeek(sec) {
  remoteOptimisticPos = Math.max(0, Number(sec) || 0);
  remoteOptimisticPosUntil = Date.now() + 2200;
  progress(remoteOptimisticPos, uiCurDur());
}

function getCurDur() {
  if (activeEngine === 'local' && localAudioEl) {
    const d = Number(localAudioEl.duration || 0);
    return Number.isFinite(d) ? d : 0;
  }
  return yt?.getDuration?.() || 0;
}
function getCurTime() {
  if (activeEngine === 'local' && localAudioEl) {
    return Number(localAudioEl.currentTime || 0) || 0;
  }
  return yt?.getCurrentTime?.() || 0;
}
function seekPlayerTo(s) {
  const target = Math.max(0, Number(s) || 0);
  if (activeEngine === 'local' && localAudioEl) {
    try { localAudioEl.currentTime = target; } catch (_) {}
  } else {
    try { yt?.seekTo?.(target, true); } catch (_) {}
  }
}
function getPlayerVol() {
  if (activeEngine === 'local' && localAudioEl) {
    return Math.round((localAudioEl.volume ?? 1) * 100);
  }
  try {
    const v = yt?.getVolume?.();
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  } catch (_) {}
  return appVol;
}
let jamDuckFactor = 1, jamDuckAnimTimer = 0, jamDuckHoldTimer = 0, jamDuckHoldUntil = 0;
function setPlayerVol(v) {
  const rawPct = Math.max(0, Math.min(100, Number(v) || 0));
  const pct = sleepFadeTimer ? rawPct : (rawPct * jamDuckFactor);
  if (localAudioEl) localAudioEl.volume = pct / 100;
  try { yt?.setVolume?.(Math.round(pct)); } catch (_) {}
}
function animateJamDuck(targetFactor, durationMs) {
  if (jamDuckAnimTimer) { clearInterval(jamDuckAnimTimer); jamDuckAnimTimer = 0; }
  const startFactor = jamDuckFactor;
  if (Math.abs(startFactor - targetFactor) < 0.005 || durationMs <= 0) {
    jamDuckFactor = targetFactor;
    if (!sleepFadeTimer) setPlayerVol(appVol);
    return;
  }
  const startTime = Date.now();
  jamDuckAnimTimer = setInterval(() => {
    const t = Math.min(1, (Date.now() - startTime) / durationMs);
    const eased = targetFactor < startFactor
      ? (1 - Math.pow(1 - t, 2.2))
      : (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    jamDuckFactor = startFactor + (targetFactor - startFactor) * eased;
    if (!sleepFadeTimer) setPlayerVol(appVol);
    if (t >= 1) {
      jamDuckFactor = targetFactor;
      clearInterval(jamDuckAnimTimer);
      jamDuckAnimTimer = 0;
      if (!sleepFadeTimer) setPlayerVol(appVol);
    }
  }, 32);
}
function duckMusicForJamSound(durationMs) {
  const holdMs = Math.max(500, Number(durationMs || 0) - 280);
  const targetUntil = Date.now() + holdMs;
  if (targetUntil > jamDuckHoldUntil) jamDuckHoldUntil = targetUntil;
  clearTimeout(jamDuckHoldTimer);
  if (!sleepFadeTimer) animateJamDuck(0.2, 220);
  const waitMs = Math.max(150, jamDuckHoldUntil - Date.now());
  jamDuckHoldTimer = setTimeout(() => {
    const left = jamDuckHoldUntil - Date.now();
    if (left > 40) {
      duckMusicForJamSound(left + 280);
      return;
    }
    animateJamDuck(1, 650);
  }, waitMs);
}
function beginJamEndDuck(maxHoldMs = 10000) {
  const targetUntil = Date.now() + Math.max(1200, Number(maxHoldMs || 0));
  if (targetUntil > jamDuckHoldUntil) jamDuckHoldUntil = targetUntil;
  clearTimeout(jamDuckHoldTimer);
  if (!sleepFadeTimer) animateJamDuck(0.2, 200);
  jamDuckHoldTimer = setTimeout(() => {
    finishJamEndDuck();
  }, Math.max(1200, jamDuckHoldUntil - Date.now()));
}
function finishJamEndDuck() {
  jamDuckHoldUntil = 0;
  clearTimeout(jamDuckHoldTimer);
  jamDuckHoldTimer = 0;
  if (!sleepFadeTimer) animateJamDuck(1, 650);
}
function setAppVolume(v) {
  appVol = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  sleepFadeRestoreVol = appVol;
  try { localStorage.setItem('youfy.vol', String(appVol)); } catch (_) {}
  setPlayerVol(appVol);
}

if (localAudioEl) {
  localAudioEl.addEventListener('loadstart', () => {
    if (activeEngine !== 'local') return;
    trackLoading = true;
    setPlaying();
  });
  localAudioEl.addEventListener('waiting', () => {
    if (activeEngine !== 'local') return;
    trackLoading = true;
    setPlaying();
  });
  localAudioEl.addEventListener('canplay', () => {
    if (activeEngine !== 'local') return;
    if (trackLoading) { trackLoading = false; setPlaying(); }
  });
  localAudioEl.addEventListener('playing', () => {
    if (activeEngine !== 'local') return;
    trackLoading = false; wantPlay = true; userPaused = false; fails = 0; keep(true);
    let hadResumeSeek = false;
    if (resumeSeek > 0) {
      hadResumeSeek = true;
      const s = resumeSeek; resumeSeek = 0; restoredDur = 0;
      try {
        if (Math.abs((localAudioEl.currentTime || 0) - s) > 1.8) {
          markSeekHold(s);
          localAudioEl.currentTime = s;
        }
      } catch (_) {}
    } else {
      restoredDur = 0;
    }
    setPlaying();
    savePlayback();
    if (isJamActive() && isJamHost() && !jamApplyingSync && !hadResumeSeek && Date.now() >= jamSyncSuppressUntil && !(activeJamData?.durationSec > 0) && (localAudioEl.duration || 0) > 0) {
      publishJamAfterAction('sync', false);
    }
  });
  localAudioEl.addEventListener('pause', () => {
    if (activeEngine !== 'local' || localAudioEl.ended) return;
    tickListeningTime();
    trackLoading = false; wantPlay = false; keep(false); setPlaying(); savePlayback();
    lastListenTickMs = 0;
    flushListeningTime(true);
  });
  localAudioEl.addEventListener('ended', () => {
    if (activeEngine !== 'local') return;
    tickListeningTime();
    trackLoading = false;
    lastListenTickMs = 0;
    flushListeningTime(true);
    if (sleepMode === 'end') {
      clearSleepTimer(false);
      pause(true);
      try { localAudioEl.currentTime = 0; } catch (_) {}
      toast('Sleeptimer abgelaufen');
      return;
    }
    next(true);
  });
  localAudioEl.addEventListener('error', () => {
    if (activeEngine !== 'local') return;
    trackLoading = false;
    const t = cur();
    toast(t ? `„${t.title}“ ist offline nicht abspielbar.` : 'Offline-Wiedergabe fehlgeschlagen.');
    if (isNetOfflineNow()) playNoInternetSound();
    if (++fails < 4 && pos < queue.length - 1) next(false); else pause(true);
  });
}

function clearPlaybackStorage() {
  try { localStorage.removeItem(PLAY_KEY); } catch (_) {}
}
function savePlayback(forceTime, forceDur) {
  const t = cur();
  if (!t || !queue.length) return;
  let time = Number.isFinite(forceTime) ? Math.max(0, forceTime) : pendingSeek;
  let dur = Number.isFinite(forceDur) ? Math.max(0, forceDur) : restoredDur;
  if (loadedId === t.id && (activeEngine === 'local' || yt)) {
    try {
      const curDur = Number(getCurDur() || 0);
      const curPos = Number(getCurTime() || 0);
      if (!Number.isFinite(forceDur) && curDur > 0) dur = curDur;
      if (!Number.isFinite(forceTime) && (!pendingSeek || curPos > 0.5)) time = curPos;
    } catch (_) {}
  }
  if (dur > 0) time = Math.min(time, dur);
  const start = Math.max(0, pos - 20);
  const savedQueue = queue.slice(start, start + 100).map(x => ({
    id: x.id,
    title: x.title || '',
    artist: x.artist || '',
    cover: x.cover || '',
    ...(x.albumId ? { albumId: x.albumId } : {})
  }));
  const savedPos = pos - start;
  const slimSrc = playSrc ? {
    type: playSrc.type,
    id: playSrc.id,
    ...(playSrc.type === 'shared' && playSrc.data ? {
      data: {
        title: playSrc.data.title || '',
        subtitle: playSrc.data.subtitle || '',
        cover: playSrc.data.cover || '',
        tracks: (playSrc.data.tracks || []).slice(0, 80)
      }
    } : {})
  } : null;
  try {
    localStorage.setItem(PLAY_KEY, JSON.stringify({
      queue: savedQueue,
      pos: savedPos,
      time,
      dur,
      from: $('nowFrom')?.textContent || 'Youfy',
      src: slimSrc,
      savedAt: Date.now()
    }));
    lastPlaybackSaveAt = Date.now();
  } catch (_) {}
}
function restorePlayback() {
  try {
    const raw = JSON.parse(localStorage.getItem(PLAY_KEY) || 'null');
    if (!raw || !Array.isArray(raw.queue) || !raw.queue.length) return;
    const cleanQ = raw.queue.filter(x => x && x.id && x.title);
    if (!cleanQ.length) return;
    queue = cleanQ;
    pos = Math.max(0, Math.min(cleanQ.length - 1, Number(raw.pos) || 0));
    unshuffled = null;
    playSrc = raw.src || null;
    setNowFrom(raw.from || 'Youfy', playSrc);
    pendingSeek = Math.max(0, Number(raw.time) || 0);
    restoredDur = Math.max(0, Number(raw.dur) || 0);
    if (restoredDur > 0 && pendingSeek > restoredDur) pendingSeek = restoredDur;
    wantPlay = false;
    userPaused = true;
    trackLoading = false;
    loadedId = null;
    showTrack();
  } catch (_) {}
}

let sleepMode = null, sleepEndAt = 0, sleepTimerId = 0, sleepPreset = '';
let sleepFadeTimer = 0, sleepFadeRestoreVol = appVol;
function cancelSleepFade(restore = true) {
  if (sleepFadeTimer) {
    clearInterval(sleepFadeTimer);
    sleepFadeTimer = 0;
  }
  if (restore) setPlayerVol(sleepFadeRestoreVol ?? appVol);
}
function clearSleepTimer(notify = false) {
  clearTimeout(sleepTimerId);
  sleepTimerId = 0;
  sleepMode = null;
  sleepEndAt = 0;
  sleepPreset = '';
  if (notify) {
    cancelSleepFade(true);
    toast('Sleeptimer deaktiviert');
  }
}
function startSleepFadeOut() {
  if (sleepFadeTimer) return;
  if (!wantPlay || userPaused || (activeEngine === 'yt' && !yt) || !cur()) {
    pause(true);
    toast('Sleeptimer abgelaufen');
    return;
  }
  let startVol = getPlayerVol();
  if (!(startVol > 0)) startVol = 100;
  sleepFadeRestoreVol = startVol;
  const FADE_MS = 6500;
  const startedAt = Date.now();
  sleepFadeTimer = setInterval(() => {
    const p = Math.min(1, (Date.now() - startedAt) / FADE_MS);
    const vol = Math.max(0, Math.round(startVol * Math.pow(1 - p, 1.85)));
    setPlayerVol(vol);
    if (p >= 1 || !wantPlay || userPaused) {
      clearInterval(sleepFadeTimer);
      sleepFadeTimer = 0;
      pause(true);
      toast('Sleeptimer abgelaufen');
      setTimeout(() => {
        if (!sleepFadeTimer && (!wantPlay || userPaused)) {
          setPlayerVol(sleepFadeRestoreVol || 100);
        }
      }, 260);
    }
  }, 80);
}
function triggerSleepTimer() {
  clearSleepTimer(false);
  startSleepFadeOut();
}
function setSleepTimerOption(val) {
  clearTimeout(sleepTimerId);
  sleepTimerId = 0;
  cancelSleepFade(true);
  if (val === 'end') {
    sleepMode = 'end';
    sleepEndAt = 0;
    sleepPreset = 'end';
    toast('Sleeptimer: Am Ende des Songs');
    return;
  }
  const mins = Math.max(1, Number(val) || 0);
  sleepMode = 'timer';
  sleepPreset = String(mins);
  sleepEndAt = Date.now() + mins * 60000;
  sleepTimerId = setTimeout(triggerSleepTimer, mins * 60000);
  toast(`Sleeptimer auf ${mins === 60 ? '1 Stunde' : mins + ' Minuten'} eingestellt`);
}

function hardenIframe(p) {
  try {
    const f = p?.getIframe?.();
    if (!f) return;
    f.removeAttribute('allowfullscreen');
    f.setAttribute('allow', 'autoplay; encrypted-media');
    f.setAttribute('tabindex', '-1');
    f.setAttribute('aria-hidden', 'true');
    f.setAttribute('disablepictureinpicture', '');
  } catch (_) {}
}

const tag = document.createElement('script');
tag.src = 'https://www.youtube.com/iframe_api';
tag.onerror = () => toast('YouTube-Player lädt nicht (Werbeblocker?).');
document.head.appendChild(tag);
window.onYouTubeIframeAPIReady = () => {
  const p = new YT.Player('yt', {
    width: 1, height: 1,
    playerVars: {
      playsinline: 1,
      controls: 0,
      disablekb: 1,
      fs: 0,
      iv_load_policy: 3,
      modestbranding: 1,
      rel: 0,
      origin: location.origin
    },
    events: {
      onReady: () => {
        yt = p; hardenIframe(p); setPlayerVol(appVol);
        if (wantPlay && cur() && activeEngine === 'yt' && !isConnectRemoteActive()) {
          const s = pendingSeek > 0 ? pendingSeek : (resumeSeek > 0 ? resumeSeek : 0);
          pendingSeek = 0;
          if (!(s > 0)) restoredDur = 0;
          if (isJamActive() && loadedId === cur()?.id && activeJamData?.track?.id === cur()?.id) {
            jamSkipNextPublish = true;
          }
          loadCurrent(s);
        }
      },
      onStateChange: onState,
      onError: onError
    }
  });
  hardenIframe(p);
};

/* Unhörbare -90dB Keep-Alive-Tonspur + WebAudio: verhindert Tab-Einfrieren beim Verlassen der Seite */
let audioCtx = null;
function ensureAudioCtx() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) {
      audioCtx = new AC();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.00003;
      osc.frequency.value = 24;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  } catch (_) {}
}
(function silent() {
  const rate = 8000, samples = rate * 20, dataBytes = samples * 2, b = new DataView(new ArrayBuffer(44 + dataBytes));
  const w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); b.setUint32(4, 36 + dataBytes, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true);
  b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true);
  w(36, 'data'); b.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples; i++) b.setInt16(44 + i * 2, (i & 1) ? 1 : -1, true);
  $('keep').src = URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }));
})();
const keep = on => {
  if (on && db.settings.keepAlive !== false) {
    ensureAudioCtx();
    $('keep').play().catch(() => {});
  } else {
    $('keep').pause();
  }
};

// In der Android-App bedeutet eine unerwartete Pause: eine andere App will den Ton
const IN_APP = !!window.YoufyAndroid;
let lastLoadAt = 0;
let bufferStartedAt = 0;
let lastBufferProbeAt = 0;
let offlineAbortBusy = false;
let mediaOfflineSoundArmedUntil = 0;
let lastMediaArmAt = 0;
let lastMediaSeekAt = 0;
function armMediaOfflineSound(ms = 18000, isSeek = false) {
  const now = Date.now();
  mediaOfflineSoundArmedUntil = now + ms;
  lastMediaArmAt = now;
  if (isSeek) lastMediaSeekAt = now;
}
function disarmMediaOfflineSound() {
  mediaOfflineSoundArmedUntil = 0;
}
function isMediaOfflineSoundArmed() {
  return Date.now() < mediaOfflineSoundArmedUntil;
}
async function handleOfflineBufferAbort() {
  if (offlineAbortBusy || activeEngine !== 'yt' || !wantPlay || userPaused) return;
  const t = cur();
  if (!t || !isNetOfflineNow()) return;
  offlineAbortBusy = true;
  const seq = localLoadSeq;
  try {
    const seekSec = resumeSeek > 0 ? resumeSeek : (pendingSeek > 0 ? pendingSeek : Math.max(0, getCurTime()));
    if (await tryPlayLocalAudio(t, seekSec, seq)) return;
    if (cur() !== t || seq !== localLoadSeq || !wantPlay || userPaused) return;
    trackLoading = false;
    wantPlay = false;
    userPaused = true;
    bufferStartedAt = 0;
    try { yt?.pauseVideo?.(); } catch (_) {}
    keep(false);
    setPlaying();
    toast(`„${t.title}“ ist offline nicht verfügbar.`);
    playNoInternetSound();
  } finally {
    offlineAbortBusy = false;
  }
}

function kickPlayback() {
  if (!wantPlay || userPaused || !cur()) return;
  if (activeEngine === 'local') {
    keep(true);
    if (localAudioEl?.paused && localAudioEl.src) localAudioEl.play().catch(() => {});
    return;
  }
  if (!yt) return;
  const now = Date.now();
  if (now - lastBgKick < 250) return;
  lastBgKick = now;
  keep(true);
  try {
    const st = yt.getPlayerState?.();
    if (IN_APP && st === YT.PlayerState.PAUSED && Date.now() - lastLoadAt > 1500) return;
    if (st !== YT.PlayerState.PLAYING && st !== YT.PlayerState.BUFFERING) {
      yt.playVideo();
    }
  } catch (_) {}
}
function scheduleBgResume() {
  while (bgTimers.length) clearTimeout(bgTimers.pop());
  if (!wantPlay || userPaused) return;
  kickPlayback();
  for (const delay of [150, 450, 1000]) {
    bgTimers.push(setTimeout(() => { if (wantPlay && !userPaused) kickPlayback(); }, delay));
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    tickListeningTime();
    flushListeningTime(true);
    savePlayback();
    pauseAnimatedCover();
  } else if ($('now')?.classList.contains('on')) {
    refreshAnimatedCoverForCurrent();
  }
  if (wantPlay && !userPaused) scheduleBgResume();
});
addEventListener('pagehide', () => { tickListeningTime(); flushListeningTime(true); savePlayback(); if (wantPlay && !userPaused) scheduleBgResume(); });
addEventListener('beforeunload', () => { tickListeningTime(); flushListeningTime(true); savePlayback(); });
addEventListener('pageshow', () => { if (wantPlay && !userPaused) scheduleBgResume(); });
addEventListener('focus', () => { if (wantPlay && !userPaused) scheduleBgResume(); });

function setNowFrom(from, src) {
  $('nowFrom').textContent = from || 'Youfy';
  const lbl = $('nowFromLabel');
  if (!lbl) return;
  lbl.textContent = src?.type === 'jam' ? 'Wiedergabe im Youfy Jam'
    : src?.type === 'artist' ? 'Wiedergabe aus Künstler*in'
    : (src?.type === 'playlist' || src?.type === 'own' || src?.type === 'liked' || src?.type === 'shared') ? 'Wiedergabe aus Playlist'
    : src?.type === 'genre' ? 'Wiedergabe aus Genre'
    : 'Wiedergabe aus';
}
function play(list, index = 0, from = 'Youfy', src = null) {
  disarmMediaOfflineSound();
  if (!list?.length) return;
  if (isRemoteTargetOnlineForAutoPlay()) {
    const cleanQ = list.map(t => ({
      id: t.id, title: t.title || 'Song', artist: t.artist || '', cover: t.cover || ''
    })).filter(x => x.id);
    if (!cleanQ.length) return;
    const targetIdx = Math.max(0, Math.min(cleanQ.length - 1, index));
    const targetTrack = cleanQ[targetIdx];
    remoteOptimisticPlaying = true;
    remoteOptimisticUntil = Date.now() + 2600;
    remoteOptimisticPos = 0;
    remoteOptimisticPosUntil = Date.now() + 2200;
    connectState = {
      ...(connectState || {}),
      playing: true,
      track: targetTrack,
      queue: cleanQ,
      pos: targetIdx,
      positionSec: 0,
      syncedAt: Date.now()
    };
    showTrack();
    renderQueue();
    sendRemoteCmd('playList', { queue: cleanQ, pos: targetIdx, track: targetTrack });
    if (tab === 'library') renderLibrary();
    return;
  }
  pendingSeek = 0; restoredDur = 0; resumeSeek = 0; markSeekHold(0);
  connectOwner = true;
  lastLocalClaimAt = Date.now();
  queue = list.slice(); unshuffled = null; pos = index;
  playSrc = isJamActive() ? { type: 'jam', id: activeJamData.jamId } : src;
  if (db.shuffle) shuffleQueue();
  setNowFrom(isJamActive() ? (activeJamData.hostDisplayName ? 'Jam mit ' + activeJamData.hostDisplayName : 'Youfy Jam') : from, playSrc);
  fails = 0;
  if (!jamApplyingSync) jamSyncSuppressUntil = 0;
  loadCurrent(0);
  if (tab === 'library') renderLibrary();
}
async function tryPlayLocalAudio(t, startAt, seq) {
  if (!localAudioEl) return false;
  const url = await window.YoufyCache?.getPlayableAudioUrl?.(t.id);
  if (seq !== localLoadSeq || cur()?.id !== t.id || !wantPlay || userPaused) return false;
  if (!url) return false;
  activeEngine = 'local';
  try { yt?.pauseVideo?.(); } catch (_) {}
  setPlayerVol(sleepFadeRestoreVol ?? appVol);
  localAudioEl.src = url;
  if (startAt > 0) {
    resumeSeek = startAt;
    localAudioEl.addEventListener('loadedmetadata', () => {
      if (seq === localLoadSeq && resumeSeek > 0) {
        try { localAudioEl.currentTime = resumeSeek; } catch (_) {}
      }
    }, { once: true });
  }
  try {
    await localAudioEl.play();
    trackLoading = false;
    setPlaying();
    return true;
  } catch (_) {
    if (seq === localLoadSeq) {
      trackLoading = false;
      setPlaying();
    }
    return false;
  }
}
function loadCurrent(startAt = 0) {
  const t = cur(); if (!t) return;
  tickListeningTime();
  lastListenTickMs = 0;
  flushListeningTime(true);
  cancelSleepFade(true);
  connectOwner = true;
  lastLocalClaimAt = Date.now();
  const seq = ++localLoadSeq;
  try { localAudioEl?.pause?.(); } catch (_) {}
  trackLoading = true; wantPlay = true; userPaused = false; triedAlt = false; loadedId = t.id;
  resumeSeek = startAt > 0 ? startAt : 0;
  markSeekHold(resumeSeek);
  keep(true);
  lastLoadAt = Date.now();
  const isOffline = isNetOfflineNow();
  bufferStartedAt = isOffline ? 0 : Date.now();
  if (isOffline) {
    activeEngine = 'local';
    try { yt?.pauseVideo?.(); } catch (_) {}
    tryPlayLocalAudio(t, startAt, seq).then(ok => {
      if (!ok && seq === localLoadSeq && cur()?.id === t.id) {
        trackLoading = false; wantPlay = false; userPaused = true; activeEngine = 'yt'; bufferStartedAt = 0;
        setPlaying();
        toast(`„${t.title}“ ist offline nicht verfügbar.`);
        playNoInternetSound();
      }
    });
  } else {
    activeEngine = 'yt';
    if (yt) {
      setPlayerVol(appVol);
      if (startAt > 0) yt.loadVideoById({ videoId: t.id, startSeconds: Math.floor(startAt) });
      else yt.loadVideoById(t.id);
    }
    if (window.YoufyNet?.isStreamEnabled?.()) {
      window.YoufyCache?.cacheAudio?.(t.id, true);
    }
  }
  window.YoufyCache?.put?.(t.id, { track: t });
  if (t.cover) window.YoufyCache?.cacheCover?.(t.id, hqCover(t.cover, 720, true));
  const nxt = queue[pos + 1];
  if (nxt?.cover) window.YoufyCache?.cacheCover?.(nxt.id, hqCover(nxt.cover, 720, true));
  if (!db.settings.privateSession) { db.recent = [t, ...db.recent.filter(x => x.id !== t.id)].slice(0, 30); save(); paintHomeRecent(true); }
  showTrack();
  if (startAt > 0) progress(startAt, restoredDur || 0);
  savePlayback(startAt, restoredDur || 0);
  fillQueue();
  window.YoufyFB?.publishActivity?.();
  window.YoufyFB?.publishConnectPlayback?.(true);
  const skipPub = jamSkipNextPublish;
  jamSkipNextPublish = false;
  if (isJamActive() && !jamApplyingSync && !skipPub) publishJamAfterAction('play', true);
}
function toggle() {
  if (isConnectRemoteActive()) {
    const nextPlay = !uiIsPlaying();
    if (nextPlay && !isConnectSessionOnline(connectState.activeDeviceId)) {
      takeOverConnectPlayback(true);
      return;
    }
    setRemoteOptimisticPlay(nextPlay);
    sendRemoteCmd(nextPlay ? 'play' : 'pause');
    return;
  }
  if (!cur()) return;
  if (loadedId !== cur().id) {
    const s = pendingSeek > 0 ? pendingSeek : (resumeSeek > 0 ? resumeSeek : 0);
    pendingSeek = 0;
    if (!jamApplyingSync) jamSyncSuppressUntil = 0;
    return loadCurrent(s);
  }
  if (wantPlay && !userPaused) pause(true); else resume();
}
function resume() {
  if (isConnectRemoteActive()) {
    if (isNetOfflineNow()) {
      toast('Du bist offline.');
      playNoInternetSound();
      return;
    }
    if (!isConnectSessionOnline(connectState.activeDeviceId)) {
      takeOverConnectPlayback(true);
      return;
    }
    setRemoteOptimisticPlay(true);
    sendRemoteCmd('play');
    return;
  }
  const t = cur(); if (!t) return;
  cancelSleepFade(true);
  connectOwner = true;
  lastLocalClaimAt = Date.now();
  if (loadedId !== t.id) {
    const s = pendingSeek > 0 ? pendingSeek : (resumeSeek > 0 ? resumeSeek : 0);
    pendingSeek = 0;
    if (!jamApplyingSync) jamSyncSuppressUntil = 0;
    return loadCurrent(s);
  }
  if (activeEngine === 'local' && localAudioEl?.src) {
    wantPlay = true; userPaused = false; keep(true);
    trackLoading = localAudioEl.readyState < 3;
    if (pendingSeek > 0) {
      const s = pendingSeek; pendingSeek = 0; resumeSeek = s; markSeekHold(s);
      try { localAudioEl.currentTime = s; } catch (_) {}
    } else {
      const curPos = Number(localAudioEl.currentTime || 0) || 0;
      if (curPos > 1.8 && localAudioEl.paused) {
        if (!(resumeSeek > 0)) resumeSeek = curPos;
        markSeekHold(resumeSeek);
      }
    }
    setPlaying();
    localAudioEl.play().then(() => { trackLoading = false; setPlaying(); }).catch(() => { trackLoading = false; setPlaying(); });
    window.YoufyFB?.publishActivity?.();
    window.YoufyFB?.publishConnectPlayback?.(true);
    if (isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('play', true); }
    return;
  }
  if (activeEngine !== 'local' && isNetOfflineNow()) {
    const s = pendingSeek > 0 ? pendingSeek : (resumeSeek > 0 ? resumeSeek : getCurTime());
    pendingSeek = 0;
    return loadCurrent(s);
  }
  if (!yt) { wantPlay = true; userPaused = false; trackLoading = true; setPlaying(); return; }
  wantPlay = true; userPaused = false; keep(true);
  const ytSt = yt.getPlayerState?.();
  trackLoading = ytSt === YT.PlayerState.BUFFERING || ytSt === YT.PlayerState.UNSTARTED || ytSt === YT.PlayerState.CUED;
  if (pendingSeek > 0) {
    const s = pendingSeek; pendingSeek = 0; resumeSeek = s; markSeekHold(s);
    try { yt.seekTo(s, true); } catch (_) {}
  } else {
    const curPos = Number(yt.getCurrentTime?.() || 0) || 0;
    if (curPos < 0.5 && isJamActive() && activeJamData?.track?.id === t.id && (activeJamData.positionSec || 0) > 1.8 && (ytSt === -1 || ytSt === 5)) {
      const base = Math.max(0, Number(activeJamData.positionSec) || 0);
      const elapsed = activeJamData.playing && activeJamData.updatedMs ? Math.max(0, (Date.now() - activeJamData.updatedMs) / 1000) : 0;
      const dur = Math.max(0, Number(activeJamData.durationSec) || getCurDur() || 0);
      const s = dur > 0 ? Math.min(Math.max(0, dur - 0.5), base + elapsed) : (base + elapsed);
      resumeSeek = s; markSeekHold(s);
      try { yt.seekTo(s, true); } catch (_) {}
    } else if (curPos > 1.8 && ytSt !== YT.PlayerState.PLAYING) {
      if (!(resumeSeek > 0)) resumeSeek = curPos;
      markSeekHold(resumeSeek);
    }
  }
  yt.playVideo(); setPlaying();
  window.YoufyFB?.publishActivity?.();
  window.YoufyFB?.publishConnectPlayback?.(true);
  if (isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('play', true); }
}
function pause(byUser = true) {
  if (isConnectRemoteActive()) {
    setRemoteOptimisticPlay(false);
    sendRemoteCmd('pause');
    return;
  }
  tickListeningTime();
  const curPosBeforePause = getAuthoritativePositionSec();
  if (byUser) userPaused = true;
  trackLoading = false; wantPlay = false;
  lastListenTickMs = 0;
  if (loadedId === cur()?.id && curPosBeforePause > 0.5 && getCurTime() < 0.5) {
    pendingSeek = curPosBeforePause;
    resumeSeek = curPosBeforePause;
    markSeekHold(curPosBeforePause);
  }
  try { yt?.pauseVideo?.(); } catch (_) {}
  try { localAudioEl?.pause?.(); } catch (_) {}
  keep(false); setPlaying();
  savePlayback(curPosBeforePause);
  flushListeningTime(true);
  window.YoufyFB?.publishActivity?.();
  if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
  if (byUser && isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('pause', true); }
}
function next(auto) {
  if (isConnectRemoteActive() && !auto) {
    if (isNetOfflineNow()) {
      toast('Du bist offline.');
      playNoInternetSound();
      return;
    }
    remoteSlideDir = 1;
    remoteOptimisticPos = 0;
    remoteOptimisticPosUntil = Date.now() + 2000;
    sendRemoteCmd('next');
    return;
  }
  if (!queue.length) return;
  pendingSeek = 0; restoredDur = 0; resumeSeek = 0; markSeekHold(0);
  if (auto && db.repeat === 'one') {
    wantPlay = true; userPaused = false;
    seekPlayerTo(0);
    if (activeEngine === 'local') localAudioEl?.play?.().catch(() => {});
    else yt?.playVideo?.();
    savePlayback(0);
    if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    if (isJamActive() && isJamHost() && !jamApplyingSync) publishJamAfterAction('repeatOne', true);
    return;
  }
  if (pos < queue.length - 1) pos++;
  else if (db.repeat === 'all') pos = 0;
  else {
    if (auto) {
      pause(!isJamActive() || isJamHost());
      seekPlayerTo(0);
      savePlayback(0);
    }
    return;
  }
  if (queue.length > 1) pendingCoverSlideDir = 1;
  if (auto && isJamActive() && !isJamHost()) jamSkipNextPublish = true;
  else if (!jamApplyingSync) jamSyncSuppressUntil = 0;
  loadCurrent(0);
}
function prev() {
  if (isConnectRemoteActive()) {
    if (isNetOfflineNow()) {
      toast('Du bist offline.');
      playNoInternetSound();
      return;
    }
    if (uiCurTime() > 4 || uiPos() === 0) {
      setRemoteOptimisticSeek(0);
    } else {
      remoteSlideDir = -1;
    }
    sendRemoteCmd('prev');
    return;
  }
  if (!queue.length) return;
  const curPos = loadedId === cur()?.id ? getAuthoritativePositionSec() : pendingSeek;
  if (curPos > 4 || pos === 0) {
    pendingSeek = 0; resumeSeek = 0; markSeekHold(0); lastExplicitZeroSeekAt = Date.now();
    if (activeEngine !== 'local' && isNetOfflineNow()) {
      if (!jamApplyingSync) jamSyncSuppressUntil = 0;
      loadCurrent(0);
      return;
    }
    if (loadedId === cur()?.id && (activeEngine === 'local' || yt?.seekTo)) {
      seekPlayerTo(0);
      if (!wantPlay || userPaused) resume();
    } else {
      if (!jamApplyingSync) jamSyncSuppressUntil = 0;
      loadCurrent(0);
    }
    savePlayback(0);
    if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    if (isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('seek', true); }
    return;
  }
  pendingSeek = 0; restoredDur = 0; resumeSeek = 0; markSeekHold(0);
  pendingCoverSlideDir = -1;
  if (!jamApplyingSync) jamSyncSuppressUntil = 0;
  pos--; loadCurrent(0);
}
/* Autoplay: am Ende der Queue ähnliche Songs nachladen */
async function fillQueue() {
  if (!db.settings.autoplay || radioBusy || db.repeat !== 'off' || pos < queue.length - 2 || !cur()) return;
  if (isJamActive() && !isJamHost()) return;
  radioBusy = true;
  const q = queue, seed = cur().id;
  try {
    const cached = await window.YoufyCache?.get?.(seed);
    let tracks = Array.isArray(cached?.radio) && cached.radio.length ? cached.radio : null;
    if (!tracks && !window.YoufyNet?.isOffline?.()) {
      const d = await api({ mode:'radio', id:seed });
      tracks = d?.tracks || [];
      if (tracks.length) window.YoufyCache?.put?.(seed, { track: cur(), radio: tracks.slice(0, 20) });
    }
    if (q === queue && tracks?.length) {
      const have = new Set(queue.map(t => t.id));
      const added = tracks.filter(t => !have.has(t.id)).slice(0, 15);
      if (added.length) {
        queue.push(...added);
        renderQueue();
        savePlayback();
        if (connectOwner) window.YoufyFB?.publishConnectPlayback?.();
        if (isJamActive() && isJamHost() && !jamApplyingSync) publishJamAfterAction('queueAdd', true);
      }
    }
  } catch (_) {}
  radioBusy = false;
}
function onState(e) {
  if (activeEngine !== 'yt') return;
  if (e.data === YT.PlayerState.BUFFERING) {
    if (wantPlay && !userPaused) {
      trackLoading = true;
      if (!bufferStartedAt) bufferStartedAt = Date.now();
      setPlaying();
      if (isNetOfflineNow()) handleOfflineBufferAbort();
    }
  }
  else if (e.data === YT.PlayerState.ENDED) {
    tickListeningTime();
    trackLoading = false;
    bufferStartedAt = 0;
    lastListenTickMs = 0;
    flushListeningTime(true);
    if (sleepMode === 'end') {
      clearSleepTimer(false);
      pause(true);
      try { yt?.seekTo?.(0, true); } catch (_) {}
      toast('Sleeptimer abgelaufen');
      return;
    }
    next(true);
  }
  else if (e.data === YT.PlayerState.PLAYING) {
    trackLoading = false; bufferStartedAt = 0; wantPlay = true; userPaused = false; fails = 0; keep(true); setPlaying();
    if (Date.now() - lastMediaSeekAt > 350 && Date.now() - lastMediaArmAt > 350) disarmMediaOfflineSound();
    tickListeningTime();
    let hadResumeSeek = false;
    if (resumeSeek > 0) {
      hadResumeSeek = true;
      const s = resumeSeek; resumeSeek = 0; restoredDur = 0;
      try {
        if (Math.abs((yt.getCurrentTime?.() || 0) - s) > 1.8) {
          markSeekHold(s);
          yt.seekTo(s, true);
        }
      } catch (_) {}
    } else {
      restoredDur = 0;
    }
    savePlayback();
    if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    if (isJamActive() && isJamHost() && !jamApplyingSync && !hadResumeSeek && Date.now() >= jamSyncSuppressUntil && !(activeJamData?.durationSec > 0) && (yt.getDuration?.() || 0) > 0) {
      publishJamAfterAction('sync', false);
    }
  }
  else if (e.data === YT.PlayerState.PAUSED) {
    tickListeningTime();
    bufferStartedAt = 0;
    lastListenTickMs = 0;
    flushListeningTime(true);
    if (IN_APP && Date.now() - lastLoadAt > 1500) {
      trackLoading = false;
      while (bgTimers.length) clearTimeout(bgTimers.pop());
      pause(false);
      emitMediaBridge(true);
    } else if (wantPlay && !userPaused) {
      scheduleBgResume();
    } else {
      trackLoading = false; wantPlay = false; keep(false); setPlaying(); savePlayback();
      if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    }
  } else if (e.data === YT.PlayerState.CUED && wantPlay && !userPaused) {
    if (!bufferStartedAt) bufferStartedAt = Date.now();
    if (isNetOfflineNow()) handleOfflineBufferAbort();
    else kickPlayback();
  } else if (e.data === -1 && wantPlay && !userPaused) {
    trackLoading = true;
    if (!bufferStartedAt) bufferStartedAt = Date.now();
    setPlaying();
    if (isNetOfflineNow()) handleOfflineBufferAbort();
  }
}
async function onError() {
  if (activeEngine !== 'yt') return;
  const t = cur(); if (!t) return;
  const seq = localLoadSeq;
  if (await tryPlayLocalAudio(t, resumeSeek || 0, seq)) return;
  if (cur() !== t || seq !== localLoadSeq) return;
  if (isNetOfflineNow()) {
    trackLoading = false;
    bufferStartedAt = 0;
    toast(`„${t.title}“ ist offline nicht verfügbar.`);
    playNoInternetSound();
    pause(true);
    return;
  }
  window.YoufyNet?.probe?.();
  if (!triedAlt && !window.YoufyNet?.isOffline?.()) {
    triedAlt = true;
    try {
      const d = await api({ q: `${t.title} ${t.artist}` });
      if (cur() !== t || seq !== localLoadSeq) return;
      const alt = [d.track, ...d.alternatives].find(a => a.id !== loadedId);
      if (alt) { loadedId = t.id; yt.loadVideoById(alt.id); return; }
    } catch (_) {}
  }
  trackLoading = false;
  toast(`„${t.title}“ ist nicht abspielbar.`);
  if (++fails < 4 && pos < queue.length - 1) next(false); else pause(true);
}
function shuffleQueue() {
  unshuffled = queue.slice();
  const first = queue[pos], rest = queue.filter((_, i) => i !== pos);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
  queue = [first, ...rest]; pos = 0;
}
function toggleShuffle() {
  if (isConnectRemoteActive()) {
    const nextShuf = !uiShuffle();
    connectState.shuffle = nextShuf;
    modes();
    sendRemoteCmd('shuffle', { shuffle: nextShuf });
    return;
  }
  db.shuffle = !db.shuffle; save();
  if (queue.length) {
    if (db.shuffle) shuffleQueue();
    else if (unshuffled) { const t = cur(); queue = [...unshuffled, ...queue.filter(x => !unshuffled.includes(x))]; pos = Math.max(0, queue.indexOf(t)); unshuffled = null; }
  }
  modes(); renderQueue();
  if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
  if (isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('shuffle', true); }
}
function modes() {
  const shuf = uiShuffle(), rep = uiRepeat();
  $('shuffleBtn').classList.toggle('on', shuf);
  $('repeatBtn').classList.toggle('on', rep !== 'off');
  $('repeatBtn').classList.toggle('one', rep === 'one');
}

const lyrCache = new Map();
const lyrTransCache = new Map();
const nowArtistCache = new Map();
const nowArtistFullCache = new Map();
let curLyrics = null, lyrActiveIdx = -1, lyrScrollLock = 0, nowBioOpen = false, curNowArtistFull = null;
let lyrTranslated = false, lyrTransLoading = false;
const normArtistName = s => String(s || '').replace(/\u200b/g, '').replace(/\s*-\s*Topic$/i, '').replace(/\s+/g, ' ').trim().toLowerCase();
function pickMatchingArtist(list, name, directId = '') {
  const arr = Array.isArray(list) ? list : [];
  if (directId) {
    const byId = arr.find(x => x && x.id === directId);
    if (byId) return byId;
  }
  const key = normArtistName(name);
  if (!key) return null;
  const exact = arr.find(x => normArtistName(x?.name) === key);
  if (exact) return exact;
  const strip = s => normArtistName(s).replace(/[^\p{L}\p{N}]/gu, '');
  const core = strip(key);
  if (core.length >= 3) {
    const near = arr.find(x => strip(x?.name) === core);
    if (near) return near;
  }
  return null;
}

function hqCover(url, size = 1200, square = true) {
  if (!url || String(url).startsWith('icon')) return 'icon.svg';
  const maxS = db.settings.dataSaver ? 360 : db.settings.coverQuality === 'low' ? 420 : db.settings.coverQuality === 'medium' ? 680 : size;
  size = Math.min(size, maxS);
  const s = String(url);
  if (/(?:googleusercontent|ggpht)\.com/i.test(s)) {
    if (!square) {
      return s.replace(/=w(\d+)-h(\d+)([^?#]*)/, (_, w, h) => {
        const nw = +w, nh = +h;
        if (!nw || !nh) return `=w${size}-h${size}`;
        const tw = Math.max(size, nw), th = Math.round(tw * nh / nw);
        return `=w${tw}-h${th}`;
      });
    }
    if (/=w\d+-h\d+/.test(s)) return s.replace(/=w\d+-h\d+[^?#]*/, `=w${size}-h${size}`);
    if (/=s\d+/.test(s)) return s.replace(/=s\d+[^?#]*/, `=w${size}-h${size}`);
  }
  return s;
}
function setImgHQ(el, url, size = 1200, square = true) {
  if (!el) return;
  const orig = url || BLANK_COVER;
  const covKey = `${orig}|${size}|${square ? 1 : 0}`;
  if (el.dataset.covKey === covKey && el.getAttribute('src')) return;
  el.dataset.covKey = covKey;
  if (!url) { el.onerror = null; el.src = BLANK_COVER; return; }
  const yt = String(orig).match(/i\.ytimg\.com\/vi\/([^/?#]+)\//i);
  if (yt && size >= 512) {
    const vid = yt[1];
    const tries = [`https://i.ytimg.com/vi/${vid}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${vid}/sddefault.jpg`, orig];
    let step = 0;
    el.onerror = () => { step++; if (step < tries.length) el.src = tries[step]; else { el.onerror = null; el.src = BLANK_COVER; } };
    el.src = tries[0];
    return;
  }
  el.onerror = () => {
    if (el.src !== orig) el.src = orig;
    else { el.onerror = null; el.src = BLANK_COVER; }
  };
  el.src = hqCover(orig, size, square);
}
function splitArtists(str) {
  const seen = new Set();
  return String(str || '').replace(/\u200b/g, '').split(/\s*(?:,|&|\bfeat\.?\b|\bft\.?\b|·|;)\s*/i)
    .map(s => s.trim()).filter(s => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
}
function updateMarquees() {
  for (const [wrapId, textId] of [['miniTitleWrap', 'miniTitle'], ['miniArtistWrap', 'miniArtist'], ['nowTitleWrap', 'nowTitle'], ['nowArtistWrap', 'nowArtist']]) {
    const wrap = $(wrapId), txt = $(textId);
    if (!wrap || !txt) continue;
    const dup = wrap.querySelector('.mqDup');
    wrap.classList.remove('scroll');
    wrap.style.removeProperty('--mq-x');
    wrap.style.removeProperty('--mq-d');
    if (dup) dup.textContent = '';
    const overflow = Math.ceil(txt.scrollWidth - wrap.clientWidth);
    if (wrap.clientWidth > 20 && overflow > 2) {
      if (dup) dup.textContent = txt.textContent;
      const dist = txt.offsetWidth + 44;
      wrap.style.setProperty('--mq-x', `-${dist}px`);
      wrap.style.setProperty('--mq-d', `${Math.max(6, dist / 34 + 1.8)}s`);
      wrap.classList.add('scroll');
    }
  }
}
function getPrevSlideTrack() {
  const q = uiQueue(), p = uiPos(), rep = uiRepeat();
  if (!q.length) return null;
  if (p > 0) return q[p - 1];
  if (rep === 'all' && q.length > 1) return q[q.length - 1];
  return null;
}
function getNextSlideTrack() {
  const q = uiQueue(), p = uiPos(), rep = uiRepeat();
  if (!q.length) return null;
  if (p < q.length - 1) return q[p + 1];
  if (rep === 'all' && q.length > 1) return q[0];
  return null;
}
let pendingCoverSlideDir = 0;
let coverSlideActive = false;
let coverSlideTimer = 0;
let coverSlideDir = 0;
let coverSlideTargetTrack = null;

/* Animierte Cover nur im Vollbild-Player (#now) über artwork.m8tec.top */
const animCoverCache = new Map();
const animCoverInflight = new Map();
const trackAlbumCache = new Map();
let hlsLibPromise = null;
let animHls = null;
let animLoadSeq = 0;
let animBoundTrackId = '';
let animStreamUrl = '';
let animVideoReady = false;

function loadHlsLib() {
  if (window.Hls) return Promise.resolve(window.Hls);
  if (!hlsLibPromise) {
    hlsLibPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js';
      s.async = true;
      s.onload = () => resolve(window.Hls || null);
      s.onerror = () => { hlsLibPromise = null; reject(new Error('hls load failed')); };
      document.head.appendChild(s);
    });
  }
  return hlsLibPromise;
}
function isSafeHttpsUrl(u) {
  try {
    return new URL(String(u || '')).protocol === 'https:';
  } catch (_) {
    return false;
  }
}
function cleanAlbumQuery(s) {
  return String(s || '')
    .replace(/\s*[\(\[](?:deluxe|expanded|special|anniversary|explicit|clean|remastered|single|ep|edition|version)[^)\]]*[\)\]]/gi, '')
    .replace(/\s*-\s*(?:single|ep)\s*$/i, '')
    .trim();
}
async function queryAnimatedArtworkEndpoint(artist, album, track) {
  const key = `${artist.toLowerCase()}|${album.toLowerCase()}|${track.toLowerCase()}`;
  if (animCoverCache.has(key)) return animCoverCache.get(key);
  if (animCoverInflight.has(key)) return animCoverInflight.get(key);
  const job = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6500);
    try {
      const qs = new URLSearchParams({ artist, album });
      if (track) qs.set('track', track);
      const r = await fetch(`https://artwork.m8tec.top/api/v1/artwork/search?${qs}`, { signal: ctrl.signal });
      if (!r.ok) {
        animCoverCache.set(key, null);
        return null;
      }
      const d = await r.json();
      const rawUrl = d?.url || d?.url_tall || '';
      const valid = rawUrl && isSafeHttpsUrl(rawUrl) ? rawUrl : null;
      animCoverCache.set(key, valid);
      return valid;
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
      animCoverInflight.delete(key);
    }
  })();
  animCoverInflight.set(key, job);
  return job;
}
async function fetchAnimatedArtworkUrl(t) {
  if (!t?.id) return null;
  const tidKey = `id:${t.id}`;
  if (animCoverCache.has(tidKey)) return animCoverCache.get(tidKey);
  const disk = await window.YoufyCache?.get?.(t.id);
  if (disk?.animChecked) {
    const valid = disk.animCoverUrl && isSafeHttpsUrl(disk.animCoverUrl) ? disk.animCoverUrl : null;
    animCoverCache.set(tidKey, valid);
    return valid;
  }
  const artist = (splitArtists(t.artist)[0] || '').trim();
  const cleanTitle = cleanSongTitle(t.title) || String(t.title || '').trim();
  if (!artist || !cleanTitle) return null;

  let album = String(t.album || disk?.track?.album || disk?.songMeta?.album || trackAlbumCache.get(t.id)?.album || '').trim();
  if (!album && !trackAlbumCache.has(t.id)) {
    try {
      const res = await api({ mode: 'song', id: t.id, q: `${cleanTitle} ${artist}` });
      const fetchedAlbum = String(res?.track?.album || res?.album || '').trim();
      const fetchedAlbumId = String(res?.track?.albumId || res?.albumId || '').trim();
      const fetchedArtistId = String(res?.track?.artistId || '').trim();
      trackAlbumCache.set(t.id, { album: fetchedAlbum, albumId: fetchedAlbumId });
      if (fetchedAlbum) { t.album = fetchedAlbum; album = fetchedAlbum; }
      if (fetchedAlbumId && !t.albumId) t.albumId = fetchedAlbumId;
      if (fetchedArtistId && !t.artistId) t.artistId = fetchedArtistId;
      window.YoufyCache?.put?.(t.id, { track: t, songMeta: { album: fetchedAlbum, albumId: fetchedAlbumId } });
    } catch (_) {
      trackAlbumCache.set(t.id, null);
    }
  }

  const candidates = [];
  const pushCand = a => {
    const v = String(a || '').trim();
    if (v && !candidates.some(x => x.toLowerCase() === v.toLowerCase())) candidates.push(v);
  };
  if (album) {
    pushCand(album);
    pushCand(cleanAlbumQuery(album));
  }
  pushCand(cleanTitle);

  for (const candAlbum of candidates.slice(0, 2)) {
    const hit = await queryAnimatedArtworkEndpoint(artist, candAlbum, cleanTitle);
    if (hit) {
      animCoverCache.set(tidKey, hit);
      window.YoufyCache?.put?.(t.id, { animChecked: true, animCoverUrl: hit });
      return hit;
    }
  }
  animCoverCache.set(tidKey, null);
  window.YoufyCache?.put?.(t.id, { animChecked: true, animCoverUrl: '' });
  return null;
}
function revealAnimatedCoverIfReady() {
  const vid = $('nowCoverAnim');
  if (!vid || !animVideoReady || !animStreamUrl) return;
  if (!$('now')?.classList.contains('on') || document.visibilityState === 'hidden') return;
  if (uiCur()?.id !== animBoundTrackId) return;
  if (coverSlideActive) return;
  vid.classList.add('on');
  vid.play().catch(() => {});
}
function pauseAnimatedCover() {
  const vid = $('nowCoverAnim');
  if (vid && !vid.paused) try { vid.pause(); } catch (_) {}
}
function clearAnimatedCover(instant = true, keepSeq = false) {
  if (!keepSeq) animLoadSeq++;
  animBoundTrackId = '';
  animStreamUrl = '';
  animVideoReady = false;
  if (animHls) {
    try { animHls.destroy(); } catch (_) {}
    animHls = null;
  }
  const vid = $('nowCoverAnim');
  if (!vid) return;
  vid.onplaying = null;
  vid.oncanplay = null;
  vid.onerror = null;
  if (instant) {
    vid.style.transition = 'none';
    vid.classList.remove('on');
    void vid.offsetWidth;
    vid.style.transition = '';
  } else {
    vid.classList.remove('on');
  }
  try {
    vid.pause();
    vid.removeAttribute('src');
    vid.load();
  } catch (_) {}
}
async function attachAnimatedVideo(t, streamUrl) {
  const vid = $('nowCoverAnim');
  if (!vid || !t || !isSafeHttpsUrl(streamUrl)) return;
  if (uiCur()?.id !== t.id || !$('now')?.classList.contains('on') || document.visibilityState === 'hidden') return;
  if (animBoundTrackId === t.id && animStreamUrl === streamUrl) {
    vid.play().catch(() => {});
    revealAnimatedCoverIfReady();
    return;
  }
  clearAnimatedCover(true, true);
  animBoundTrackId = t.id;
  animStreamUrl = streamUrl;
  animVideoReady = false;

  const markReady = () => {
    if (uiCur()?.id !== t.id || animStreamUrl !== streamUrl) return;
    if ((vid.videoWidth || 0) <= 0 && vid.readyState < 2) return;
    animVideoReady = true;
    revealAnimatedCoverIfReady();
  };
  vid.oncanplay = () => {
    if (uiCur()?.id !== t.id || animStreamUrl !== streamUrl) return;
    vid.play().catch(() => {});
    markReady();
  };
  vid.onplaying = markReady;
  vid.onerror = () => {
    if (animStreamUrl === streamUrl) clearAnimatedCover(true, true);
  };

  const isHlsStream = /\.m3u8(?:$|\?)/i.test(streamUrl);
  if (isHlsStream) {
    try {
      const Hls = await loadHlsLib();
      if (uiCur()?.id !== t.id || animStreamUrl !== streamUrl || !$('now')?.classList.contains('on')) return;
      if (Hls?.isSupported?.()) {
        const hls = new Hls({ enableWorker: true, lowLatencyMode: false, maxBufferLength: 10, maxMaxBufferLength: 20 });
        animHls = hls;
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (uiCur()?.id !== t.id || animStreamUrl !== streamUrl) return;
          vid.play().catch(() => {});
        });
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data?.fatal && animHls === hls) clearAnimatedCover(true, true);
        });
        hls.loadSource(streamUrl);
        hls.attachMedia(vid);
        return;
      }
    } catch (_) {}
    if (vid.canPlayType('application/vnd.apple.mpegurl')) {
      vid.src = streamUrl;
      vid.play().catch(() => {});
    }
    return;
  }
  vid.src = streamUrl;
  vid.play().catch(() => {});
}
function refreshAnimatedCoverForCurrent() {
  const t = uiCur();
  if (!t || !$('now')?.classList.contains('on') || document.visibilityState === 'hidden') {
    pauseAnimatedCover();
    return;
  }
  if (animBoundTrackId === t.id && animStreamUrl) {
    $('nowCoverAnim')?.play?.().catch?.(() => {});
    revealAnimatedCoverIfReady();
    return;
  }
  const seq = ++animLoadSeq;
  clearAnimatedCover(true, true);
  fetchAnimatedArtworkUrl(t).then(url => {
    if (seq !== animLoadSeq || uiCur()?.id !== t.id) return;
    if (url && $('now')?.classList.contains('on')) attachAnimatedVideo(t, url);
  });
}

function applyCoverFromSideImg(curImg, sideImg, fallbackTrack) {
  if (!curImg) return;
  if (sideImg && sideImg.complete && sideImg.naturalWidth > 0 && sideImg.getAttribute('src')) {
    curImg.onerror = sideImg.onerror;
    curImg.src = sideImg.currentSrc || sideImg.src;
    if (sideImg.dataset.covKey) curImg.dataset.covKey = sideImg.dataset.covKey;
    else delete curImg.dataset.covKey;
  } else if (fallbackTrack) {
    delete curImg.dataset.covKey;
    setImgHQ(curImg, fallbackTrack.cover, 1200, true);
  }
}
function finishCoverSlideNow(updateSides = false) {
  if (!coverSlideActive) return;
  clearTimeout(coverSlideTimer);
  coverSlideTimer = 0;
  const track = $('coverTrack');
  const curImg = $('nowCover');
  const sideImg = $(coverSlideDir > 0 ? 'nowCoverNext' : 'nowCoverPrev');
  applyCoverFromSideImg(curImg, sideImg, coverSlideTargetTrack);
  coverSlideActive = false;
  coverSlideDir = 0;
  coverSlideTargetTrack = null;
  if (track) {
    track.style.transition = 'none';
    track.style.transform = 'translate3d(-33.3333%,0,0)';
    void track.offsetWidth;
  }
  if (updateSides) updateAdjacentCovers();
  revealAnimatedCoverIfReady();
}
function startCoverSlide(dir, targetTrack) {
  const track = $('coverTrack');
  if (!track || !targetTrack || !dir) {
    setImgHQ($('nowCover'), targetTrack?.cover, 1200, true);
    updateAdjacentCovers();
    return;
  }
  if (coverSlideActive) finishCoverSlideNow(false);
  clearAnimatedCover(true);
  const sideSlide = $(dir > 0 ? 'coverNextSlide' : 'coverPrevSlide');
  const sideImg = $(dir > 0 ? 'nowCoverNext' : 'nowCoverPrev');
  if (!sideSlide || !sideImg) {
    setImgHQ($('nowCover'), targetTrack.cover, 1200, true);
    updateAdjacentCovers();
    return;
  }
  sideSlide.classList.remove('is-empty');
  setImgHQ(sideImg, targetTrack.cover, 1200, true);
  coverSlideActive = true;
  coverSlideDir = dir;
  coverSlideTargetTrack = targetTrack;
  track.style.transition = 'none';
  track.style.transform = 'translate3d(-33.3333%,0,0)';
  void track.offsetWidth;
  track.style.transition = 'transform .3s cubic-bezier(.22,1,.36,1)';
  track.style.transform = `translate3d(${dir > 0 ? -66.6667 : 0}%,0,0)`;
  coverSlideTimer = setTimeout(() => finishCoverSlideNow(true), 310);
}
function stepTrack(dir, skipSlide = false) {
  if (isConnectRemoteActive()) {
    const q = uiQueue();
    if (!q.length) return;
    const p = uiPos(), rep = uiRepeat();
    let targetIdx = p;
    if (dir > 0) {
      if (p < q.length - 1) targetIdx = p + 1;
      else if (rep === 'all' && q.length > 1) targetIdx = 0;
      else return;
      remoteSlideDir = skipSlide ? 0 : 1;
      remoteOptimisticPos = 0;
      remoteOptimisticPosUntil = Date.now() + 2000;
      sendRemoteCmd('next');
      return;
    }
    if (p > 0) targetIdx = p - 1;
    else if (rep === 'all' && q.length > 1) targetIdx = q.length - 1;
    else return;
    const prevT = q[targetIdx];
    remoteSlideDir = skipSlide ? 0 : -1;
    remoteOptimisticPos = 0;
    remoteOptimisticPosUntil = Date.now() + 2000;
    remoteOptimisticPlaying = true;
    remoteOptimisticUntil = Date.now() + 2600;
    connectState = { ...connectState, playing: true, track: prevT, pos: targetIdx, positionSec: 0, syncedAt: Date.now() };
    showTrack();
    renderQueue();
    sendRemoteCmd('playList', { queue: q, pos: targetIdx, track: prevT });
    return;
  }
  if (!queue.length) return;
  if (dir > 0) {
    pendingSeek = 0; restoredDur = 0; resumeSeek = 0;
    if (pos < queue.length - 1) pos++;
    else if (db.repeat === 'all' && queue.length > 1) pos = 0;
    else return;
    if (!skipSlide) pendingCoverSlideDir = 1;
    loadCurrent(0);
    return;
  }
  pendingSeek = 0; restoredDur = 0; resumeSeek = 0;
  if (pos > 0) {
    pos--;
    if (!skipSlide) pendingCoverSlideDir = -1;
    loadCurrent(0);
  } else if (db.repeat === 'all' && queue.length > 1) {
    pos = queue.length - 1;
    if (!skipSlide) pendingCoverSlideDir = -1;
    loadCurrent(0);
  }
}
function updateAdjacentCovers() {
  if (coverSlideActive) return;
  const prevT = getPrevSlideTrack();
  const nextT = getNextSlideTrack();
  const prevSlide = $('coverPrevSlide'), nextSlide = $('coverNextSlide');
  const prevImg = $('nowCoverPrev'), nextImg = $('nowCoverNext');
  if (prevSlide && prevImg) {
    prevSlide.classList.toggle('is-empty', !prevT);
    if (prevT) setImgHQ(prevImg, prevT.cover, 1200, true);
    else { delete prevImg.dataset.covKey; prevImg.removeAttribute('src'); }
  }
  if (nextSlide && nextImg) {
    nextSlide.classList.toggle('is-empty', !nextT);
    if (nextT) setImgHQ(nextImg, nextT.cover, 1200, true);
    else { delete nextImg.dataset.covKey; nextImg.removeAttribute('src'); }
  }
}
function updateNowGradientStop() {
  const nowIn = document.querySelector('#now .nowIn');
  if (!nowIn) return;
  const nextCard = $('nowNextCard');
  const cards = document.querySelector('#now .nowCards');
  let targetPx = 0;
  if (nextCard && !nextCard.hidden && nextCard.offsetHeight > 0) {
    targetPx = nextCard.offsetTop + nextCard.offsetHeight * 0.25;
  } else if (cards && cards.offsetHeight > 0) {
    targetPx = cards.offsetTop + Math.min(cards.offsetHeight * 0.25, 44);
  } else {
    targetPx = Math.round(window.innerHeight * 0.78);
  }
  if (targetPx > 140) {
    nowIn.style.setProperty('--now-grad-end', `${Math.round(targetPx)}px`);
  }
}
addEventListener('resize', () => { updateMarquees(); updateNowGradientStop(); });
addEventListener('orientationchange', () => setTimeout(() => { updateMarquees(); updateNowGradientStop(); }, 120));

function extractCoverTheme(src) {
  const apply = (r, g, b) => {
    const nr = Math.round(r * .44 + 10), ng = Math.round(g * .44 + 10), nb = Math.round(b * .44 + 10);
    const nr2 = Math.round((nr + 18) * 0.5), ng2 = Math.round((ng + 18) * 0.5), nb2 = Math.round((nb + 18) * 0.5);
    const mr = Math.round(r * .36 + 16), mg = Math.round(g * .36 + 16), mb = Math.round(b * .36 + 20);
    const lr = Math.round(r * .48 + 20), lg = Math.round(g * .44 + 16), lb = Math.round(b * .34 + 10);
    document.documentElement.style.setProperty('--now-c', `rgb(${nr},${ng},${nb})`);
    document.documentElement.style.setProperty('--now-c2', `rgb(${nr2},${ng2},${nb2})`);
    document.documentElement.style.setProperty('--mini-c', `rgb(${mr},${mg},${mb})`);
    document.documentElement.style.setProperty('--lyr-c', `rgb(${lr},${lg},${lb})`);
  };
  if (!src || src.startsWith('icon')) return apply(48, 36, 58);
  const im = new Image();
  im.crossOrigin = 'anonymous';
  im.referrerPolicy = 'no-referrer';
  im.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = 16; c.height = 16;
      const ctx = c.getContext('2d'); ctx.drawImage(im, 0, 0, 16, 16);
      const d = ctx.getImageData(0, 0, 16, 16).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      apply(r / n, g / n, b / n);
    } catch (_) { apply(54, 42, 46); }
  };
  im.onerror = () => apply(54, 42, 46);
  im.src = src;
}

function parseLrc(txt) {
  const out = [];
  for (const raw of String(txt || '').split(/\r?\n/)) {
    const tags = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    const line = raw.replace(/\[\d+:\d+(?:\.\d+)?\]/g, '').trim();
    if (!tags.length || !line) continue;
    for (const m of tags) out.push({ t: +m[1] * 60 + +m[2], text: line });
  }
  return out.sort((a, b) => a.t - b.t);
}
const cleanSongTitle = s => String(s || '').replace(/\s*[\(\[](?:official|lyrics?|audio|video|slowed|reverb|feat\.?[^)\]]*|ft\.?[^)\]]*)[\)\]]/gi, '').replace(/\s*-\s*(?:slowed|remix|live|version).*$/i, '').trim();

async function fetchLyricsFor(t) {
  if (!t) return null;
  if (lyrCache.has(t.id)) return lyrCache.get(t.id);
  const disk = await window.YoufyCache?.get?.(t.id);
  if (disk?.lyrics) { lyrCache.set(t.id, disk.lyrics); return disk.lyrics; }
  const artist = (t.artist || '').split(',')[0].trim();
  const title = cleanSongTitle(t.title) || t.title;
  const pick = arr => Array.isArray(arr) ? (arr.find(x => x.syncedLyrics) || arr.find(x => x.plainLyrics) || null) : null;
  let res = null;
  try {
    const r = await fetch('https://lrclib.net/api/get?' + new URLSearchParams({ artist_name: artist, track_name: title }));
    if (r.ok) res = await r.json();
  } catch (_) {}
  if (!res?.syncedLyrics && !res?.plainLyrics) {
    try {
      const r = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: title, artist_name: artist }));
      if (r.ok) res = pick(await r.json());
    } catch (_) {}
  }
  if (!res?.syncedLyrics && !res?.plainLyrics) {
    try {
      const r = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ q: `${title} ${artist}` }));
      if (r.ok) res = pick(await r.json());
    } catch (_) {}
  }
  const parsed = res?.syncedLyrics
    ? { synced: true, lines: parseLrc(res.syncedLyrics) }
    : res?.plainLyrics
      ? { synced: false, lines: res.plainLyrics.split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(text => ({ t: -1, text })) }
      : { synced: false, lines: [] };
  lyrCache.set(t.id, parsed);
  window.YoufyCache?.put?.(t.id, { track: t, lyrics: parsed });
  return parsed;
}

function syncLyricsTranslateBtns() {
  const hasLines = Boolean(curLyrics?.lines?.length);
  for (const id of ['lyrCardTransBtn', 'lyrFullTransBtn']) {
    const b = $(id);
    if (!b) continue;
    b.hidden = !hasLines;
    b.classList.toggle('on', lyrTranslated && hasLines);
    b.classList.toggle('busy', lyrTransLoading);
    b.setAttribute('aria-pressed', String(lyrTranslated && hasLines));
  }
}

async function toggleLyricsTranslate() {
  const t = uiCur();
  const tid = t?.id || '';
  if (!tid || !curLyrics?.lines?.length || lyrTransLoading) return;
  if (lyrTranslated) {
    lyrTranslated = false;
    syncLyricsTranslateBtns();
    renderLyrics(uiCurTime(), true);
    return;
  }
  if (lyrTransCache.has(tid)) {
    lyrTranslated = true;
    syncLyricsTranslateBtns();
    renderLyrics(uiCurTime(), true);
    return;
  }
  lyrTransLoading = true;
  syncLyricsTranslateBtns();
  try {
    const r = await fetch(`${API}?mode=translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lines: curLyrics.lines.map(l => l.text), target: 'de' })
    });
    const d = r.ok ? await r.json() : null;
    if (!r.ok || !Array.isArray(d?.lines)) throw new Error(d?.error || 'translate failed');
    lyrTransCache.set(tid, d.lines);
    if (uiCur()?.id === tid) {
      lyrTranslated = true;
      renderLyrics(uiCurTime(), true);
    }
  } catch (_) {
    toast('Songtext konnte nicht übersetzt werden');
  } finally {
    lyrTransLoading = false;
    syncLyricsTranslateBtns();
  }
}

function renderLyrics(curTime = 0, forceRebuild = false) {
  const prevBox = $('lyrPreview'), fullBox = $('lyrFullBody'), cardWrap = $('nowLyricsWrap');
  const tid = uiCur()?.id || '';
  syncLyricsTranslateBtns();
  if (db.settings.lyricsCard === false) {
    cardWrap?.classList.add('is-empty');
    prevBox.innerHTML = ''; prevBox.dataset.tid = ''; prevBox.dataset.tr = '';
    if (!curLyrics || !curLyrics.lines?.length) { fullBox.innerHTML = '<p class="lyrEmpty">Für diesen Song sind über LRCLIB keine Songtexte verfügbar.</p>'; fullBox.dataset.tid = ''; fullBox.dataset.tr = ''; return; }
  }
  if (!curLyrics) {
    if (db.settings.lyricsCard !== false) cardWrap?.classList.remove('is-empty');
    prevBox.innerHTML = '<p class="lyrEmpty">Songtexte werden geladen …</p>';
    prevBox.dataset.tid = ''; prevBox.dataset.tr = '';
    fullBox.innerHTML = '<p class="lyrEmpty">Songtexte werden geladen …</p>';
    fullBox.dataset.tid = ''; fullBox.dataset.tr = '';
    return;
  }
  if (!curLyrics.lines.length) {
    cardWrap?.classList.add('is-empty');
    prevBox.innerHTML = '';
    prevBox.dataset.tid = ''; prevBox.dataset.tr = '';
    fullBox.innerHTML = '<p class="lyrEmpty">Für diesen Song sind über LRCLIB keine Songtexte verfügbar.</p>';
    fullBox.dataset.tid = ''; fullBox.dataset.tr = '';
    return;
  }
  cardWrap?.classList.remove('is-empty');
  let idx = -1;
  if (curLyrics.synced) {
    for (let i = 0; i < curLyrics.lines.length; i++) if (curTime + .25 >= curLyrics.lines[i].t) idx = i; else break;
  }

  const trArr = lyrTranslated ? lyrTransCache.get(tid) : null;
  const trKey = trArr ? '1' : '0';

  let track = prevBox.querySelector('.lyrTrack');
  const needPrevBuild = forceRebuild || !track || prevBox.dataset.tid !== tid || prevBox.dataset.tr !== trKey;
  if (needPrevBuild) {
    prevBox.dataset.tid = tid;
    prevBox.dataset.tr = trKey;
    prevBox.innerHTML = `<div class="lyrTrack">${curLyrics.lines.map((l, k) => {
      const txt = trArr?.[k] || l.text;
      return `<div class="lyrLine">${esc(txt)}</div>`;
    }).join('')}</div>`;
    track = prevBox.querySelector('.lyrTrack');
  }

  const needFullBuild = forceRebuild || !fullBox.childElementCount || fullBox.dataset.tid !== tid || fullBox.dataset.tr !== trKey;
  if (needFullBuild) {
    fullBox.dataset.tid = tid;
    fullBox.dataset.tr = trKey;
    fullBox.innerHTML = curLyrics.lines.map((l, k) => {
      const tr = trArr?.[k];
      const showOrig = Boolean(tr && tr.toLowerCase() !== l.text.trim().toLowerCase());
      const content = tr
        ? `<span>${esc(tr)}</span>${showOrig ? `<small class="lyrFullOrig">${esc(l.text)}</small>` : ''}`
        : esc(l.text);
      return `<button class="lyrFullLine${k === idx ? ' on' : k < idx ? ' past' : ''}" ${curLyrics.synced ? `data-act="seekLyr" data-t="${l.t}"` : ''}>${content}</button>`;
    }).join('');
  }

  if (!needPrevBuild && !needFullBuild && idx === lyrActiveIdx) return;
  lyrActiveIdx = idx;

  if (track) {
    const kids = track.children;
    for (let k = 0; k < kids.length; k++) {
      kids[k].classList.toggle('on', curLyrics.synced ? k === idx : k < 3);
      kids[k].classList.toggle('past', curLyrics.synced && idx >= 0 && k < idx);
    }
    if (curLyrics.synced && idx >= 0 && kids[idx]) {
      const target = kids[idx];
      const y = Math.max(0, target.offsetTop - Math.round(prevBox.clientHeight * 0.34 - target.offsetHeight / 2));
      track.style.transform = `translateY(${-y}px)`;
    } else {
      track.style.transform = 'translateY(0)';
    }
  }

  [...fullBox.children].forEach((el, k) => {
    el.classList.toggle('on', k === idx);
    el.classList.toggle('past', idx >= 0 && k < idx);
  });
  if ($('lyricsModal').classList.contains('on') && idx >= 0 && Date.now() - lyrScrollLock > 2500) {
    fullBox.children[idx]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

function paintNowArtistCard(a, full, t) {
  const slot = $('nowArtistSlot');
  if (!a) { slot.innerHTML = ''; return; }
  const d = full || a;
  reg({ id: a.id, name: d.name || a.name, cover: d.cover || a.cover });
  const on = db.follows.some(x => x.id === a.id);
  const subParts = [];
  if (d.subscribers) subParts.push(d.subscribers + ' Abonnenten');
  if (d.monthlyListeners) subParts.push(d.monthlyListeners);
  if (!subParts.length && full) {
    if (d.tracks?.length) subParts.push(`${d.tracks.length} Top-Songs`);
    if (d.albums?.length) subParts.push(`${d.albums.length} Releases`);
  }
  const subText = subParts.join(' · ') || (d.isCommunity ? 'Community-Profil auf Youfy' : 'Künstler auf Youfy');
  const coverSrc = hqCover(d.cover || a.cover || t?.cover || '', 1080, false);
  slot.innerHTML = `<div class="spInfoCard nowInfoCard" role="button" tabindex="0" data-act="openNowArtistProfile" data-id="${esc(a.id)}">
    <div class="nowInfoCardTop"><img src="${esc(coverSrc)}" alt="" referrerpolicy="no-referrer"><span>Infos zum*zur Künstler*in</span></div>
    <div class="spInfoBody">
      <div class="spInfoTop">
        <div class="spInfoName"><span>${esc(d.name || a.name)}</span>${d.isCommunity ? '' : ic('verified')}</div>
        <button class="spFollowBtn${on ? ' on' : ''}" data-act="follow" data-id="${esc(a.id)}">${on ? 'Gefolgt' : 'Folgen'}</button>
      </div>
      <div class="spInfoSub">${esc(subText)}</div>
      ${d.description ? `<p class="spInfoDesc${nowBioOpen ? '' : ' clamp'}">${esc(d.description)}</p>
        <button class="link" style="color:#fff;margin-top:4px" data-act="toggleNowBio">${nowBioOpen ? 'weniger anzeigen' : 'mehr anzeigen'}</button>` : ''}
    </div>
  </div>`;
}

async function resolveArtistByName(name, fallbackId = '', fallbackCover = '', trackId = '') {
  const clean = String(name || '').replace(/\s*-\s*Topic$/i, '').trim();
  const key = normArtistName(clean);
  const directId = fallbackId && /^UC[A-Za-z0-9_-]+$/.test(fallbackId) ? fallbackId : '';
  if (!key) return null;
  if (directId) return { id: directId, name: clean, cover: fallbackCover || '', subtitle: 'Künstler' };
  const cached = nowArtistCache.get(key);
  if (cached && normArtistName(cached.name) === key) return cached;
  let a = null;
  try {
    const d = await api({ mode: 'search', q: clean });
    a = pickMatchingArtist(d.artists, clean);
  } catch (_) {}
  if (!a && trackId) {
    try {
      const s = await api({ mode: 'song', id: trackId });
      const aid = String(s?.track?.artistId || '').trim();
      if (/^UC[A-Za-z0-9_-]+$/.test(aid)) a = { id: aid, name: clean, cover: fallbackCover || '', subtitle: 'Künstler' };
    } catch (_) {}
  }
  if (a) nowArtistCache.set(key, a);
  return a;
}

async function loadNowCards(t) {
  curLyrics = lyrCache.has(t.id) ? lyrCache.get(t.id) : null;
  lyrActiveIdx = -1; nowBioOpen = false; curNowArtistFull = null;
  lyrTranslated = false; lyrTransLoading = false;
  $('lyrFullBody').dataset.tid = ''; $('lyrPreview').dataset.tid = '';
  $('lyrFullBody').dataset.tr = ''; $('lyrPreview').dataset.tr = '';
  renderLyrics(uiCurTime());
  const tid = t.id;
  if (!curLyrics) fetchLyricsFor(t).then(res => { if (uiCur()?.id === tid) { curLyrics = res; renderLyrics(uiCurTime()); } });

  const artistName = splitArtists(t.artist)[0];
  const slot = $('nowArtistSlot');
  if (!artistName || db.settings.artistCard === false) { slot.innerHTML = ''; return; }
  const directId = t.artistId && /^UC[A-Za-z0-9_-]+$/.test(t.artistId) ? t.artistId : '';
  const disk = await window.YoufyCache?.get?.(tid);
  if (uiCur()?.id !== tid) return;
  const cachedA = disk?.artistInfo?.a;
  const cachedMatches = cachedA && (
    (directId && cachedA.id === directId) ||
    normArtistName(cachedA.name) === normArtistName(artistName)
  );
  if (cachedMatches) {
    const { a, full } = disk.artistInfo;
    nowArtistCache.set(normArtistName(artistName), a);
    if (full) nowArtistFullCache.set(a.id, full);
    curNowArtistFull = { a, full: full || null };
    paintNowArtistCard(a, full || null, t);
    return;
  }
  const a = await resolveArtistByName(artistName, t.artistId, t.cover, t.id);
  if (a?.id && !t.artistId) t.artistId = a.id;
  if (uiCur()?.id !== tid) return;
  if (!a) { slot.innerHTML = ''; return; }
  paintNowArtistCard(a, nowArtistFullCache.get(a.id) || null, t);
  if (!nowArtistFullCache.has(a.id)) {
    try {
      const full = await api({ mode: 'artist', id: a.id });
      nowArtistFullCache.set(a.id, full);
      if (uiCur()?.id === tid) { curNowArtistFull = { a, full }; paintNowArtistCard(a, full, t); }
      window.YoufyCache?.put?.(tid, { artistInfo: { a, full } });
    } catch (_) {}
  } else {
    curNowArtistFull = { a, full: nowArtistFullCache.get(a.id) };
    window.YoufyCache?.put?.(tid, { artistInfo: { a, full: curNowArtistFull.full } });
  }
}

let lastBridgeJson = '', lastBridgePosAt = 0;
function getMediaPayload() {
  const t = cur();
  const d = getCurDur();
  const c = d ? Math.min(getCurTime(), d) : 0;
  return {
    id: t?.id || '',
    title: t?.title || '',
    artist: t?.artist || '',
    album: $('nowFrom')?.textContent || 'Youfy',
    cover: t ? hqCover(t.cover || 'icon-512.png', 512, true) : '',
    playing: Boolean(t && wantPlay && !userPaused),
    state: !t ? 'none' : (wantPlay && !userPaused) ? 'playing' : 'paused',
    duration: d,
    position: c,
    hasNext: pos < queue.length - 1 || db.repeat !== 'off',
    hasPrev: pos > 0 || c > 4
  };
}
function emitMediaBridge(force = false) {
  const payload = getMediaPayload();
  const now = Date.now();
  const sig = `${payload.id}|${payload.state}|${Math.round(payload.duration)}`;
  if (!force && sig === lastBridgeJson && (!payload.playing || now - lastBridgePosAt < 1000)) return;
  lastBridgeJson = sig;
  lastBridgePosAt = now;
  window.__youfyMedia = payload;
  try { window.YoufyAndroid?.onMediaState?.(JSON.stringify(payload)); } catch (_) {}
  try { window.dispatchEvent(new CustomEvent('youfy:media', { detail: payload })); } catch (_) {}
}
async function performMediaSeek(sec) {
  armMediaOfflineSound(18000, true);
  const tSec = Math.max(0, Number(sec) || 0);
  if (isConnectRemoteActive()) {
    if (isNetOfflineNow()) {
      toast('Du bist offline.');
      playNoInternetSound();
      return;
    }
    setRemoteOptimisticSeek(tSec);
    sendRemoteCmd('seek', { seekSec: tSec });
    return;
  }
  const t = cur();
  if (!t) return;
  if (activeEngine !== 'local' && isNetOfflineNow()) {
    const seq = ++localLoadSeq;
    wantPlay = true; userPaused = false;
    if (await tryPlayLocalAudio(t, tSec, seq)) {
      if (tSec < 1) { lastExplicitZeroSeekAt = Date.now(); pendingSeek = 0; resumeSeek = 0; markSeekHold(0); }
      else { markSeekHold(tSec); pendingSeek = 0; resumeSeek = 0; }
      savePlayback(tSec);
      emitMediaBridge(true);
      return;
    }
    if (cur() !== t || seq !== localLoadSeq) return;
    trackLoading = false; wantPlay = false; userPaused = true; bufferStartedAt = 0;
    try { yt?.pauseVideo?.(); } catch (_) {}
    keep(false); setPlaying();
    toast(`„${t.title}“ ist offline nicht verfügbar.`);
    playNoInternetSound();
    return;
  }
  if (tSec < 1) { lastExplicitZeroSeekAt = Date.now(); pendingSeek = 0; resumeSeek = 0; markSeekHold(0); }
  else { markSeekHold(tSec); if (loadedId !== t.id || !wantPlay || userPaused) { pendingSeek = tSec; resumeSeek = tSec; } else { pendingSeek = 0; resumeSeek = 0; } }
  if (loadedId === t.id && (activeEngine === 'local' || yt?.seekTo)) seekPlayerTo(tSec);
  else { pendingSeek = tSec; progress(tSec, restoredDur); }
  savePlayback(tSec);
  emitMediaBridge(true);
  if (activeEngine === 'yt') {
    bufferStartedAt = Date.now();
    if (window.YoufyNet?.probe && Date.now() - lastBufferProbeAt > 1200) {
      lastBufferProbeAt = Date.now();
      window.YoufyNet.probe();
    }
  }
  if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
  if (isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('seek', true); }
}

window.youfyControl = {
  play: () => { armMediaOfflineSound(); resume(); },
  pause: () => pause(true),
  toggle: () => { if (!uiIsPlaying()) armMediaOfflineSound(); toggle(); },
  next: () => { armMediaOfflineSound(); next(false); },
  prev: () => { armMediaOfflineSound(); prev(); },
  seekTo: s => { performMediaSeek(s); },
  getState: getMediaPayload
};

let lastUiTrackId = '';
let connectVolDebounce = 0;

function takeOverConnectPlayback(autoPlay = true, overrideSeek = null) {
  if (!connectState?.track?.id) return;
  const q = (Array.isArray(connectState.queue) && connectState.queue.length ? connectState.queue : [connectState.track]).map(t => ({
    id: t.id, title: t.title || 'Song', artist: t.artist || '', cover: t.cover || ''
  })).filter(x => x.id);
  if (!q.length) return;
  const p = Math.max(0, Math.min(q.length - 1, Math.floor(Number(connectState.pos) || 0)));
  const seek = overrideSeek !== null ? Math.max(0, Number(overrideSeek) || 0) : uiCurTime();
  if (typeof connectState.shuffle === 'boolean') db.shuffle = connectState.shuffle;
  if (['off', 'all', 'one'].includes(connectState.repeat)) db.repeat = connectState.repeat;
  save();
  remoteOptimisticPlaying = null;
  remoteOptimisticUntil = 0;
  remoteOptimisticPos = null;
  remoteOptimisticPosUntil = 0;
  connectOwner = true;
  lastLocalClaimAt = Date.now();
  queue = q;
  unshuffled = null;
  pos = p;
  queue.forEach(reg);
  pendingSeek = seek;
  restoredDur = Math.max(0, Number(connectState.durationSec) || 0);
  resumeSeek = 0;
  modes();
  if (autoPlay) {
    loadCurrent(seek);
  } else {
    loadedId = null; wantPlay = false; userPaused = true; trackLoading = false;
    showTrack();
    progress(seek, restoredDur);
    savePlayback(seek, restoredDur);
    window.YoufyFB?.publishConnectPlayback?.(true);
  }
}

function transferConnectToDevice(targetUid) {
  const selfUid = connectMyUid || window.YoufyFB?.getOwnUid?.() || '';
  if (!targetUid || targetUid === selfUid) {
    if (isConnectRemoteActive()) {
      takeOverConnectPlayback(true);
      toast('Wiedergabe auf dieses Gerät übertragen');
    } else if (cur() && !wantPlay) {
      resume();
    }
    if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
    return;
  }
  const qRaw = uiQueue();
  if (!qRaw.length && !uiCur()) {
    toast('Kein aktiver Song zum Übertragen');
    return;
  }
  const cleanQ = (qRaw.length ? qRaw : [uiCur()]).map(t => ({
    id: t.id, title: t.title || 'Song', artist: t.artist || '', cover: t.cover || ''
  })).filter(x => x.id).slice(0, 100);
  const p = Math.max(0, Math.min(cleanQ.length - 1, uiPos()));
  const t = cleanQ[p] || null;
  const seek = uiCurTime();
  const dur = uiCurDur();
  const shuf = uiShuffle();
  const rep = uiRepeat();
  const vol = uiVolume();
  const dev = connectDevices.find(d => d.uid === targetUid);
  const devLabel = dev?.deviceLabel || 'Anderes Gerät';
  const devKind = guessDeviceKind(devLabel);

  if (isConnectRemoteActive() && connectState?.activeDeviceId && connectState.activeDeviceId !== targetUid) {
    sendRemoteCmd('pause');
  } else if (!isConnectRemoteActive()) {
    pauseLocalForRemote();
  }

  remoteOptimisticPlaying = true;
  remoteOptimisticUntil = Date.now() + 3000;
  remoteOptimisticPos = seek;
  remoteOptimisticPosUntil = Date.now() + 2600;
  connectState = {
    activeDeviceId: targetUid,
    activeDeviceLabel: devLabel,
    activeDeviceKind: devKind,
    playing: true,
    track: t,
    queue: cleanQ,
    pos: p,
    positionSec: seek,
    durationSec: dur,
    volume: vol,
    shuffle: shuf,
    repeat: rep,
    updatedMs: Date.now(),
    syncedAt: Date.now()
  };
  window.YoufyFB?.sendConnectCommand?.({
    targetDeviceId: targetUid,
    type: 'transfer',
    seekSec: seek,
    volume: vol,
    shuffle: shuf,
    repeat: rep,
    track: t,
    queue: cleanQ,
    pos: p
  });
  showTrack();
  renderQueue();
  if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
  toast(`Wiedergabe an ${devLabel} übertragen`);
}

function applyConnectCommand(cmd) {
  if (!cmd || !cmd.type) return;
  const type = String(cmd.type);
  if (type === 'play') {
    if (!cur() && connectState?.track?.id) takeOverConnectPlayback(true);
    else resume();
    return;
  }
  if (type === 'pause') { pause(true); return; }
  if (type === 'toggle') { toggle(); return; }
  if (type === 'next') { next(false); return; }
  if (type === 'prev') { prev(); return; }
  if (type === 'seek') {
    const target = Math.max(0, Number(cmd.seekSec) || 0);
    if (loadedId === cur()?.id && (activeEngine === 'local' || yt?.seekTo)) {
      seekPlayerTo(target);
    } else {
      pendingSeek = target;
    }
    progress(target, getCurDur() || restoredDur || 0);
    savePlayback(target, getCurDur() || restoredDur || 0);
    if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    return;
  }
  if (type === 'volume') {
    const v = Math.max(0, Math.min(100, Math.round(Number(cmd.volume) || 0)));
    setAppVolume(v);
    if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
    return;
  }
  if (type === 'shuffle') {
    if (typeof cmd.shuffle === 'boolean' && cmd.shuffle !== db.shuffle) toggleShuffle();
    return;
  }
  if (type === 'repeat') {
    if (['off', 'all', 'one'].includes(cmd.repeat)) {
      db.repeat = cmd.repeat;
      save(); modes(); updateAdjacentCovers();
      if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    }
    return;
  }
  if (type === 'playList') {
    const list = Array.isArray(cmd.queue) && cmd.queue.length ? cmd.queue : (cmd.track?.id ? [cmd.track] : []);
    if (!list.length) return;
    const idx = Math.max(0, Math.min(list.length - 1, Math.floor(Number(cmd.pos) || 0)));
    pendingSeek = 0; restoredDur = 0; resumeSeek = 0;
    connectOwner = true;
    lastLocalClaimAt = Date.now();
    queue = list.slice();
    unshuffled = null;
    pos = idx;
    queue.forEach(reg);
    fails = 0;
    loadCurrent(0);
    return;
  }
  if (type === 'transfer') {
    const list = Array.isArray(cmd.queue) && cmd.queue.length ? cmd.queue : (cmd.track?.id ? [cmd.track] : []);
    if (!list.length) return;
    const idx = Math.max(0, Math.min(list.length - 1, Math.floor(Number(cmd.pos) || 0)));
    const seek = Math.max(0, Number(cmd.seekSec) || 0);
    if (typeof cmd.shuffle === 'boolean') db.shuffle = cmd.shuffle;
    if (['off', 'all', 'one'].includes(cmd.repeat)) db.repeat = cmd.repeat;
    save();
    connectOwner = true;
    lastLocalClaimAt = Date.now();
    queue = list.slice();
    unshuffled = null;
    pos = idx;
    queue.forEach(reg);
    pendingSeek = seek;
    restoredDur = 0;
    resumeSeek = 0;
    modes();
    fails = 0;
    loadCurrent(seek);
    return;
  }
  if (type === 'reorderQueue') {
    const list = Array.isArray(cmd.queue) && cmd.queue.length ? cmd.queue : null;
    if (!list) return;
    const idx = Math.max(0, Math.min(list.length - 1, Math.floor(Number(cmd.pos) || 0)));
    queue = list.slice();
    pos = idx;
    queue.forEach(reg);
    savePlayback();
    renderQueue();
    if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
  }
}

function renderConnectSheetContent(refreshOnly = false) {
  const selfUid = connectMyUid || window.YoufyFB?.getOwnUid?.() || '';
  const selfLabel = window.YoufyFB?.getDeviceLabel?.() || 'Dieses Gerät';
  const selfIsMobile = (window.YoufyFB?.getDeviceKind?.() || 'mobile') === 'mobile';
  const selfShort = selfIsMobile ? 'Dieses Smartphone' : 'Dieser Webbrowser';
  const remote = isConnectRemoteActive();
  const activeUid = remote ? connectState.activeDeviceId : selfUid;
  const activeLabel = remote ? (connectState.activeDeviceLabel || 'Anderes Gerät') : selfShort;
  const activeKind = remote ? (connectState.activeDeviceKind || guessDeviceKind(activeLabel)) : (selfIsMobile ? 'mobile' : 'desktop');
  const activeTrack = uiCur();
  const isPlay = uiIsPlaying();
  const vol = uiVolume();
  const heroIcon = activeKind === 'desktop' ? 'laptop' : 'smartphone';
  const heroSub = activeTrack
    ? `${activeTrack.title}${activeTrack.artist ? ' – ' + activeTrack.artist : ''}`
    : 'Bereit zur Wiedergabe';

  const otherDevs = connectDevices
    .filter(d => d.uid && d.uid !== selfUid && d.uid !== activeUid && isConnectSessionOnline(d.uid))
    .map(d => ({
      uid: d.uid,
      label: d.deviceLabel || 'Gerät',
      kind: guessDeviceKind(d.deviceLabel)
    }));

  const deviceRows = [];
  if (remote) {
    deviceRows.push(`
      <button type="button" class="spConnDev" data-act="connectSelfDevice">
        <span class="spConnDevIc">${ic(selfIsMobile ? 'smartphone' : 'laptop')}</span>
        <div class="meta"><b>${esc(selfShort)}</b><span>${esc(selfLabel)}</span></div>
      </button>
    `);
  }
  for (const d of otherDevs) {
    deviceRows.push(`
      <button type="button" class="spConnDev" data-act="connectSelectDevice" data-uid="${esc(d.uid)}">
        <span class="spConnDevIc">${ic(d.kind === 'desktop' ? 'laptop' : 'smartphone')}</span>
        <div class="meta"><b>${esc(d.label)}</b><span>Auf diesem Gerät wiedergeben</span></div>
      </button>
    `);
  }

  const jamLive = isJamActive();
  const jamCount = jamLive ? Math.max(1, (activeJamData.participants || []).length || 1) : 0;
  const jamCardHtml = (() => {
    if (!jamLive) {
      return `<button type="button" class="spConnAddCard" data-act="startJamLink">
        <span class="spConnAddCardIc">${ic('jam')}</span>
        <div class="meta">
          <b>Jam per Link starten</b>
          <span>Gemeinsam live hören &amp; Warteschlange teilen</span>
        </div>
        <span class="spConnAddCardChev">${ic('chev')}</span>
      </button>`;
    }
    const myId = window.YoufyFB?.getAccount?.()?.accountId || '';
    const hostName = activeJamData.hostDisplayName || activeJamData.hostUsername || 'Youfy';
    const parts = (Array.isArray(activeJamData.participants) ? activeJamData.participants : []).map(p => p.displayName || p.username).filter(Boolean);
    const whoTxt = parts.length > 1 ? parts.join(', ') : (parts[0] || hostName);
    const amHost = Boolean(myId && activeJamData.hostAccountId === myId);
    return `<div class="drawerJamLive spConnJamLive">
      <div class="drawerJamLiveTop">
        <div class="drawerJamLiveTitle">${ic('jam')}<span>Youfy Jam · Live</span></div>
        <span style="font-size:11px;font-weight:750;color:#b8f7cd">${jamCount} Live</span>
      </div>
      <div class="drawerJamLiveSub">Mit ${esc(whoTxt)} · Alle können Songs zur Warteschlange hinzufügen</div>
      <div class="drawerJamLiveBtns">
        <button type="button" class="drawerJamBtn acc" data-act="shareActiveJam">${ic('share')}<span>Link teilen</span></button>
        <button type="button" class="drawerJamBtn" data-act="leaveOrEndJam" data-jid="${esc(activeJamData.jamId)}">${amHost ? 'Jam beenden' : 'Verlassen'}</button>
      </div>
    </div>`;
  })();
  const html = `
    <div class="spConnHead">Connect</div>
    <button type="button" class="spConnAddCard" data-act="openConnectAdd">
      <span class="spConnAddCardIc">${ic('plus')}</span>
      <div class="meta">
        <b>Gerät hinzufügen</b>
        <span>Weiteres Android-Gerät oder PC verbinden</span>
      </div>
      <span class="spConnAddCardChev">${ic('chev')}</span>
    </button>
    ${jamCardHtml}
    <div class="spConnHero">
      <div class="spConnHeroTop">
        <div class="spConnHeroMeta">
          <div class="spConnHeroTitle">${esc(activeLabel)}</div>
          <div class="spConnHeroSub${activeTrack ? '' : ' idle'}">
            ${activeTrack ? `<span class="spEqBars${isPlay ? ' playing' : ''}"><i></i><i></i><i></i></span>` : ''}
            <span>${esc(heroSub)}</span>
          </div>
        </div>
        <span class="spConnHeroIc">${ic(heroIcon)}</span>
      </div>
      <div class="spConnVolRow">
        <span class="spConnVolIc">${ic('speaker')}</span>
        <input type="range" class="spConnRange" id="connectVolRange" min="0" max="100" value="${Math.round(vol)}" style="--v:${Math.round(vol)}%" aria-label="Lautstärke">
      </div>
    </div>
    ${deviceRows.length
      ? `<div class="spConnSec">Gerät auswählen</div><div class="spConnDevList">${deviceRows.join('')}</div>`
      : `<p class="hint" style="padding:8px 4px">Melde dich auf einem weiteren Gerät mit deinem Youfy-Konto an, um die Wiedergabe nahtlos zu übertragen.</p>`}
  `;

  if (refreshOnly) {
    if ($('sheet').classList.contains('on') && connectSheetOpen) {
      const existingRange = $('connectVolRange');
      const rangeBusy = existingRange && document.activeElement === existingRange;
      if (rangeBusy) {
        const subEl = $('sheet').querySelector('.spConnHeroSub span:last-child');
        const eqEl = $('sheet').querySelector('.spEqBars');
        if (subEl) subEl.textContent = heroSub;
        if (eqEl) eqEl.classList.toggle('playing', isPlay);
        return;
      }
      $('sheet').innerHTML = '<div class="grab"></div>' + html;
    } else return;
  } else {
    openSheet(html, { connect: true });
  }

  const rng = $('connectVolRange');
  if (rng) {
    rng.oninput = () => {
      const v = Number(rng.value);
      rng.style.setProperty('--v', v + '%');
      if (isConnectRemoteActive()) {
        if (connectState) connectState.volume = v;
        clearTimeout(connectVolDebounce);
        connectVolDebounce = setTimeout(() => sendRemoteCmd('volume', { volume: v }), 110);
      } else {
        setAppVolume(v);
      }
    };
    rng.onchange = () => {
      const v = Number(rng.value);
      if (isConnectRemoteActive()) {
        clearTimeout(connectVolDebounce);
        if (connectState) connectState.volume = v;
        sendRemoteCmd('volume', { volume: v });
      } else {
        setAppVolume(v);
        if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
      }
    };
  }
}

function renderConnectAddSheet() {
  openSheet(`
    <div class="spConnAddTop">
      <button type="button" class="spConnAddBack" data-act="openConnect" aria-label="Zurück zu Connect">${ic('back')}</button>
      <div class="spConnAddTitle">Gerät hinzufügen</div>
    </div>
    <p class="spConnAddIntro">Verbinde ein weiteres Gerät mit deinem Youfy-Konto, um Musik auf jedem Gerät zu sehen und direkt zu steuern.</p>
    <div class="spConnAddSteps">
      <div class="spConnAddStep">
        <span class="spConnAddStepIc">${ic('smartphone')}</span>
        <div class="spConnAddStepBody">
          <div class="spConnAddStepTitle">Anderes Smartphone (Android)</div>
          <div class="spConnAddStepText">Installiere die Youfy-App auf deinem anderen Android-Gerät und melde dich dort mit demselben Konto an.</div>
        </div>
      </div>
      <div class="spConnAddStep">
        <span class="spConnAddStepIc">${ic('laptop')}</span>
        <div class="spConnAddStepBody">
          <div class="spConnAddStepTitle">PC oder Laptop</div>
          <div class="spConnAddStepText">Rufe am PC im Browser die Website <span class="spConnAddUrl">https://youfymusic.vercel.app</span> auf und melde dich dort ebenfalls mit demselben Konto an.</div>
        </div>
      </div>
    </div>
    <button type="button" class="btn primary spConnAddDone" data-act="openConnect">Zurück zu Connect</button>
  `);
}

function showTrack() {
  const remote = isConnectRemoteActive();
  const t = uiCur();
  if (!t) {
    lastUiTrackId = '';
    $('mini').classList.remove('on', 'remote');
    $('miniDevice').hidden = true;
    $('miniConnectBtn')?.classList.remove('on');
    if ($('miniConnectBtn')) $('miniConnectBtn').innerHTML = ic('connect');
    $('nowConnectBtn')?.classList.remove('remote');
    if ($('nowConnectIc')) $('nowConnectIc').innerHTML = ic('connect');
    if ($('nowConnectLbl')) $('nowConnectLbl').hidden = true;
    setPlaying();
    return;
  }
  const trackChanged = lastUiTrackId !== t.id;
  lastUiTrackId = t.id;
  if (remote) lastRemoteDisplayedId = t.id;

  const slideDir = remote ? remoteSlideDir : pendingCoverSlideDir;
  if (remote) remoteSlideDir = 0; else pendingCoverSlideDir = 0;

  const jamLive = isJamActive();
  const jamCount = jamLive ? Math.max(1, (activeJamData.participants || []).length || 1) : 0;
  $('mini').classList.add('on');
  $('mini').classList.toggle('remote', remote || jamLive);
  renderJamChatUI();

  const cachedCov = window.YoufyCache?.getCachedCoverSync?.(t.id) || '';
  if (cachedCov) {
    delete $('miniCover').dataset.covKey;
    $('miniCover').src = cachedCov;
  } else {
    setImgHQ($('miniCover'), t.cover, 256, true);
    if (t.cover) window.YoufyCache?.cacheCover?.(t.id, hqCover(t.cover, 720, true));
  }
  if (animBoundTrackId && animBoundTrackId !== t.id) clearAnimatedCover(true);
  const canSlideCover = slideDir !== 0 && $('now').classList.contains('on') && !document.body.classList.contains('reduce-motion') && Boolean($('nowCover')?.getAttribute('src'));
  if (canSlideCover) {
    startCoverSlide(slideDir, t);
  } else {
    if (coverSlideActive) finishCoverSlideNow(false);
    if (cachedCov) {
      delete $('nowCover').dataset.covKey;
      $('nowCover').src = cachedCov;
    } else {
      setImgHQ($('nowCover'), t.cover, 1200, true);
    }
    updateAdjacentCovers();
  }
  if ($('now').classList.contains('on')) refreshAnimatedCoverForCurrent();
  else fetchAnimatedArtworkUrl(t);

  $('nowTitle').textContent = $('nowStickyTitle').textContent = $('lyrFullTitle').textContent = t.title;
  $('miniArtist').textContent = $('nowArtist').textContent = $('nowStickyArtist').textContent = $('lyrFullArtist').textContent = t.artist;
  $('miniTitle').textContent = (remote || jamLive) && t.artist ? `${t.title} • ${t.artist}` : t.title;

  const devName = remote ? (connectState.activeDeviceLabel || 'Anderes Gerät') : '';
  const devKind = remote ? (connectState.activeDeviceKind || guessDeviceKind(devName)) : 'mobile';
  const devIconName = devKind === 'desktop' ? 'laptop' : 'smartphone';

  const miniDev = $('miniDevice'), miniDevIc = $('miniDeviceIc'), miniDevTxt = $('miniDeviceTxt');
  if (miniDev && miniDevIc && miniDevTxt) {
    miniDev.hidden = !remote && !jamLive;
    if (remote) {
      miniDevIc.innerHTML = ic('speakerBadge');
      miniDevTxt.textContent = devName;
    } else if (jamLive) {
      miniDevIc.innerHTML = ic('jam');
      miniDevTxt.textContent = `Youfy Jam · ${jamCount} Live`;
    }
  }
  const miniConn = $('miniConnectBtn');
  if (miniConn) {
    miniConn.classList.toggle('on', remote || jamLive);
    miniConn.innerHTML = ic(remote ? devIconName : (jamLive ? 'jam' : 'connect'));
  }
  const nowConn = $('nowConnectBtn'), nowConnIc = $('nowConnectIc'), nowConnLbl = $('nowConnectLbl');
  if (nowConn && nowConnIc && nowConnLbl) {
    nowConn.classList.toggle('remote', remote || jamLive);
    nowConnIc.innerHTML = ic(remote ? devIconName : (jamLive ? 'jam' : 'connect'));
    nowConnLbl.hidden = !remote && !jamLive;
    nowConnLbl.textContent = remote ? devName : (jamLive ? 'Jam · Live' : '');
  }
  if (jamLive) {
    setNowFrom(activeJamData.hostDisplayName ? 'Jam mit ' + activeJamData.hostDisplayName : 'Youfy Jam', { type: 'jam', id: activeJamData.jamId });
  } else if (remote && !playSrc) {
    if ($('nowFromLabel')) $('nowFromLabel').textContent = 'Wiedergabe über';
    if ($('nowFrom')) $('nowFrom').textContent = devName;
  } else if (!remote && !playSrc) {
    setNowFrom('Youfy', null);
  }

  requestAnimationFrame(() => { updateMarquees(); updateNowGradientStop(); });
  const liked = db.liked.some(x => x.id === t.id);
  for (const id of ['nowLike', 'miniLike', 'nowStickyLike']) {
    const el = $(id); if (!el) continue;
    el.classList.toggle('liked', liked);
    el.innerHTML = ic(liked ? 'checkCircle' : 'plusCircle');
  }
  if (trackChanged || !$('nowArtistSlot')?.childElementCount) {
    extractCoverTheme(hqCover(t.cover, 256, true));
    loadNowCards(t);
  }
  document.querySelectorAll('[data-tid]').forEach(r => r.classList.toggle('playing', r.dataset.tid === t.id));
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({
    title: t.title, artist: t.artist, album: $('nowFrom')?.textContent || 'Youfy',
    artwork: [96, 256, 512].map(s => ({ src: hqCover(t.cover || 'icon-512.png', s, true), sizes: `${s}x${s}` }))
  });
  setPlaying();
  renderQueue();
  progress(uiCurTime(), uiCurDur());
  if (!remote) emitMediaBridge(true);
}
function setPlaying() {
  const remote = isConnectRemoteActive();
  const isPl = uiIsPlaying();
  const loading = !remote && trackLoading;
  const btnState = loading ? 'loading' : isPl ? 'playing' : 'paused';
  document.querySelectorAll('[data-play]').forEach(b => {
    if (b._p !== btnState) {
      b._p = btnState;
      b.innerHTML = ic(loading ? 'playSpin' : isPl ? 'pause' : 'play');
    }
    b.classList.toggle('is-loading', loading);
    b.setAttribute('aria-busy', loading ? 'true' : 'false');
  });
  $('now').classList.toggle('paused', !isPl);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = !uiCur() ? 'none' : isPl ? 'playing' : 'paused';
  if (!remote) emitMediaBridge(true);
  renderDrawerFriends();
  if (openFriendId === SELF_FRIEND_ID && $('sheet').classList.contains('on')) openFriendSheet(SELF_FRIEND_ID, true);
  if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
  window.YoufyFB?.publishActivity?.();
}
const fmt = s => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`;
function progress(c, d) {
  const p = d ? Math.min(1, Math.max(0, c / d)) : 0;
  $('miniBar').style.setProperty('--p', p);
  $('nowStickyBar').style.setProperty('--p', p);
  if (!seeking) {
    $('seek').value = $('lyrSeek').value = p * 1000;
    $('seek').style.setProperty('--v', p * 100 + '%');
    $('lyrSeek').style.setProperty('--v', p * 100 + '%');
    $('tCur').textContent = $('lyrCur').textContent = fmt(c);
  }
  $('tDur').textContent = $('lyrDur').textContent = fmt(d);
}
setInterval(() => {
  if (sleepMode === 'timer' && sleepEndAt && Date.now() >= sleepEndAt) triggerSleepTimer();
  tickListeningTime();
  if (isConnectRemoteActive()) {
    const d = uiCurDur(), c = uiCurTime();
    if (d > 0 || c > 0) progress(c, d);
    if (curLyrics?.synced) renderLyrics(c);
    return;
  }
  if (!cur() || loadedId !== cur().id) return;
  if (activeEngine === 'yt' && !yt?.getDuration) return;
  if (wantPlay && !userPaused && activeEngine === 'yt') {
    const st = yt.getPlayerState?.();
    if (trackLoading || st === YT.PlayerState.BUFFERING || st === -1 || st === YT.PlayerState.CUED) {
      if (!bufferStartedAt) bufferStartedAt = Date.now();
      if (isNetOfflineNow() && Date.now() - bufferStartedAt >= 900) {
        handleOfflineBufferAbort();
      } else if (!isNetOfflineNow() && Date.now() - bufferStartedAt >= 2500 && Date.now() - lastBufferProbeAt >= 3000) {
        lastBufferProbeAt = Date.now();
        window.YoufyNet?.probe?.();
      }
    } else if (st === YT.PlayerState.PLAYING) {
      bufferStartedAt = 0;
    }
    if (st === YT.PlayerState.PAUSED || st === YT.PlayerState.CUED) kickPlayback();
  }
  const d = getCurDur(), c = Math.min(getCurTime(), d);
  if (d > 0) progress(c, d);
  if (d > 0 && Date.now() - lastPlaybackSaveAt >= 2000) savePlayback(c, d);
  if (curLyrics?.synced) renderLyrics(c);
  if (d && 'mediaSession' in navigator && navigator.mediaSession.setPositionState) {
    try { navigator.mediaSession.setPositionState({ duration: d, position: c, playbackRate: 1 }); } catch (_) {}
  }
  emitMediaBridge(false);
}, 500);
for (const sId of ['seek', 'lyrSeek']) {
  $(sId).addEventListener('input', () => {
    disarmMediaOfflineSound();
    seeking = true;
    const v = $(sId).value / 1000;
    const d = uiCurDur();
    $('seek').value = $('lyrSeek').value = $(sId).value;
    $('seek').style.setProperty('--v', v * 100 + '%');
    $('lyrSeek').style.setProperty('--v', v * 100 + '%');
    $('tCur').textContent = $('lyrCur').textContent = fmt(v * d);
  });
  $(sId).addEventListener('change', () => {
    disarmMediaOfflineSound();
    const d = uiCurDur();
    const target = ($(sId).value / 1000) * d;
    if (isConnectRemoteActive()) {
      seeking = false;
      setRemoteOptimisticSeek(target);
      sendRemoteCmd('seek', { seekSec: target });
      return;
    }
    if (target < 1) {
      lastExplicitZeroSeekAt = Date.now();
      pendingSeek = 0; resumeSeek = 0; markSeekHold(0);
    } else {
      markSeekHold(target);
      if (loadedId !== cur()?.id || !wantPlay || userPaused) { pendingSeek = target; resumeSeek = target; }
      else { pendingSeek = 0; resumeSeek = 0; }
    }
    if (loadedId === cur()?.id && (activeEngine === 'local' || yt?.getDuration?.())) seekPlayerTo(target);
    else pendingSeek = target;
    seeking = false;
    savePlayback(target, d);
    if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    if (isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('seek', true); }
  });
}
($('nowScroll') || $('now')).addEventListener('scroll', () => $('now').classList.toggle('scrolled', ($('nowScroll') || $('now')).scrollTop > 320));
$('lyrFullBody').addEventListener('scroll', () => { lyrScrollLock = Date.now(); });

if ('mediaSession' in navigator) {
  const h = {
    play: () => { armMediaOfflineSound(); resume(); },
    pause: () => pause(true),
    stop: () => pause(true),
    previoustrack: () => { armMediaOfflineSound(); prev(); },
    nexttrack: () => { armMediaOfflineSound(); next(false); },
    seekto: e => performMediaSeek(e.seekTime),
    seekbackward: e => performMediaSeek(Math.max(0, getAuthoritativePositionSec() - (e.seekOffset || 10))),
    seekforward: e => performMediaSeek(getAuthoritativePositionSec() + (e.seekOffset || 10))
  };
  for (const [k, f] of Object.entries(h)) try { navigator.mediaSession.setActionHandler(k, f); } catch (_) {}
}

let friendsList = [];
const SELF_FRIEND_ID = '__self__';
const FRIEND_COLORS = ['#1ed760', '#6e6bf5', '#e8590c', '#d6336c', '#0c8599', '#7048e8', '#2b8a3e', '#c2255c'];
const FRIEND_STALE_MS = 3 * 60 * 1000;
function friendColor(str) {
  let h = 0;
  for (const ch of String(str || 'F')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FRIEND_COLORS[h % FRIEND_COLORS.length];
}
function activityUpdatedMs(act) {
  if (!act?.updatedAt) return 0;
  if (typeof act.updatedAt.toMillis === 'function') return act.updatedAt.toMillis();
  if (typeof act.updatedAt.seconds === 'number') return act.updatedAt.seconds * 1000;
  return 0;
}
function formatTimeAgo(ms) {
  if (!ms || !Number.isFinite(ms)) return '';
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'gerade eben';
  if (mins < 60) return `vor ${mins} Min.`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `vor ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'vor 1 Tag';
  if (days < 30) return `vor ${days} Tagen`;
  const months = Math.floor(days / 30);
  if (months === 1) return 'vor 1 Monat';
  if (months < 12) return `vor ${months} Monaten`;
  const years = Math.floor(days / 365);
  return years <= 1 ? 'vor 1 Jahr' : `vor ${years} Jahren`;
}
function isActivityPlaying(act) {
  if (!act?.playing || !act?.track) return false;
  const ms = activityUpdatedMs(act);
  if (!ms) return true;
  if (Date.now() - ms <= FRIEND_STALE_MS) return true;
  if (act._observedAt && Date.now() - act._observedAt <= FRIEND_STALE_MS) return true;
  return false;
}
setInterval(() => {
  if (document.body.classList.contains('drawer-open')) renderDrawerFriends();
  if (openFriendId && openFriendId !== SELF_FRIEND_ID && $('sheet').classList.contains('on')) {
    openFriendSheet(openFriendId, true);
  }
}, 15000);
function getSelfFriendEntry() {
  const acc = window.YoufyFB?.getAccount?.() || null;
  const name = (acc?.displayName || '').trim() || acc?.username || 'Du';
  const username = acc?.username || '';
  const isPrivate = !!db.settings.privateSession;
  const t = isPrivate ? null : (cur() || null);
  const isPlaying = Boolean(t && wantPlay && !userPaused);
  return {
    isSelf: true,
    accountId: SELF_FRIEND_ID,
    realAccountId: acc?.accountId || '',
    displayName: name,
    username,
    privateSession: isPrivate,
    activity: {
      displayName: name,
      username,
      playing: isPlaying,
      track: t ? { id: t.id, title: t.title, artist: t.artist, cover: t.cover } : null
    }
  };
}
function renderDrawerFriends() {
  const box = $('drawerFriends');
  if (!box) return;
  const self = getSelfFriendEntry();
  const others = friendsList.filter(f => !self.realAccountId || f.accountId !== self.realAccountId);
  const cards = [self, ...others].map(f => {
    const act = f.activity;
    const rawName = act?.displayName || f.displayName || f.username || (f.isSelf ? 'Du' : 'Freund');
    const label = f.isSelf ? 'Du' : rawName;
    const initial = (rawName.trim()[0] || '?').toUpperCase();
    const t = act?.track;
    const isPlaying = f.isSelf ? !!(act?.playing && t) : isActivityPlaying(act);
    const lastMs = !f.isSelf && !isPlaying ? (activityUpdatedMs(act) || act?._observedAt || 0) : 0;
    const ago = lastMs ? formatTimeAgo(lastMs) : '';
    const sub = f.isSelf && f.privateSession ? 'Private Session' : (t ? t.title : (ago || 'Gerade ruhig'));
    return `<button class="drawerFriend${isPlaying ? ' live' : ''}" data-act="openFriend" data-fid="${esc(f.accountId)}" aria-label="${esc(f.isSelf ? `${rawName} (Du)` : rawName)}">
      <div class="drawerFriendAv${isPlaying ? ' playing' : ''}" style="background:${friendColor(rawName)}">
        <span>${esc(initial)}</span>
        ${isPlaying ? '<span class="drawerFriendLive" aria-hidden="true"></span>' : ''}
        ${t ? `<img class="drawerFriendCov" src="${esc(hqCover(t.cover, 128, true))}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ''}
      </div>
      <span class="drawerFriendName">${esc(label)}</span>
      <span class="drawerFriendSong">${esc(sub)}</span>
    </button>`;
  }).join('');
  box.innerHTML = cards + `<button class="drawerFriend" data-act="inviteFriend" aria-label="Freunde hinzufügen">
    <span class="drawerFriendAdd">${ic('userPlus')}</span>
    <span class="drawerFriendName">Hinzufügen</span>
    <span class="drawerFriendSong">Link teilen</span>
  </button>`;
}
function openFriendSheet(fid, refreshOnly = false) {
  const isSelf = fid === SELF_FRIEND_ID;
  const f = isSelf ? getSelfFriendEntry() : friendsList.find(x => x.accountId === fid);
  if (!f) { if (refreshOnly && $('sheet').classList.contains('on')) goBack(); return; }
  const act = f.activity;
  const name = act?.displayName || f.displayName || f.username || (isSelf ? 'Du' : 'Freund');
  const username = act?.username || f.username || '';
  const initial = (name.trim()[0] || '?').toUpperCase();
  const t = act?.track || null;
  const isPlaying = isSelf ? !!(act?.playing && t) : isActivityPlaying(act);
  const lastMs = !isSelf && !isPlaying ? (activityUpdatedMs(act) || act?._observedAt || 0) : 0;
  const ago = lastMs ? formatTimeAgo(lastMs) : '';
  const statusText = isSelf
    ? (f.privateSession ? 'Private Session' : isPlaying ? 'Hört gerade' : t ? 'Pausiert' : 'Gerade nichts aktiv')
    : (isPlaying ? 'Hört gerade' : t ? (ago ? `Zuletzt gehört · ${ago}` : 'Zuletzt gehört') : (ago ? `Zuletzt aktiv · ${ago}` : 'Gerade ruhig'));
  if (t) reg(t);
  const liked = t ? db.liked.some(x => x.id === t.id) : false;
  const subMeta = [username ? `@${username}` : '', statusText].filter(Boolean).join(' · ');
  const html = `<div class="spSheetHead">
      <div class="friendSheetAv" style="background:${friendColor(name)}">${esc(initial)}</div>
      <div class="meta"><b>${esc(isSelf ? `${name} (Du)` : name)}</b><span>${esc(subMeta)}</span></div>
    </div>`
    + (t ? `<div class="friendSheetCard">
      <img src="${esc(hqCover(t.cover, 200, true))}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">
      <div class="meta"><b>${esc(t.title)}</b><span>${esc(t.artist || 'Unbekannter Künstler')}</span></div>
    </div>
    ${isSelf
      ? (isPlaying ? item('openSelfNow', 'play', 'Zum Player') : item('resumeSelfTrack', 'play', 'Weiterhören'))
      : item('playFriendTrack', 'play', 'Song abspielen', `data-fid="${esc(fid)}"`)}
    ${item('likeFriendTrack', liked ? 'checkCircle' : 'plusCircle', liked ? 'In Lieblingssongs gespeichert' : 'In Lieblingssongs speichern', `data-fid="${esc(fid)}"`, liked ? 'saved' : '')}
    ${item('pickFriendTrack', 'plus', 'Zu Playlist hinzufügen', `data-fid="${esc(fid)}"`)}`
    : `<p class="hint" style="padding:10px 6px 14px">${isSelf
      ? (f.privateSession ? 'Private Session ist aktiv – deine Höraktivität wird nicht geteilt.' : 'Du hörst gerade keinen Song.')
      : (ago ? `${esc(name)} hört gerade keinen Song · zuletzt ${esc(ago)}.` : `${esc(name)} hört gerade keinen Song.`)}</p>`)
    + (isSelf
      ? item('togglePrivateSelf', 'eyeOff', f.privateSession ? 'Private Session deaktivieren' : 'Private Session aktivieren')
        + item('inviteFriendFromSheet', 'userPlus', 'Freunde einladen')
        + item('startJamLink', 'jam', 'Jam per Link starten')
      : item('requestJamFriend', 'jam', 'Jam anfragen', `data-fid="${esc(fid)}"`)
        + item('removeFriendConfirm', 'close', 'Freund entfernen', `data-fid="${esc(fid)}"`, 'danger'));
  if (refreshOnly) {
    if ($('sheet').classList.contains('on') && openFriendId === fid) {
      $('sheet').innerHTML = '<div class="grab"></div>' + html;
    }
  } else {
    openSheet(html, { friendId: fid });
  }
}

function renderDrawerJams() {
  const liveBox = $('drawerJamLive');
  const secBox = $('drawerJamsSec');
  const listBox = $('drawerJamsList');
  const myId = window.YoufyFB?.getAccount?.()?.accountId || '';
  if (liveBox) {
    if (isJamActive()) {
      const hostName = activeJamData.hostDisplayName || activeJamData.hostUsername || 'Youfy';
      const parts = (Array.isArray(activeJamData.participants) ? activeJamData.participants : []).map(p => p.displayName || p.username).filter(Boolean);
      const whoTxt = parts.length > 1 ? parts.join(', ') : (parts[0] || hostName);
      const amHost = Boolean(myId && activeJamData.hostAccountId === myId);
      liveBox.hidden = false;
      liveBox.innerHTML = `<div class="drawerJamLiveTop">
          <div class="drawerJamLiveTitle">${ic('jam')}<span>Youfy Jam · Live</span></div>
          <span style="font-size:11px;font-weight:750;color:#b8f7cd">${parts.length || 1} Live</span>
        </div>
        <div class="drawerJamLiveSub">Mit ${esc(whoTxt)} · Alle können Songs zur Warteschlange hinzufügen</div>
        <div class="drawerJamLiveBtns">
          <button type="button" class="drawerJamBtn acc" data-act="shareActiveJam">${ic('share')}<span>Link teilen</span></button>
          <button type="button" class="drawerJamBtn" data-act="leaveOrEndJam" data-jid="${esc(activeJamData.jamId)}">${amHost ? 'Jam beenden' : 'Verlassen'}</button>
        </div>`;
    } else {
      liveBox.hidden = true;
      liveBox.innerHTML = '';
    }
  }
  if (!secBox || !listBox) return;
  const visible = jamItemsList.filter(entry => !(isJamActive() && entry.jamId === activeJamData.jamId));
  if (!visible.length && !window.YoufyFB?.getAccount?.()) {
    secBox.hidden = true;
    listBox.innerHTML = '';
    return;
  }
  secBox.hidden = visible.length === 0;
  listBox.innerHTML = visible.map(({ jamId, invite, jam }) => {
    const amHost = (jam?.hostAccountId === myId) || (invite?.role === 'host');
    const isLive = jam?.status === 'live';
    const isGuestPending = invite?.role === 'guest' && invite?.status === 'pending';
    const invited = Array.isArray(jam?.invitedAccountIds) ? jam.invitedAccountIds : [];
    const accepted = Array.isArray(jam?.acceptedAccountIds) ? jam.acceptedAccountIds : [];
    const allAccepted = amHost && !isLive && invited.length > 0 && invited.every(id => accepted.includes(id));
    const title = amHost
      ? `Jam mit ${invite?.toDisplayName || (jam?.participants || []).filter(p => p.accountId !== myId).map(p => p.displayName).join(', ') || 'Freunden'}`
      : `Jam von ${jam?.hostDisplayName || invite?.fromDisplayName || 'Freund'}`;
    let sub = 'Wartet auf Antwort …';
    if (isLive) sub = 'Läuft gerade live';
    else if (allAccepted) sub = 'Angenommen – bereit zum Starten!';
    else if (isGuestPending) sub = 'Neue Jam-Anfrage';
    else if (!amHost && invite?.status === 'accepted') sub = 'Wartet auf Host zum Starten …';
    let btns = '';
    if (amHost && !isLive) {
      btns += `<button type="button" class="drawerJamBtn acc" data-act="startWaitingJam" data-jid="${esc(jamId)}">Starten</button>`;
    } else if (isLive) {
      btns += `<button type="button" class="drawerJamBtn acc" data-act="openJamLinkFromSheet" data-jid="${esc(jamId)}">Beitreten</button>`;
    } else if (isGuestPending) {
      btns += `<button type="button" class="drawerJamBtn acc" data-act="openJamLinkFromSheet" data-jid="${esc(jamId)}">Antworten</button>`;
    }
    btns += `<button type="button" class="drawerJamBtn icon" data-act="shareJam" data-jid="${esc(jamId)}" aria-label="Link teilen">${ic('share')}</button>`;
    btns += `<button type="button" class="drawerJamBtn icon" data-act="leaveOrEndJam" data-jid="${esc(jamId)}" aria-label="Entfernen">${ic('close')}</button>`;
    return `<div class="drawerJamCard${(allAccepted || isLive) ? ' ready' : ''}">
      <div class="drawerJamInfo"><b>${esc(title)}</b><span>${esc(sub)}</span></div>
      <div class="drawerJamActs">${btns}</div>
    </div>`;
  }).join('');
}

function syncJamPlaybackFromCloud(data, myAccId, myUid, forceInitial = false) {
  if (!data || data.status !== 'live') return;
  const prevJamId = activeJamData?.jamId || '';
  activeJamData = data;
  preloadJamReactionSounds();
  const isSelfEcho = Boolean(data.lastActorDeviceId && myUid && data.lastActorDeviceId === myUid && prevJamId === data.jamId && !forceInitial);
  renderDrawerJams();
  renderJamChatUI();

  if (isSelfEcho) {
    renderQueue();
    if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
    return;
  }

  const metaOnlyAction = data.lastAction === 'join' || data.lastAction === 'decline' || data.lastAction === 'leave';
  const incomingTrackId = (Array.isArray(data.queue) && data.queue.length
    ? data.queue[Math.max(0, Math.min(data.queue.length - 1, Math.floor(Number(data.pos) || 0)))]?.id
    : null) || data.track?.id || '';
  if (metaOnlyAction && prevJamId === data.jamId && !forceInitial && cur()?.id && incomingTrackId && cur().id === incomingTrackId && loadedId === incomingTrackId) {
    renderQueue();
    if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
    if (data.lastAction === 'join' && isJamHost()) {
      publishJamAfterAction('sync', false);
    }
    if (data.lastActorAccountId && data.lastActorAccountId !== myAccId) {
      const who = data.lastActorName || 'Freund';
      if (data.lastAction === 'join') toast(`${who} ist dem Jam beigetreten`);
    }
    return;
  }

  jamApplyingSync = true;
  jamSyncSuppressUntil = Date.now() + 2600;
  try {
    connectOwner = true;
    lastLocalClaimAt = Date.now();
    const remoteQueue = Array.isArray(data.queue) && data.queue.length
      ? data.queue.map(x => ({ id: x.id, title: x.title || 'Song', artist: x.artist || '', cover: x.cover || '' })).filter(x => x.id)
      : (data.track?.id ? [{ id: data.track.id, title: data.track.title || 'Song', artist: data.track.artist || '', cover: data.track.cover || '' }] : []);
    remoteQueue.forEach(reg);
    const targetPos = remoteQueue.length ? Math.max(0, Math.min(remoteQueue.length - 1, Math.floor(Number(data.pos) || 0))) : 0;
    const targetTrack = remoteQueue[targetPos] || data.track || null;
    if (typeof data.shuffle === 'boolean') db.shuffle = data.shuffle;
    if (['off', 'all', 'one'].includes(data.repeat)) db.repeat = data.repeat;
    unshuffled = null;
    queue = remoteQueue;
    pos = targetPos;
    playSrc = { type: 'jam', id: data.jamId };
    setNowFrom(data.hostDisplayName ? 'Jam mit ' + data.hostDisplayName : 'Youfy Jam', playSrc);
    modes();

    const basePos = Math.max(0, Number(data.positionSec) || 0);
    const elapsed = data.playing && data.updatedMs ? Math.max(0, (Date.now() - data.updatedMs) / 1000) : 0;
    const dur = Math.max(0, Number(data.durationSec) || 0);
    const targetSec = dur > 0 ? Math.min(Math.max(0, dur - 0.5), basePos + elapsed) : (basePos + elapsed);

    if (!targetTrack?.id) {
      pendingSeek = 0; resumeSeek = 0; markSeekHold(0);
      pause(false);
      showTrack();
    } else if (loadedId !== targetTrack.id || cur()?.id !== targetTrack.id) {
      pendingSeek = targetSec;
      restoredDur = dur;
      resumeSeek = targetSec;
      markSeekHold(targetSec);
      if (data.playing) {
        loadCurrent(targetSec);
      } else {
        loadedId = null;
        wantPlay = false;
        userPaused = true;
        try { yt?.pauseVideo?.(); } catch (_) {}
        try { localAudioEl?.pause?.(); } catch (_) {}
        keep(false);
        showTrack();
        progress(targetSec, dur);
      }
    } else {
      const curT = getCurTime();
      const needsSeek = Math.abs(curT - targetSec) > 2.8 || (curT < 0.5 && targetSec > 1.5);
      if (data.playing) {
        if (needsSeek) {
          pendingSeek = targetSec;
          resumeSeek = targetSec;
          markSeekHold(targetSec);
          seekPlayerTo(targetSec);
          progress(targetSec, getCurDur() || dur);
        } else if ((!wantPlay || userPaused) && targetSec > 1.8) {
          resumeSeek = targetSec;
          markSeekHold(targetSec);
        }
        if (!wantPlay || userPaused) {
          resume();
        } else {
          showTrack();
        }
      } else {
        if (needsSeek) {
          pendingSeek = targetSec;
          resumeSeek = targetSec;
          markSeekHold(targetSec);
          seekPlayerTo(targetSec);
          progress(targetSec, getCurDur() || dur);
        } else if (targetSec > 1.5 && curT < 0.5) {
          pendingSeek = targetSec;
          resumeSeek = targetSec;
          markSeekHold(targetSec);
        }
        if (wantPlay && !userPaused) {
          pause(true);
        } else {
          showTrack();
        }
      }
    }
    renderQueue();
    if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
  } finally {
    jamApplyingSync = false;
  }

  if (data.lastActorAccountId && data.lastActorAccountId !== myAccId && prevJamId === data.jamId) {
    const who = data.lastActorName || 'Freund';
    if (data.lastAction === 'queueAdd') toast(`${who} hat die Jam-Warteschlange aktualisiert`);
    else if (data.lastAction === 'join') toast(`${who} ist dem Jam beigetreten`);
  }
}

/* ---------- Jam Fullscreen Chat & Sound-Reaktionen ---------- */
const JAM_SOUNDS = {
  boo: {
    emoji: '👎',
    label: 'Buhhh',
    url: 'https://assets.mixkit.co/active_storage/sfx/463/463-preview.mp3',
    offset: 0.42,
    maxSec: 3.2,
    gain: 0.85
  },
  like: {
    emoji: '❤️',
    label: 'Like',
    url: 'https://assets.mixkit.co/active_storage/sfx/951/951-preview.mp3',
    offset: 0.02,
    maxSec: 2.0,
    gain: 0.72
  },
  clap: {
    emoji: '👏',
    label: 'Applaus',
    url: 'https://assets.mixkit.co/active_storage/sfx/476/476-preview.mp3',
    offset: 0.25,
    maxSec: 3.4,
    gain: 0.82
  },
  fire: {
    emoji: '🔥',
    label: 'Feuer',
    url: 'https://assets.mixkit.co/active_storage/sfx/1345/1345-preview.mp3',
    offset: 0.15,
    maxSec: 2.8,
    gain: 0.85
  },
  laugh: {
    emoji: '😂',
    label: 'Haha',
    url: 'https://assets.mixkit.co/active_storage/sfx/424/424-preview.mp3',
    offset: 0.12,
    maxSec: 3.4,
    gain: 0.82
  }
};
const JAM_END_SOUND_URL = '/src/assets/audio/end_session.mp3';
const NO_INTERNET_SOUND_URL = '/src/assets/audio/no_internet.mp3';
const SFX_CACHE_NAME = 'youfy-sfx-v1';
let jamAudioCtx = null;
const jamSoundCache = Object.create(null);
let jamEndSoundEntry = null;
let noInternetSoundEntry = null;
let lastNoInternetSoundAt = 0;
function isNetOfflineNow() {
  return Boolean(window.YoufyNet?.isOffline?.() || (typeof navigator !== 'undefined' && navigator.onLine === false));
}
function getJamAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!jamAudioCtx) jamAudioCtx = new Ctx();
  if (jamAudioCtx.state === 'suspended') {
    try { jamAudioCtx.resume(); } catch (_) {}
  }
  return jamAudioCtx;
}
function ensureJamEndSoundPreloaded() {
  if (jamEndSoundEntry?.promise) return jamEndSoundEntry.promise;
  const entry = jamEndSoundEntry = { arrayBuf: null, audioBuf: null, blobUrl: '', durationMs: 0, promise: null };
  entry.promise = (async () => {
    try {
      const res = await fetch(JAM_END_SOUND_URL, { cache: 'force-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = await res.arrayBuffer();
      entry.arrayBuf = buf;
      try {
        const blob = new Blob([buf], { type: 'audio/mpeg' });
        entry.blobUrl = URL.createObjectURL(blob);
      } catch (_) {}
      if (jamAudioCtx && !entry.audioBuf) {
        try {
          entry.audioBuf = await jamAudioCtx.decodeAudioData(buf.slice(0));
          if (entry.audioBuf?.duration) entry.durationMs = Math.round(entry.audioBuf.duration * 1000);
        } catch (_) {}
      }
      return entry;
    } catch (_) {
      return entry;
    }
  })();
  return entry.promise;
}
function ensureJamSoundPreloaded(soundId) {
  const snd = JAM_SOUNDS[soundId];
  if (!snd?.url) return null;
  let entry = jamSoundCache[soundId];
  if (entry?.promise) return entry.promise;
  entry = jamSoundCache[soundId] = { arrayBuf: null, audioBuf: null, blobUrl: '', promise: null };
  entry.promise = (async () => {
    try {
      const res = await fetch(snd.url, { mode: 'cors', cache: 'force-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = await res.arrayBuffer();
      entry.arrayBuf = buf;
      try {
        const blob = new Blob([buf], { type: 'audio/mpeg' });
        entry.blobUrl = URL.createObjectURL(blob);
      } catch (_) {}
      if (jamAudioCtx && !entry.audioBuf) {
        try {
          entry.audioBuf = await jamAudioCtx.decodeAudioData(buf.slice(0));
        } catch (_) {}
      }
      return entry;
    } catch (_) {
      return entry;
    }
  })();
  return entry.promise;
}
function preloadJamReactionSounds() {
  ensureJamEndSoundPreloaded();
  for (const id of Object.keys(JAM_SOUNDS)) {
    ensureJamSoundPreloaded(id);
  }
}
function playJamDecodedBuffer(ctx, audioBuf, snd) {
  const now = ctx.currentTime + 0.015;
  const offset = Math.min(Math.max(0, snd.offset || 0), Math.max(0, audioBuf.duration - 0.3));
  const dur = Math.min(snd.maxSec || 3.2, Math.max(0.25, audioBuf.duration - offset));
  const g = ctx.createGain();
  const peak = Math.min(1, snd.gain || 0.8);
  const fadeOut = Math.min(0.38, dur * 0.35);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.025);
  g.gain.setValueAtTime(peak, now + Math.max(0.03, dur - fadeOut));
  g.gain.linearRampToValueAtTime(0.001, now + dur);
  g.connect(ctx.destination);
  const src = ctx.createBufferSource();
  src.buffer = audioBuf;
  src.connect(g);
  src.start(now, offset, dur);
  duckMusicForJamSound(dur * 1000);
}
function playJamHtmlAudio(srcUrl, snd) {
  return new Promise((resolve) => {
    try {
      const a = new Audio(srcUrl);
      a.preload = 'auto';
      const baseVol = Math.min(1, (snd.gain || 0.8) * 0.78);
      a.volume = baseVol;
      let started = false;
      let stopTimer = 0;
      let fadeTimer = 0;
      const cleanup = () => {
        clearTimeout(stopTimer);
        clearInterval(fadeTimer);
      };
      const startPlayback = () => {
        if (started) return;
        started = true;
        try {
          if (snd.offset && a.duration && a.duration > snd.offset + 0.3) {
            a.currentTime = snd.offset;
          }
        } catch (_) {}
        const p = a.play();
        const maxMs = Math.max(600, Math.round((snd.maxSec || 3.2) * 1000));
        stopTimer = setTimeout(() => {
          const stepMs = 35;
          const steps = 8;
          let count = 0;
          fadeTimer = setInterval(() => {
            count++;
            a.volume = Math.max(0, baseVol * (1 - count / steps));
            if (count >= steps) {
              cleanup();
              try { a.pause(); } catch (_) {}
            }
          }, stepMs);
        }, Math.max(250, maxMs - 280));
        if (p && typeof p.then === 'function') {
          p.then(() => { duckMusicForJamSound(maxMs); resolve(true); }).catch(() => { cleanup(); resolve(false); });
        } else {
          duckMusicForJamSound(maxMs);
          resolve(true);
        }
      };
      a.addEventListener('error', () => { cleanup(); resolve(false); }, { once: true });
      if (a.readyState >= 1) startPlayback();
      else {
        a.addEventListener('loadedmetadata', startPlayback, { once: true });
        setTimeout(() => { if (!started) startPlayback(); }, 350);
      }
    } catch (_) {
      resolve(false);
    }
  });
}
function playJamFallbackSynth(soundId) {
  const ctx = getJamAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime + 0.015;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.18, now);
  master.connect(ctx.destination);
  const notes = soundId === 'boo' ? [205, 140] : (soundId === 'like' ? [523.25, 659.25, 783.99] : [440, 587.33]);
  notes.forEach((freq, i) => {
    const t = now + i * 0.08;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    g.connect(master);
    const osc = ctx.createOscillator();
    osc.type = soundId === 'boo' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + 0.26);
  });
  duckMusicForJamSound(450);
}
async function playJamReactionSound(soundId) {
  const snd = JAM_SOUNDS[soundId];
  if (!snd) return;
  const ctx = getJamAudioCtx();
  const loadPromise = ensureJamSoundPreloaded(soundId);
  let entry = jamSoundCache[soundId];
  if (ctx && ctx.state === 'running' && entry?.audioBuf) {
    playJamDecodedBuffer(ctx, entry.audioBuf, snd);
    return;
  }
  if (loadPromise) {
    try { await loadPromise; } catch (_) {}
    entry = jamSoundCache[soundId];
  }
  if (ctx) {
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (_) {}
    }
    if (!entry?.audioBuf && entry?.arrayBuf) {
      try {
        entry.audioBuf = await ctx.decodeAudioData(entry.arrayBuf.slice(0));
      } catch (_) {}
    }
    if (ctx.state === 'running' && entry?.audioBuf) {
      playJamDecodedBuffer(ctx, entry.audioBuf, snd);
      return;
    }
  }
  const ok = await playJamHtmlAudio(entry?.blobUrl || snd.url, snd);
  if (!ok) playJamFallbackSynth(soundId);
}
function playJamEndHtmlAudio(srcUrl) {
  return new Promise((resolve) => {
    try {
      const a = new Audio(srcUrl);
      a.preload = 'auto';
      a.volume = 0.88;
      let settled = false;
      let safetyTimer = 0;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(safetyTimer);
        finishJamEndDuck();
        resolve(ok);
      };
      a.addEventListener('ended', () => done(true), { once: true });
      a.addEventListener('error', () => done(false), { once: true });
      const syncSafety = () => {
        if (a.duration && isFinite(a.duration) && a.duration > 0) {
          const ms = Math.round(a.duration * 1000);
          beginJamEndDuck(ms + 400);
          clearTimeout(safetyTimer);
          safetyTimer = setTimeout(() => done(true), ms + 450);
        }
      };
      a.addEventListener('loadedmetadata', syncSafety, { once: true });
      beginJamEndDuck(6500);
      setTimeout(() => {
        if (settled) return;
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            syncSafety();
            if (!safetyTimer) safetyTimer = setTimeout(() => done(true), 6500);
          }).catch(() => done(false));
        } else {
          syncSafety();
          if (!safetyTimer) safetyTimer = setTimeout(() => done(true), 6500);
        }
      }, 190);
    } catch (_) {
      finishJamEndDuck();
      resolve(false);
    }
  });
}
async function playJamEndSound() {
  const loadPromise = ensureJamEndSoundPreloaded();
  let entry = jamEndSoundEntry;
  if (loadPromise && !entry?.arrayBuf && !entry?.audioBuf) {
    try { await Promise.race([loadPromise, new Promise(r => setTimeout(r, 1200))]); } catch (_) {}
    entry = jamEndSoundEntry;
  }
  const ctx = getJamAudioCtx();
  if (ctx) {
    if (ctx.state === 'suspended') {
      try { await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 180))]); } catch (_) {}
    }
    if (!entry?.audioBuf && entry?.arrayBuf) {
      try {
        entry.audioBuf = await ctx.decodeAudioData(entry.arrayBuf.slice(0));
      } catch (_) {}
    }
    if (ctx.state === 'running' && entry?.audioBuf) {
      const dur = Math.max(0.25, entry.audioBuf.duration);
      const durMs = Math.round(dur * 1000);
      const delaySec = 0.19;
      beginJamEndDuck(durMs + 250);
      const startAt = ctx.currentTime + delaySec;
      const g = ctx.createGain();
      const fadeOut = Math.min(0.18, dur * 0.15);
      g.gain.setValueAtTime(0.001, startAt);
      g.gain.linearRampToValueAtTime(0.9, startAt + 0.025);
      g.gain.setValueAtTime(0.9, startAt + Math.max(0.03, dur - fadeOut));
      g.gain.linearRampToValueAtTime(0.001, startAt + dur);
      g.connect(ctx.destination);
      const src = ctx.createBufferSource();
      src.buffer = entry.audioBuf;
      src.connect(g);
      let done = false;
      const endFinish = () => {
        if (done) return;
        done = true;
        finishJamEndDuck();
      };
      src.onended = endFinish;
      setTimeout(endFinish, durMs + 350);
      src.start(startAt);
      return;
    }
  }
  await playJamEndHtmlAudio(entry?.blobUrl || JAM_END_SOUND_URL);
}
function ensureNoInternetSoundPreloaded() {
  if (noInternetSoundEntry?.promise) return noInternetSoundEntry.promise;
  if (noInternetSoundEntry?.arrayBuf || noInternetSoundEntry?.blobUrl) return Promise.resolve(noInternetSoundEntry);
  const entry = noInternetSoundEntry = { arrayBuf: null, audioBuf: null, blobUrl: '', promise: null };
  entry.promise = (async () => {
    try {
      let buf = null;
      if (typeof caches !== 'undefined') {
        try {
          const cache = await caches.open(SFX_CACHE_NAME);
          const cachedRes = await cache.match(NO_INTERNET_SOUND_URL);
          if (cachedRes?.ok) {
            const ct = (cachedRes.headers.get('content-type') || '').toLowerCase();
            if (!ct.includes('text/html')) {
              const b = await cachedRes.arrayBuffer();
              if (b.byteLength > 128) buf = b;
            }
          }
        } catch (_) {}
      }
      if (!buf && !(typeof navigator !== 'undefined' && navigator.onLine === false)) {
        const res = await fetch(NO_INTERNET_SOUND_URL, { cache: 'force-cache' });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && !ct.includes('text/html')) {
          const b = await res.arrayBuffer();
          if (b.byteLength > 128) {
            buf = b;
            if (typeof caches !== 'undefined') {
              try {
                const cache = await caches.open(SFX_CACHE_NAME);
                await cache.put(NO_INTERNET_SOUND_URL, new Response(b.slice(0), {
                  status: 200,
                  headers: { 'Content-Type': 'audio/mpeg' }
                }));
              } catch (_) {}
            }
          }
        }
      }
      if (!buf) {
        if (noInternetSoundEntry === entry) noInternetSoundEntry = null;
        return null;
      }
      entry.arrayBuf = buf;
      try {
        const blob = new Blob([buf], { type: 'audio/mpeg' });
        entry.blobUrl = URL.createObjectURL(blob);
      } catch (_) {}
      if (jamAudioCtx && !entry.audioBuf) {
        try {
          entry.audioBuf = await jamAudioCtx.decodeAudioData(buf.slice(0));
        } catch (_) {}
      }
      return entry;
    } catch (_) {
      if (noInternetSoundEntry === entry) noInternetSoundEntry = null;
      return null;
    } finally {
      entry.promise = null;
    }
  })();
  return entry.promise;
}
async function playNoInternetSound() {
  if (!isMediaOfflineSoundArmed()) return;
  disarmMediaOfflineSound();
  const now = Date.now();
  if (now - lastNoInternetSoundAt < 2200) return;
  lastNoInternetSoundAt = now;
  let entry = noInternetSoundEntry;
  if (!entry?.arrayBuf && !entry?.audioBuf) {
    try {
      entry = await Promise.race([ensureNoInternetSoundPreloaded(), new Promise(r => setTimeout(() => r(null), 900))]);
    } catch (_) { entry = noInternetSoundEntry; }
  }
  const ctx = getJamAudioCtx();
  if (ctx && entry?.arrayBuf) {
    if (ctx.state === 'suspended') {
      try { await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 150))]); } catch (_) {}
    }
    if (!entry.audioBuf && entry.arrayBuf) {
      try { entry.audioBuf = await ctx.decodeAudioData(entry.arrayBuf.slice(0)); } catch (_) {}
    }
    if (ctx.state === 'running' && entry.audioBuf) {
      const dur = Math.max(0.2, entry.audioBuf.duration);
      const startAt = ctx.currentTime + 0.015;
      const g = ctx.createGain();
      const fadeOut = Math.min(0.14, dur * 0.15);
      g.gain.setValueAtTime(0.001, startAt);
      g.gain.linearRampToValueAtTime(0.9, startAt + 0.02);
      g.gain.setValueAtTime(0.9, startAt + Math.max(0.03, dur - fadeOut));
      g.gain.linearRampToValueAtTime(0.001, startAt + dur);
      g.connect(ctx.destination);
      const src = ctx.createBufferSource();
      src.buffer = entry.audioBuf;
      src.connect(g);
      src.start(startAt);
      return;
    }
  }
  const srcUrl = entry?.blobUrl || (!(typeof navigator !== 'undefined' && navigator.onLine === false) ? NO_INTERNET_SOUND_URL : '');
  if (!srcUrl) return;
  try {
    const a = new Audio(srcUrl);
    a.preload = 'auto';
    a.volume = 0.88;
    a.play().catch(() => {});
  } catch (_) {}
}

let jamChatMessages = [];
let jamChatTypingList = [];
let jamChatExpanded = false;
let jamChatSoundsOpen = false;
let jamChatCurJamId = '';
let jamChatInitJamIds = new Set();
let jamChatPlayedSoundIds = new Set();
let jamChatNotifiedIds = new Set();
let jamChatTypingSweepTimer = 0;
let jamChatLastHistSig = '';
let jamChatRenderedIds = [];
let jamChatLastLatestSig = '';
let jamChatLastTypSig = '';
let jamUnreadCount = 0;
let jamUnreadSenders = new Set();
let jamUnreadLastSender = '';
let netBannerState = { status: 'online', label: '' };

const JAM_SOUND_MIN_GAP_MS = 2500;
const JAM_SOUND_WINDOW_MS = 15000;
const JAM_SOUND_MAX_IN_WINDOW = 3;
const JAM_SOUND_LOCK_MS = 10000;
let jamSoundSentTimes = [];
let jamSoundLockUntil = 0;
let jamSoundCooldownUntil = 0;
let jamSoundCooldownTimer = 0;
let jamSoundSpamToastAt = 0;
let jamLastRemoteSoundAt = 0;

function syncJamSoundCooldownUI() {
  const row = $('jamChatSoundsRow');
  const until = Math.max(jamSoundCooldownUntil, jamSoundLockUntil);
  const active = until > Date.now();
  if (row) row.classList.toggle('is-cooldown', active);
  clearTimeout(jamSoundCooldownTimer);
  jamSoundCooldownTimer = 0;
  if (active) {
    jamSoundCooldownTimer = setTimeout(syncJamSoundCooldownUI, Math.max(60, until - Date.now() + 30));
  }
}
function resetJamSoundCooldown() {
  jamSoundSentTimes = [];
  jamSoundLockUntil = 0;
  jamSoundCooldownUntil = 0;
  clearTimeout(jamSoundCooldownTimer);
  jamSoundCooldownTimer = 0;
  syncJamSoundCooldownUI();
}
function tryConsumeJamSoundSlot() {
  const now = Date.now();
  jamSoundSentTimes = jamSoundSentTimes.filter(ts => (now - ts) < JAM_SOUND_WINDOW_MS);
  if (now < jamSoundLockUntil) {
    const sec = Math.max(1, Math.ceil((jamSoundLockUntil - now) / 1000));
    if (now - jamSoundSpamToastAt > 1600) {
      jamSoundSpamToastAt = now;
      toast(`Zu viele Sounds – warte noch ${sec} s`);
    }
    syncJamSoundCooldownUI();
    return false;
  }
  const last = jamSoundSentTimes[jamSoundSentTimes.length - 1] || 0;
  if (last && (now - last) < JAM_SOUND_MIN_GAP_MS) {
    const sec = Math.max(1, Math.ceil((JAM_SOUND_MIN_GAP_MS - (now - last)) / 1000));
    if (now - jamSoundSpamToastAt > 1600) {
      jamSoundSpamToastAt = now;
      toast(`Kurz warten (${sec} s)`);
    }
    syncJamSoundCooldownUI();
    return false;
  }
  if (jamSoundSentTimes.length >= JAM_SOUND_MAX_IN_WINDOW) {
    jamSoundLockUntil = now + JAM_SOUND_LOCK_MS;
    const sec = Math.ceil(JAM_SOUND_LOCK_MS / 1000);
    if (now - jamSoundSpamToastAt > 1600) {
      jamSoundSpamToastAt = now;
      toast(`Zu viele Sounds – warte noch ${sec} s`);
    }
    syncJamSoundCooldownUI();
    return false;
  }
  jamSoundSentTimes.push(now);
  jamSoundCooldownUntil = now + JAM_SOUND_MIN_GAP_MS;
  syncJamSoundCooldownUI();
  return true;
}

function clearJamUnread() {
  if (!jamUnreadCount && !jamUnreadLastSender && !jamUnreadSenders.size) return;
  jamUnreadCount = 0;
  jamUnreadSenders.clear();
  jamUnreadLastSender = '';
  renderMobileBottomBanner();
}

function openPlayerAndJamChat() {
  clearJamUnread();
  const open = () => {
    if (!uiCur()) return;
    jamChatExpanded = true;
    if ($('jamChatHistoryList')) $('jamChatHistoryList').dataset.forceBottom = '1';
    A.openNow();
    renderJamChatUI();
  };
  if ($('drawer')?.classList.contains('on') || $('sheet')?.classList.contains('on') || $('lyricsModal')?.classList.contains('on')) {
    closeAllOverlays(open);
  } else {
    open();
  }
}

function renderMobileBottomBanner() {
  const bar = $('netBar');
  const off = netBannerState.status === 'offline';
  const slow = netBannerState.status === 'slow';
  const hasUnread = !off && jamUnreadCount > 0 && isJamActive() && Boolean(uiCur());
  document.body.classList.toggle('net-banner-on', off || slow || hasUnread);
  document.body.classList.toggle('net-offline', off);
  document.body.classList.toggle('net-jam-msg', hasUnread);
  document.body.classList.toggle('net-slow', slow && !hasUnread);
  if (!bar) return;
  if (off) {
    bar.textContent = netBannerState.label || 'Du bist offline.';
    return;
  }
  if (hasUnread) {
    const who = jamUnreadLastSender || 'Jemand';
    const txt = jamUnreadCount === 1
      ? `1 neue Nachricht von ${who}`
      : (jamUnreadSenders.size <= 1
        ? `${jamUnreadCount} neue Nachrichten von ${who}`
        : `${jamUnreadCount} neue Nachrichten · zuletzt von ${who}`);
    bar.innerHTML = `<span class="netBarTxt">${esc(txt)}</span><button type="button" class="netBarBtn" id="netBarShowJamChatBtn">Anzeigen</button>`;
    const btn = $('netBarShowJamChatBtn');
    if (btn) btn.onclick = e => { e.stopPropagation(); openPlayerAndJamChat(); };
    return;
  }
  if (slow) {
    bar.textContent = netBannerState.label || 'Langsame Verbindung';
    return;
  }
  bar.textContent = '';
}

function formatJamMsgRowHtml(m, isLatest = false, isNew = false) {
  const myAccId = window.YoufyFB?.getAccount?.()?.accountId || '';
  const isSelf = Boolean(myAccId && m.accountId === myAccId);
  const uname = esc(m.username || m.displayName || 'User');
  let body = '';
  if (m.type === 'sound') {
    const snd = JAM_SOUNDS[m.soundId] || { emoji: '🔊', label: m.text || m.soundId || 'Sound' };
    body = `<span class="jamChatText jamChatSoundInline">${snd.emoji} ${esc(snd.label)}</span>`;
  } else {
    body = `<span class="jamChatText">${esc(m.text)}</span>`;
  }
  if (isLatest) {
    return `<div class="jamChatLatestMain"><span class="jamChatUser${isSelf ? ' self' : ''}">@${uname}</span>${body}</div><span class="jamChatExpandIc" aria-hidden="true">${ic('up')}</span>`;
  }
  return `<div class="jamChatMsg${isNew ? ' is-new' : ''}"><span class="jamChatUser${isSelf ? ' self' : ''}">@${uname}</span>${body}</div>`;
}

function getActiveJamTypers() {
  const myDevId = window.YoufyFB?.getJamDeviceId?.() || '';
  const now = Date.now();
  const seen = new Set();
  const out = [];
  for (const t of jamChatTypingList) {
    if (!t?.isTyping) continue;
    if (now - (t.updatedMs || now) > 6500) continue;
    if (myDevId && t.deviceId === myDevId) continue;
    const label = t.username || t.displayName || 'Jemand';
    const key = t.accountId || label;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }
  return out;
}

function renderJamChatUI() {
  const dock = $('jamChat');
  const nowEl = $('now');
  const live = isJamActive() && Boolean(uiCur());
  if (nowEl) nowEl.classList.toggle('jam-live', live);
  if (!dock) return;
  dock.hidden = !live;
  if (!live) {
    jamChatExpanded = false;
    jamChatSoundsOpen = false;
    jamChatLastHistSig = '';
    jamChatRenderedIds = [];
    jamChatLastLatestSig = '';
    jamChatLastTypSig = '';
    dock.classList.remove('expanded', 'sounds-open', 'has-msgs', 'has-typing', 'has-feed');
    if ($('jamChatHistoryList')) $('jamChatHistoryList').innerHTML = '';
    if ($('jamChatLatestRow')) $('jamChatLatestRow').innerHTML = '';
    if ($('jamChatTypingRow')) $('jamChatTypingRow').innerHTML = '';
    renderMobileBottomBanner();
    return;
  }

  const msgs = jamChatMessages;
  const typers = getActiveJamTypers();
  const hasMsgs = msgs.length > 0;
  const hasTyping = typers.length > 0;

  dock.classList.toggle('has-msgs', hasMsgs);
  dock.classList.toggle('has-typing', hasTyping);
  dock.classList.toggle('has-feed', hasMsgs || hasTyping);
  dock.classList.toggle('expanded', jamChatExpanded && hasMsgs);
  dock.classList.toggle('sounds-open', jamChatSoundsOpen);

  const myAccId = window.YoufyFB?.getAccount?.()?.accountId || '';
  const amHost = Boolean(myAccId && activeJamData?.hostAccountId === myAccId);
  const leaveBtn = $('jamChatLeaveBtn');
  if (leaveBtn) {
    if (!leaveBtn.innerHTML) leaveBtn.innerHTML = ic('logOut');
    const lbl = amHost ? 'Jam beenden' : 'Jam verlassen';
    leaveBtn.title = lbl;
    leaveBtn.setAttribute('aria-label', lbl);
  }

  const histList = $('jamChatHistoryList');
  if (histList) {
    const histSig = msgs.map(m => `${m.msgId || ''}|${m.type}|${m.text || ''}|${m.soundId || ''}|${m.username || ''}`).join('\n') + '::' + myAccId;
    const histChanged = histSig !== jamChatLastHistSig;
    const forceBottom = histList.dataset.forceBottom === '1';
    const atBottom = (histList.scrollHeight - histList.scrollTop - histList.clientHeight) < 40;
    if (histChanged) {
      const nextIds = msgs.map(m => m.msgId || '');
      const isAppendOnly = jamChatRenderedIds.length > 0
        && nextIds.length >= jamChatRenderedIds.length
        && jamChatRenderedIds.every((id, i) => id && id === nextIds[i]);
      if (isAppendOnly) {
        const added = msgs.slice(jamChatRenderedIds.length);
        if (added.length) histList.insertAdjacentHTML('beforeend', added.map(m => formatJamMsgRowHtml(m, false, true)).join(''));
      } else {
        histList.innerHTML = msgs.map(m => formatJamMsgRowHtml(m, false, false)).join('');
      }
      jamChatLastHistSig = histSig;
      jamChatRenderedIds = nextIds;
    }
    if (jamChatExpanded && (forceBottom || (histChanged && atBottom))) {
      delete histList.dataset.forceBottom;
      requestAnimationFrame(() => { histList.scrollTop = histList.scrollHeight; });
    } else if (forceBottom) {
      delete histList.dataset.forceBottom;
    }
  }
  const latestRow = $('jamChatLatestRow');
  if (latestRow) {
    const lm = hasMsgs ? msgs[msgs.length - 1] : null;
    const latestSig = lm ? `${lm.msgId || ''}|${lm.type}|${lm.text || ''}|${lm.soundId || ''}|${lm.username || ''}|${myAccId}` : '';
    if (latestSig !== jamChatLastLatestSig) {
      jamChatLastLatestSig = latestSig;
      latestRow.innerHTML = lm ? formatJamMsgRowHtml(lm, true) : '';
    }
  }
  const typRow = $('jamChatTypingRow');
  if (typRow) {
    const typSig = hasTyping ? typers.join('\n') : '';
    if (typSig !== jamChatLastTypSig) {
      jamChatLastTypSig = typSig;
      if (hasTyping) {
        let txt = '';
        if (typers.length === 1) txt = `@${typers[0]} tippt`;
        else if (typers.length === 2) txt = `@${typers[0]} und @${typers[1]} tippen`;
        else txt = `@${typers[0]}, @${typers[1]} und ${typers.length - 2} weitere tippen`;
        typRow.innerHTML = `<span class="jamTypingDots" aria-hidden="true"><i></i><i></i><i></i></span><span>${esc(txt)}</span>`;
      } else {
        typRow.innerHTML = '';
      }
    }
  }
  const inp = $('jamChatInput');
  const sendBtn = $('jamChatSendBtn');
  if (sendBtn && inp) {
    if (!sendBtn.innerHTML) sendBtn.innerHTML = ic('send');
    sendBtn.hidden = !inp.value.trim();
  }
  const sndToggle = $('jamChatSoundToggle');
  if (sndToggle && !sndToggle.innerHTML) sndToggle.innerHTML = ic('speaker');
}

function handleJamChatMessages(list, jamId) {
  if (!jamId) {
    jamChatMessages = [];
    jamChatCurJamId = '';
    jamChatInitJamIds.clear();
    jamChatPlayedSoundIds.clear();
    jamChatNotifiedIds.clear();
    resetJamSoundCooldown();
    clearJamUnread();
    renderJamChatUI();
    return;
  }
  if (jamChatCurJamId !== jamId) {
    jamChatCurJamId = jamId;
    jamChatMessages = [];
    jamChatLastHistSig = '';
    jamChatRenderedIds = [];
    jamChatLastLatestSig = '';
    resetJamSoundCooldown();
  }
  preloadJamReactionSounds();
  const arr = Array.isArray(list) ? list : [];
  const myDevId = window.YoufyFB?.getJamDeviceId?.() || '';
  if (!jamChatInitJamIds.has(jamId)) {
    jamChatInitJamIds.add(jamId);
    for (const m of arr) {
      if (m?.msgId) {
        jamChatPlayedSoundIds.add(m.msgId);
        jamChatNotifiedIds.add(m.msgId);
      }
    }
  } else {
    const playerVisible = Boolean($('now')?.classList.contains('on') && !$('lyricsModal')?.classList.contains('on'));
    let unreadAdded = false;
    for (const m of arr) {
      if (!m?.msgId) continue;
      if (!jamChatPlayedSoundIds.has(m.msgId)) {
        jamChatPlayedSoundIds.add(m.msgId);
        if (m.type === 'sound' && m.soundId && (!myDevId || m.deviceId !== myDevId)) {
          if (!m.createdMs || (Date.now() - m.createdMs) < 15000) {
            const nowMs = Date.now();
            if (nowMs - jamLastRemoteSoundAt >= 2200) {
              jamLastRemoteSoundAt = nowMs;
              playJamReactionSound(m.soundId);
            }
          }
        }
      }
      if (!jamChatNotifiedIds.has(m.msgId)) {
        jamChatNotifiedIds.add(m.msgId);
        if ((!myDevId || m.deviceId !== myDevId) && (!m.createdMs || (Date.now() - m.createdMs) < 60000)) {
          if (!playerVisible) {
            const who = String(m.username || m.displayName || 'Jemand').replace(/^@/, '');
            jamUnreadCount += 1;
            jamUnreadLastSender = who;
            jamUnreadSenders.add(who);
            unreadAdded = true;
          }
        }
      }
    }
    if (unreadAdded) renderMobileBottomBanner();
  }
  jamChatMessages = arr;
  if ($('jamChatHistoryList')) $('jamChatHistoryList').dataset.forceBottom = '1';
  renderJamChatUI();
}

function handleJamTypingList(list, jamId) {
  jamChatTypingList = Array.isArray(list) ? list : [];
  clearInterval(jamChatTypingSweepTimer);
  jamChatTypingSweepTimer = 0;
  if (jamChatTypingList.length) {
    jamChatTypingSweepTimer = setInterval(() => {
      if (!getActiveJamTypers().length) {
        clearInterval(jamChatTypingSweepTimer);
        jamChatTypingSweepTimer = 0;
      }
      renderJamChatUI();
    }, 1000);
  }
  renderJamChatUI();
}

(function initJamChatHandlers() {
  const dock = $('jamChat');
  const form = $('jamChatForm');
  const inp = $('jamChatInput');
  const latestRow = $('jamChatLatestRow');
  const collapseBtn = $('jamChatCollapseBtn');
  const leaveBtn = $('jamChatLeaveBtn');
  const sndToggle = $('jamChatSoundToggle');
  if (!dock || !form || !inp) return;

  if (sndToggle) sndToggle.innerHTML = ic('speaker');
  if (collapseBtn) collapseBtn.innerHTML = ic('close');
  if (leaveBtn) leaveBtn.innerHTML = ic('logOut');
  if ($('jamChatSendBtn')) $('jamChatSendBtn').innerHTML = ic('send');

  inp.addEventListener('focus', () => {
    preloadJamReactionSounds();
    getJamAudioCtx();
    jamChatSoundsOpen = true;
    renderJamChatUI();
  });
  inp.addEventListener('click', () => {
    if (!jamChatSoundsOpen) {
      jamChatSoundsOpen = true;
      renderJamChatUI();
    }
  });
  inp.addEventListener('input', () => {
    const hasTxt = Boolean(inp.value.trim());
    if ($('jamChatSendBtn')) $('jamChatSendBtn').hidden = !hasTxt;
    window.YoufyFB?.setJamTyping?.(hasTxt);
  });
  inp.addEventListener('blur', () => {
    window.YoufyFB?.setJamTyping?.(false, true);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const txt = inp.value.trim();
    if (!txt) return;
    inp.value = '';
    if ($('jamChatSendBtn')) $('jamChatSendBtn').hidden = true;
    if ($('jamChatHistoryList')) $('jamChatHistoryList').dataset.forceBottom = '1';
    window.YoufyFB?.setJamTyping?.(false, true);
    await window.YoufyFB?.sendJamChatMessage?.({ type: 'text', text: txt });
  });

  sndToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    preloadJamReactionSounds();
    getJamAudioCtx();
    jamChatSoundsOpen = !jamChatSoundsOpen;
    renderJamChatUI();
  });

  latestRow?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!jamChatMessages.length) return;
    jamChatExpanded = true;
    if ($('jamChatHistoryList')) $('jamChatHistoryList').dataset.forceBottom = '1';
    renderJamChatUI();
  });

  collapseBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    jamChatExpanded = false;
    renderJamChatUI();
  });

  leaveBtn?.addEventListener('click', async (e) => {
    e.stopPropagation();
    const jid = activeJamData?.jamId || window.YoufyFB?.getActiveJamId?.();
    if (!jid) return;
    jamChatExpanded = false;
    jamChatSoundsOpen = false;
    renderJamChatUI();
    await window.YoufyFB?.cancelOrLeaveJam?.(jid);
  });

  dock.querySelectorAll('[data-jam-sound]').forEach(btn => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
    });
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const soundId = btn.dataset.jamSound;
      const snd = JAM_SOUNDS[soundId];
      if (!soundId || !snd) return;
      if (!tryConsumeJamSoundSlot()) return;
      btn.classList.remove('pop');
      void btn.offsetWidth;
      btn.classList.add('pop');
      setTimeout(() => btn.classList.remove('pop'), 240);
      playJamReactionSound(soundId);
      if ($('jamChatHistoryList')) $('jamChatHistoryList').dataset.forceBottom = '1';
      await window.YoufyFB?.sendJamChatMessage?.({ type: 'sound', soundId, text: snd.label });
    });
  });

  document.addEventListener('click', (e) => {
    if (!dock.hidden && !e.target.closest('.jamChatInner')) {
      if (jamChatExpanded || jamChatSoundsOpen) {
        jamChatExpanded = false;
        jamChatSoundsOpen = false;
        renderJamChatUI();
      }
    }
  });
})();

let queueDragClickBlockUntil = 0;
function moveQueueTrack(fromIdx, toIdx) {
  const q = uiQueue(), p = uiPos();
  if (!q.length || fromIdx <= p || toIdx <= p || fromIdx >= q.length || toIdx >= q.length || fromIdx === toIdx) return;
  if (isConnectRemoteActive()) {
    const cleanQ = q.map(t => ({ id: t.id, title: t.title || 'Song', artist: t.artist || '', cover: t.cover || '' })).filter(x => x.id);
    if (fromIdx >= cleanQ.length || toIdx >= cleanQ.length) return;
    const [moved] = cleanQ.splice(fromIdx, 1);
    cleanQ.splice(toIdx, 0, moved);
    connectState = { ...connectState, queue: cleanQ, pos: p, syncedAt: Date.now() };
    renderQueue();
    sendRemoteCmd('reorderQueue', { queue: cleanQ, pos: p });
    return;
  }
  const [moved] = queue.splice(fromIdx, 1);
  queue.splice(toIdx, 0, moved);
  savePlayback();
  renderQueue();
  if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
  if (isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('queueReorder', true); }
}

(function initQueueDrag() {
  let state = null;
  const cleanup = () => {
    if (!state) return;
    if (state.autoRaf) cancelAnimationFrame(state.autoRaf);
    document.body.classList.remove('q-dragging');
    state = null;
  };
  document.addEventListener('pointerdown', (e) => {
    const handle = e.target.closest('[data-q-drag]');
    if (!handle || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const row = handle.closest('.qRow');
    const list = row?.closest('.qDragList');
    if (!row || !list) return;
    const itemsEls = [...list.children].filter(el => el.classList.contains('qRow'));
    if (itemsEls.length < 2) return;
    const fromSlot = itemsEls.indexOf(row);
    const fromIdx = Number(row.dataset.qIdx);
    if (fromSlot < 0 || !Number.isFinite(fromIdx)) return;

    e.preventDefault();
    e.stopPropagation();
    cleanup();

    const scrollEl = list.closest('#v-queue, #drawerQueue');
    const rects = itemsEls.map(el => el.getBoundingClientRect());
    const stepY = rects.length > 1 ? Math.max(24, rects[1].top - rects[0].top) : Math.max(24, rects[0].height);
    const startScrollTop = scrollEl ? scrollEl.scrollTop : 0;

    document.body.classList.add('q-dragging');
    row.classList.add('dragging');
    itemsEls.forEach(el => { if (el !== row) el.classList.add('qShiftAnim'); });
    try { handle.setPointerCapture?.(e.pointerId); } catch (_) {}

    state = {
      pointerId: e.pointerId,
      handle,
      row,
      list,
      scrollEl,
      itemsEls,
      rects,
      stepY,
      fromSlot,
      curSlot: fromSlot,
      fromIdx,
      startClientY: e.clientY,
      curClientY: e.clientY,
      startScrollTop,
      autoRaf: 0
    };

    const updateLayout = () => {
      if (!state) return;
      const scrollDelta = state.scrollEl ? (state.scrollEl.scrollTop - state.startScrollTop) : 0;
      const dy = (state.curClientY - state.startClientY) + scrollDelta;
      state.row.style.transform = `translate3d(0,${dy.toFixed(1)}px,0) scale(1.015)`;

      const origCenter = state.rects[state.fromSlot].top + state.rects[state.fromSlot].height * 0.5 + dy;
      let nextSlot = state.fromSlot;
      if (dy < 0) {
        for (let s = state.fromSlot - 1; s >= 0; s--) {
          if (origCenter < state.rects[s].top + state.rects[s].height * 0.5) nextSlot = s;
        }
      } else if (dy > 0) {
        for (let s = state.fromSlot + 1; s < state.itemsEls.length; s++) {
          if (origCenter > state.rects[s].top + state.rects[s].height * 0.5) nextSlot = s;
        }
      }
      if (nextSlot !== state.curSlot) {
        state.curSlot = nextSlot;
        for (let k = 0; k < state.itemsEls.length; k++) {
          if (k === state.fromSlot) continue;
          let shift = 0;
          if (nextSlot < state.fromSlot && k >= nextSlot && k < state.fromSlot) shift = state.stepY;
          else if (nextSlot > state.fromSlot && k > state.fromSlot && k <= nextSlot) shift = -state.stepY;
          state.itemsEls[k].style.transform = shift ? `translate3d(0,${shift.toFixed(1)}px,0)` : '';
        }
      }
    };

    const tickAutoScroll = () => {
      if (!state || !state.scrollEl) return;
      const sr = state.scrollEl.getBoundingClientRect();
      const edge = 56;
      let delta = 0;
      if (state.curClientY < sr.top + edge) delta = -Math.ceil(((sr.top + edge - state.curClientY) / edge) * 9);
      else if (state.curClientY > sr.bottom - edge) delta = Math.ceil(((state.curClientY - (sr.bottom - edge)) / edge) * 9);
      if (delta !== 0) {
        const before = state.scrollEl.scrollTop;
        state.scrollEl.scrollTop += delta;
        if (state.scrollEl.scrollTop !== before) updateLayout();
      }
      state.autoRaf = requestAnimationFrame(tickAutoScroll);
    };
    if (scrollEl) state.autoRaf = requestAnimationFrame(tickAutoScroll);
  });

  const onMove = (e) => {
    if (!state || e.pointerId !== state.pointerId) return;
    state.curClientY = e.clientY;
    const scrollDelta = state.scrollEl ? (state.scrollEl.scrollTop - state.startScrollTop) : 0;
    const dy = (state.curClientY - state.startClientY) + scrollDelta;
    state.row.style.transform = `translate3d(0,${dy.toFixed(1)}px,0) scale(1.015)`;
    const origCenter = state.rects[state.fromSlot].top + state.rects[state.fromSlot].height * 0.5 + dy;
    let nextSlot = state.fromSlot;
    if (dy < 0) {
      for (let s = state.fromSlot - 1; s >= 0; s--) {
        if (origCenter < state.rects[s].top + state.rects[s].height * 0.5) nextSlot = s;
      }
    } else if (dy > 0) {
      for (let s = state.fromSlot + 1; s < state.itemsEls.length; s++) {
        if (origCenter > state.rects[s].top + state.rects[s].height * 0.5) nextSlot = s;
      }
    }
    if (nextSlot !== state.curSlot) {
      state.curSlot = nextSlot;
      for (let k = 0; k < state.itemsEls.length; k++) {
        if (k === state.fromSlot) continue;
        let shift = 0;
        if (nextSlot < state.fromSlot && k >= nextSlot && k < state.fromSlot) shift = state.stepY;
        else if (nextSlot > state.fromSlot && k > state.fromSlot && k <= nextSlot) shift = -state.stepY;
        state.itemsEls[k].style.transform = shift ? `translate3d(0,${shift.toFixed(1)}px,0)` : '';
      }
    }
  };

  const onEnd = (e) => {
    if (!state || e.pointerId !== state.pointerId) return;
    const s = state;
    const cancelled = e.type === 'pointercancel';
    try { s.handle.releasePointerCapture?.(e.pointerId); } catch (_) {}
    queueDragClickBlockUntil = Date.now() + 260;
    cleanup();
    const toIdx = Number(s.itemsEls[s.curSlot]?.dataset.qIdx);
    if (!cancelled && s.curSlot !== s.fromSlot && Number.isFinite(toIdx)) {
      s.itemsEls.forEach(el => { el.classList.remove('dragging', 'qShiftAnim'); el.style.transform = ''; });
      moveQueueTrack(s.fromIdx, toIdx);
    } else {
      s.row.classList.remove('dragging');
      s.row.classList.add('qShiftAnim');
      s.row.style.transform = '';
      s.itemsEls.forEach(el => { if (el !== s.row) el.style.transform = ''; });
      setTimeout(() => {
        s.itemsEls.forEach(el => el.classList.remove('qShiftAnim'));
      }, 200);
    }
  };

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerup', onEnd);
  document.addEventListener('pointercancel', onEnd);
})();

function renderDrawerQueue() {
  const box = $('drawerQueue'), sub = $('drawerSub'), clr = $('drawerClear');
  if (!box) return;
  const q = uiQueue(), p = uiPos(), curT = uiCur();
  const total = q.length;
  if (sub) sub.textContent = total ? `${total} Titel in der Warteschlange` : 'Keine Titel aktiv';
  if (clr) clr.hidden = !total || isConnectRemoteActive() || isJamActive();
  if (!total || !curT) {
    box.innerHTML = '<p class="hint" style="padding:18px 4px">Die Warteschlange ist leer. Spiel einen Song ab, um hier Titel zu sehen.</p>';
    return;
  }
  const upcoming = q.slice(p + 1);
  const canDrag = upcoming.length > 1;
  const row = (t, idx, isCur) => `<div class="drawerRow${!isCur && canDrag ? ' qRow' : ''}${isCur ? ' playing' : ''}" role="button" tabindex="0" data-act="playDrawerQueue" data-i="${idx}"${!isCur && canDrag ? ` data-q-idx="${idx}"` : ''}>
    ${img(hqCover(t.cover, 200, true))}
    <div class="meta"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div>
    ${!isCur && canDrag ? `<button type="button" class="qDragHandle" data-q-drag="1" aria-label="Reihenfolge verschieben">${ic('grip')}</button>` : ''}
  </div>`;
  box.innerHTML = `<div class="drawerSec">Läuft gerade</div>${row(curT, p, true)}`
    + (upcoming.length ? `<div class="drawerSec" style="margin-top:8px">Als Nächstes (${upcoming.length})</div><div class="qDragList" data-q-list="drawer">${upcoming.map((t, i) => row(t, p + 1 + i, false)).join('')}</div>` : '');
}

function renderQueue() {
  const q = uiQueue(), p = uiPos(), curT = uiCur();
  lists.queue = q;
  const upcoming = q.slice(p + 1);
  const canDrag = upcoming.length > 1;
  $('queueBody').innerHTML = !q.length || !curT ? '<p class="hint" style="margin-top:14px">Die Queue ist leer. Spiel einen Song ab.</p>'
    : section('Läuft gerade', trackRow(curT, 'queue', p))
    + (upcoming.length ? section('Als Nächstes', `<div class="qDragList" data-q-list="main">${upcoming.map((t, i) => trackRow(t, 'queue', p + 1 + i, { drag: canDrag })).join('')}</div>`) : '');
  const nextT = q[p + 1], nc = $('nowNextCard');
  if (nc) {
    nc.hidden = !nextT;
    if (nextT) $('nowNextBtn').innerHTML = `${img(hqCover(nextT.cover, 256, true))}<div class="meta"><b>${esc(nextT.title)}</b><span>${esc(nextT.artist)}</span></div>`;
  }
  updateAdjacentCovers();
  requestAnimationFrame(updateNowGradientStop);
  renderDrawerQueue();
}

/* ---------- Aktionen ---------- */
function refresh() {
  if (tab === 'library') renderLibrary();
  if (detail?.type === 'own') renderDetail();
}
function like(t) {
  const i = db.liked.findIndex(x => x.id === t.id);
  if (i < 0) db.liked.unshift(t); else db.liked.splice(i, 1);
  save();
  const nowLiked = i < 0;
  document.querySelectorAll('[data-act="like"]').forEach(b => {
    if (b.dataset.id === t.id) {
      b.classList.toggle('liked', nowLiked);
      if (b.classList.contains('spCheck')) b.innerHTML = ic(nowLiked ? 'checkCircle' : 'plusCircle');
    }
  });
  if (uiCur()?.id === t.id) {
    for (const id of ['nowLike', 'miniLike', 'nowStickyLike']) {
      const el = $(id); if (!el) continue;
      el.classList.toggle('liked', nowLiked);
      el.innerHTML = ic(nowLiked ? 'checkCircle' : 'plusCircle');
    }
  }
  if (tab === 'library') renderLibrary();
  if (detail?.type === 'liked') { detail.data = { name:'Lieblingssongs', tracks: db.liked }; paintDetailView(); }
}
function insert(t, next_) {
  if (!queue.length) return play([t]);
  if (next_) queue.splice(pos + 1, 0, t); else queue.push(t);
  renderQueue(); toast(next_ ? 'Kommt als Nächstes' : 'Zur Queue hinzugefügt');
  if (isJamActive()) { jamSyncSuppressUntil = 0; publishJamAfterAction('queueAdd', true); }
}
const fromName = name => name === 'detail' ? (detail?.data?.name || detail?.data?.title || $('detailBody').querySelector('h1')?.textContent || 'Playlist')
  : ({ search:'Suche', liked:'Lieblingssongs', recent:'Zuletzt gehört', homeMix: homeMixLabel || 'Für dich gemixt', likedArtist: detail?.data?.name ? `${detail.data.name} · Lieblingssongs` : 'Lieblingssongs' }[name] || 'Youfy');
const srcOf = name => name === 'detail' && detail
  ? { type: detail.type, id: detail.id, ...(detail.type === 'shared' && detail.data ? { data: detail.data } : {}) }
  : name === 'liked' ? { type: 'liked', id: 'liked' }
  : name === 'likedArtist' && detail?.type === 'artist' ? { type: 'artist', id: detail.id }
  : null;

const A = {
  genre: e => { genre = e.dataset.name; bumpGenreHit(genre); renderHome(); if (genre !== 'Alle') $('v-home').scrollTop = 0; },
  openGenre: e => { bumpGenreHit(e.dataset.name); openDetail('genre', e.dataset.name, false, e); },
  reloadHome: () => renderHome(),
  browse: e => { bumpGenreHit(e.dataset.name); openDetail('genre', e.dataset.name, false, e); },
  lib: e => { libTab = (libTab === e.dataset.name && libTab !== 'Alle') ? 'Alle' : e.dataset.name; renderLibrary(); },
  toggleLibView: () => { libView = libView === 'list' ? 'grid' : 'list'; localStorage.setItem('youfy.libView', libView); renderLibrary(); },
  toggleLibSort: () => { libSort = libSort === 'recent' ? 'alpha' : 'recent'; localStorage.setItem('youfy.libSort', libSort); renderLibrary(); },
  goSearch: () => { setTab('search'); setTimeout(() => enterSearch(true), 220); },
  exitSearch,
  toggleAllSearchGenres: () => { showAllSearchGenres = !showAllSearchGenres; searchIdle(); },
  searchFor: e => { $('v-search').classList.add('searching'); $('q').value = e.dataset.q; $('qClear').hidden = false; $('v-search').scrollTop = 0; doSearch(e.dataset.q, true); },
  retrySearch: () => doSearch($('q').value, false),
  delHist: e => { db.history = db.history.filter(h => h !== e.dataset.q); save(); renderSearchRecent(); toast('Aus Suchverlauf entfernt'); },
  delRecent: e => { db.recent = db.recent.filter(t => t.id !== e.dataset.id); save(); paintHomeRecent(true); renderSearchRecent(); toast('Aus Hörverlauf entfernt'); },
  clearHist: () => { db.history = []; save(); renderSearchRecent(); toast('Suchverlauf geleert'); },
  artist: e => openDetail('artist', e.dataset.id, false, e),
  playlist: e => openDetail('playlist', e.dataset.id, false, e),
  own: e => openDetail('own', e.dataset.id, false, e),
  clearDetailFilter: () => {
    const inp = $('detailFilterIn');
    if (detail) detail.filterQuery = '';
    if (inp) {
      inp.value = '';
      inp.dispatchEvent(new Event('input'));
      inp.focus();
    }
  },
  retryDetail: () => renderDetail(),
  back: () => {
    if (document.body.classList.contains('login-alert-open')) { $('loginAlertCloseBtn')?.click(); return; }
    goBack();
  },
  playList: e => {
    const n = e.dataset.list, i = +e.dataset.i;
    if (n === 'queue') {
      if (isConnectRemoteActive()) {
        const q = uiQueue();
        if (!q.length || !q[i]) return;
        const p = uiPos();
        remoteSlideDir = i !== p ? (i > p ? 1 : -1) : 0;
        remoteOptimisticPlaying = true;
        remoteOptimisticUntil = Date.now() + 2600;
        remoteOptimisticPos = 0;
        remoteOptimisticPosUntil = Date.now() + 2000;
        connectState = { ...connectState, playing: true, track: q[i], pos: i, positionSec: 0, syncedAt: Date.now() };
        showTrack();
        renderQueue();
        sendRemoteCmd('playList', { queue: q, pos: i, track: q[i] });
        return;
      }
      pendingSeek = 0; restoredDur = 0; resumeSeek = 0; markSeekHold(0);
      if (i !== pos) pendingCoverSlideDir = i > pos ? 1 : -1;
      if (!jamApplyingSync) jamSyncSuppressUntil = 0;
      pos = i; loadCurrent(0);
    }
    else if (n === 'search') play([lists[n][i]], 0, 'Suche');   // Suche: Song + ähnliche Titel
    else play(lists[n], i, fromName(n), srcOf(n));
  },
  playAll: e => { if (e.closest('#sheet')) goBack(); play(lists[e.dataset.list], 0, fromName(e.dataset.list), srcOf(e.dataset.list)); },
  playShuffle: e => { const l = lists[e.dataset.list]; if (!l?.length) return; db.shuffle = true; save(); modes(); play(l, Math.random() * l.length | 0, fromName(e.dataset.list), srcOf(e.dataset.list)); },
  like: e => like(items.get(e.dataset.id)),
  likeNow: () => uiCur() && like(uiCur()),
  more: e => trackMenu(items.get(e.dataset.id), e.dataset.list, +e.dataset.i),
  moreNow: () => uiCur() && trackMenu(reg(uiCur()) && uiCur(), '', uiPos(), { fromPlayer: true }),
  openConnect: () => renderConnectSheetContent(false),
  openConnectAdd: () => renderConnectAddSheet(),
  connectSelfDevice: () => transferConnectToDevice(connectMyUid || window.YoufyFB?.getOwnUid?.() || ''),
  connectSelectDevice: e => transferConnectToDevice(e.dataset.uid),
  openSleepTimer: () => {
    const opts = [
      ['5', '5 Minuten'],
      ['10', '10 Minuten'],
      ['15', '15 Minuten'],
      ['30', '30 Minuten'],
      ['45', '45 Minuten'],
      ['60', '1 Stunde'],
      ['end', 'Ende des Songs']
    ];
    openSheet(`<h2>Sleeptimer</h2>`
      + opts.map(([v, label]) => {
        const active = (sleepMode === 'end' && v === 'end') || (sleepMode === 'timer' && sleepPreset === v);
        return item('setSleepTimer', active ? 'checkCircle' : 'timer', label, `data-min="${v}"`, active ? 'saved' : '');
      }).join('')
      + (sleepMode ? item('cancelSleepTimer', 'close', 'Timer deaktivieren', '', 'danger') : ''));
  },
  setSleepTimer: e => { setSleepTimerOption(e.dataset.min); goBack(); },
  cancelSleepTimer: () => { clearSleepTimer(true); goBack(); },
  playNext: e => { goBack(); insert(items.get(e.dataset.id), true); },
  enqueue: e => { goBack(); insert(items.get(e.dataset.id), false); },
  pickList: e => pickList(items.get(e.dataset.id)),
  addTo: e => {
    const p = db.own.find(x => x.id === e.dataset.pid), t = items.get(e.dataset.id);
    if (p.tracks.some(x => x.id === t.id)) toast('Schon in der Playlist');
    else { p.tracks.push(t); save(); toast(`Zu „${p.name}“ hinzugefügt`); }
    goBack(); refresh();
  },
  newList: e => {
    const t = e.dataset.id ? items.get(e.dataset.id) : null;
    const openPrompt = () => openCreatePlaylistModal(name => {
      const pl = { id:'own-' + Date.now().toString(36), name, tracks: t ? [t] : [] };
      db.own.unshift(pl);
      save();
      toast('Playlist erstellt');
      refresh();
      if (!t) openDetail('own', pl.id);
    });
    if ($('sheet').classList.contains('on') || document.body.classList.contains('create-open')) closeAllOverlays(openPrompt);
    else openPrompt();
  },
  listMenu: e => {
    const p = db.own.find(x => x.id === e.dataset.id);
    const cov = p?.tracks?.[0]?.cover;
    openSheet(`<div class="spSheetHead"><span class="spLibArt" style="width:50px;height:50px;border-radius:10px">${cov ? img(cov) : `<span class="spLibEmpty">${ic('music')}</span>`}</span><div class="meta"><b>${esc(p?.name || 'Playlist')}</b><span>${p ? `${p.tracks.length} ${p.tracks.length === 1 ? 'Song' : 'Songs'}` : 'Playlist'}</span></div></div>`
      + `<div class="sheetGrid">`
        + item('shareDetail', 'share', 'Teilen')
        + item('rename', 'library', 'Umbenennen', `data-id="${esc(e.dataset.id)}"`)
      + `</div>`
      + item('delList', 'close', 'Playlist löschen', `data-id="${esc(e.dataset.id)}"`, 'danger'));
  },
  rename: e => { const p = db.own.find(x => x.id === e.dataset.id); nameSheet('Umbenennen', p.name, n => { p.name = n; save(); toast('Playlist umbenannt'); }); },
  delList: e => openSheet('<h2>Wirklich löschen?</h2>' + item('delYes', 'check', 'Ja, löschen', `data-id="${esc(e.dataset.id)}"`, 'danger') + item('back', 'close', 'Abbrechen')),
  delYes: e => {
    db.own = db.own.filter(x => x.id !== e.dataset.id); save();
    toast('Playlist gelöscht');
    const back = () => { removeEventListener('popstate', back); goBack(); setTimeout(renderLibrary, 50); };
    addEventListener('popstate', back); goBack();    // erst Sheet, dann Detailseite schließen
  },
  removeFromList: e => { const p = db.own.find(x => x.id === detail.id); p.tracks.splice(+e.dataset.i, 1); save(); goBack(); renderDetail(); toast('Song aus Playlist entfernt'); },
  removeQueue: e => {
    const i = +e.dataset.i; goBack();
    if (i === pos) { if (queue.length === 1) return A.clearQueue(); queue.splice(i, 1); pos = Math.min(pos, queue.length - 1); loadCurrent(); }
    else { queue.splice(i, 1); if (i < pos) pos--; renderQueue(); }
    toast('Aus Warteschlange entfernt');
  },
  clearQueue: () => { const wasOwner = connectOwner; connectOwner = false; pauseLocalForRemote(); cancelSleepFade(true); clearAnimatedCover(true); try { yt?.stopVideo?.(); } catch (_) {} if (localAudioEl) { try { localAudioEl.pause(); localAudioEl.removeAttribute('src'); localAudioEl.load(); } catch (_) {} } activeEngine = 'yt'; trackLoading = false; queue = []; pos = 0; unshuffled = null; loadedId = null; playSrc = null; pendingSeek = 0; restoredDur = 0; resumeSeek = 0; markSeekHold(0); clearPlaybackStorage(); showTrack(); renderQueue(); if (tab === 'library') renderLibrary(); window.YoufyFB?.publishActivity?.(true); if (wasOwner) window.YoufyFB?.publishConnectPlayback?.(true); },
  toArtist: e => gotoArtist(items.get(e.dataset.id)),
  nowArtist: () => uiCur() && gotoArtist(uiCur()),
  follow: e => {
    const id = e.dataset.id; if (!id) return;
    const i = db.follows.findIndex(a => a.id === id);
    if (i < 0) { const obj = items.get(id); if (obj) db.follows.unshift(obj); } else db.follows.splice(i, 1);
    save();
    const isNow = i < 0;
    if (e.closest('#sheet')) {
      if (e.classList.contains('spFollowBtn')) { e.classList.toggle('on', isNow); e.textContent = isNow ? 'Gefolgt' : 'Folgen'; }
      else goBack();
    } else if (e.classList.contains('spFollowBtn')) {
      e.classList.toggle('on', isNow); e.textContent = isNow ? 'Gefolgt' : 'Folgen';
    } else {
      e.innerHTML = isNow ? ic('check') + 'Gefolgt' : ic('plus') + 'Folgen';
    }
    if (detail?.type === 'artist' && detail.data) paintDetailView();
    document.querySelectorAll(`.spFollowBtn[data-id="${CSS.escape(id)}"]`).forEach(b => { b.classList.toggle('on', isNow); b.textContent = isNow ? 'Gefolgt' : 'Folgen'; });
    if (tab === 'library') renderLibrary();
  },
  openNowArtistProfile: e => {
    const id = e.dataset.id; if (!id) return;
    closeAllOverlays(() => openDetail('artist', id));
  },
  toggleNowBio: () => {
    nowBioOpen = !nowBioOpen;
    if (curNowArtistFull) paintNowArtistCard(curNowArtistFull.a, curNowArtistFull.full, uiCur());
  },
  nowArtistsSheet: async () => {
    const t = uiCur(); if (!t) return;
    const names = splitArtists(t.artist);
    if (!names.length) return;
    const renderArtistRows = entries => `<h2>Künstler</h2>` + entries.map(({ name, artist }) => {
      if (artist) {
        reg(artist);
        const on = db.follows.some(x => x.id === artist.id);
        return `<div class="spArtistPickRow">
          <button class="spArtistPickMain" data-act="openNowArtistProfile" data-id="${esc(artist.id)}">
            ${img(hqCover(artist.cover, 256, true))}
            <div class="meta"><div class="spResVerified"><b>${esc(artist.name)}</b>${artist.isCommunity ? '' : ic('verified')}</div><span>${esc(artist.isCommunity ? 'Community-Profil' : 'Künstler')}</span></div>
          </button>
          <button class="spFollowBtn${on ? ' on' : ''}" data-act="follow" data-id="${esc(artist.id)}">${on ? 'Gefolgt' : 'Folgen'}</button>
        </div>`;
      }
      return `<div class="spArtistPickRow">
        <div class="spArtistPickMain">
          <span class="spArtistPickPh">${esc((name[0] || '?').toUpperCase())}</span>
          <div class="meta"><b>${esc(name)}</b><span>Wird geladen …</span></div>
        </div>
      </div>`;
    }).join('');

    const initial = names.map(name => ({ name, artist: nowArtistCache.get(normArtistName(name)) || null }));
    openSheet(renderArtistRows(initial));
    const resolved = await Promise.all(names.map(async (name, idx) => ({ name, artist: await resolveArtistByName(name, idx === 0 ? t.artistId : '', t.cover, idx === 0 ? t.id : '') })));
    if (!$('sheet').classList.contains('on')) return;
    const sheetEl = $('sheet');
    if (sheetEl.querySelector('h2')?.textContent === 'Künstler') {
      sheetEl.innerHTML = renderArtistRows(resolved);
      sheetEl.querySelectorAll('.spArtistPickRow').forEach((row, idx) => {
        if (!resolved[idx]?.artist) { const sub = row.querySelector('.meta span'); if (sub) sub.textContent = 'Profil nicht gefunden'; }
      });
    }
  },
  goLib: () => setTab('library'),
  openLiked: e => openDetail('liked', 'liked', false, e),
  spotMenu: e => {
    const p = items.get(e.dataset.id); if (!p) return;
    const on = db.saved.some(x => x.id === p.id);
    openSheet(`<div class="spSheetHead">${img(p.cover)}<div class="meta"><b>${esc(p.title)}</b><span>${esc(p.subtitle || 'Playlist')}</span></div></div>`
      + `<div class="sheetGrid">`
        + item('openPlFromSheet', 'library', 'Playlist öffnen', `data-id="${esc(p.id)}"`)
        + item('playPlNow', 'play', 'Abspielen', `data-id="${esc(p.id)}"`)
        + item('enqueuePlNow', 'queue', 'Zur Warteschlange hinzufügen', `data-id="${esc(p.id)}"`)
        + item('shareSpot', 'share', 'Teilen', `data-id="${esc(p.id)}"`)
      + `</div>`
      + item('savePl', on ? 'checkCircle' : 'plusCircle', on ? 'Aus Bibliothek entfernen' : 'Zur Bibliothek hinzufügen', `data-id="${esc(p.id)}"`, on ? 'saved' : ''));
  },
  shareSpot: e => { if (e.closest('#sheet')) goBack(); const p = items.get(e.dataset.id); if (p) shareLinkUrl(buildShareUrl('playlist', p.id)); },
  openPlFromSheet: e => { const id = e.dataset.id; closeAllOverlays(() => openDetail('playlist', id)); },
  playPlNow: async e => {
    if (e.closest('#sheet')) goBack();
    const id = e.dataset.id;
    try {
      const d = await api({ mode:'playlist', id });
      if (d.tracks?.length) play(d.tracks, 0, d.title || 'Playlist', { type:'playlist', id });
      else toast('Keine Songs gefunden');
    } catch (err) { toast(err.message); }
  },
  enqueuePlNow: async e => {
    if (e.closest('#sheet')) goBack();
    const id = e.dataset.id;
    try {
      const d = await api({ mode:'playlist', id });
      if (!d.tracks?.length) return;
      if (!queue.length) play(d.tracks, 0, d.title || 'Playlist', { type:'playlist', id });
      else {
        queue.push(...d.tracks); renderQueue(); toast(`${d.tracks.length} Songs zur Queue hinzugefügt`);
        if (isJamActive()) { jamSyncSuppressUntil = 0; publishJamAfterAction('queueAdd', true); }
      }
    } catch (err) { toast(err.message); }
  },
  savePl: e => {
    const id = e.dataset.id, i = db.saved.findIndex(p => p.id === id);
    if (i < 0) db.saved.unshift(items.get(id)); else db.saved.splice(i, 1);
    save();
    if (e.closest('#sheet')) goBack();
    document.querySelectorAll('#homeSpot [data-act="savePl"]').forEach(b => {
      if (b.dataset.id === id) { b.classList.toggle('saved', i < 0); b.innerHTML = ic(i < 0 ? 'checkCircle' : 'plusCircle'); }
    });
    if (detail?.type === 'playlist' && detail.data) paintDetailView();
    else if (e.classList.contains('spIconBtn')) { e.classList.toggle('saved', i < 0); e.innerHTML = ic(i < 0 ? 'checkCircle' : 'plusCircle'); }
    else e.innerHTML = i < 0 ? ic('check') + 'Gespeichert' : ic('plus') + 'Speichern';
    if (tab === 'library') renderLibrary();
  },
  artistTab: e => { if (!detail) return; detail.tab = e.dataset.tab; paintDetailView(); },
  toggleArtistMore: () => { if (!detail) return; detail.expanded = !detail.expanded; paintDetailView(); },
  toggleBio: () => { if (!detail) return; detail.bioOpen = !detail.bioOpen; paintDetailView(); },
  toggleDetailShuffle: () => { toggleShuffle(); if (detail?.data) paintDetailView(); },
  playDetailFab: e => {
    const l = lists[e.dataset.list]; if (!l?.length) return;
    play(l, db.shuffle ? (Math.random() * l.length | 0) : 0, fromName(e.dataset.list), srcOf(e.dataset.list));
  },
  enqueueAll: e => {
    if (e.closest('#sheet')) goBack();
    const l = lists[e.dataset.list]; if (!l?.length) return;
    if (!queue.length) return play(l, 0, fromName(e.dataset.list), srcOf(e.dataset.list));
    queue.push(...l); renderQueue(); toast(`${l.length} Songs zur Queue hinzugefügt`);
    if (isJamActive()) { jamSyncSuppressUntil = 0; publishJamAfterAction('queueAdd', true); }
  },
  playNextAll: e => {
    if (e.closest('#sheet')) goBack();
    const l = lists[e.dataset.list]; if (!l?.length) return;
    if (!queue.length) return play(l, 0, fromName(e.dataset.list), srcOf(e.dataset.list));
    queue.splice(pos + 1, 0, ...l); renderQueue(); toast('Kommt als Nächstes');
    if (isJamActive()) { jamSyncSuppressUntil = 0; publishJamAfterAction('queueAdd', true); }
  },
  dupPlaylist: e => {
    if (e.closest('#sheet')) goBack();
    const d = detail?.data; if (!d) return;
    const tracks = (d.tracks || d.songs || []).slice();
    const title = d.title || d.name || 'Playlist';
    db.own.unshift({ id:'own-' + Date.now().toString(36), name: title, tracks });
    save(); if (tab === 'library') renderLibrary();
    toast(`„${title}“ als eigene Playlist gespeichert`);
  },
  shareDetail: e => {
    if (e.closest('#sheet')) goBack();
    const me = detail; if (!me?.data) return;
    const url = buildShareUrl(me.type, me.id, me.data);
    if (url) shareLinkUrl(url);
  },
  detailMenu: () => {
    if (!detail?.data) return;
    const me = detail, d = me.data;
    if (me.type === 'genre') return;
    if (me.type === 'liked') {
      openSheet(`<div class="spSheetHead"><span class="spLibArt" style="width:50px;height:50px;border-radius:10px"><span class="spLibHeart">${ic('heart')}</span></span><div class="meta"><b>Lieblingssongs</b><span>Playlist · ${db.liked.length} Songs</span></div></div>`
        + `<div class="sheetGrid">`
          + item('playAll', 'play', 'Abspielen', 'data-list="detail"')
          + item('playNextAll', 'next', 'Als Nächstes spielen', 'data-list="detail"')
          + item('enqueueAll', 'queue', 'Zur Warteschlange hinzufügen', 'data-list="detail"')
          + item('shareDetail', 'share', 'Teilen')
        + `</div>`);
      return;
    }
    if (me.type === 'own') return A.listMenu({ dataset: { id: me.id } });
    if (me.type === 'artist') {
      const on = db.follows.some(a => a.id === me.id);
      openSheet(`<div class="spSheetHead">${img(d.cover)}<div class="meta"><b>${esc(d.name)}</b><span>${esc(d.subscribers ? d.subscribers + ' Abonnenten' : 'Künstler')}</span></div></div>`
        + `<div class="sheetGrid">`
          + item('playAll', 'play', 'Top-Songs abspielen', 'data-list="detail"')
          + item('enqueueAll', 'queue', 'Zur Warteschlange hinzufügen', 'data-list="detail"')
          + item('follow', on ? 'checkCircle' : 'plusCircle', on ? 'Entfolgen' : 'Folgen', `data-id="${esc(me.id)}"`, on ? 'saved' : '')
          + item('shareDetail', 'share', 'Teilen')
        + `</div>`);
    } else {
      const isShared = me.type === 'shared';
      const on = !isShared && db.saved.some(p => p.id === me.id);
      openSheet(`<div class="spSheetHead">${img(d.cover)}<div class="meta"><b>${esc(d.title)}</b><span>${esc(d.subtitle || 'Playlist')} · ${d.tracks.length} Songs</span></div></div>`
        + `<div class="sheetGrid">`
          + (isShared ? item('dupPlaylist', 'dup', 'Playlist duplizieren') : item('savePl', on ? 'checkCircle' : 'plusCircle', on ? 'Aus Bibliothek entfernen' : 'Zur Bibliothek hinzufügen', `data-id="${esc(me.id)}"`, on ? 'saved' : ''))
          + item('playNextAll', 'next', 'Als Nächstes spielen', 'data-list="detail"')
          + item('enqueueAll', 'queue', 'Zur Warteschlange hinzufügen', 'data-list="detail"')
          + item('shareDetail', 'share', 'Teilen')
        + `</div>`
        + (isShared ? '' : item('dupPlaylist', 'dup', 'Playlist duplizieren')));
    }
  },
  togglePickLiked: e => { const t = items.get(e.dataset.id); if (t) { like(t); pickList(t); } },
  togglePickPl: e => {
    const p = db.own.find(x => x.id === e.dataset.pid), t = items.get(e.dataset.id);
    if (!p || !t) return;
    const i = p.tracks.findIndex(x => x.id === t.id);
    if (i < 0) p.tracks.push(t); else p.tracks.splice(i, 1);
    save(); refresh(); pickList(t);
  },
  createMenu: () => {
    if (document.body.classList.contains('create-open')) { goBack(); return; }
    if ($('sheet').classList.contains('on')) { closeAllOverlays(openCreateNav); return; }
    openCreateNav();
  },
  openLikedFromSheet: () => closeAllOverlays(() => openDetail('liked', 'liked')),
  openQueueFromSheet: () => closeAllOverlays(() => setTab('queue')),
  openQueueFromNow: () => closeAllOverlays(() => setTab('queue')),
  nowScrollTop: () => ($('nowScroll') || $('now')).scrollTo({ top: 0, behavior: 'smooth' }),
  openLyrics: () => {
    if (!uiCur()) return;
    $('lyricsModal').classList.add('on');
    pushLayer(() => $('lyricsModal').classList.remove('on'));
    renderLyrics(uiCurTime());
  },
  toggleLyricsTranslate: () => toggleLyricsTranslate(),
  seekLyr: e => {
    const target = +e.dataset.t;
    if (isConnectRemoteActive()) {
      setRemoteOptimisticSeek(target);
      sendRemoteCmd('seek', { seekSec: target });
      return;
    }
    if (target < 1) { lastExplicitZeroSeekAt = Date.now(); pendingSeek = 0; resumeSeek = 0; markSeekHold(0); }
    else { markSeekHold(target); if (loadedId !== cur()?.id || !wantPlay || userPaused) { pendingSeek = target; resumeSeek = target; } else { pendingSeek = 0; resumeSeek = 0; } }
    if (loadedId === cur()?.id && (activeEngine === 'local' || yt?.seekTo)) { seekPlayerTo(target); if (!wantPlay || userPaused) resume(); }
    else { pendingSeek = target; if (!jamApplyingSync) jamSyncSuppressUntil = 0; loadCurrent(target); }
    savePlayback(target);
    if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    if (isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('seek', true); }
  },
  shareTrack: e => { if (e.closest('#sheet')) goBack(); const t = items.get(e.dataset.id); if (t) shareLinkUrl(buildShareUrl('song', t.id, t)); },
  shareNow: () => { const t = uiCur(); if (t) shareLinkUrl(buildShareUrl('song', t.id, t)); },
  openNow: () => { if (Date.now() < miniSwipeBlockUntil || !uiCur()) return; clearJamUnread(); const n = $('now'), sc = $('nowScroll') || n; sc.scrollTop = 0; n.style.transition = ''; n.style.transform = ''; n.style.borderRadius = ''; n.classList.remove('scrolled'); n.classList.add('on'); pushLayer(() => { $('now').classList.remove('on'); pauseAnimatedCover(); }); if (!$('nowArtistSlot')?.childElementCount && db.settings.artistCard !== false) loadNowCards(uiCur()); updateAdjacentCovers(); refreshAnimatedCoverForCurrent(); requestAnimationFrame(() => { updateMarquees(); updateNowGradientStop(); }); },
  openNowSource: async () => {
    const t = uiCur();
    if (isJamActive()) { A.openDrawer(); return; }
    if (isConnectRemoteActive() && !playSrc) { A.openConnect(); return; }
    if (!playSrc && !t) return;
    const src = playSrc;
    if (src?.type === 'shared') {
      if (src.data) {
        return closeAllOverlays(() => {
          const { me } = openDetail('shared', 'shared');
          me.data = src.data;
          paintDetailView();
        });
      }
      if (t?.albumId) return closeAllOverlays(() => openDetail('playlist', t.albumId));
      if (t) return gotoArtist(t);
      return;
    }
    if (src?.type && ['playlist', 'artist', 'own', 'liked', 'genre'].includes(src.type)) {
      if (src.type === 'own' && !db.own.some(x => x.id === src.id)) {
        toast('Playlist existiert nicht mehr');
        return;
      }
      return closeAllOverlays(() => openDetail(src.type, src.id));
    }
    if (!t) return;
    if (t.albumId) return closeAllOverlays(() => openDetail('playlist', t.albumId));
    closeAllOverlays(async () => {
      try {
        const d = await api({ mode: 'song', id: t.id });
        if (d?.albumId) return openDetail('playlist', d.albumId);
        const aid = String(d?.track?.artistId || t.artistId || '').trim();
        if (/^UC[A-Za-z0-9_-]+$/.test(aid)) { t.artistId = aid; return openDetail('artist', aid); }
      } catch (_) {}
      if (t.artistId && /^UC[A-Za-z0-9_-]+$/.test(t.artistId)) return openDetail('artist', t.artistId);
      const name = (t.artist || '').split(',')[0].trim();
      if (!name) return;
      try {
        const d = await api({ mode: 'search', q: name });
        const a = pickMatchingArtist(d.artists, name);
        if (a) { reg(a); openDetail('artist', a.id); } else toast('Quelle nicht gefunden');
      } catch (e) { toast(e.message); }
    });
  },
  openDrawer: () => {
    renderDrawerFriends();
    renderDrawerJams();
    renderDrawerQueue();
    if (!document.body.classList.contains('drawer-open')) {
      document.body.classList.add('drawer-open');
      pushLayer(closeDrawer);
    }
    window.YoufyFB?.refreshFriends?.();
  },
  openFriend: e => openFriendSheet(e.dataset.fid),
  inviteFriend: async () => {
    if (!window.YoufyFB?.getAccount?.()) { toast('Bitte melde dich zuerst mit einem Konto an'); return; }
    await window.YoufyFB?.createFriendInvite?.();
  },
  requestJamFriend: async e => {
    const fid = e.dataset.fid;
    const f = friendsList.find(x => x.accountId === fid);
    if ($('sheet').classList.contains('on')) goBack();
    if (f) await window.YoufyFB?.requestFriendJam?.(f);
  },
  startJamLink: async () => {
    if ($('sheet').classList.contains('on')) goBack();
    await window.YoufyFB?.createJamLink?.();
  },
  startWaitingJam: async e => {
    const jid = e.dataset.jid;
    if (jid) await window.YoufyFB?.startWaitingJam?.(jid);
  },
  shareJam: async e => {
    const jid = e.dataset.jid;
    if (jid) await window.YoufyFB?.shareJamLink?.(jid);
  },
  shareActiveJam: async () => {
    if (activeJamData?.jamId) await window.YoufyFB?.shareJamLink?.(activeJamData.jamId);
  },
  leaveOrEndJam: async e => {
    const jid = e.dataset.jid || activeJamData?.jamId;
    if (jid) await window.YoufyFB?.cancelOrLeaveJam?.(jid);
  },
  openJamLinkFromSheet: async e => {
    const jid = e.dataset.jid;
    if (jid) await window.YoufyFB?.openJamInviteLink?.(jid);
  },
  playFriendTrack: e => {
    const f = friendsList.find(x => x.accountId === e.dataset.fid);
    const t = f?.activity?.track;
    if (!t) return;
    reg(t);
    closeAllOverlays(() => play([t], 0, f.displayName || f.username || 'Freunde'));
  },
  openSelfNow: () => closeAllOverlays(() => A.openNow()),
  resumeSelfTrack: () => { if ($('sheet').classList.contains('on')) goBack(); resume(); },
  togglePrivateSelf: () => {
    db.settings.privateSession = !db.settings.privateSession;
    save();
    renderDrawerFriends();
    if ($('v-settings').classList.contains('on')) renderSettings();
    window.YoufyFB?.publishActivity?.(true);
    openFriendSheet(SELF_FRIEND_ID, true);
  },
  inviteFriendFromSheet: async () => {
    if ($('sheet').classList.contains('on')) goBack();
    await A.inviteFriend();
  },
  likeFriendTrack: e => {
    const fid = e.dataset.fid;
    const f = fid === SELF_FRIEND_ID ? getSelfFriendEntry() : friendsList.find(x => x.accountId === fid);
    const t = f?.activity?.track;
    if (!t) return;
    reg(t);
    like(t);
    openFriendSheet(fid, true);
  },
  pickFriendTrack: e => {
    const fid = e.dataset.fid;
    const f = fid === SELF_FRIEND_ID ? getSelfFriendEntry() : friendsList.find(x => x.accountId === fid);
    const t = f?.activity?.track;
    if (!t) return;
    reg(t);
    pickList(t);
  },
  removeFriendConfirm: e => {
    const fid = e.dataset.fid;
    const f = friendsList.find(x => x.accountId === fid);
    const name = f?.displayName || f?.username || 'Freund';
    openSheet(`<h2>${esc(name)} entfernen?</h2>` + item('removeFriendYes', 'check', 'Ja, entfernen', `data-fid="${esc(fid)}"`, 'danger') + item('back', 'close', 'Abbrechen'));
  },
  removeFriendYes: async e => {
    const fid = e.dataset.fid;
    if ($('sheet').classList.contains('on')) goBack();
    if (fid) await window.YoufyFB?.removeFriend?.(fid);
  },
  playDrawerQueue: e => {
    const i = +e.dataset.i;
    if (isConnectRemoteActive()) {
      const q = uiQueue();
      if (!q.length || !q[i]) return;
      const p = uiPos();
      remoteSlideDir = i !== p ? (i > p ? 1 : -1) : 0;
      remoteOptimisticPlaying = true;
      remoteOptimisticUntil = Date.now() + 2600;
      remoteOptimisticPos = 0;
      remoteOptimisticPosUntil = Date.now() + 2000;
      connectState = { ...connectState, playing: true, track: q[i], pos: i, positionSec: 0, syncedAt: Date.now() };
      showTrack();
      renderDrawerQueue();
      sendRemoteCmd('playList', { queue: q, pos: i, track: q[i] });
      return;
    }
    pendingSeek = 0; restoredDur = 0; resumeSeek = 0; markSeekHold(0);
    if (i !== pos) pendingCoverSlideDir = i > pos ? 1 : -1;
    if (!jamApplyingSync) jamSyncSuppressUntil = 0;
    pos = i; loadCurrent(0); renderDrawerQueue();
  },
  openSettings: () => closeAllOverlays(() => openSettingsScreen()),
  toggleSetSearch: () => { setSearchOpen = !setSearchOpen; if (!setSearchOpen) setQuery = ''; renderSettings(); if (setSearchOpen) setTimeout(() => $('setSearchIn')?.focus(), 40); },
  quickSetting: e => {
    const k = e.dataset.key;
    db.settings[k] = !db.settings[k]; save();
    if (k === 'autoplay' && db.settings.autoplay) fillQueue();
    if (k === 'dataSaver' && cur()) showTrack();
    if (k === 'privateSession') { renderDrawerFriends(); window.YoufyFB?.publishActivity?.(true); }
    renderSettings();
  },
  openSetGroup: e => openSettingsGroup(e.dataset.group),
  toggleSetting: e => {
    const k = e.dataset.key;
    db.settings[k] = !db.settings[k]; save(); applyRuntimeSettings();
    if (k === 'keepAlive') keep(wantPlay && !userPaused);
    if (k === 'lyricsCard' || k === 'artistCard') { if (cur()) loadNowCards(cur()); }
    if (k === 'autoplay' && db.settings.autoplay) fillQueue();
    if (k === 'privateSession') { renderDrawerFriends(); window.YoufyFB?.publishActivity?.(true); }
    openSettingsGroup(e.dataset.group, true);
    renderSettings();
  },
  cycleQuality: e => {
    const order = ['high', 'medium', 'low'];
    db.settings.coverQuality = order[(order.indexOf(db.settings.coverQuality) + 1) % order.length];
    save(); if (cur()) showTrack();
    openSettingsGroup(e.dataset.group, true); renderSettings();
  },
  cycleRepeat: e => {
    db.repeat = { off:'all', all:'one', one:'off' }[db.repeat] || 'off';
    save(); modes();
    openSettingsGroup(e.dataset.group, true); renderSettings();
  },
  toggleShuffleSet: e => { toggleShuffle(); openSettingsGroup(e.dataset.group, true); renderSettings(); },
  cycleLibViewSet: e => { A.toggleLibView(); openSettingsGroup(e.dataset.group, true); renderSettings(); },
  cycleLibSortSet: e => { A.toggleLibSort(); openSettingsGroup(e.dataset.group, true); renderSettings(); },
  clearCacheSet: () => {
    mem.clear(); lyrCache.clear(); lyrTransCache.clear(); animCoverCache.clear(); trackAlbumCache.clear();
    window.YoufyCache?.clear?.().then(() => { if ($('mobCacheCard')) paintMobCacheCard(); });
    toast('Zwischenspeicher geleert');
  },
  setCacheLimit: e => {
    const mb = Number(e.dataset.mb);
    if (!mb) return;
    window.YoufyCache?.setLimitMb?.(mb).then(() => {
      paintMobCacheCard();
      toast(`Speicherlimit: ${window.YoufyCache?.formatLimitMb?.(mb) || mb + ' MB'}`);
    });
  },
  clearRecentSet: () => { db.recent = []; save(); paintHomeRecent(true); toast('Hörverlauf geleert'); },
  clearHistSet: () => { db.history = []; save(); toast('Suchverlauf geleert'); },
  exportLibSet: () => {
    const dump = JSON.stringify({ liked: db.liked, saved: db.saved, own: db.own, follows: db.follows }, null, 2);
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(dump).then(() => toast('Mediathek als JSON kopiert')).catch(() => toast('Export nicht möglich'));
    else toast('Export nicht unterstützt');
  },
  resetAllConfirm: () => openSheet('<h2>Alle Daten zurücksetzen?</h2>' + item('resetAllYes', 'check', 'Ja, alles zurücksetzen', '', 'danger') + item('back', 'close', 'Abbrechen')),
  resetAllYes: () => { try { localStorage.removeItem(KEY); localStorage.removeItem(PLAY_KEY); localStorage.removeItem(LISTEN_CACHE_KEY); localStorage.removeItem(LISTEN_PENDING_KEY); localStorage.removeItem('youfy.libView'); localStorage.removeItem('youfy.libSort'); localStorage.removeItem('youfy.account'); localStorage.removeItem('youfy.accountBannerDismissed'); localStorage.removeItem('youfy.friendsPromoSeen'); localStorage.removeItem('youfy.connectPromoSeen'); localStorage.removeItem('youfy.dirtySync'); localStorage.removeItem('youfy.cacheLimitMb'); sessionStorage.removeItem('youfy.pendingFriendInvite'); sessionStorage.removeItem('youfy.pendingJamInvite'); sessionStorage.removeItem('youfy.activeJamId'); } catch (_) {} location.reload(); },
  logoutConfirm: () => openSheet('<h2>Abmelden?</h2>' + item('logoutYes', 'check', 'Auf diesem Gerät abmelden', '', 'danger') + item('back', 'close', 'Abbrechen')),
  logoutYes: async () => {
    if ($('sheet').classList.contains('on')) goBack();
    await window.YoufyFB?.logout?.();
  },
  toggle, prev, next: () => next(false), shuffle: () => { toggleShuffle(); updateAdjacentCovers(); },
  repeat: () => {
    if (isConnectRemoteActive()) {
      const nextRep = { off:'all', all:'one', one:'off' }[uiRepeat()] || 'off';
      connectState.repeat = nextRep;
      modes(); updateAdjacentCovers();
      sendRemoteCmd('repeat', { repeat: nextRep });
      return;
    }
    db.repeat = { off:'all', all:'one', one:'off' }[db.repeat] || 'off'; save(); modes(); updateAdjacentCovers();
    if (connectOwner) window.YoufyFB?.publishConnectPlayback?.(true);
    if (isJamActive() && !jamApplyingSync) { jamSyncSuppressUntil = 0; publishJamAfterAction('repeat', true); }
  }
};

function closeDrawer() { document.body.classList.remove('drawer-open'); }
let setSearchOpen = false, setQuery = '';
const SET_GROUPS = [
  { id:'account',  icon:'verified', title:'Konto & Geräte', sub:'Name • Benutzername • Cloud-Sync • Abmelden' },
  { id:'playback', icon:'speaker', title:'Wiedergabe', sub:'Autoplay • Zufall • Wiederholen • Hintergrund-Audio' },
  { id:'display',  icon:'music',   title:'Inhalte und Darstellung', sub:'Cover-Auflösung • Songtexte • Künstlerinfos • Animationen' },
  { id:'privacy',  icon:'lock',    title:'Datenschutz und Verlauf', sub:'Private Session • Hörverlauf • Suchverlauf' },
  { id:'quality',  icon:'sliders', title:'Medienqualität & Daten', sub:'Data Saver • Bildqualität • Cache & Speicherlimit' },
  { id:'library',  icon:'library', title:'Bibliothek & Backup', sub:'Ansicht • Sortierung • Mediathek exportieren' },
  { id:'about',    icon:'info',    title:'Über Youfy & Speicher', sub:'App-Infos • Speicherlimit • Zurücksetzen' }
];
const qualLabel = q => ({ high:'Hoch (HD)', medium:'Mittel', low:'Datensparsam' }[q] || 'Hoch (HD)');
const repLabel = r => ({ off:'Aus', all:'Alle', one:'Einen Titel' }[r] || 'Aus');
function openSettingsScreen() {
  const el = $('v-settings');
  if (!el.classList.contains('on')) pushLayer(closeSettingsScreen);
  setSearchOpen = false; setQuery = '';
  swapScreen(() => { el.classList.add('on'); el.scrollTop = 0; renderSettings(); });
}
function closeSettingsScreen() { swapScreen(() => $('v-settings').classList.remove('on')); }
function renderSettings() {
  const box = $('settingsBody'); if (!box) return;
  const s = db.settings;
  const q = setQuery.trim().toLowerCase();
  const rows = SET_GROUPS.filter(g => !q || g.title.toLowerCase().includes(q) || g.sub.toLowerCase().includes(q));
  const sw = (cls, on, key, icon, title, val) => `<button class="spSetCard${on ? ' on' : ''}" data-act="quickSetting" data-key="${key}">${ic(icon)}<b>${esc(title)}</b><span>${esc(val)}</span></button>`;
  box.innerHTML = `<div class="spSetTop">
      <button class="spSetTopBtn" data-act="back" aria-label="Zurück">${ic('back')}</button>
      ${setSearchOpen
        ? `<input class="spSetSearchIn" id="setSearchIn" type="search" value="${esc(setQuery)}" placeholder="Einstellungen durchsuchen …" aria-label="Einstellungen durchsuchen">`
        : `<span class="spSetTopTitle">Einstellungen</span>`}
      <button class="spSetTopBtn" data-act="toggleSetSearch" aria-label="Suchen">${ic(setSearchOpen ? 'close' : 'search')}</button>
    </div>
    ${!q ? `<div class="spSetCards">
      ${sw('', s.dataSaver, 'dataSaver', 'signal', 'Data Saver', s.dataSaver ? 'Ein' : 'Aus')}
      ${sw('', s.autoplay, 'autoplay', 'repeat', 'Autoplay', s.autoplay ? 'Ein' : 'Aus')}
      ${sw('', s.privateSession, 'privateSession', 'eyeOff', 'Private Session', s.privateSession ? 'Ein' : 'Aus')}
    </div>` : ''}
    <div class="spSetList">${rows.map(g => `<button class="spSetRow" data-act="openSetGroup" data-group="${g.id}">
      ${ic(g.icon)}
      <div class="meta"><b>${esc(g.title)}</b><span>${esc(g.sub)}</span></div>
    </button>`).join('') || '<p class="hint" style="padding:18px 0">Keine passenden Einstellungen gefunden.</p>'}</div>`;
  const inp = $('setSearchIn');
  if (inp) {
    inp.oninput = () => { setQuery = inp.value; renderSettings(); const curIn = $('setSearchIn'); if (curIn) { curIn.focus(); curIn.setSelectionRange(curIn.value.length, curIn.value.length); } };
  }
}
function renderMobileCacheCard() {
  const yc = window.YoufyCache;
  const limitMb = yc?.getLimitMb?.() ?? 1024;
  const limitTxt = yc?.formatLimitMb?.(limitMb) ?? '1 GB';
  return `<div class="spCacheCard" id="mobCacheCard">
    <div class="spCacheHead">
      <div class="meta"><b>Song-Cache &amp; Speicherlimit</b><span id="mobCacheStats">Wird berechnet …</span></div>
      <span class="spCacheLimitBadge" id="mobCacheLimitVal">${esc(limitTxt)}</span>
    </div>
    <div class="spCacheMeter" aria-hidden="true"><div class="spCacheFill" id="mobCacheMeterFill"></div></div>
    <div class="spCacheSliderRow">
      <span class="spCacheEdge">50 MB</span>
      <input type="range" class="spCacheRange" id="mobCacheLimitRange" min="50" max="1024" step="1" value="${limitMb}" aria-label="Speicherlimit in Megabyte">
      <span class="spCacheEdge">1 GB</span>
    </div>
    <div class="spCacheFoot">
      <div class="spCachePresets" id="mobCachePresets">
        <button type="button" class="spCacheChip" data-act="setCacheLimit" data-mb="100">100 MB</button>
        <button type="button" class="spCacheChip" data-act="setCacheLimit" data-mb="250">250 MB</button>
        <button type="button" class="spCacheChip" data-act="setCacheLimit" data-mb="500">500 MB</button>
        <button type="button" class="spCacheChip" data-act="setCacheLimit" data-mb="1024">1 GB</button>
      </div>
      <button type="button" class="spCacheClearBtn" data-act="clearCacheSet">Cache leeren</button>
    </div>
  </div>`;
}
function paintMobCacheCard(previewMb = null) {
  const yc = window.YoufyCache;
  const activeMb = previewMb !== null ? (yc?.clampLimitMb?.(previewMb) ?? previewMb) : (yc?.getLimitMb?.() ?? 1024);
  const minMb = yc?.MIN_LIMIT_MB ?? 50;
  const maxMb = yc?.MAX_LIMIT_MB ?? 1024;
  const pctRange = Math.max(0, Math.min(100, ((activeMb - minMb) / (maxMb - minMb)) * 100));
  const valEl = $('mobCacheLimitVal');
  if (valEl) valEl.textContent = yc?.formatLimitMb ? yc.formatLimitMb(activeMb) : (activeMb >= 1024 ? '1 GB' : `${activeMb} MB`);
  const rng = $('mobCacheLimitRange');
  if (rng) {
    if (previewMb === null) rng.value = String(activeMb);
    rng.style.setProperty('--v', pctRange.toFixed(1) + '%');
  }
  document.querySelectorAll('#mobCachePresets .spCacheChip').forEach(btn => {
    btn.classList.toggle('on', Number(btn.dataset.mb) === activeMb);
  });
  yc?.stats?.().then(st => {
    if (!st) return;
    const usage = previewMb !== null && yc.calcUsage
      ? yc.calcUsage(st.totalBytes, activeMb * 1024 * 1024)
      : st;
    const lbl = $('mobCacheStats');
    if (lbl) {
      const unit = st.count === 1 ? 'Song' : 'Songs';
      lbl.textContent = `${usage.usedText} von ${usage.limitText} belegt (${usage.percent} %) · ${st.count} ${unit}`;
    }
    const fill = $('mobCacheMeterFill');
    if (fill) {
      fill.style.width = `${usage.barPercent.toFixed(1)}%`;
      fill.classList.toggle('warn', usage.barPercent >= 90);
    }
  });
}
function wireMobileCacheCard() {
  const rng = $('mobCacheLimitRange');
  if (rng) {
    rng.oninput = () => paintMobCacheCard(Number(rng.value));
    rng.onchange = () => {
      const mb = Number(rng.value);
      window.YoufyCache?.setLimitMb?.(mb).then(() => {
        paintMobCacheCard();
        toast(`Speicherlimit: ${window.YoufyCache?.formatLimitMb?.(mb) || mb + ' MB'}`);
      });
    };
  }
  paintMobCacheCard();
}
function openSettingsGroup(gid, refreshOnly = false) {
  const s = db.settings;
  const swRow = (key, title, desc, on) => `<button class="spSetOpt" data-act="toggleSetting" data-key="${key}" data-group="${gid}">
    <div class="meta"><b>${esc(title)}</b><span>${esc(desc)}</span></div><span class="spSwitch${on ? ' on' : ''}"></span></button>`;
  const valRow = (act, title, desc, val) => `<button class="spSetOpt" data-act="${act}" data-group="${gid}">
    <div class="meta"><b>${esc(title)}</b><span>${esc(desc)}</span></div><span class="spSetVal">${esc(val)}</span></button>`;
  let html = '';
  let hasCacheCard = false;
  if (gid === 'account') {
    const acc = window.YoufyFB?.getAccount?.() || {};
    html = '<h2>Konto & Geräte</h2>'
      + `<div class="spSetOpt"><div class="meta"><b>${esc(acc.displayName || 'Youfy Konto')}</b><span>@${esc(acc.username || '')} · Mit Firestore synchronisiert</span></div><span class="spSetVal">Aktiv</span></div>`
      + renderListeningStatsCard()
      + `<div class="spSetOpt"><div class="meta"><b>Gespeicherte Inhalte</b><span>${db.own.length} Playlists · ${db.liked.length} Lieblingssongs · ${db.follows.length} Künstler</span></div><span class="spSetVal">Sync</span></div>`
      + item('logoutConfirm', 'close', 'Auf diesem Gerät abmelden', '', 'danger');
  } else if (gid === 'playback') {
    html = '<h2>Wiedergabe</h2>'
      + swRow('autoplay', 'Autoplay', 'Ähnliche Songs automatisch laden, wenn die Queue endet', s.autoplay)
      + swRow('keepAlive', 'Hintergrund-Audio stabilisieren', 'Hält den Audio-Kontext beim Verlassen der App aktiv', s.keepAlive !== false)
      + valRow('toggleShuffleSet', 'Zufallswiedergabe', 'Titel in gemischter Reihenfolge abspielen', db.shuffle ? 'Ein' : 'Aus')
      + valRow('cycleRepeat', 'Wiederholen', 'Wiederholungsmodus umschalten', repLabel(db.repeat));
  } else if (gid === 'display') {
    html = '<h2>Inhalte und Darstellung</h2>'
      + valRow('cycleQuality', 'Cover-Auflösung', 'Schärfe der Album- & Player-Cover anpassen', qualLabel(s.coverQuality))
      + swRow('lyricsCard', 'Songtexte im Player', 'LRCLIB-Songtextkarte im Vollbild-Player anzeigen', s.lyricsCard !== false)
      + swRow('artistCard', 'Infos zum Künstler', 'Künstlerkarte unter den Songtexten anzeigen', s.artistCard !== false)
      + swRow('reduceMotion', 'Animationen reduzieren', 'Bewegungen und Übergänge auf ein Minimum setzen', s.reduceMotion);
  } else if (gid === 'privacy') {
    html = '<h2>Datenschutz und Verlauf</h2>'
      + swRow('privateSession', 'Private Session', 'Neue Songs und Suchen werden nicht im Verlauf gespeichert', s.privateSession)
      + item('clearRecentSet', 'clock', `Hörverlauf leeren (${db.recent.length})`)
      + item('clearHistSet', 'search', `Suchverlauf leeren (${db.history.length})`);
  } else if (gid === 'quality') {
    html = '<h2>Medienqualität & Daten</h2>'
      + swRow('dataSaver', 'Data Saver-Modus', 'Lädt kompaktere Cover, um Datenvolumen zu sparen', s.dataSaver)
      + valRow('cycleQuality', 'Bildqualität', 'Maximale Cover-Größe für Player & Details', qualLabel(s.coverQuality))
      + renderMobileCacheCard();
    hasCacheCard = true;
  } else if (gid === 'library') {
    html = '<h2>Bibliothek & Backup</h2>'
      + valRow('cycleLibViewSet', 'Standard-Ansicht', 'Darstellung deiner Bibliothek wechseln', libView === 'grid' ? 'Raster' : 'Liste')
      + valRow('cycleLibSortSet', 'Sortierung', 'Reihenfolge deiner gespeicherten Inhalte', libSort === 'alpha' ? 'Alphabetisch' : 'Zuletzt')
      + item('exportLibSet', 'share', 'Mediathek als JSON kopieren');
  } else {
    html = '<h2>Über Youfy & Speicher</h2>'
      + `<div class="spSetOpt"><div class="meta"><b>Youfy Web Player</b><span>Design #121212 · LRCLIB Songtexte · Gespeicherte Titel: ${db.liked.length}</span></div><span class="spSetVal">v1</span></div>`
      + renderMobileCacheCard()
      + item('resetAllConfirm', 'close', 'Alle lokalen Daten zurücksetzen', '', 'danger');
    hasCacheCard = true;
  }
  if (refreshOnly && $('sheet').classList.contains('on')) $('sheet').innerHTML = '<div class="grab"></div>' + html;
  else openSheet(html);
  if (hasCacheCard) wireMobileCacheCard();
}

/* Zum Künstler- oder Community-Profil: erst offene Ebenen (Menü/Player) schließen */
async function gotoArtist(t) {
  if (!t) return;
  if (t.artistId && /^UC[A-Za-z0-9_-]+$/.test(t.artistId)) {
    closeAllOverlays(() => openDetail('artist', t.artistId));
    return;
  }
  const name = (t.artist || '').split(',')[0].trim();
  closeAllOverlays(async () => {
    try {
      const d = await api({ mode:'search', q:name });
      const a = pickMatchingArtist(d.artists, name);
      if (a) { reg(a); openDetail('artist', a.id); return; }
      if (t.id) {
        const s = await api({ mode:'song', id:t.id });
        const aid = String(s?.track?.artistId || '').trim();
        if (/^UC[A-Za-z0-9_-]+$/.test(aid)) { t.artistId = aid; openDetail('artist', aid); return; }
      }
      toast('Profil nicht gefunden');
    } catch (e) { toast(e.message); }
  });
}
function closeAllOverlays(done) {
  const open = $('createModal').classList.contains('on') || $('sheet').classList.contains('on') || $('lyricsModal').classList.contains('on') || $('now').classList.contains('on') || document.body.classList.contains('drawer-open') || document.body.classList.contains('create-open');
  if (!open || !layers.length) return done();
  addEventListener('popstate', () => closeAllOverlays(done), { once: true });
  history.back();
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-q-drag]') || Date.now() < queueDragClickBlockUntil) return;
  const el = e.target.closest('[data-act]');
  if (el) {
    disarmMediaOfflineSound();
    A[el.dataset.act]?.(el, e);
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') goBack();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) { e.preventDefault(); e.target.click(); }
});

/* Listen-Overscroll mit zunehmend träger Gummiband-Dämpfung (zieht nur den Listeninhalt, nicht Header/Seite) */
function rubberBandDamped(d, maxPull = 140) {
  const abs = Math.abs(d);
  if (!abs) return 0;
  const c = 0.52;
  return Math.sign(d) * (abs * c * maxPull) / (maxPull + abs * c);
}
function getRubberTargets(el) {
  const id = el.id;
  if (id === 'v-home') return [$('homeBody')].filter(Boolean);
  if (id === 'v-search') return [$('searchBody')].filter(Boolean);
  if (id === 'v-library') return [$('libBody')].filter(Boolean);
  if (id === 'v-queue') return [$('queueBody')].filter(Boolean);
  if (id === 'detail') return [$('detailBody')].filter(Boolean);
  if (id === 'v-settings') {
    const kids = [...($('settingsBody')?.children || [])].filter(c => !c.classList.contains('spSetTop'));
    return kids.length ? kids : [$('settingsBody')].filter(Boolean);
  }
  if (id === 'drawerQueue') {
    const kids = [...el.children];
    return kids.length ? kids : [el];
  }
  if (id === 'sheet') {
    const kids = [...el.children].filter(c => !c.classList.contains('grab'));
    return kids.length ? kids : [el];
  }
  if (el.classList.contains('lyrFullScroll')) {
    const kids = [...el.children];
    return kids.length ? kids : [el];
  }
  return [el];
}
function attachListRubberScroll(el) {
  if (!el) return;
  let sx = 0, sy = 0, ly = 0, lock = null, pullRaw = 0, pulling = false, resetTimer = 0;
  let activeTargets = [];
  const applyPull = (y, animate = false) => {
    for (const t of activeTargets) {
      if (!t || !t.style) continue;
      if (animate) {
        t.style.transition = 'transform .36s cubic-bezier(.22,1,.36,1)';
        t.style.transform = 'translate3d(0,0,0)';
      } else {
        t.style.transition = 'none';
        t.style.transform = y ? `translate3d(0,${y.toFixed(2)}px,0)` : '';
      }
    }
  };
  const releasePull = () => {
    if (!pulling && pullRaw === 0) return;
    pullRaw = 0;
    pulling = false;
    applyPull(0, true);
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      for (const t of activeTargets) {
        if (!t || !t.style) continue;
        t.style.transition = '';
        t.style.transform = '';
      }
      activeTargets = [];
    }, 380);
  };
  el.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('input, textarea, [data-q-drag]') || document.body.classList.contains('q-dragging')) return;
    clearTimeout(resetTimer);
    sx = e.touches[0].clientX;
    sy = ly = e.touches[0].clientY;
    lock = null;
    pullRaw = 0;
    pulling = false;
    activeTargets = getRubberTargets(el);
    applyPull(0, false);
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (e.touches.length !== 1 || e.target.closest('input, textarea, .scroller, .drawerFriends, [data-q-drag]') || document.body.classList.contains('q-dragging')) return;
    const cx = e.touches[0].clientX, cy = e.touches[0].clientY, dy = cy - ly;
    ly = cy;
    if (!lock && (Math.abs(cx - sx) > 5 || Math.abs(cy - sy) > 5)) {
      lock = Math.abs(cy - sy) >= Math.abs(cx - sx) ? 'y' : 'x';
    }
    if (lock !== 'y') return;
    const noScroll = el.scrollHeight <= el.clientHeight + 1;
    const atTop = el.scrollTop <= 0;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
    if (pulling) {
      e.preventDefault();
      const nextRaw = pullRaw + dy;
      if ((pullRaw > 0 && nextRaw <= 0) || (pullRaw < 0 && nextRaw >= 0)) {
        pullRaw = 0;
        pulling = false;
        applyPull(0, false);
        return;
      }
      pullRaw = nextRaw;
      applyPull(rubberBandDamped(pullRaw, 136), false);
      return;
    }
    if ((atTop && dy > 0) || (atBottom && dy < 0) || (noScroll && Math.abs(dy) > 0)) {
      e.preventDefault();
      if (!activeTargets.length) activeTargets = getRubberTargets(el);
      pulling = true;
      pullRaw += dy;
      applyPull(rubberBandDamped(pullRaw, 136), false);
    }
  }, { passive: false });
  el.addEventListener('touchend', releasePull, { passive: true });
  el.addEventListener('touchcancel', releasePull, { passive: true });
}
document.querySelectorAll('.view, .lyrFullScroll, #sheet, #drawerQueue').forEach(attachListRubberScroll);

/* Seitenleiste nach links wegwischen */
(function initDrawerSwipe() {
  const dr = $('drawer'), edge = $('drawerEdge');
  let sx = 0, sy = 0, dx = 0, active = false, lock = null;
  const onStart = e => {
    if (e.touches.length !== 1 || !document.body.classList.contains('drawer-open') || e.target.closest('.drawerFriends')) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; active = false; lock = null;
  };
  const onMove = e => {
    if (e.touches.length !== 1 || !document.body.classList.contains('drawer-open')) return;
    const mx = e.touches[0].clientX - sx, my = e.touches[0].clientY - sy;
    if (!lock && (Math.abs(mx) > 7 || Math.abs(my) > 7)) lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
    if (lock === 'x' && mx < -6) { active = true; dx = mx; }
  };
  const onEnd = () => { if (active && dx < -55) goBack(); active = false; lock = null; };
  for (const el of [dr, edge]) {
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: true });
    el.addEventListener('touchend', onEnd, { passive: true });
  }
})();

/* Now Playing am oberen Rand direkt unter dem Finger nach unten ziehen & schließen */
(function initNowDrag() {
  const nowEl = $('now'), scrollEl = $('nowScroll') || nowEl;
  let sx = 0, sy = 0, cy = 0, ly = 0, lt = 0, vy = 0, bias = 0, armed = false, active = false, lock = null, resetT = 0;
  nowEl.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || !nowEl.classList.contains('on') || e.target.closest('input[type=range], #jamChat')) { armed = false; return; }
    clearTimeout(resetT);
    sx = e.touches[0].clientX; sy = cy = ly = e.touches[0].clientY;
    lt = Date.now(); vy = 0; bias = 0; active = false; lock = null;
    armed = scrollEl.scrollTop <= 1;
  }, { passive: true });
  nowEl.addEventListener('touchmove', e => {
    if (e.touches.length !== 1 || e.target.closest('input[type=range], #jamChat')) return;
    const x = e.touches[0].clientX, y = e.touches[0].clientY;
    const nowT = Date.now(), dt = Math.max(1, nowT - lt);
    const stepY = y - ly;
    vy = stepY / dt; ly = y; cy = y; lt = nowT;
    const totalX = x - sx, totalY = y - sy;
    if (!lock && (Math.abs(totalX) > 6 || Math.abs(totalY) > 6)) lock = Math.abs(totalY) >= Math.abs(totalX) ? 'y' : 'x';
    if (lock !== 'y') return;
    if (!active && armed && totalY > 7 && scrollEl.scrollTop <= 1) { active = true; bias = totalY; }
    if (active) {
      e.preventDefault();
      const off = Math.max(0, totalY - bias);
      const rad = Math.min(26, 20 + off * 0.04).toFixed(1);
      nowEl.style.transition = 'none';
      nowEl.style.borderRadius = `${rad}px ${rad}px 0 0`;
      nowEl.style.transform = `translate3d(0,${off}px,0)`;
      return;
    }
    const noScroll = scrollEl.scrollHeight <= scrollEl.clientHeight + 1;
    const atTop = scrollEl.scrollTop <= 0;
    const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 1;
    if (noScroll || (atTop && stepY > 0) || (atBottom && stepY < 0)) e.preventDefault();
  }, { passive: false });
  const finish = e => {
    if (!active) { armed = false; lock = null; return; }
    const off = Math.max(0, cy - sy - bias);
    const shouldClose = e.type !== 'touchcancel' && (off > Math.min(135, innerHeight * 0.22) || (off > 42 && vy > 0.42));
    active = false; armed = false; lock = null;
    if (shouldClose) {
      nowEl.style.transition = '';
      nowEl.classList.remove('on');
      pauseAnimatedCover();
      nowEl.style.transform = '';
      goBack();
      resetT = setTimeout(() => { if (!active && !nowEl.classList.contains('on')) nowEl.style.borderRadius = ''; }, 420);
    } else {
      nowEl.style.transition = 'transform .28s cubic-bezier(.22,1,.36,1),border-radius .24s cubic-bezier(.22,1,.36,1)';
      nowEl.style.transform = 'translate3d(0,0,0)';
      nowEl.style.borderRadius = '';
      resetT = setTimeout(() => { if (!active) { nowEl.style.transition = ''; nowEl.style.transform = ''; nowEl.style.borderRadius = ''; } }, 300);
    }
  };
  nowEl.addEventListener('touchend', finish, { passive: true });
  nowEl.addEventListener('touchcancel', finish, { passive: true });
})();

/* Cover-Swipe im Vollbild-Player mit Vorschau des nächsten/vorherigen Covers */
(function initCoverSwipe() {
  const box = $('coverBox'), track = $('coverTrack');
  if (!box || !track) return;
  let sx = 0, sy = 0, dx = 0, lx = 0, lt = 0, vx = 0, lock = null, active = false, animating = false;
  let hasPrev = false, hasNext = false, boxW = 320;

  const setOffset = (px, anim = false) => {
    track.style.transition = anim ? 'transform .24s cubic-bezier(.22,1,.36,1)' : 'none';
    track.style.transform = `translate3d(calc(-33.3333% + ${px}px),0,0)`;
  };
  const setPct = (pct, anim = true) => {
    track.style.transition = anim ? 'transform .22s cubic-bezier(.22,1,.36,1)' : 'none';
    track.style.transform = `translate3d(${pct}%,0,0)`;
  };
  const onStart = (cx, cy) => {
    if (animating || !uiQueue().length) return;
    if (coverSlideActive) finishCoverSlideNow(true);
    sx = lx = cx; sy = cy; dx = 0; vx = 0; lt = Date.now();
    lock = null; active = true;
    boxW = box.clientWidth || window.innerWidth || 320;
    hasPrev = Boolean(getPrevSlideTrack());
    hasNext = Boolean(getNextSlideTrack());
    updateAdjacentCovers();
  };
  const onMove = (cx, cy, prevent) => {
    if (!active) return;
    const mx = cx - sx, my = cy - sy;
    if (!lock && (Math.abs(mx) > 7 || Math.abs(my) > 7)) lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
    if (lock !== 'x') return;
    prevent?.();
    const nowT = Date.now(), dt = Math.max(1, nowT - lt);
    vx = (cx - lx) / dt; lx = cx; lt = nowT;
    dx = mx;
    if ((dx < 0 && !hasNext) || (dx > 0 && !hasPrev)) dx *= 0.22;
    setOffset(dx, false);
  };
  const onEnd = (cancelled = false) => {
    if (!active) return;
    active = false;
    if (lock !== 'x') { lock = null; return; }
    lock = null;
    const threshold = Math.min(110, boxW * 0.24);
    const goNext = !cancelled && hasNext && (dx < -threshold || (dx < -28 && vx < -0.35));
    const goPrev = !cancelled && hasPrev && (dx > threshold || (dx > 28 && vx > 0.35));
    if (goNext || goPrev) {
      animating = true;
      setPct(goNext ? -66.6667 : 0, true);
      setTimeout(() => {
        clearAnimatedCover(true);
        const curImg = $('nowCover');
        const sideImg = $(goNext ? 'nowCoverNext' : 'nowCoverPrev');
        applyCoverFromSideImg(curImg, sideImg, goNext ? getNextSlideTrack() : getPrevSlideTrack());
        track.style.transition = 'none';
        track.style.transform = 'translate3d(-33.3333%,0,0)';
        void track.offsetWidth;
        stepTrack(goNext ? 1 : -1, true);
        animating = false;
      }, 225);
    } else {
      setOffset(0, true);
    }
  };

  box.addEventListener('touchstart', e => { if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  box.addEventListener('touchmove', e => { if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, () => e.preventDefault()); }, { passive: false });
  box.addEventListener('touchend', () => onEnd(false), { passive: true });
  box.addEventListener('touchcancel', () => onEnd(true), { passive: true });
  box.addEventListener('mousedown', e => { if (e.button === 0) onStart(e.clientX, e.clientY); });
  window.addEventListener('mousemove', e => { if (active) onMove(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (active) onEnd(false); });
})();

/* Miniplayer-Swipe: Titel fliegt mit dem Finger aus & nächster Song blendet smooth ein */
let miniSwipeBlockUntil = 0;
(function initMiniSwipe() {
  const mini = $('mini'), meta = $('miniMeta');
  if (!mini || !meta) return;
  let sx = 0, sy = 0, dx = 0, lx = 0, lt = 0, vx = 0, lock = null, active = false, animating = false;
  let hasPrev = false, hasNext = false;

  const onStart = (cx, cy, target) => {
    if (animating || !uiQueue().length || target?.closest?.('button')) return;
    sx = lx = cx; sy = cy; dx = 0; vx = 0; lt = Date.now();
    lock = null; active = true;
    hasPrev = Boolean(getPrevSlideTrack());
    hasNext = Boolean(getNextSlideTrack());
  };
  const onMove = (cx, cy, prevent) => {
    if (!active) return;
    const mx = cx - sx, my = cy - sy;
    if (!lock && (Math.abs(mx) > 7 || Math.abs(my) > 7)) lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
    if (lock !== 'x') return;
    prevent?.();
    miniSwipeBlockUntil = Date.now() + 360;
    const nowT = Date.now(), dt = Math.max(1, nowT - lt);
    vx = (cx - lx) / dt; lx = cx; lt = nowT;
    dx = mx;
    if ((dx < 0 && !hasNext) || (dx > 0 && !hasPrev)) dx *= 0.22;
    meta.style.transition = 'none';
    meta.style.transform = `translate3d(${dx}px,0,0)`;
    meta.style.opacity = String(Math.max(0.18, 1 - Math.abs(dx) / 145));
  };
  const onEnd = (cancelled = false) => {
    if (!active) return;
    active = false;
    if (lock !== 'x') { lock = null; return; }
    lock = null;
    miniSwipeBlockUntil = Date.now() + 360;
    const goNext = !cancelled && hasNext && (dx < -52 || (dx < -24 && vx < -0.35));
    const goPrev = !cancelled && hasPrev && (dx > 52 || (dx > 24 && vx > 0.35));
    if (goNext || goPrev) {
      animating = true;
      const outX = goNext ? -120 : 120;
      const inX = goNext ? 32 : -32;
      meta.style.transition = 'transform .14s ease-out, opacity .14s ease-out';
      meta.style.transform = `translate3d(${outX}px,0,0)`;
      meta.style.opacity = '0';
      setTimeout(() => {
        stepTrack(goNext ? 1 : -1);
        meta.style.transition = 'none';
        meta.style.transform = `translate3d(${inX}px,0,0)`;
        meta.style.opacity = '0';
        void meta.offsetWidth;
        meta.style.transition = 'transform .24s cubic-bezier(.22,1,.36,1), opacity .24s ease';
        meta.style.transform = 'translate3d(0,0,0)';
        meta.style.opacity = '1';
        setTimeout(() => { meta.style.transition = ''; meta.style.transform = ''; meta.style.opacity = ''; animating = false; }, 250);
      }, 140);
    } else {
      meta.style.transition = 'transform .22s cubic-bezier(.22,1,.36,1), opacity .2s ease';
      meta.style.transform = 'translate3d(0,0,0)';
      meta.style.opacity = '1';
      setTimeout(() => { if (!active) { meta.style.transition = ''; meta.style.transform = ''; meta.style.opacity = ''; } }, 230);
    }
  };

  mini.addEventListener('touchstart', e => { if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
  mini.addEventListener('touchmove', e => { if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, () => e.preventDefault()); }, { passive: false });
  mini.addEventListener('touchend', () => onEnd(false), { passive: true });
  mini.addEventListener('touchcancel', () => onEnd(true), { passive: true });
  mini.addEventListener('mousedown', e => { if (e.button === 0) onStart(e.clientX, e.clientY, e.target); });
  window.addEventListener('mousemove', e => { if (active) onMove(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (active) onEnd(false); });
})();

/* ---------- Spotify Navbar ---------- */
const TABS = ['home', 'search', 'library', 'queue'];
let tab = 'home';
const tabsEl = $('tabs');
const navBarRowEl = $('navBarRow');
const navIndicatorEl = $('navIndicator');
const navSlotBtns = [...document.querySelectorAll('#tabs .tab')];
const tabBtns = [...document.querySelectorAll('.tab[data-tab]')];
function syncNavIndicator(targetBtn, instant = false) {
  if (!tabsEl || !navIndicatorEl) return;
  const b = targetBtn || document.querySelector(`.tab[data-tab="${tab}"]`) || navSlotBtns[0];
  if (!b || !b.offsetWidth) return;
  if (instant) navIndicatorEl.style.transition = 'none';
  tabsEl.style.setProperty('--ind-x', `${b.offsetLeft}px`);
  tabsEl.style.setProperty('--ind-w', `${b.offsetWidth}px`);
  if (instant) {
    void navIndicatorEl.offsetWidth;
    navIndicatorEl.style.transition = '';
  }
}
const mark = name => {
  tabBtns.forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  syncNavIndicator();
};
window.addEventListener('resize', () => syncNavIndicator(null, true));
window.addEventListener('load', () => syncNavIndicator(null, true));
requestAnimationFrame(() => syncNavIndicator(null, true));

(() => {
  if (!tabsEl || !navSlotBtns.length) return;
  const rowEl = navBarRowEl || tabsEl;
  let pressed = false, dragging = false, startX = 0, startY = 0;
  let baseLeft = 0, indW = 0, minX = 0, maxX = 0, grabOffset = 0, inActive = false;
  let hoveredBtn = null, holdTimer = 0, suppressClickUntil = 0;

  const setHovered = btn => {
    if (hoveredBtn === btn) return;
    hoveredBtn = btn;
    navSlotBtns.forEach(b => b.classList.toggle('ind-hover', b === btn));
  };

  const applyPos = clientX => {
    const r = rowEl.getBoundingClientRect();
    let x = (clientX - r.left) - grabOffset;
    if (x < minX) x = minX + (x - minX) * 0.25;
    else if (x > maxX) x = maxX + (x - maxX) * 0.25;
    tabsEl.style.setProperty('--ind-x', `${x.toFixed(1)}px`);
    tabsEl.style.setProperty('--ind-w', `${indW}px`);
    const center = x + indW / 2;
    let best = navSlotBtns[0], bestDist = Infinity;
    for (const b of navSlotBtns) {
      const d = Math.abs((b.offsetLeft + b.offsetWidth / 2) - center);
      if (d < bestDist) { bestDist = d; best = b; }
    }
    setHovered(best);
  };

  const activateDrag = clientX => {
    if (dragging) return;
    dragging = true;
    clearTimeout(holdTimer);
    holdTimer = 0;
    const r = rowEl.getBoundingClientRect();
    grabOffset = inActive ? Math.max(8, Math.min(indW - 8, startX - (r.left + baseLeft))) : indW / 2;
    tabsEl.classList.add('dragging');
    applyPos(clientX);
  };

  const onStart = (x, y, target) => {
    if (document.body.classList.contains('create-open') || document.body.classList.contains('login-alert-open') || !target?.closest?.('#navBarRow')) return;
    const curBtn = document.querySelector(`.tab[data-tab="${tab}"]`) || navSlotBtns[0];
    if (!curBtn || !curBtn.offsetWidth) return;
    const r = rowEl.getBoundingClientRect();
    baseLeft = curBtn.offsetLeft;
    indW = curBtn.offsetWidth;
    minX = navSlotBtns[0].offsetLeft;
    maxX = navSlotBtns[navSlotBtns.length - 1].offsetLeft;
    startX = x;
    startY = y;
    inActive = x >= r.left + baseLeft - 8 && x <= r.left + baseLeft + indW + 8;
    pressed = true;
    dragging = false;
    setHovered(null);
    clearTimeout(holdTimer);
    if (inActive) {
      holdTimer = setTimeout(() => { if (pressed) activateDrag(startX); }, 110);
    }
  };

  const onMove = (x, y, prevent) => {
    if (!pressed) return;
    const dx = x - startX, dy = y - startY;
    if (!dragging) {
      if (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx) * 1.4) { onEnd(true); return; }
      if (Math.abs(dx) >= 5 && Math.abs(dx) >= Math.abs(dy) * 0.75) {
        activateDrag(x);
      } else {
        return;
      }
    }
    prevent?.();
    applyPos(x);
  };

  const onEnd = cancel => {
    clearTimeout(holdTimer);
    holdTimer = 0;
    if (!pressed) return;
    pressed = false;
    const target = hoveredBtn;
    const wasDragging = dragging;
    dragging = false;
    tabsEl.classList.remove('dragging');
    setHovered(null);
    if (!wasDragging) return;
    suppressClickUntil = Date.now() + 360;
    if (!cancel && target) {
      if (target.dataset.tab) {
        const nextTab = target.dataset.tab;
        if ($('sheet').classList.contains('on') || document.body.classList.contains('create-open')) closeAllOverlays(() => setTab(nextTab));
        else if (nextTab !== tab) setTab(nextTab);
        else syncNavIndicator();
      } else if (target.id === 'createTabBtn') {
        syncNavIndicator(target);
        A.createMenu();
      } else {
        syncNavIndicator();
      }
    } else {
      syncNavIndicator();
    }
  };

  tabsEl.addEventListener('click', e => {
    if (Date.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  rowEl.addEventListener('touchstart', e => { if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
  rowEl.addEventListener('touchmove', e => { if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, () => e.preventDefault()); }, { passive: false });
  rowEl.addEventListener('touchend', () => onEnd(false), { passive: true });
  rowEl.addEventListener('touchcancel', () => onEnd(true), { passive: true });
  rowEl.addEventListener('mousedown', e => { if (e.button === 0) onStart(e.clientX, e.clientY, e.target); });
  window.addEventListener('mousemove', e => { if (pressed) onMove(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (pressed) onEnd(false); });
})();

function syncTopHeadScroll() {
  const vh = $('v-home');
  if (vh) vh.querySelector('.spHomeBar')?.classList.toggle('scrolled', vh.scrollTop > 10);
  const vl = $('v-library');
  if (vl) vl.querySelector('.spLibSticky')?.classList.toggle('scrolled', vl.scrollTop > 10);
  const vs = $('v-search');
  if (vs) {
    const st = vs.scrollTop;
    const was = vs.classList.contains('scrolled');
    const canCollapse = vs.classList.contains('searching') || (vs.scrollHeight - vs.clientHeight > 64);
    vs.classList.toggle('scrolled', was ? st > 3 : (canCollapse && st > 14));
  }
}
$('v-home')?.addEventListener('scroll', syncTopHeadScroll, { passive: true });
$('v-library')?.addEventListener('scroll', syncTopHeadScroll, { passive: true });
$('v-search')?.addEventListener('scroll', syncTopHeadScroll, { passive: true });

function setTab(name) {
  const same = tab === name;
  const hadDetail = $('detail').classList.contains('on') && Boolean(detail);
  const hadSettings = $('v-settings').classList.contains('on');
  tab = name; mark(name);
  cancelDetailMorph(false);
  const applyTab = () => {
    TABS.forEach(t => $('v-' + t).classList.toggle('on', t === name));
    if (name === 'home' && getTasteSignature() !== lastHomeTasteSig) renderHome();
    if (name === 'library') renderLibrary();
    if (name === 'queue') renderQueue();
    if (name === 'search' && !$('q').value.trim()) searchIdle();
    syncTopHeadScroll();
    syncNavIndicator();
  };
  if (hadDetail || hadSettings) {
    const extra = (hadDetail ? detailStack.length + 1 : 0) + (hadSettings ? 1 : 0);
    if (extra > 1) layers.splice(-(extra - 1));
    detail = null;
    detailStack = [];
    $('detail').classList.remove('on');
    $('v-settings').classList.remove('on');
    applyTab();
    if (extra > 1) history.go(-extra); else goBack();
  }
  else if (same) $('v-' + name).scrollTo({ top: 0, behavior: 'smooth' });
  else swapScreen(applyTab);
}
tabBtns.forEach(b => b.addEventListener('click', () => {
  if (document.body.classList.contains('login-alert-open')) $('loginAlertCloseBtn')?.click();
  if ($('sheet').classList.contains('on') || document.body.classList.contains('create-open')) closeAllOverlays(() => setTab(b.dataset.tab));
  else setTab(b.dataset.tab);
}));

/* ---------- Teilen & Deep-Links ---------- */
function b64uEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64uDecode(str) {
  const pad = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function buildShareUrl(type, id, data) {
  const base = location.origin + location.pathname;
  if (type === 'artist') return `${base}?artist=${encodeURIComponent(id)}`;
  if (type === 'playlist') return `${base}?playlist=${encodeURIComponent(id)}`;
  if (type === 'genre') return `${base}?genre=${encodeURIComponent(id)}`;
  if (type === 'own' || type === 'liked' || type === 'shared') {
    const title = data?.title || data?.name || 'Playlist';
    const tracks = (data?.tracks || []).slice(0, 75).map(t => [t.id, t.title, t.artist]);
    return `${base}?mix=${encodeURIComponent(b64uEncode(JSON.stringify({ n: title, t: tracks })))}`;
  }
  if (type === 'song') {
    const q = new URLSearchParams({ song: id });
    if (data?.albumId) q.set('album', data.albumId);
    return `${base}?${q}`;
  }
  return base;
}
async function shareLinkUrl(url) {
  try {
    if (navigator.share) { await navigator.share({ url }); return; }
  } catch (err) {
    if (err?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard?.writeText(url);
    toast('Link kopiert');
  } catch (_) { toast('Teilen nicht möglich'); }
}

document.addEventListener('pointerdown', () => {
  if (wantPlay && !userPaused && cur()) {
    keep(true);
    try { if (yt?.getPlayerState?.() !== 1) kickPlayback(); } catch (_) {}
  }
}, { passive: true });

try {
  const bootSp = new URLSearchParams(location.search);
  const bootFriend = bootSp.get('friend');
  const bootJam = bootSp.get('jam');
  if (bootFriend) sessionStorage.setItem('youfy.pendingFriendInvite', bootFriend);
  if (bootJam) sessionStorage.setItem('youfy.pendingJamInvite', bootJam);
} catch (_) {}

async function handleDeepLink() {
  const sp = new URLSearchParams(location.search);
  let pendingFriend = '', pendingJam = '';
  try {
    pendingFriend = sessionStorage.getItem('youfy.pendingFriendInvite') || '';
    pendingJam = sessionStorage.getItem('youfy.pendingJamInvite') || '';
  } catch (_) {}
  const friendInv = sp.get('friend') || pendingFriend;
  const jamInv = sp.get('jam') || pendingJam;
  const pl = sp.get('playlist'), ar = sp.get('artist'), ge = sp.get('genre'), mix = sp.get('mix'), songId = sp.get('song'), albumParam = sp.get('album');
  if (!friendInv && !jamInv && !pl && !ar && !ge && !mix && !songId) return;
  try { history.replaceState(null, '', location.pathname); } catch (_) {}
  try { sessionStorage.removeItem('youfy.pendingFriendInvite'); sessionStorage.removeItem('youfy.pendingJamInvite'); } catch (_) {}

  if (friendInv) { window.YoufyFB?.openFriendInvite?.(friendInv); return; }
  if (jamInv) { window.YoufyFB?.openJamInviteLink?.(jamInv); return; }

  if (ar) return openDetail('artist', ar);
  if (pl) return openDetail('playlist', pl);
  if (ge) return openDetail('genre', ge);
  if (mix) {
    try {
      const parsed = JSON.parse(b64uDecode(mix));
      const tracks = (parsed.t || []).map(x => ({
        id: x[0], title: x[1] || 'Song', artist: x[2] || '',
        cover: `https://i.ytimg.com/vi/${x[0]}/hqdefault.jpg`
      })).filter(x => x.id);
      if (!tracks.length) return toast('Geteilte Playlist ist leer');
      openDetail('shared', 'shared');
      if (detail?.type === 'shared') {
        detail.data = { title: parsed.n || 'Geteilte Playlist', subtitle: 'Geteilte Playlist', cover: tracks[0].cover, description: '', tracks };
        paintDetailView();
      }
    } catch (_) { toast('Geteilter Link ungültig'); }
    return;
  }
  if (songId) {
    try {
      const songRes = await api({ mode: 'song', id: songId });
      const songTrack = songRes?.track;
      const aid = albumParam || songRes?.albumId;
      if (aid) {
        const { req } = openDetail('playlist', aid);
        try {
          const d = await req;
          const albumTracks = d?.tracks?.length ? d.tracks.slice() : (songTrack ? [songTrack] : []);
          if (albumTracks.length) {
            const norm = s => cleanSongTitle(s).toLowerCase();
            let idx = albumTracks.findIndex(x => x.id === songId);
            if (idx < 0 && songTrack?.title) idx = albumTracks.findIndex(x => norm(x.title) === norm(songTrack.title));
            if (idx < 0 && songTrack) { albumTracks.unshift(songTrack); idx = 0; }
            play(albumTracks, Math.max(0, idx), d?.title || 'Album', { type: 'playlist', id: aid });
          }
        } catch (_) {
          if (songTrack) play([songTrack], 0, songTrack.title);
        }
      } else if (songTrack) {
        play([songTrack], 0, songTrack.title);
      }
    } catch (e) { toast(e.message || 'Song konnte nicht geladen werden'); }
  }
}

/* ---------- Cloud-Hilfe für Firebase ---------- */
function mergeArrById(localArr, remoteArr, maxLen) {
  const out = [], seen = new Set();
  for (const x of (Array.isArray(localArr) ? localArr : [])) {
    if (!x?.id || seen.has(x.id)) continue;
    seen.add(x.id); out.push(x);
  }
  for (const x of (Array.isArray(remoteArr) ? remoteArr : [])) {
    if (!x?.id || seen.has(x.id)) continue;
    seen.add(x.id); out.push(x);
  }
  return out.slice(0, maxLen);
}
function mergeOwnLists(localOwn, remoteOwn) {
  const map = new Map(), order = [];
  for (const p of (Array.isArray(localOwn) ? localOwn : [])) {
    if (!p?.id || map.has(p.id)) continue;
    map.set(p.id, { ...p, tracks: Array.isArray(p.tracks) ? p.tracks.slice() : [] });
    order.push(p.id);
  }
  for (const p of (Array.isArray(remoteOwn) ? remoteOwn : [])) {
    if (!p?.id) continue;
    if (map.has(p.id)) {
      const curPl = map.get(p.id);
      curPl.tracks = mergeArrById(curPl.tracks, p.tracks, 500);
    } else {
      map.set(p.id, { ...p, tracks: Array.isArray(p.tracks) ? p.tracks.slice() : [] });
      order.push(p.id);
    }
  }
  return order.slice(0, 100).map(id => map.get(id));
}
function mergeHistory(localHist, remoteHist) {
  const out = [], seen = new Set();
  for (const h of [...(Array.isArray(localHist) ? localHist : []), ...(Array.isArray(remoteHist) ? remoteHist : [])]) {
    if (typeof h !== 'string' || !h.trim()) continue;
    const k = h.trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k); out.push(h.trim());
  }
  return out.slice(0, 50);
}
function hasLibData(state) {
  if (!state || typeof state !== 'object') return false;
  return ['liked', 'follows', 'saved', 'own', 'history', 'recent'].some(k => Array.isArray(state[k]) && state[k].length > 0);
}

const CONNECT_PROMO_KEY = 'youfy.connectPromoSeen';
function dismissConnectPromo() {
  try { localStorage.setItem(CONNECT_PROMO_KEY, '1'); localStorage.removeItem('youfy.friendsPromoSeen'); } catch (_) {}
  const el = $('connectPromoModal');
  if (el) el.hidden = true;
}
function maybeShowConnectPromo() {
  let seen = false;
  try { seen = localStorage.getItem(CONNECT_PROMO_KEY) === '1'; } catch (_) {}
  if (seen) return;
  const authGate = $('authGate');
  const reqModal = $('friendReqModal');
  if ((authGate && !authGate.hidden) || (reqModal && !reqModal.hidden)) return;
  const el = $('connectPromoModal');
  if (el) el.hidden = false;
}
$('connectPromoCloseBtn')?.addEventListener('click', dismissConnectPromo);
$('connectPromoModal')?.addEventListener('click', (e) => {
  if (e.target === $('connectPromoModal')) dismissConnectPromo();
});
$('connectPromoActionBtn')?.addEventListener('click', () => {
  dismissConnectPromo();
  A.openConnect();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('connectPromoModal') && !$('connectPromoModal').hidden) dismissConnectPromo();
});

window.__youfyAppBridge = {
  getState: () => db,
  hasLibraryData: hasLibData,
  applyRemoteState: (remote) => {
    if (!remote || typeof remote !== 'object') return;
    const prevHomeSig = JSON.stringify([db.own.length, db.saved.length, db.follows.length, db.recent.slice(0, 12).map(x => x.id)]);
    for (const k in DEF) {
      if (k === 'settings' && remote.settings && typeof remote.settings === 'object') {
        for (const sk in DEF_SET) if (typeof remote.settings[sk] === typeof DEF_SET[sk]) db.settings[sk] = remote.settings[sk];
      } else if (remote[k] !== undefined && Array.isArray(remote[k]) === Array.isArray(DEF[k]) && typeof remote[k] === typeof DEF[k]) {
        db[k] = remote[k];
      }
    }
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) {}
    applyRuntimeSettings();
    modes();
    refresh();
    const nextHomeSig = JSON.stringify([db.own.length, db.saved.length, db.follows.length, db.recent.slice(0, 12).map(x => x.id)]);
    if (getTasteSignature() !== lastHomeTasteSig) renderHome();
    else if (prevHomeSig !== nextHomeSig) paintHomeRecent(true);
    if ($('v-settings').classList.contains('on')) renderSettings();
  },
  mergeRemoteState: (remote) => {
    if (!remote || typeof remote !== 'object') return { changedRemote: false };
    const rLiked = new Set((Array.isArray(remote.liked) ? remote.liked : []).map(x => x?.id).filter(Boolean));
    const rFollows = new Set((Array.isArray(remote.follows) ? remote.follows : []).map(x => x?.id).filter(Boolean));
    const rSaved = new Set((Array.isArray(remote.saved) ? remote.saved : []).map(x => x?.id).filter(Boolean));
    const rOwnMap = new Map((Array.isArray(remote.own) ? remote.own : []).filter(p => p?.id).map(p => [p.id, new Set((p.tracks || []).map(t => t?.id).filter(Boolean))]));
    const rHist = new Set((Array.isArray(remote.history) ? remote.history : []).map(h => String(h || '').trim().toLowerCase()).filter(Boolean));
    const rRecent = new Set((Array.isArray(remote.recent) ? remote.recent : []).map(x => x?.id).filter(Boolean));

    const changedRemote =
      db.liked.some(x => x?.id && !rLiked.has(x.id)) ||
      db.follows.some(x => x?.id && !rFollows.has(x.id)) ||
      db.saved.some(x => x?.id && !rSaved.has(x.id)) ||
      db.own.some(p => p?.id && (!rOwnMap.has(p.id) || (p.tracks || []).some(t => t?.id && !rOwnMap.get(p.id).has(t.id)))) ||
      db.history.some(h => h && !rHist.has(String(h).trim().toLowerCase())) ||
      db.recent.some(x => x?.id && !rRecent.has(x.id));

    db.liked = mergeArrById(db.liked, remote.liked, 500);
    db.follows = mergeArrById(db.follows, remote.follows, 200);
    db.saved = mergeArrById(db.saved, remote.saved, 200);
    db.own = mergeOwnLists(db.own, remote.own);
    db.history = mergeHistory(db.history, remote.history);
    db.recent = mergeArrById(db.recent, remote.recent, 60);
    if (typeof remote.shuffle === 'boolean') db.shuffle = db.shuffle || remote.shuffle;
    if (['off', 'all', 'one'].includes(remote.repeat) && db.repeat === 'off') db.repeat = remote.repeat;
    if (remote.settings && typeof remote.settings === 'object') {
      const mergedSet = { ...DEF_SET };
      for (const sk in DEF_SET) {
        if (typeof db.settings[sk] === typeof DEF_SET[sk]) mergedSet[sk] = db.settings[sk];
        else if (typeof remote.settings[sk] === typeof DEF_SET[sk]) mergedSet[sk] = remote.settings[sk];
      }
      db.settings = mergedSet;
    }
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) {}
    applyRuntimeSettings();
    modes();
    refresh();
    if (getTasteSignature() !== lastHomeTasteSig) renderHome();
    else paintHomeRecent(true);
    if ($('v-settings').classList.contains('on')) renderSettings();
    return { changedRemote };
  },
  resetLocalState: () => {
    clearSleepTimer(false);
    clearTimeout(jamPublishTimer);
    activeJamData = null; jamItemsList = []; jamApplyingSync = false; jamSyncSuppressUntil = 0; jamSkipNextPublish = false; markSeekHold(0);
    jamChatMessages = []; jamChatTypingList = []; jamChatExpanded = false; jamChatSoundsOpen = false;
    jamChatCurJamId = ''; clearInterval(jamChatTypingSweepTimer); jamChatTypingSweepTimer = 0;
    jamChatNotifiedIds.clear(); clearJamUnread();
    renderJamChatUI();
    connectState = null; connectDevices = []; connectOwner = false; connectMyUid = '';
    lastHandledCommandId = ''; connectFirstCommandSnap = true;
    remoteOptimisticPlaying = null; remoteOptimisticUntil = 0;
    remoteOptimisticPos = null; remoteOptimisticPosUntil = 0;
    lastRemoteDisplayedId = ''; lastUiTrackId = '';
    A.clearQueue();
    db = { ...DEF, settings: { ...DEF_SET } };
    remoteListenStats = null;
    pendingListen = { total: 0, year: new Date().getFullYear(), q: [0, 0, 0, 0] };
    listenCarrySec = 0; lastListenTickMs = 0; lastListenFlushAt = 0;
    try { localStorage.removeItem(KEY); localStorage.removeItem('youfy.dirtySync'); localStorage.removeItem(LISTEN_CACHE_KEY); localStorage.removeItem(LISTEN_PENDING_KEY); } catch (_) {}
    cancelDetailMorph(false);
    ['v-settings', 'detail', 'now', 'lyricsModal', 'sheet', 'createModal', 'scrim'].forEach(id => $(id)?.classList.remove('on'));
    document.body.classList.remove('drawer-open', 'create-open', 'login-alert-open');
    $('navCreatePanel')?.setAttribute('aria-hidden', 'true');
    $('navLoginAlertPanel')?.setAttribute('aria-hidden', 'true');
    $('createTabBtn')?.setAttribute('aria-expanded', 'false');
    if ($('connectPromoModal')) $('connectPromoModal').hidden = true;
    renderDrawerJams();
    detail = null; detailStack = []; layers.length = 0;
    applyRuntimeSettings();
    modes();
    refresh();
    setTab('home');
  },
  setListeningStats: (stats) => {
    saveRemoteListen(stats);
    paintListeningStatsCard();
  },
  flushListeningTime: (force = true) => flushListeningTime(force),
  toast,
  shareLinkUrl,
  getJamSeedState: getJamSeedSnapshot,
  setJamList: (list, activeId) => {
    jamItemsList = Array.isArray(list) ? list : [];
    if (activeId) {
      const hit = jamItemsList.find(x => x.jamId === activeId)?.jam;
      if (hit && hit.status === 'live') {
        activeJamData = hit;
        preloadJamReactionSounds();
      }
    } else if (activeJamData && activeJamData.jamId !== activeId) {
      activeJamData = null;
    }
    renderDrawerJams();
    if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
  },
  onJamSync: (data, myAccId, myUid, forceInitial = false) => {
    syncJamPlaybackFromCloud(data, myAccId, myUid, forceInitial);
  },
  onJamEnded: (jamId, data) => {
    if (activeJamData?.jamId !== jamId && !activeJamData) return;
    const endedHost = data?.lastActorName || activeJamData?.hostDisplayName || '';
    const shouldPlayEndAudio = Boolean(data?.status === 'ended');
    activeJamData = null;
    jamApplyingSync = false;
    clearTimeout(jamPublishTimer);
    jamChatMessages = []; jamChatTypingList = []; jamChatExpanded = false; jamChatSoundsOpen = false;
    jamChatCurJamId = ''; clearInterval(jamChatTypingSweepTimer); jamChatTypingSweepTimer = 0;
    jamChatNotifiedIds.clear(); clearJamUnread();
    if (playSrc?.type === 'jam') playSrc = null;
    setNowFrom('Youfy', null);
    renderDrawerJams();
    renderJamChatUI();
    showTrack();
    renderQueue();
    if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
    if (shouldPlayEndAudio) playJamEndSound();
    if (data?.status === 'ended' && !data?.manualLocal && endedHost) toast(`${endedHost} hat den Jam beendet`);
  },
  onJamChatMessages: (list, jamId) => {
    handleJamChatMessages(list, jamId);
  },
  onJamTyping: (list, jamId) => {
    handleJamTypingList(list, jamId);
  },
  setFriends: (list) => {
    friendsList = Array.isArray(list) ? list : [];
    renderDrawerFriends();
    if (openFriendId && $('sheet').classList.contains('on')) {
      openFriendSheet(openFriendId, true);
    }
  },
  getActivityState: () => {
    if (db.settings.privateSession) return { playing: false, track: null, privateSession: true };
    const t = cur() || db.recent[0] || null;
    if (!t) return { playing: false, track: null, privateSession: false };
    return {
      playing: Boolean(cur() && wantPlay && !userPaused),
      privateSession: false,
      track: {
        id: String(t.id || '').slice(0, 64),
        title: String(t.title || '').slice(0, 160),
        artist: String(t.artist || '').slice(0, 160),
        cover: (String(t.cover || '').length <= 500 ? String(t.cover || 'icon.svg') : `https://i.ytimg.com/vi/${t.id}/hqdefault.jpg`).slice(0, 500)
      }
    };
  },
  getConnectState: getConnectSnapshotPayload,
  setConnectDevices: (list, myUid) => {
    if (myUid) connectMyUid = myUid;
    connectDevices = Array.isArray(list) ? list : [];
    if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
  },
  onConnectPlayback: (data, myUid) => {
    if (myUid) connectMyUid = myUid;
    if (!data) {
      connectState = null;
      showTrack();
      modes();
      setPlaying();
      if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
      return;
    }
    const updatedMs = data.updatedAt?.toMillis
      ? data.updatedAt.toMillis()
      : (typeof data.updatedAt?.seconds === 'number' ? data.updatedAt.seconds * 1000 : Date.now());
    const fromOther = Boolean(data.activeDeviceId && connectMyUid && data.activeDeviceId !== connectMyUid);
    if (fromOther && connectOwner && !isJamActive()) {
      if (Date.now() - lastLocalClaimAt < 3500 && !data.playing) return;
      pauseLocalForRemote();
    }
    connectState = { ...data, updatedMs, syncedAt: Date.now() };
    if (Date.now() < remoteOptimisticUntil && remoteOptimisticPlaying === Boolean(data.playing)) {
      remoteOptimisticPlaying = null;
      remoteOptimisticUntil = 0;
    }
    if (!isConnectRemoteActive()) {
      showTrack();
      modes();
      setPlaying();
      if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
      return;
    }
    showTrack();
    modes();
    setPlaying();
    progress(uiCurTime(), uiCurDur());
    if (connectSheetOpen && $('sheet').classList.contains('on')) renderConnectSheetContent(true);
  },
  onConnectCommand: (cmd, myUid) => {
    if (myUid) connectMyUid = myUid;
    if (!cmd || !cmd.id) { connectFirstCommandSnap = false; return; }
    if (connectFirstCommandSnap) {
      connectFirstCommandSnap = false;
      const ms = cmd.updatedAt?.toMillis ? cmd.updatedAt.toMillis() : (typeof cmd.updatedAt?.seconds === 'number' ? cmd.updatedAt.seconds * 1000 : 0);
      if (!ms || Date.now() - ms > 15000) {
        lastHandledCommandId = cmd.id;
        return;
      }
    }
    if (cmd.id === lastHandledCommandId) return;
    lastHandledCommandId = cmd.id;
    const isForMe = (connectMyUid && cmd.targetDeviceId === connectMyUid) || (!cmd.targetDeviceId && connectOwner);
    if (!isForMe) return;
    if (cmd.senderDeviceId === connectMyUid && cmd.type !== 'transfer') return;
    applyConnectCommand(cmd);
  },
  openDrawerFriends: () => { A.openDrawer(); },
  onSignedIn: () => {
    modes(); setPlaying();
    if ($('homeBody')?.children.length && getTasteSignature() === lastHomeTasteSig) paintHomeRecent(true);
    else renderHome();
    renderDrawerFriends();
    renderDrawerJams();
    renderQueue();
    handleDeepLink();
    const authGate = $('authGate');
    if (!authGate || authGate.hidden) {
      const hasFriendInv = Boolean(new URLSearchParams(location.search).get('friend') || (() => { try { return sessionStorage.getItem('youfy.pendingFriendInvite'); } catch (_) { return ''; } })());
      const hasJamInv = Boolean(new URLSearchParams(location.search).get('jam') || (() => { try { return sessionStorage.getItem('youfy.pendingJamInvite'); } catch (_) { return ''; } })());
      if (!hasFriendInv && !hasJamInv) setTimeout(maybeShowConnectPromo, 320);
    }
  },
  afterAuthReveal: () => {
    const hasFriendInv = Boolean(new URLSearchParams(location.search).get('friend') || (() => { try { return sessionStorage.getItem('youfy.pendingFriendInvite'); } catch (_) { return ''; } })());
    const hasJamInv = Boolean(new URLSearchParams(location.search).get('jam') || (() => { try { return sessionStorage.getItem('youfy.pendingJamInvite'); } catch (_) { return ''; } })());
    if (!hasFriendInv && !hasJamInv) setTimeout(maybeShowConnectPromo, 260);
  }
};

/* ---------- App-Only Browser Gate & Start ---------- */
function buildYoufyIntentUrl() {
  const cleanUrl = new URL((location.pathname || '/') + (location.search || ''), `https://${YOUFY_APP_HOST}`);
  cleanUrl.searchParams.delete('app_fallback');
  const hostAndPath = cleanUrl.host + cleanUrl.pathname + cleanUrl.search;
  const fallbackUrl = new URL(location.href);
  fallbackUrl.searchParams.set('app_fallback', '1');
  return {
    webUrl: cleanUrl.toString(),
    hasFriendInvite: cleanUrl.searchParams.has('friend'),
    hasJamInvite: cleanUrl.searchParams.has('jam'),
    intentUrl: `intent://${hostAndPath}#Intent;scheme=https;package=${YOUFY_APP_PACKAGE};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${encodeURIComponent(fallbackUrl.toString())};end`
  };
}
function setupAppOnlyGate() {
  if (shouldRedirectToPc) return;
  const gate = $('appOnlyGate');
  if (!gate) return;
  const isAndroid = /Android/i.test(navigator.userAgent || '');
  const curParams = new URLSearchParams(location.search);
  const failedFallback = curParams.get('app_fallback') === '1';
  const { webUrl, hasFriendInvite, hasJamInvite, intentUrl } = buildYoufyIntentUrl();
  const desc = $('appOnlyDesc');
  const hint = $('appOnlyHint');
  const openBtn = $('openAppBtn');
  const copyBtn = $('copyAppLinkBtn');
  const pcLink = $('appOnlyPcLink');
  const previewBtn = $('appOnlyPreviewBtn');

  if (pcLink) {
    pcLink.href = '/pc.html' + (location.search || '') + (location.hash || '');
    if (!isAndroid || isDevPreviewHost()) pcLink.hidden = false;
  }

  if (desc) {
    desc.textContent = hasJamInvite
      ? 'Öffne diesen Jam-Link direkt in der Youfy-App, um gemeinsam live Musik zu hören.'
      : hasFriendInvite
      ? 'Öffne diesen Einladungslink direkt in der Youfy-App, um die Freundesanfrage anzunehmen und Musik zu hören.'
      : 'Youfy ist eine reine App. Wechsle zur Youfy-App, um Musik zu hören und Freunde zu sehen.';
  }
  const showHint = (msg, warn = false) => {
    if (!hint) return;
    hint.textContent = msg;
    hint.classList.toggle('warn', warn);
    hint.hidden = false;
  };
  if (failedFallback) {
    showHint('Die Youfy-App konnte auf diesem Gerät nicht geöffnet werden. Stelle sicher, dass Youfy installiert ist.', true);
  } else if (!isAndroid) {
    showHint('Die Youfy-App wird aktuell auf Android unterstützt. Öffne diesen Link auf deinem Android-Gerät in der App.');
  }

  let openFeedbackTimer = 0;
  const triggerOpenApp = (manual = false) => {
    if (!isAndroid) {
      showHint('Die Youfy-App wird aktuell auf Android unterstützt. Kopiere den Link und öffne ihn auf deinem Android-Gerät.', true);
      return;
    }
    clearTimeout(openFeedbackTimer);
    try { sessionStorage.setItem('youfy.autoOpenTried', '1'); } catch (_) {}
    location.href = intentUrl;
    if (manual) {
      openFeedbackTimer = setTimeout(() => {
        if (document.visibilityState === 'visible') {
          showHint('Falls sich die App nicht öffnet, starte Youfy über deinen Startbildschirm oder prüfe in den Android-App-Infos unter „Standardmäßig öffnen“, ob youfymusic.vercel.app aktiviert ist.', true);
        }
      }, 1800);
    }
  };

  if (openBtn) openBtn.onclick = () => triggerOpenApp(true);
  if (copyBtn) {
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(webUrl);
        toast('Link kopiert');
      } catch (_) {
        showHint(`Link: ${webUrl}`);
      }
    };
  }
  if (previewBtn && isDevPreviewHost()) {
    previewBtn.hidden = false;
    previewBtn.onclick = () => {
      try { sessionStorage.setItem('youfy.devPreview', '1'); } catch (_) {}
      window.__youfyAppBlocked = false;
      document.documentElement.classList.remove('app-only-locked');
      gate.hidden = true;
      window.__youfyStartClassic?.();
      window.__youfyStartFirebase?.();
    };
  }

  gate.hidden = false;
  if (isAndroid && !failedFallback) {
    let alreadyTried = false;
    try { alreadyTried = sessionStorage.getItem('youfy.autoOpenTried') === '1'; } catch (_) {}
    if (!alreadyTried) {
      setTimeout(() => {
        if (window.__youfyAppBlocked && document.visibilityState === 'visible') {
          triggerOpenApp(false);
        }
      }, 120);
    }
  }
}
function initMiniSnow() {
  const snowEl = $('miniSnow');
  if (!snowEl) return;
  let timer = 0;
  const isSeason = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 23 && d.getDate() <= 28;
  const nextBoundaryMs = (now = new Date()) => {
    const y = now.getFullYear(), m = now.getMonth(), day = now.getDate();
    if (isSeason(now)) return new Date(y, 11, 29, 0, 0, 0, 50).getTime() - now.getTime();
    const targetYear = (m === 11 && day > 28) ? y + 1 : y;
    return new Date(targetYear, 11, 23, 0, 0, 0, 50).getTime() - now.getTime();
  };
  const sync = () => {
    clearTimeout(timer);
    const active = isSeason();
    snowEl.classList.toggle('on', active);
    const wait = Math.min(Math.max(250, nextBoundaryMs()), 3600 * 1000);
    timer = setTimeout(sync, wait);
  };
  sync();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
  addEventListener('focus', sync);
}
window.__youfyStartClassic = () => {
  ensureNoInternetSoundPreloaded();
  modes(); setPlaying(); renderHome(); renderDrawerFriends(); renderQueue(); restorePlayback(); initMiniSnow();
  window.YoufyNet?.startMonitor?.(st => {
    netBannerState = { status: st.status || 'online', label: st.label || '' };
    renderMobileBottomBanner();
    const off = st.status === 'offline';
    if (!off) ensureNoInternetSoundPreloaded();
    else if (activeEngine === 'yt' && wantPlay && !userPaused && (trackLoading || yt?.getPlayerState?.() === YT.PlayerState.BUFFERING || yt?.getPlayerState?.() === -1)) {
      handleOfflineBufferAbort();
    }
    if (tab === 'library') renderLibrary();
    if (!off && !homeOfflineLoadedWhenOnline && tab === 'home') renderHome();
  });
};
if (window.__youfyAppBlocked) {
  setupAppOnlyGate();
} else {
  window.__youfyStartClassic();
}
