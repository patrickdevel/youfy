import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged, onIdTokenChanged } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore, doc, getDoc, getDocFromServer, setDoc, updateDoc, deleteDoc,
  collection, query, where, orderBy, limit, onSnapshot, writeBatch, runTransaction,
  serverTimestamp, increment
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyCNjWuAW3u2ifQYWJW4hp9bmt8scfsdOVY",
  authDomain: "youfymusic.firebaseapp.com",
  projectId: "youfymusic",
  storageBucket: "youfymusic.firebasestorage.app",
  messagingSenderId: "360797000723",
  appId: "1:360797000723:web:dd3d6175a1b7e9ac179be6"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const fsDb = getFirestore(app);

const ACC_KEY = 'youfy.account';
const OperationType = { CREATE:'create', UPDATE:'update', DELETE:'delete', LIST:'list', GET:'get', WRITE:'write' };

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: (auth.currentUser?.providerData || []).map(p => ({ providerId: p.providerId, email: p.email }))
    },
    operationType,
    path
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

async function testConnection() {
  try {
    await getDocFromServer(doc(fsDb, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

const $ = id => document.getElementById(id);
const BANNER_KEY = 'youfy.accountBannerDismissed';
function syncFeatureBanner(allowShow = true) {
  const el = $('featureBanner');
  if (!el) return;
  let dismissed = false;
  try { dismissed = localStorage.getItem(BANNER_KEY) === '1'; } catch (_) {}
  el.hidden = dismissed || !allowShow;
}
$('featureBannerClose')?.addEventListener('click', () => {
  try { localStorage.setItem(BANNER_KEY, '1'); } catch (_) {}
  if ($('featureBanner')) $('featureBanner').hidden = true;
});

function resetPasswordVisibility() {
  document.querySelectorAll('.authEye[data-toggle-pass]').forEach(btn => {
    const inp = $(btn.dataset.togglePass);
    if (inp) inp.type = 'password';
    btn.classList.remove('shown');
    btn.setAttribute('aria-label', 'Passwort anzeigen');
  });
}
document.querySelectorAll('.authEye[data-toggle-pass]').forEach(btn => {
  btn.addEventListener('click', () => {
    const inp = $(btn.dataset.togglePass);
    if (!inp) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.classList.toggle('shown', show);
    btn.setAttribute('aria-label', show ? 'Passwort verbergen' : 'Passwort anzeigen');
    inp.focus();
  });
});

const views = ['authLoadingView', 'authRegisterView', 'authLoginUserView', 'authLoginCodeView', 'authLoginPassView'];
let splashShownAt = Date.now();
let splashDotsTimer = 0;
let splashWaitTimer = 0;
let splashDoneTimer = 0;
let authRevealStarted = false;

function resetSplashTimers() {
  clearTimeout(splashDotsTimer); splashDotsTimer = 0;
  clearTimeout(splashWaitTimer); splashWaitTimer = 0;
  clearTimeout(splashDoneTimer); splashDoneTimer = 0;
}

function finishHideAuthGate() {
  const gate = $('authGate');
  const logo = $('authSplashLogo');
  document.documentElement.classList.remove('splash-prep', 'splash-revealing');
  if (gate) {
    gate.hidden = true;
    gate.classList.remove('is-splash', 'is-loading-dots', 'is-leaving');
  }
  if (logo) {
    logo.style.transform = '';
    logo.style.opacity = '';
  }
  syncFeatureBanner(true);
  window.__youfyAppBridge?.afterAuthReveal?.();
}

function revealAppFromAuthGate() {
  if (authRevealStarted) return;
  authRevealStarted = true;
  const gate = $('authGate');
  const loadingView = $('authLoadingView');
  const fromSplash = Boolean(gate && !gate.hidden && loadingView && !loadingView.hidden && gate.classList.contains('is-splash'));

  if (fromSplash) {
    document.documentElement.classList.add('splash-prep');
  }
  if (!appEntered) {
    appEntered = true;
    window.__youfyAppBridge.onSignedIn();
  }
  if (!fromSplash) {
    finishHideAuthGate();
    return;
  }

  const elapsed = Date.now() - splashShownAt;
  const minWait = Math.max(0, 960 - elapsed);
  const launchFlight = () => {
    if (!gate || gate.hidden || !gate.classList.contains('is-splash')) {
      finishHideAuthGate();
      return;
    }
    if (!gate.classList.contains('is-loading-dots')) {
      clearTimeout(splashDotsTimer);
      gate.classList.add('is-loading-dots');
    }
    const homeView = $('v-home');
    if (homeView) {
      homeView.scrollTop = 0;
      homeView.querySelector('.spHomeBar')?.classList.remove('scrolled');
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const srcEl = $('authSplashLogo');
      const dstEl = homeView?.querySelector('.spHeadLogo');
      const src = srcEl?.getBoundingClientRect();
      const dst = dstEl?.getBoundingClientRect();
      document.documentElement.classList.remove('splash-prep');
      document.documentElement.classList.add('splash-revealing');
      gate.classList.add('is-leaving');
      const canFly = Boolean(
        srcEl && src && src.width > 0 &&
        homeView?.classList.contains('on') &&
        dst && dst.width >= 16 && dst.height >= 16 &&
        dst.bottom > 0 && dst.top < window.innerHeight
      );
      if (canFly) {
        const dx = (dst.left + dst.width / 2) - (src.left + src.width / 2);
        const dy = (dst.top + dst.height / 2) - (src.top + src.height / 2);
        const scale = dst.width / src.width;
        srcEl.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      } else if (srcEl) {
        srcEl.style.opacity = '0';
        srcEl.style.transform = 'translate3d(0, -30px, 0) scale(.62)';
      }
      splashDoneTimer = setTimeout(finishHideAuthGate, 950);
    }));
  };

  if (minWait > 0) splashWaitTimer = setTimeout(launchFlight, minWait);
  else launchFlight();
}

function showAuthView(id) {
  resetSplashTimers();
  authRevealStarted = false;
  document.documentElement.classList.remove('splash-prep', 'splash-revealing');
  const gate = $('authGate');
  const logo = $('authSplashLogo');
  if (logo) {
    logo.style.transform = '';
    logo.style.opacity = '';
  }
  gate.hidden = false;
  for (const v of views) $(v).hidden = v !== id;
  for (const e of ['regErr', 'loginUserErr', 'loginCodeErr', 'loginPassErr']) $(e).textContent = '';
  resetPasswordVisibility();
  const isSplash = id === 'authLoadingView';
  gate.classList.toggle('is-splash', isSplash);
  gate.classList.remove('is-loading-dots', 'is-leaving');
  if (isSplash) {
    splashShownAt = Date.now();
    splashDotsTimer = setTimeout(() => {
      if (!$('authLoadingView').hidden && !gate.classList.contains('is-leaving')) {
        gate.classList.add('is-loading-dots');
      }
    }, 280);
  }
  syncFeatureBanner(id !== 'authLoadingView');
}

function getDeviceLabel() {
  if (window.YoufyAndroid || window.AndroidMedia) return 'Youfy App (Android)';
  const ua = navigator.userAgent || '';
  let os = 'Gerät';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad/i.test(ua)) os = 'iOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac/i.test(ua)) os = 'Mac';
  else if (/Linux/i.test(ua)) os = 'Linux';
  let br = 'Browser';
  if (/Edg/i.test(ua)) br = 'Edge';
  else if (/Chrome/i.test(ua)) br = 'Chrome';
  else if (/Safari/i.test(ua)) br = 'Safari';
  else if (/Firefox/i.test(ua)) br = 'Firefox';
  return `${br} auf ${os}`.slice(0, 80);
}
function getDeviceKind() {
  if (window.YoufyAndroid || window.AndroidMedia) return 'mobile';
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ? 'mobile' : 'desktop';
}

function randomHex(bytesLen) {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

async function pbkdf2Hex(password, salt) {
  const enc = new TextEncoder();
  const keyMat = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' },
    keyMat,
    256
  );
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}

function stripUndef(val) {
  if (Array.isArray(val)) return val.map(stripUndef);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) out[k] = stripUndef(v);
    }
    return out;
  }
  return val;
}

function buildLibraryPayload(state) {
  return {
    liked: stripUndef((state.liked || []).slice(0, 500)),
    follows: stripUndef((state.follows || []).slice(0, 200)),
    saved: stripUndef((state.saved || []).slice(0, 200)),
    own: stripUndef((state.own || []).slice(0, 100)),
    history: stripUndef((state.history || []).slice(0, 50)),
    recent: stripUndef((state.recent || []).slice(0, 60)),
    shuffle: !!state.shuffle,
    repeat: ['off', 'all', 'one'].includes(state.repeat) ? state.repeat : 'off',
    settings: stripUndef(state.settings || {})
  };
}

let currentAccount = null;
let pendingLogin = null;
let unsubAccount = null;
let unsubRequests = null;
let unsubFriends = null;
let unsubSessions = null;
let unsubConnectPlayback = null;
let unsubConnectCommand = null;
let unsubJamInvites = null;
let unsubListeningStats = null;
let currentListeningStats = null;
const jamInvitesMap = new Map();
const jamDocUnsubs = new Map();
const jamDocsMap = new Map();
const dismissedJamInviteIds = new Set();
const dismissedHostReadySigs = new Set();
const manuallyLeftJams = new Set();
let activeJamId = '';
let pendingJamInvite = null;
let pendingJamHost = null;
let jamChatSubId = '';
let unsubJamChat = null;
let unsubJamTyping = null;
let jamTypingSentAt = 0;
let jamTypingSentState = false;
let jamTypingClearTimer = 0;
try { activeJamId = sessionStorage.getItem('youfy.activeJamId') || ''; } catch (_) {}
const friendActivityUnsubs = new Map();
const friendActivityRetryTimers = new Map();
const friendActivityFailCounts = new Map();
const friendsDocMap = new Map();
const friendActMap = new Map();
let syncTimer = 0;
let activityTimer = 0;
let activityRetryTimer = 0;
let activityHeartbeatTimer = 0;
let connectTimer = 0;
let connectHeartbeatTimer = 0;
let sessionHeartbeatTimer = 0;
let lastActivitySig = '';
let lastActivityAt = 0;
let lastPublishedPlaying = false;
let pendingForcePublish = false;
let pendingForceConnect = false;
let lastConnectSig = '';
let lastConnectAt = 0;
let uidMapKey = '';
let cachedIdToken = '';
let lastSentOfflineAt = 0;
let lastFriendsRefreshAt = 0;
let refreshFriendsBusy = false;
let applyingRemote = false;
let currentAlertReqId = null;
let pendingFriendReq = null;
const dismissedReqIds = new Set();

onIdTokenChanged(auth, async (user) => {
  if (!user) { cachedIdToken = ''; return; }
  try { cachedIdToken = await user.getIdToken(); } catch (_) {}
});

function saveLocalAccount(acc) {
  currentAccount = acc;
  try {
    if (acc) localStorage.setItem(ACC_KEY, JSON.stringify(acc));
    else localStorage.removeItem(ACC_KEY);
  } catch (_) {}
}

function actUpdatedMs(act) {
  if (!act?.updatedAt) return 0;
  if (typeof act.updatedAt.toMillis === 'function') return act.updatedAt.toMillis();
  if (typeof act.updatedAt.seconds === 'number') return act.updatedAt.seconds * 1000;
  return 0;
}

function isActPlaying(act) {
  if (!act?.playing || !act?.track) return false;
  const ms = actUpdatedMs(act);
  if (!ms) return true;
  if (Date.now() - ms <= 3 * 60 * 1000) return true;
  if (act._observedAt && Date.now() - act._observedAt <= 3 * 60 * 1000) return true;
  return false;
}

function storeFriendActivity(fid, data) {
  if (!data) {
    friendActMap.set(fid, null);
    return;
  }
  const prev = friendActMap.get(fid);
  const prevMs = actUpdatedMs(prev);
  const newMs = actUpdatedMs(data);
  const entry = { ...data };
  if (prev && newMs > prevMs) {
    entry._observedAt = Date.now();
  } else if (prev?._observedAt && newMs === prevMs) {
    entry._observedAt = prev._observedAt;
  }
  friendActMap.set(fid, entry);
}

function pushFriendsToUI() {
  const list = Array.from(friendsDocMap.values()).map(f => ({
    ...f,
    activity: friendActMap.get(f.accountId) || null
  }));
  list.sort((a, b) => {
    const ap = isActPlaying(a.activity) ? 1 : 0, bp = isActPlaying(b.activity) ? 1 : 0;
    if (ap !== bp) return bp - ap;
    const at = actUpdatedMs(a.activity);
    const bt = actUpdatedMs(b.activity);
    return bt - at;
  });
  window.__youfyAppBridge.setFriends(list);
}

function stopFriendsListeners() {
  if (unsubFriends) { unsubFriends(); unsubFriends = null; }
  for (const t of friendActivityRetryTimers.values()) clearTimeout(t);
  friendActivityRetryTimers.clear();
  friendActivityFailCounts.clear();
  for (const unsub of friendActivityUnsubs.values()) { try { unsub(); } catch (_) {} }
  friendActivityUnsubs.clear();
  friendsDocMap.clear();
  friendActMap.clear();
  window.__youfyAppBridge.setFriends([]);
}

function stopListeners(clearFriendModal = false) {
  clearTimeout(syncTimer);
  clearTimeout(activityTimer);
  clearTimeout(activityRetryTimer);
  clearTimeout(activityHeartbeatTimer);
  clearTimeout(connectTimer);
  clearTimeout(connectHeartbeatTimer);
  clearInterval(sessionHeartbeatTimer);
  sessionHeartbeatTimer = 0;
  pendingForcePublish = false;
  pendingForceConnect = false;
  lastPublishedPlaying = false;
  lastConnectSig = '';
  uidMapKey = '';
  if (unsubAccount) { unsubAccount(); unsubAccount = null; }
  if (unsubRequests) { unsubRequests(); unsubRequests = null; }
  if (unsubSessions) { unsubSessions(); unsubSessions = null; }
  if (unsubConnectPlayback) { unsubConnectPlayback(); unsubConnectPlayback = null; }
  if (unsubConnectCommand) { unsubConnectCommand(); unsubConnectCommand = null; }
  if (unsubJamInvites) { unsubJamInvites(); unsubJamInvites = null; }
  if (unsubListeningStats) { unsubListeningStats(); unsubListeningStats = null; }
  currentListeningStats = null;
  for (const unsub of jamDocUnsubs.values()) { try { unsub(); } catch (_) {} }
  jamDocUnsubs.clear();
  stopJamChatListeners(true);
  jamInvitesMap.clear();
  jamDocsMap.clear();
  pendingJamInvite = null;
  pendingJamHost = null;
  if ($('jamInviteModal')) $('jamInviteModal').hidden = true;
  if ($('jamHostReadyModal')) $('jamHostReadyModal').hidden = true;
  window.__youfyAppBridge?.setConnectDevices?.([], auth.currentUser?.uid || '');
  window.__youfyAppBridge?.setJamList?.([], '');
  window.__youfyAppBridge?.setListeningStats?.(null);
  stopFriendsListeners();
  setLoginAlertOpen(false);
  currentAlertReqId = null;
  if (clearFriendModal) {
    $('friendReqModal').hidden = true;
    pendingFriendReq = null;
  }
}

function setLoginAlertOpen(open) {
  const on = !!open;
  if (on && document.body.classList.contains('create-open')) {
    document.body.classList.remove('create-open');
    $('navCreatePanel')?.setAttribute('aria-hidden', 'true');
    $('createTabBtn')?.setAttribute('aria-expanded', 'false');
  }
  const was = document.body.classList.contains('login-alert-open');
  if (was === on) return;
  document.body.classList.toggle('login-alert-open', on);
  $('navLoginAlertPanel')?.setAttribute('aria-hidden', on ? 'false' : 'true');
  if (on) {
    $('scrim')?.classList.add('on');
  } else if (!$('sheet')?.classList.contains('on') && !document.body.classList.contains('create-open')) {
    $('scrim')?.classList.remove('on');
  }
}

async function ensureAnonUser() {
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

async function ensureUidMap(accountId, force = false) {
  const uid = auth.currentUser?.uid;
  if (!uid || !accountId) return false;
  const key = `${uid}:${accountId}`;
  if (!force && uidMapKey === key) return true;
  try {
    await setDoc(doc(fsDb, 'uidMap', uid), {
      accountId,
      updatedAt: serverTimestamp()
    });
    uidMapKey = key;
    return true;
  } catch (err) {
    uidMapKey = '';
    handleFirestoreError(err, OperationType.WRITE, `uidMap/${uid}`);
    return false;
  }
}

function scheduleActivityHeartbeat(isPlaying) {
  clearTimeout(activityHeartbeatTimer);
  if (!isPlaying || !currentAccount?.accountId || !auth.currentUser) return;
  activityHeartbeatTimer = setTimeout(() => {
    if (!currentAccount?.accountId || !auth.currentUser) return;
    const st = window.__youfyAppBridge.getActivityState();
    if (st.playing && st.track?.id) publishActivity(true);
  }, 90 * 1000);
}

function publishActivity(force = false) {
  clearTimeout(activityTimer);
  clearTimeout(activityRetryTimer);
  if (force) pendingForcePublish = true;
  if (!currentAccount?.accountId || !auth.currentUser) return;
  const useForce = pendingForcePublish;
  const delay = useForce ? 0 : 450;
  activityTimer = setTimeout(async () => {
    if (!currentAccount?.accountId || !auth.currentUser) return;
    const acc = currentAccount;
    const forceNow = pendingForcePublish;
    pendingForcePublish = false;
    const st = window.__youfyAppBridge.getActivityState();
    const validTrack = st.track && st.track.id ? st.track : null;
    const isPlaying = !!(st.playing && validTrack);
    const displayName = String((acc.displayName || '').trim() || acc.username).slice(0, 50);
    const sig = JSON.stringify([
      acc.accountId,
      displayName,
      isPlaying,
      validTrack?.id || '',
      validTrack?.title || '',
      validTrack?.artist || '',
      validTrack?.cover || ''
    ]);
    const staleHeartbeat = isPlaying && (Date.now() - lastActivityAt >= 90 * 1000);
    if (!forceNow && !staleHeartbeat && sig === lastActivitySig) {
      scheduleActivityHeartbeat(isPlaying);
      return;
    }
    try {
      const actRef = doc(fsDb, 'activity', acc.accountId);
      if (!isPlaying && !lastPublishedPlaying && !st.privateSession) {
        const curSnap = await getDoc(actRef);
        if (curSnap.exists()) {
          const prevData = curSnap.data() || {};
          if (prevData.playing) {
            await updateDoc(actRef, { playing: false });
          } else if (!prevData.track && validTrack) {
            await updateDoc(actRef, { track: validTrack });
          }
          lastActivitySig = sig;
          lastPublishedPlaying = false;
          scheduleActivityHeartbeat(false);
          return;
        }
      }
      await setDoc(actRef, {
        accountId: acc.accountId,
        username: acc.username,
        displayName,
        playing: isPlaying,
        track: validTrack,
        updatedAt: serverTimestamp()
      });
      lastActivitySig = sig;
      lastActivityAt = Date.now();
      lastPublishedPlaying = isPlaying;
      scheduleActivityHeartbeat(isPlaying);
    } catch (err) {
      lastActivitySig = '';
      handleFirestoreError(err, OperationType.WRITE, `activity/${acc.accountId}`);
      activityRetryTimer = setTimeout(() => {
        if (currentAccount?.accountId === acc.accountId && auth.currentUser) publishActivity(true);
      }, 4000);
    }
  }, delay);
}

function sanitizeConnectTrack(t) {
  if (!t || !t.id) return null;
  const id = String(t.id).slice(0, 64);
  if (!id) return null;
  const cov = String(t.cover || 'icon.svg');
  return {
    id,
    title: String(t.title || 'Song').slice(0, 160),
    artist: String(t.artist || '').slice(0, 160),
    cover: (cov.length <= 500 ? cov : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`).slice(0, 500)
  };
}

function windowSliceQueue(rawQueue, rawPos) {
  const clean = (Array.isArray(rawQueue) ? rawQueue : []).map(sanitizeConnectTrack).filter(Boolean);
  if (!clean.length) return { queue: [], pos: 0 };
  const idx = Math.max(0, Math.min(clean.length - 1, Math.floor(Number(rawPos) || 0)));
  const start = Math.max(0, idx - 20);
  const sliced = clean.slice(start, start + 100);
  return { queue: sliced, pos: Math.max(0, Math.min(99, idx - start)) };
}

function buildConnectPayload(st, uid) {
  const { queue, pos } = windowSliceQueue(st?.queue, st?.pos);
  const track = sanitizeConnectTrack(st?.track) || queue[pos] || null;
  const dur = Math.max(0, Math.min(86400, Number(st?.durationSec) || 0));
  const posSec = Math.max(0, Math.min(dur > 0 ? dur : 86400, Number(st?.positionSec) || 0));
  const rawVol = st?.volume;
  const vol = rawVol === null || rawVol === undefined || rawVol === '' || !Number.isFinite(Number(rawVol))
    ? 100
    : Math.max(0, Math.min(100, Math.round(Number(rawVol))));
  const rep = ['off', 'all', 'one'].includes(st?.repeat) ? st.repeat : 'off';
  return {
    activeDeviceId: String(uid).slice(0, 128),
    activeDeviceLabel: getDeviceLabel(),
    activeDeviceKind: getDeviceKind(),
    playing: Boolean(st?.playing && track),
    track,
    queue,
    pos,
    positionSec: Math.round(posSec * 10) / 10,
    durationSec: Math.round(dur * 10) / 10,
    volume: vol,
    shuffle: !!st?.shuffle,
    repeat: rep
  };
}

function scheduleConnectHeartbeat(isPlaying) {
  clearTimeout(connectHeartbeatTimer);
  if (!isPlaying || !currentAccount?.accountId || !auth.currentUser) return;
  connectHeartbeatTimer = setTimeout(() => {
    if (!currentAccount?.accountId || !auth.currentUser) return;
    const st = window.__youfyAppBridge?.getConnectState?.();
    if (st?.isOwner && st.playing && st.track?.id) publishConnectPlayback(true);
  }, 18 * 1000);
}

async function writeConnectPlaybackNow(st) {
  if (!currentAccount?.accountId || !auth.currentUser || !st?.isOwner) return false;
  const acc = currentAccount;
  const uid = auth.currentUser.uid;
  const payload = buildConnectPayload(st, uid);
  try {
    await setDoc(doc(fsDb, 'accounts', acc.accountId, 'connect', 'playback'), {
      ...payload,
      updatedAt: serverTimestamp()
    });
    lastConnectSig = JSON.stringify([payload.activeDeviceId, payload.playing, payload.track?.id || '', payload.pos, payload.queue.length, Math.round(payload.positionSec), payload.volume, payload.shuffle, payload.repeat]);
    lastConnectAt = Date.now();
    scheduleConnectHeartbeat(payload.playing);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `accounts/${acc.accountId}/connect/playback`);
    return false;
  }
}

function publishConnectPlayback(force = false) {
  clearTimeout(connectTimer);
  if (force) pendingForceConnect = true;
  if (!currentAccount?.accountId || !auth.currentUser) return;
  const delay = pendingForceConnect ? 0 : 280;
  connectTimer = setTimeout(async () => {
    if (!currentAccount?.accountId || !auth.currentUser) return;
    const forceNow = pendingForceConnect;
    pendingForceConnect = false;
    const st = window.__youfyAppBridge?.getConnectState?.();
    if (!st?.isOwner) {
      clearTimeout(connectHeartbeatTimer);
      return;
    }
    const uid = auth.currentUser.uid;
    const payload = buildConnectPayload(st, uid);
    const sig = JSON.stringify([payload.activeDeviceId, payload.playing, payload.track?.id || '', payload.pos, payload.queue.length, Math.round(payload.positionSec), payload.volume, payload.shuffle, payload.repeat]);
    const stale = payload.playing && (Date.now() - lastConnectAt >= 18 * 1000);
    if (!forceNow && !stale && sig === lastConnectSig) {
      scheduleConnectHeartbeat(payload.playing);
      return;
    }
    await writeConnectPlaybackNow(st);
  }, delay);
}

async function sendConnectCommand(cmd) {
  if (!currentAccount?.accountId || !cmd?.targetDeviceId || !cmd?.type) return false;
  try {
    const user = await ensureAnonUser();
    if (!user) return false;
    const docData = {
      id: 'cmd_' + randomHex(10),
      senderDeviceId: user.uid,
      senderLabel: getDeviceLabel(),
      targetDeviceId: String(cmd.targetDeviceId).slice(0, 128),
      type: cmd.type,
      updatedAt: serverTimestamp()
    };
    if (cmd.seekSec !== undefined && Number.isFinite(Number(cmd.seekSec))) {
      docData.seekSec = Math.max(0, Math.min(86400, Number(cmd.seekSec)));
    }
    if (cmd.volume !== undefined && Number.isFinite(Number(cmd.volume))) {
      docData.volume = Math.max(0, Math.min(100, Math.round(Number(cmd.volume))));
    }
    if (typeof cmd.shuffle === 'boolean') docData.shuffle = cmd.shuffle;
    if (['off', 'all', 'one'].includes(cmd.repeat)) docData.repeat = cmd.repeat;
    if (cmd.track !== undefined) docData.track = sanitizeConnectTrack(cmd.track);
    if (Array.isArray(cmd.queue)) {
      const sliced = windowSliceQueue(cmd.queue, cmd.pos || 0);
      docData.queue = sliced.queue;
      docData.pos = sliced.pos;
    } else if (cmd.pos !== undefined && Number.isFinite(Number(cmd.pos))) {
      docData.pos = Math.max(0, Math.min(100, Math.floor(Number(cmd.pos))));
    }
    await setDoc(doc(fsDb, 'accounts', currentAccount.accountId, 'connect', 'command'), docData);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `accounts/${currentAccount.accountId}/connect/command`);
    return false;
  }
}

async function touchOwnSession() {
  const uid = auth.currentUser?.uid;
  if (!uid || !currentAccount?.accountId) return;
  try {
    await updateDoc(doc(fsDb, 'accounts', currentAccount.accountId, 'sessions', uid), {
      proof: '',
      deviceLabel: getDeviceLabel(),
      lastSeen: serverTimestamp()
    });
  } catch (_) {}
}

function sendOfflineOnClose() {
  if (!currentAccount?.accountId || !auth.currentUser) return;
  const acc = currentAccount;
  const uid = auth.currentUser.uid;
  const st = window.__youfyAppBridge.getActivityState();
  const cst = window.__youfyAppBridge?.getConnectState?.();
  const shouldCloseActivity = Boolean(st.playing || lastPublishedPlaying);
  const shouldPauseConnect = Boolean(cst?.isOwner && cst?.playing && cst?.track?.id);
  if (!shouldCloseActivity && !shouldPauseConnect) return;
  const now = Date.now();
  if (now - lastSentOfflineAt < 1000) return;
  lastSentOfflineAt = now;
  lastActivitySig = '';
  lastPublishedPlaying = false;
  clearTimeout(activityTimer);
  clearTimeout(activityRetryTimer);
  clearTimeout(activityHeartbeatTimer);
  clearTimeout(connectTimer);
  clearTimeout(connectHeartbeatTimer);

  const validTrack = st.track && st.track.id ? st.track : null;
  const displayName = String((acc.displayName || '').trim() || acc.username).slice(0, 50);
  const toTrackMapValue = (t) => t
    ? {
        mapValue: {
          fields: {
            id: { stringValue: String(t.id) },
            title: { stringValue: String(t.title || '') },
            artist: { stringValue: String(t.artist || '') },
            cover: { stringValue: String(t.cover || '') }
          }
        }
      }
    : { nullValue: null };

  if (cachedIdToken) {
    const writes = [];
    if (shouldCloseActivity) {
      writes.push({
        update: {
          name: `projects/${firebaseConfig.projectId}/databases/(default)/documents/activity/${acc.accountId}`,
          fields: {
            accountId: { stringValue: acc.accountId },
            username: { stringValue: acc.username },
            displayName: { stringValue: displayName },
            playing: { booleanValue: false },
            track: toTrackMapValue(validTrack)
          }
        },
        updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
      });
    }
    if (shouldPauseConnect) {
      const cp = buildConnectPayload({ ...cst, playing: false }, uid);
      writes.push({
        update: {
          name: `projects/${firebaseConfig.projectId}/databases/(default)/documents/accounts/${acc.accountId}/connect/playback`,
          fields: {
            activeDeviceId: { stringValue: cp.activeDeviceId },
            activeDeviceLabel: { stringValue: cp.activeDeviceLabel },
            activeDeviceKind: { stringValue: cp.activeDeviceKind },
            playing: { booleanValue: false },
            track: toTrackMapValue(cp.track),
            queue: { arrayValue: { values: cp.queue.map(toTrackMapValue) } },
            pos: { integerValue: String(cp.pos) },
            positionSec: { doubleValue: cp.positionSec },
            durationSec: { doubleValue: cp.durationSec },
            volume: { integerValue: String(cp.volume) },
            shuffle: { booleanValue: cp.shuffle },
            repeat: { stringValue: cp.repeat }
          }
        },
        updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
      });
    }
    if (writes.length) {
      try {
        fetch(`https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents:commit`, {
          method: 'POST',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${cachedIdToken}`
          },
          body: JSON.stringify({ writes })
        }).catch(() => {});
      } catch (_) {}
    }
  }
  if (shouldCloseActivity) {
    try {
      setDoc(doc(fsDb, 'activity', acc.accountId), {
        accountId: acc.accountId,
        username: acc.username,
        displayName,
        playing: false,
        track: validTrack,
        updatedAt: serverTimestamp()
      }).catch(() => {});
    } catch (_) {}
  }
  if (shouldPauseConnect) {
    try {
      const cp = buildConnectPayload({ ...cst, playing: false }, uid);
      setDoc(doc(fsDb, 'accounts', acc.accountId, 'connect', 'playback'), {
        ...cp,
        updatedAt: serverTimestamp()
      }).catch(() => {});
    } catch (_) {}
  }
}

function subscribeFriendActivity(fid) {
  if (!fid || !friendsDocMap.has(fid) || friendActivityUnsubs.has(fid) || !auth.currentUser) return;
  const oldTimer = friendActivityRetryTimers.get(fid);
  if (oldTimer) {
    clearTimeout(oldTimer);
    friendActivityRetryTimers.delete(fid);
  }
  const unsubAct = onSnapshot(doc(fsDb, 'activity', fid), (aSnap) => {
    friendActivityFailCounts.set(fid, 0);
    storeFriendActivity(fid, aSnap.exists() ? aSnap.data() : null);
    pushFriendsToUI();
  }, async (err) => {
    if (friendActivityUnsubs.get(fid) === unsubAct) {
      friendActivityUnsubs.delete(fid);
    }
    try { unsubAct(); } catch (_) {}
    if (!friendsDocMap.has(fid) || !currentAccount?.accountId) return;
    const fails = (friendActivityFailCounts.get(fid) || 0) + 1;
    friendActivityFailCounts.set(fid, fails);
    if (err?.code === 'permission-denied') {
      await ensureUidMap(currentAccount.accountId, true);
    } else {
      handleFirestoreError(err, OperationType.GET, `activity/${fid}`);
    }
    if (!friendsDocMap.has(fid) || !currentAccount?.accountId || friendActivityUnsubs.has(fid)) return;
    const backoff = Math.min(30000, 1500 * Math.pow(2, Math.min(fails - 1, 4)));
    const timer = setTimeout(() => {
      friendActivityRetryTimers.delete(fid);
      if (friendsDocMap.has(fid) && currentAccount?.accountId) subscribeFriendActivity(fid);
    }, backoff);
    friendActivityRetryTimers.set(fid, timer);
  });
  friendActivityUnsubs.set(fid, unsubAct);
}

async function refreshFriendsActivity(force = false) {
  if (!currentAccount?.accountId) return;
  const now = Date.now();
  if (refreshFriendsBusy) return;
  if (!force && now - lastFriendsRefreshAt < 5000) return;
  refreshFriendsBusy = true;
  try {
    await ensureAnonUser();
    if (!currentAccount?.accountId) return;
    await ensureUidMap(currentAccount.accountId);
    if (!currentAccount?.accountId) return;
    if (!unsubFriends) {
      attachFriendsListeners(currentAccount);
      lastFriendsRefreshAt = Date.now();
      return;
    }
    for (const fid of friendsDocMap.keys()) {
      if (!friendActivityUnsubs.has(fid)) subscribeFriendActivity(fid);
    }
    const fids = Array.from(friendsDocMap.keys());
    if (!fids.length) {
      lastFriendsRefreshAt = Date.now();
      return;
    }
    lastFriendsRefreshAt = Date.now();
    const results = await Promise.allSettled(
      fids.map(async (fid) => {
        const snap = await getDocFromServer(doc(fsDb, 'activity', fid));
        return { fid, data: snap.exists() ? snap.data() : null };
      })
    );
    let updated = false;
    for (const r of results) {
      if (r.status === 'fulfilled' && friendsDocMap.has(r.value.fid)) {
        storeFriendActivity(r.value.fid, r.value.data);
        updated = true;
      }
    }
    if (updated) pushFriendsToUI();
  } catch (_) {
  } finally {
    refreshFriendsBusy = false;
  }
}

function attachFriendsListeners(acc) {
  stopFriendsListeners();
  if (!auth.currentUser || !acc?.accountId) return;
  unsubFriends = onSnapshot(collection(fsDb, 'accounts', acc.accountId, 'friends'), (snap) => {
    const nextIds = new Set();
    for (const d of snap.docs) {
      const data = d.data();
      nextIds.add(d.id);
      friendsDocMap.set(d.id, { accountId: d.id, username: data.username, displayName: data.displayName, inviteId: data.inviteId });
      subscribeFriendActivity(d.id);
    }
    for (const oldId of Array.from(friendsDocMap.keys())) {
      if (!nextIds.has(oldId)) {
        const rt = friendActivityRetryTimers.get(oldId);
        if (rt) { clearTimeout(rt); friendActivityRetryTimers.delete(oldId); }
        friendActivityFailCounts.delete(oldId);
        try { friendActivityUnsubs.get(oldId)?.(); } catch (_) {}
        friendActivityUnsubs.delete(oldId);
        friendsDocMap.delete(oldId);
        friendActMap.delete(oldId);
      }
    }
    pushFriendsToUI();
  }, (err) => {
    handleFirestoreError(err, OperationType.LIST, `accounts/${acc.accountId}/friends`);
  });
}

async function createFriendInvite() {
  if (!currentAccount?.accountId) return;
  try {
    await ensureAnonUser();
    const inviteId = 'finv_' + randomHex(10);
    await setDoc(doc(fsDb, 'friendInvites', inviteId), {
      inviteId,
      fromAccountId: currentAccount.accountId,
      fromUsername: currentAccount.username,
      fromDisplayName: String(currentAccount.displayName || currentAccount.username).slice(0, 50),
      status: 'active',
      createdAt: serverTimestamp()
    });
    const url = `${location.origin}${location.pathname}?friend=${encodeURIComponent(inviteId)}`;
    await window.__youfyAppBridge.shareLinkUrl(url);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'friendInvites');
    window.__youfyAppBridge.toast('Einladungslink konnte nicht erstellt werden');
  }
}

async function openFriendInvite(inviteId) {
  if (!inviteId) return;
  if (!currentAccount?.accountId) {
    try { sessionStorage.setItem('youfy.pendingFriendInvite', inviteId); } catch (_) {}
    return;
  }
  try {
    await ensureAnonUser();
    const snap = await getDoc(doc(fsDb, 'friendInvites', inviteId));
    if (!snap.exists() || snap.data().status !== 'active') {
      window.__youfyAppBridge.toast('Einladungslink ungültig oder abgelaufen');
      return;
    }
    const inv = snap.data();
    if (inv.fromAccountId === currentAccount.accountId) {
      window.__youfyAppBridge.toast('Das ist dein eigener Einladungslink');
      return;
    }
    if (friendsDocMap.has(inv.fromAccountId)) {
      window.__youfyAppBridge.toast(`Du bist bereits mit ${inv.fromDisplayName} befreundet`);
      return;
    }
    pendingFriendReq = inv;
    const name = inv.fromDisplayName || inv.fromUsername || 'Freund';
    const av = $('friendReqAv');
    av.textContent = (name.trim()[0] || '?').toUpperCase();
    const colors = ['#1ed760', '#6e6bf5', '#e8590c', '#d6336c', '#0c8599', '#7048e8'];
    let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    av.style.background = colors[h % colors.length];
    $('friendReqText').textContent = `${name} (@${inv.fromUsername}) hat dich angefragt, eure Höraktivität miteinander zu teilen.`;
    $('friendReqAcceptBtn').disabled = false;
    $('friendReqModal').hidden = false;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `friendInvites/${inviteId}`);
    window.__youfyAppBridge.toast('Einladung konnte nicht geladen werden');
  }
}

async function removeFriend(friendAccountId) {
  if (!currentAccount?.accountId || !friendAccountId) return;
  try {
    await ensureAnonUser();
    await ensureUidMap(currentAccount.accountId);
    const batch = writeBatch(fsDb);
    batch.delete(doc(fsDb, 'accounts', currentAccount.accountId, 'friends', friendAccountId));
    batch.delete(doc(fsDb, 'accounts', friendAccountId, 'friends', currentAccount.accountId));
    await batch.commit();
    window.__youfyAppBridge.toast('Freund entfernt');
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `accounts/${currentAccount.accountId}/friends/${friendAccountId}`);
    window.__youfyAppBridge.toast('Freund konnte nicht entfernt werden');
  }
}

/* ---------- Youfy Jam (Gemeinsam live hören) ---------- */
function saveActiveJamId(id) {
  const prev = activeJamId;
  activeJamId = id || '';
  try {
    if (activeJamId) sessionStorage.setItem('youfy.activeJamId', activeJamId);
    else sessionStorage.removeItem('youfy.activeJamId');
  } catch (_) {}
  if (!activeJamId && prev) {
    stopJamChatListeners(true);
  }
}

function stopJamChatListeners(notifyUI = true) {
  clearTimeout(jamTypingClearTimer);
  jamTypingClearTimer = 0;
  jamTypingSentAt = 0;
  jamTypingSentState = false;
  if (unsubJamChat) { try { unsubJamChat(); } catch (_) {} unsubJamChat = null; }
  if (unsubJamTyping) { try { unsubJamTyping(); } catch (_) {} unsubJamTyping = null; }
  jamChatSubId = '';
  if (notifyUI) {
    window.__youfyAppBridge?.onJamChatMessages?.([], '');
    window.__youfyAppBridge?.onJamTyping?.([], '');
  }
}

function ensureJamChatSubscriptions(jamId) {
  if (!jamId || !auth.currentUser || !currentAccount?.accountId) {
    stopJamChatListeners(true);
    return;
  }
  if (jamChatSubId === jamId && unsubJamChat && unsubJamTyping) return;
  stopJamChatListeners(true);
  jamChatSubId = jamId;

  const chatQuery = query(
    collection(fsDb, 'jams', jamId, 'chat'),
    orderBy('createdAt', 'desc'),
    limit(60)
  );
  unsubJamChat = onSnapshot(chatQuery, (snap) => {
    if (jamChatSubId !== jamId) return;
    const msgs = snap.docs.map(d => {
      const data = d.data() || {};
      const createdMs = data.createdAt?.toMillis
        ? data.createdAt.toMillis()
        : (typeof data.createdAt?.seconds === 'number'
          ? data.createdAt.seconds * 1000
          : (d.metadata?.hasPendingWrites ? Date.now() : 0));
      return {
        msgId: data.msgId || d.id,
        accountId: data.accountId || '',
        username: data.username || '',
        displayName: data.displayName || data.username || '',
        deviceId: data.deviceId || '',
        type: data.type === 'sound' ? 'sound' : 'text',
        text: data.text || '',
        soundId: data.soundId || '',
        createdMs,
        pending: Boolean(d.metadata?.hasPendingWrites)
      };
    });
    msgs.sort((a, b) => (a.createdMs || 0) - (b.createdMs || 0));
    window.__youfyAppBridge?.onJamChatMessages?.(msgs, jamId);
  }, (err) => {
    handleFirestoreError(err, OperationType.LIST, `jams/${jamId}/chat`);
  });

  const typingQuery = query(
    collection(fsDb, 'jams', jamId, 'typing'),
    limit(20)
  );
  unsubJamTyping = onSnapshot(typingQuery, (snap) => {
    if (jamChatSubId !== jamId) return;
    const list = snap.docs.map(d => {
      const data = d.data() || {};
      const updatedMs = data.updatedAt?.toMillis
        ? data.updatedAt.toMillis()
        : (typeof data.updatedAt?.seconds === 'number' ? data.updatedAt.seconds * 1000 : Date.now());
      return {
        accountId: data.accountId || d.id,
        username: data.username || '',
        displayName: data.displayName || data.username || '',
        deviceId: data.deviceId || '',
        isTyping: Boolean(data.isTyping),
        updatedMs
      };
    }).filter(x => x.isTyping);
    window.__youfyAppBridge?.onJamTyping?.(list, jamId);
  }, (err) => {
    handleFirestoreError(err, OperationType.LIST, `jams/${jamId}/typing`);
  });
}

async function setJamTyping(isTyping, force = false) {
  const jamId = activeJamId;
  const acc = currentAccount;
  if (!jamId || !acc?.accountId || !auth.currentUser) return false;
  const next = Boolean(isTyping);
  if (next) {
    clearTimeout(jamTypingClearTimer);
    jamTypingClearTimer = setTimeout(() => { setJamTyping(false, true); }, 3800);
    if (!force && jamTypingSentState && (Date.now() - jamTypingSentAt) < 2400) return true;
  } else {
    clearTimeout(jamTypingClearTimer);
    jamTypingClearTimer = 0;
    if (!force && !jamTypingSentState) return true;
  }
  jamTypingSentState = next;
  jamTypingSentAt = Date.now();
  try {
    const me = getJamActorMeta(acc);
    await setDoc(doc(fsDb, 'jams', jamId, 'typing', acc.accountId), {
      accountId: acc.accountId,
      username: acc.username,
      displayName: me.displayName,
      deviceId: getJamDeviceId(),
      isTyping: next,
      updatedAt: serverTimestamp()
    });
    return true;
  } catch (_) {
    return false;
  }
}

let jamFbLastSoundAt = 0;
let jamFbSoundTimes = [];
let jamFbSoundLockUntil = 0;
async function sendJamChatMessage(opts = {}) {
  const jamId = activeJamId;
  const acc = currentAccount;
  if (!jamId || !acc?.accountId) return null;
  const type = opts?.type === 'sound' ? 'sound' : 'text';
  const soundId = type === 'sound' ? String(opts?.soundId || '').trim() : '';
  const cleanText = String(opts?.text || '').trim().slice(0, 300);
  if (type === 'text' && !cleanText) return null;
  if (type === 'sound' && !['boo', 'like', 'clap', 'fire', 'laugh'].includes(soundId)) return null;
  if (type === 'sound') {
    const now = Date.now();
    jamFbSoundTimes = jamFbSoundTimes.filter(ts => (now - ts) < 15000);
    if (now < jamFbSoundLockUntil || (now - jamFbLastSoundAt) < 2200) return null;
    if (jamFbSoundTimes.length >= 3) {
      jamFbSoundLockUntil = now + 10000;
      return null;
    }
    jamFbLastSoundAt = now;
    jamFbSoundTimes.push(now);
  }
  try {
    await ensureAnonUser();
    await ensureUidMap(acc.accountId);
    const me = getJamActorMeta(acc);
    const msgId = 'msg_' + randomHex(10);
    const deviceId = getJamDeviceId();
    setJamTyping(false, true);
    await setDoc(doc(fsDb, 'jams', jamId, 'chat', msgId), {
      msgId,
      accountId: acc.accountId,
      username: acc.username,
      displayName: me.displayName,
      deviceId,
      type,
      text: cleanText,
      soundId,
      createdAt: serverTimestamp()
    });
    return { msgId, deviceId };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `jams/${jamId}/chat`);
    window.__youfyAppBridge?.toast?.('Nachricht konnte nicht gesendet werden');
    return null;
  }
}

const JAM_TAB_ID = 'tab_' + randomHex(8);
function getJamDeviceId() {
  const uid = auth.currentUser?.uid || '';
  return (uid ? `${uid}:${JAM_TAB_ID}` : JAM_TAB_ID).slice(0, 128);
}

function getJamActorMeta(acc) {
  return {
    accountId: acc.accountId,
    username: acc.username,
    displayName: String((acc.displayName || '').trim() || acc.username).slice(0, 50)
  };
}

function pushJamsToUI() {
  const accId = currentAccount?.accountId || '';
  const list = [];
  const seen = new Set();
  for (const [jamId, inv] of jamInvitesMap.entries()) {
    const jDoc = jamDocsMap.get(jamId) || null;
    if (jDoc?.status === 'ended') continue;
    if (inv.role === 'guest' && inv.status === 'declined') continue;
    seen.add(jamId);
    list.push({ jamId, invite: inv, jam: jDoc });
  }
  if (activeJamId && !seen.has(activeJamId) && jamDocsMap.has(activeJamId)) {
    const jDoc = jamDocsMap.get(activeJamId);
    if (jDoc && jDoc.status !== 'ended') {
      list.push({
        jamId: activeJamId,
        invite: {
          jamId: activeJamId,
          role: jDoc.hostAccountId === accId ? 'host' : 'guest',
          status: jDoc.status,
          fromAccountId: jDoc.hostAccountId,
          fromDisplayName: jDoc.hostDisplayName,
          toAccountId: accId,
          toDisplayName: currentAccount?.displayName || ''
        },
        jam: jDoc
      });
    }
  }
  list.sort((a, b) => {
    const al = (a.jam?.status === 'live' || a.jamId === activeJamId) ? 1 : 0;
    const bl = (b.jam?.status === 'live' || b.jamId === activeJamId) ? 1 : 0;
    if (al !== bl) return bl - al;
    const at = actUpdatedMs(a.jam || a.invite);
    const bt = actUpdatedMs(b.jam || b.invite);
    return bt - at;
  });
  window.__youfyAppBridge?.setJamList?.(list, activeJamId);
}

function showJamInviteModal(payload) {
  pendingJamInvite = payload;
  const name = payload.hostDisplayName || payload.hostUsername || 'Freund';
  const av = $('jamInviteAv');
  if (av) {
    av.textContent = (name.trim()[0] || 'J').toUpperCase();
    const colors = ['#1ed760', '#6e6bf5', '#e8590c', '#d6336c', '#0c8599', '#7048e8'];
    let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    av.style.background = colors[h % colors.length];
  }
  if ($('jamInviteTitle')) $('jamInviteTitle').textContent = payload.isLink ? 'Youfy Jam per Link' : 'Jam-Anfrage';
  if ($('jamInviteText')) {
    $('jamInviteText').textContent = payload.isLive
      ? `${name} hört gerade live in einem Youfy Jam. Möchtest du beitreten und gemeinsam steuern?`
      : `${name} hat dich zu einer gemeinsamen Jam-Session angefragt. Möchtest du beitreten?`;
  }
  if ($('jamInviteAcceptBtn')) $('jamInviteAcceptBtn').disabled = false;
  if ($('jamInviteModal')) $('jamInviteModal').hidden = false;
}

function maybeShowJamHostReadyModal(jamId, data) {
  if (!currentAccount?.accountId || !data || data.status !== 'waiting') return;
  if (data.hostAccountId !== currentAccount.accountId) return;
  const invited = Array.isArray(data.invitedAccountIds) ? data.invitedAccountIds : [];
  const accepted = Array.isArray(data.acceptedAccountIds) ? data.acceptedAccountIds : [];
  if (!invited.length || !invited.every(id => accepted.includes(id))) return;
  const sig = `${jamId}:${accepted.slice().sort().join(',')}`;
  if (dismissedHostReadySigs.has(sig)) return;
  if (!$('jamHostReadyModal').hidden && pendingJamHost?.sig === sig) return;
  const names = (Array.isArray(data.participants) ? data.participants : [])
    .filter(p => p?.accountId && p.accountId !== currentAccount.accountId)
    .map(p => p.displayName || p.username || 'Dein Freund');
  const nameTxt = names.length ? names.join(', ') : (jamInvitesMap.get(jamId)?.toDisplayName || 'Dein Freund');
  pendingJamHost = { jamId, sig };
  if ($('jamHostReadyAv')) $('jamHostReadyAv').textContent = (nameTxt.trim()[0] || 'J').toUpperCase();
  if ($('jamHostReadyText')) {
    $('jamHostReadyText').textContent = names.length > 1
      ? `${nameTxt} haben deine Jam-Anfrage angenommen. Möchtest du jetzt starten?`
      : `${nameTxt} hat deine Jam-Anfrage angenommen. Möchtest du den Jam jetzt starten?`;
  }
  if ($('jamHostStartBtn')) $('jamHostStartBtn').disabled = false;
  $('jamHostReadyModal').hidden = false;
}

function subscribeJamDoc(jamId) {
  if (!jamId || jamDocUnsubs.has(jamId) || !auth.currentUser || !currentAccount?.accountId) return;
  const unsub = onSnapshot(doc(fsDb, 'jams', jamId), (snap) => {
    const accId = currentAccount?.accountId || '';
    const uid = auth.currentUser?.uid || '';
    if (!snap.exists()) {
      jamDocsMap.delete(jamId);
      if (activeJamId === jamId) {
        saveActiveJamId('');
        window.__youfyAppBridge?.onJamEnded?.(jamId);
      }
      if (pendingJamHost?.jamId === jamId) { $('jamHostReadyModal').hidden = true; pendingJamHost = null; }
      if (pendingJamInvite?.jamId === jamId) { $('jamInviteModal').hidden = true; pendingJamInvite = null; }
      pushJamsToUI();
      return;
    }
    const raw = snap.data();
    const updatedMs = raw.updatedAt?.toMillis
      ? raw.updatedAt.toMillis()
      : (typeof raw.updatedAt?.seconds === 'number' ? raw.updatedAt.seconds * 1000 : Date.now());
    const data = { ...raw, updatedMs };
    jamDocsMap.set(jamId, data);

    if (data.status === 'ended') {
      if (activeJamId === jamId) {
        saveActiveJamId('');
        window.__youfyAppBridge?.onJamEnded?.(jamId, data);
      }
      if (pendingJamHost?.jamId === jamId) { $('jamHostReadyModal').hidden = true; pendingJamHost = null; }
      if (pendingJamInvite?.jamId === jamId) { $('jamInviteModal').hidden = true; pendingJamInvite = null; }
      if (jamInvitesMap.has(jamId) && accId) {
        deleteDoc(doc(fsDb, 'accounts', accId, 'jamInvites', jamId)).catch(() => {});
      }
      pushJamsToUI();
      return;
    }

    if (data.status === 'waiting') {
      maybeShowJamHostReadyModal(jamId, data);
    }

    const isParticipant = Array.isArray(data.participantIds) && data.participantIds.includes(accId);
    if (data.status === 'live' && isParticipant) {
      const inv = jamInvitesMap.get(jamId);
      const canAutoEnter = activeJamId === jamId
        || (!manuallyLeftJams.has(jamId) && (inv?.status === 'accepted' || (inv?.role === 'host' && data.hostAccountId === accId)));
      if (canAutoEnter) {
        if (activeJamId !== jamId) {
          saveActiveJamId(jamId);
          if (pendingJamHost?.jamId === jamId) { $('jamHostReadyModal').hidden = true; pendingJamHost = null; }
          if (pendingJamInvite?.jamId === jamId) { $('jamInviteModal').hidden = true; pendingJamInvite = null; }
        }
        ensureJamChatSubscriptions(jamId);
        window.__youfyAppBridge?.onJamSync?.(data, accId, getJamDeviceId());
      }
    } else if (activeJamId === jamId && !isParticipant) {
      saveActiveJamId('');
      window.__youfyAppBridge?.onJamEnded?.(jamId, data);
    }
    pushJamsToUI();
  }, () => {});
  jamDocUnsubs.set(jamId, unsub);
}

function buildJamBaseFields(acc, seed, status, extra = {}) {
  const uid = getJamDeviceId();
  const me = getJamActorMeta(acc);
  const sliced = windowSliceQueue(seed?.queue, seed?.pos);
  const track = sanitizeConnectTrack(seed?.track) || sliced.queue[sliced.pos] || null;
  const dur = Math.max(0, Math.min(86400, Number(seed?.durationSec) || 0));
  const posSec = Math.max(0, Math.min(dur > 0 ? dur : 86400, Number(seed?.positionSec) || 0));
  return {
    hostAccountId: acc.accountId,
    hostUsername: acc.username,
    hostDisplayName: me.displayName,
    status,
    inviteOpen: true,
    invitedAccountIds: [],
    acceptedAccountIds: [],
    declinedAccountIds: [],
    participantIds: [acc.accountId],
    participants: [me],
    playing: Boolean(status === 'live' && seed?.playing && track),
    track,
    queue: sliced.queue,
    pos: sliced.pos,
    positionSec: Math.round(posSec * 10) / 10,
    durationSec: Math.round(dur * 10) / 10,
    shuffle: !!seed?.shuffle,
    repeat: ['off', 'all', 'one'].includes(seed?.repeat) ? seed.repeat : 'off',
    lastActorAccountId: acc.accountId,
    lastActorDeviceId: uid,
    lastActorName: me.displayName.slice(0, 60),
    lastAction: String(extra.lastAction || (status === 'live' ? 'start' : 'invite')).slice(0, 80),
    ...extra
  };
}

async function requestFriendJam(friend) {
  if (!currentAccount?.accountId || !friend?.accountId) return window.__youfyAppBridge?.toast?.('Bitte zuerst anmelden');
  if (friend.accountId === currentAccount.accountId) return;
  try {
    await ensureAnonUser();
    const okMap = await ensureUidMap(currentAccount.accountId);
    if (!okMap) throw new Error('uidMap failed');
    const acc = currentAccount;
    const me = getJamActorMeta(acc);
    const jamId = 'jam_' + randomHex(8);
    const seed = window.__youfyAppBridge?.getJamSeedState?.() || {};
    const targetName = String(friend.displayName || friend.username || 'Freund').slice(0, 50);
    const jamPayload = buildJamBaseFields(acc, seed, 'waiting', {
      jamId,
      invitedAccountIds: [friend.accountId],
      acceptedAccountIds: [],
      declinedAccountIds: [],
      playing: false,
      lastAction: 'invite'
    });
    const batch = writeBatch(fsDb);
    batch.set(doc(fsDb, 'jams', jamId), { ...jamPayload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    batch.set(doc(fsDb, 'accounts', acc.accountId, 'jamInvites', jamId), {
      jamId, role: 'host', status: 'waiting',
      fromAccountId: acc.accountId, fromUsername: acc.username, fromDisplayName: me.displayName,
      toAccountId: friend.accountId, toDisplayName: targetName,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
    batch.set(doc(fsDb, 'accounts', friend.accountId, 'jamInvites', jamId), {
      jamId, role: 'guest', status: 'pending',
      fromAccountId: acc.accountId, fromUsername: acc.username, fromDisplayName: me.displayName,
      toAccountId: friend.accountId, toDisplayName: targetName,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
    await batch.commit();
    manuallyLeftJams.delete(jamId);
    window.__youfyAppBridge?.toast?.(`Jam-Anfrage an ${targetName} gesendet`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'jams');
    window.__youfyAppBridge?.toast?.('Jam-Anfrage konnte nicht gesendet werden');
  }
}

async function createJamLink() {
  if (!currentAccount?.accountId) return window.__youfyAppBridge?.toast?.('Bitte zuerst anmelden');
  try {
    await ensureAnonUser();
    await ensureUidMap(currentAccount.accountId);
    const acc = currentAccount;
    const me = getJamActorMeta(acc);
    const jamId = 'jam_' + randomHex(8);
    const seed = window.__youfyAppBridge?.getJamSeedState?.() || {};
    const jamPayload = buildJamBaseFields(acc, seed, 'live', {
      jamId,
      invitedAccountIds: [],
      acceptedAccountIds: [acc.accountId],
      declinedAccountIds: [],
      lastAction: 'startLink'
    });
    const batch = writeBatch(fsDb);
    batch.set(doc(fsDb, 'jams', jamId), { ...jamPayload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    batch.set(doc(fsDb, 'accounts', acc.accountId, 'jamInvites', jamId), {
      jamId, role: 'host', status: 'live',
      fromAccountId: acc.accountId, fromUsername: acc.username, fromDisplayName: me.displayName,
      toAccountId: acc.accountId, toDisplayName: me.displayName,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
    await batch.commit();
    manuallyLeftJams.delete(jamId);
    saveActiveJamId(jamId);
    subscribeJamDoc(jamId);
    const url = `${location.origin}${location.pathname}?jam=${encodeURIComponent(jamId)}`;
    await window.__youfyAppBridge?.shareLinkUrl?.(url);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'jams');
    window.__youfyAppBridge?.toast?.('Jam-Link konnte nicht erstellt werden');
  }
}

async function shareJamLink(jamId) {
  if (!jamId) return;
  const url = `${location.origin}${location.pathname}?jam=${encodeURIComponent(jamId)}`;
  await window.__youfyAppBridge?.shareLinkUrl?.(url);
}

async function openJamInviteLink(jamId) {
  if (!jamId) return;
  if (!currentAccount?.accountId) {
    try { sessionStorage.setItem('youfy.pendingJamInvite', jamId); } catch (_) {}
    return;
  }
  try {
    await ensureAnonUser();
    await ensureUidMap(currentAccount.accountId);
    const snap = await getDoc(doc(fsDb, 'jams', jamId));
    if (!snap.exists() || snap.data().status === 'ended') {
      window.__youfyAppBridge?.toast?.('Dieser Jam wurde bereits beendet');
      return;
    }
    const j = snap.data();
    const accId = currentAccount.accountId;
    if (j.hostAccountId === accId || (Array.isArray(j.participantIds) && j.participantIds.includes(accId))) {
      manuallyLeftJams.delete(jamId);
      subscribeJamDoc(jamId);
      if (j.status === 'live') {
        saveActiveJamId(jamId);
        window.__youfyAppBridge?.onJamSync?.({ ...j, updatedMs: Date.now() }, accId, getJamDeviceId(), true);
        window.__youfyAppBridge?.toast?.('Du bist wieder im Jam');
      } else {
        window.__youfyAppBridge?.toast?.('Dieser Jam wartet bereits unter „Wartende Jams“');
      }
      return;
    }
    showJamInviteModal({
      jamId,
      hostDisplayName: j.hostDisplayName || j.hostUsername || 'Freund',
      hostUsername: j.hostUsername || '',
      fromAccountId: j.hostAccountId,
      isLive: j.status === 'live',
      isLink: true
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `jams/${jamId}`);
    window.__youfyAppBridge?.toast?.('Jam konnte nicht geladen werden');
  }
}

async function respondJamInvite(jamId, accept) {
  if (!jamId || !currentAccount?.accountId) return;
  const acc = currentAccount;
  const me = getJamActorMeta(acc);
  try {
    await ensureAnonUser();
    await ensureUidMap(acc.accountId);
    let finalJam = null;
    await runTransaction(fsDb, async (tx) => {
      const jRef = doc(fsDb, 'jams', jamId);
      const jSnap = await tx.get(jRef);
      if (!jSnap.exists() || jSnap.data().status === 'ended') throw new Error('ended');
      const d = jSnap.data();
      const accepted = new Set(Array.isArray(d.acceptedAccountIds) ? d.acceptedAccountIds : []);
      const declined = new Set(Array.isArray(d.declinedAccountIds) ? d.declinedAccountIds : []);
      const partIds = new Set(Array.isArray(d.participantIds) ? d.participantIds : []);
      let parts = Array.isArray(d.participants) ? d.participants.filter(p => p?.accountId !== acc.accountId) : [];
      if (accept) {
        accepted.add(acc.accountId);
        declined.delete(acc.accountId);
        partIds.add(acc.accountId);
        parts.push(me);
      } else {
        accepted.delete(acc.accountId);
        declined.add(acc.accountId);
        partIds.delete(acc.accountId);
      }
      const nextPatch = {
        acceptedAccountIds: [...accepted].slice(0, 20),
        declinedAccountIds: [...declined].slice(0, 20),
        participantIds: [...partIds].slice(0, 20),
        participants: parts.slice(0, 20),
        lastActorAccountId: acc.accountId,
        lastActorDeviceId: getJamDeviceId(),
        lastActorName: me.displayName.slice(0, 60),
        lastAction: accept ? 'join' : 'decline',
        updatedAt: serverTimestamp()
      };
      tx.update(jRef, nextPatch);
      finalJam = { ...d, ...nextPatch };
    });

    const invRef = doc(fsDb, 'accounts', acc.accountId, 'jamInvites', jamId);
    const invSnap = await getDoc(invRef);
    const targetStatus = accept ? (finalJam?.status === 'live' ? 'live' : 'accepted') : 'declined';
    if (invSnap.exists()) {
      await updateDoc(invRef, { status: targetStatus, updatedAt: serverTimestamp() });
    } else if (finalJam) {
      await setDoc(invRef, {
        jamId,
        role: finalJam.hostAccountId === acc.accountId ? 'host' : 'guest',
        status: targetStatus,
        fromAccountId: finalJam.hostAccountId,
        fromUsername: finalJam.hostUsername,
        fromDisplayName: finalJam.hostDisplayName,
        toAccountId: acc.accountId,
        toDisplayName: me.displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    if (accept && finalJam) {
      manuallyLeftJams.delete(jamId);
      subscribeJamDoc(jamId);
      if (finalJam.status === 'live') {
        saveActiveJamId(jamId);
        window.__youfyAppBridge?.onJamSync?.({ ...finalJam, updatedMs: Date.now() }, acc.accountId, getJamDeviceId());
        window.__youfyAppBridge?.toast?.(`Du hörst jetzt mit ${finalJam.hostDisplayName}`);
      } else {
        window.__youfyAppBridge?.toast?.('Beigetreten – zu finden unter „Wartende Jams“');
      }
    } else {
      window.__youfyAppBridge?.toast?.('Jam-Anfrage abgelehnt');
    }
  } catch (err) {
    if (err?.message === 'ended') {
      window.__youfyAppBridge?.toast?.('Dieser Jam wurde bereits beendet');
      try { await deleteDoc(doc(fsDb, 'accounts', acc.accountId, 'jamInvites', jamId)); } catch (_) {}
    } else {
      handleFirestoreError(err, OperationType.UPDATE, `jams/${jamId}`);
      window.__youfyAppBridge?.toast?.('Jam-Antwort fehlgeschlagen');
    }
  }
}

async function startWaitingJam(jamId) {
  if (!jamId || !currentAccount?.accountId) return;
  const acc = currentAccount;
  const me = getJamActorMeta(acc);
  const uid = getJamDeviceId();
  try {
    await ensureAnonUser();
    await ensureUidMap(acc.accountId);
    const seed = window.__youfyAppBridge?.getJamSeedState?.() || {};
    const sliced = windowSliceQueue(seed?.queue, seed?.pos);
    const seedTrack = sanitizeConnectTrack(seed?.track) || sliced.queue[sliced.pos] || null;
    let startedDoc = null;
    await runTransaction(fsDb, async (tx) => {
      const jRef = doc(fsDb, 'jams', jamId);
      const jSnap = await tx.get(jRef);
      if (!jSnap.exists() || jSnap.data().status === 'ended') throw new Error('ended');
      const d = jSnap.data();
      const useSeed = Boolean(seedTrack && (seed?.playing || !d.track));
      const track = useSeed ? seedTrack : (d.track || null);
      const queue = useSeed ? sliced.queue : (d.queue || []);
      const pos = useSeed ? sliced.pos : (d.pos || 0);
      const dur = useSeed ? Math.max(0, Math.min(86400, Number(seed?.durationSec) || 0)) : (d.durationSec || 0);
      const posSec = useSeed ? Math.max(0, Math.min(dur > 0 ? dur : 86400, Number(seed?.positionSec) || 0)) : (d.positionSec || 0);
      const patch = {
        status: 'live',
        playing: Boolean(track),
        track,
        queue,
        pos,
        positionSec: Math.round(posSec * 10) / 10,
        durationSec: Math.round(dur * 10) / 10,
        shuffle: Boolean(useSeed ? seed?.shuffle : d.shuffle),
        repeat: ['off', 'all', 'one'].includes(useSeed ? seed?.repeat : d.repeat) ? (useSeed ? seed.repeat : d.repeat) : 'off',
        lastActorAccountId: acc.accountId,
        lastActorDeviceId: uid,
        lastActorName: me.displayName.slice(0, 60),
        lastAction: 'start',
        updatedAt: serverTimestamp()
      };
      tx.update(jRef, patch);
      startedDoc = { ...d, ...patch };
    });
    const invRef = doc(fsDb, 'accounts', acc.accountId, 'jamInvites', jamId);
    updateDoc(invRef, { status: 'live', updatedAt: serverTimestamp() }).catch(() => {});
    if ($('jamHostReadyModal')) $('jamHostReadyModal').hidden = true;
    pendingJamHost = null;
    manuallyLeftJams.delete(jamId);
    saveActiveJamId(jamId);
    subscribeJamDoc(jamId);
    if (startedDoc) {
      window.__youfyAppBridge?.onJamSync?.({ ...startedDoc, updatedMs: Date.now() }, acc.accountId, uid);
    }
    window.__youfyAppBridge?.toast?.('Youfy Jam gestartet!');
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `jams/${jamId}`);
    window.__youfyAppBridge?.toast?.('Jam konnte nicht gestartet werden');
  }
}

async function cancelOrLeaveJam(jamId) {
  if (!jamId || !currentAccount?.accountId) return;
  const acc = currentAccount;
  const me = getJamActorMeta(acc);
  const uid = getJamDeviceId();
  const jDoc = jamDocsMap.get(jamId);
  const invDoc = jamInvitesMap.get(jamId);
  const isHost = (jDoc?.hostAccountId === acc.accountId) || (invDoc?.role === 'host');
  manuallyLeftJams.add(jamId);
  if (activeJamId === jamId) {
    saveActiveJamId('');
    window.__youfyAppBridge?.onJamEnded?.(jamId, isHost ? { status: 'ended', manualLocal: true } : undefined);
  }
  try {
    await ensureAnonUser();
    await ensureUidMap(acc.accountId);
    if (isHost) {
      try {
        await updateDoc(doc(fsDb, 'jams', jamId), {
          status: 'ended',
          playing: false,
          lastActorAccountId: acc.accountId,
          lastActorDeviceId: uid,
          lastActorName: me.displayName.slice(0, 60),
          lastAction: 'end',
          updatedAt: serverTimestamp()
        });
      } catch (_) {}
      if (invDoc?.toAccountId && invDoc.toAccountId !== acc.accountId) {
        try { await deleteDoc(doc(fsDb, 'accounts', invDoc.toAccountId, 'jamInvites', jamId)); } catch (_) {}
      }
      window.__youfyAppBridge?.toast?.('Jam beendet');
    } else {
      try {
        await runTransaction(fsDb, async (tx) => {
          const jRef = doc(fsDb, 'jams', jamId);
          const s = await tx.get(jRef);
          if (!s.exists()) return;
          const d = s.data();
          tx.update(jRef, {
            acceptedAccountIds: (d.acceptedAccountIds || []).filter(x => x !== acc.accountId),
            participantIds: (d.participantIds || []).filter(x => x !== acc.accountId),
            participants: (d.participants || []).filter(p => p?.accountId !== acc.accountId),
            lastActorAccountId: acc.accountId,
            lastActorDeviceId: uid,
            lastActorName: me.displayName.slice(0, 60),
            lastAction: 'leave',
            updatedAt: serverTimestamp()
          });
        });
      } catch (_) {}
      window.__youfyAppBridge?.toast?.('Jam verlassen');
    }
    try { await deleteDoc(doc(fsDb, 'accounts', acc.accountId, 'jamInvites', jamId)); } catch (_) {}
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `jams/${jamId}`);
  }
  pushJamsToUI();
}

async function publishJamState(seed, actionLabel = 'sync') {
  if (!activeJamId || !currentAccount?.accountId || !auth.currentUser) return false;
  const jamId = activeJamId;
  const acc = currentAccount;
  const me = getJamActorMeta(acc);
  const uid = getJamDeviceId();
  const sliced = windowSliceQueue(seed?.queue, seed?.pos);
  const track = sanitizeConnectTrack(seed?.track) || sliced.queue[sliced.pos] || null;
  const dur = Math.max(0, Math.min(86400, Number(seed?.durationSec) || 0));
  const posSec = Math.max(0, Math.min(dur > 0 ? dur : 86400, Number(seed?.positionSec) || 0));
  try {
    await updateDoc(doc(fsDb, 'jams', jamId), {
      playing: Boolean(seed?.playing && track),
      track,
      queue: sliced.queue,
      pos: sliced.pos,
      positionSec: Math.round(posSec * 10) / 10,
      durationSec: Math.round(dur * 10) / 10,
      shuffle: !!seed?.shuffle,
      repeat: ['off', 'all', 'one'].includes(seed?.repeat) ? seed.repeat : 'off',
      lastActorAccountId: acc.accountId,
      lastActorDeviceId: uid,
      lastActorName: me.displayName.slice(0, 60),
      lastAction: String(actionLabel || 'sync').slice(0, 80),
      updatedAt: serverTimestamp()
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `jams/${jamId}`);
    return false;
  }
}

const DIRTY_KEY = 'youfy.dirtySync';
const isDirtySync = () => { try { return localStorage.getItem(DIRTY_KEY) === '1'; } catch (_) { return false; } };
const setDirtySync = (v) => { try { if (v) localStorage.setItem(DIRTY_KEY, '1'); else localStorage.removeItem(DIRTY_KEY); } catch (_) {} };
let retrySyncTimer = 0;

function attachAccountListeners(acc) {
  stopListeners();
  const uid = auth.currentUser?.uid;
  if (!uid || !acc?.accountId) return;

  const accRef = doc(fsDb, 'accounts', acc.accountId);
  unsubAccount = onSnapshot(accRef, (snap) => {
    if (!snap.exists()) return;
    const data = snap.data();
    if (data.displayName && data.displayName !== acc.displayName) {
      saveLocalAccount({ ...acc, displayName: data.displayName });
      publishActivity(true);
    }
    applyingRemote = true;
    try {
      if (isDirtySync()) {
        window.__youfyAppBridge.mergeRemoteState(data);
        scheduleSync(150);
      } else {
        window.__youfyAppBridge.applyRemoteState(data);
      }
    } finally {
      applyingRemote = false;
    }
  }, (err) => {
    handleFirestoreError(err, OperationType.GET, `accounts/${acc.accountId}`);
  });

  const reqQuery = query(
    collection(fsDb, 'accounts', acc.accountId, 'loginRequests'),
    where('status', 'in', ['pending', 'ready']),
    limit(5)
  );
  unsubRequests = onSnapshot(reqQuery, async (snap) => {
    let activeReq = null;
    for (const d of snap.docs) {
      const data = d.data();
      if (data.requesterUid === uid || dismissedReqIds.has(d.id)) continue;
      if (data.status === 'pending') {
        const reqRef = doc(fsDb, 'accounts', acc.accountId, 'loginRequests', d.id);
        try {
          const newCode = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
          const codeHash = await sha256Hex(newCode);
          await runTransaction(fsDb, async (tx) => {
            const fresh = await tx.get(reqRef);
            if (!fresh.exists() || fresh.data().status !== 'pending') return;
            tx.update(reqRef, {
              status: 'ready',
              code: newCode,
              codeHash,
              respondedBy: uid,
              updatedAt: serverTimestamp()
            });
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `accounts/${acc.accountId}/loginRequests/${d.id}`);
        }
        return;
      }
      if (data.status === 'ready' && data.code) {
        activeReq = { id: d.id, ...data };
        break;
      }
    }
    if (activeReq) {
      currentAlertReqId = activeReq.id;
      $('loginAlertDevice').textContent = `Ein anderes Gerät (${activeReq.deviceLabel || 'Unbekannt'}) möchte sich bei deinem Konto anmelden.`;
      $('loginAlertCode').textContent = `${activeReq.code.slice(0, 3)} ${activeReq.code.slice(3)}`;
      setLoginAlertOpen(true);
    } else {
      setLoginAlertOpen(false);
      currentAlertReqId = null;
    }
  }, (err) => {
    handleFirestoreError(err, OperationType.LIST, `accounts/${acc.accountId}/loginRequests`);
  });

  attachFriendsListeners(acc);

  unsubSessions = onSnapshot(collection(fsDb, 'accounts', acc.accountId, 'sessions'), (snap) => {
    const list = snap.docs.map(d => {
      const data = d.data() || {};
      return {
        uid: d.id,
        deviceLabel: data.deviceLabel || 'Gerät',
        lastSeenMs: data.lastSeen?.toMillis ? data.lastSeen.toMillis() : (typeof data.lastSeen?.seconds === 'number' ? data.lastSeen.seconds * 1000 : 0)
      };
    });
    window.__youfyAppBridge?.setConnectDevices?.(list, uid);
  }, (err) => {
    handleFirestoreError(err, OperationType.LIST, `accounts/${acc.accountId}/sessions`);
  });

  unsubConnectPlayback = onSnapshot(doc(fsDb, 'accounts', acc.accountId, 'connect', 'playback'), (snap) => {
    const data = snap.exists() ? snap.data() : null;
    window.__youfyAppBridge?.onConnectPlayback?.(data, uid);
  }, (err) => {
    handleFirestoreError(err, OperationType.GET, `accounts/${acc.accountId}/connect/playback`);
  });

  unsubConnectCommand = onSnapshot(doc(fsDb, 'accounts', acc.accountId, 'connect', 'command'), (snap) => {
    if (!snap.exists()) return;
    window.__youfyAppBridge?.onConnectCommand?.(snap.data(), uid);
  }, (err) => {
    handleFirestoreError(err, OperationType.GET, `accounts/${acc.accountId}/connect/command`);
  });

  unsubJamInvites = onSnapshot(collection(fsDb, 'accounts', acc.accountId, 'jamInvites'), (snap) => {
    const nextIds = new Set();
    let pendingGuest = null;
    for (const d of snap.docs) {
      const inv = d.data() || {};
      nextIds.add(d.id);
      jamInvitesMap.set(d.id, inv);
      subscribeJamDoc(d.id);
      if (inv.role === 'guest' && inv.status === 'pending' && !dismissedJamInviteIds.has(d.id) && !pendingGuest) {
        pendingGuest = inv;
      }
    }
    for (const oldId of Array.from(jamInvitesMap.keys())) {
      if (!nextIds.has(oldId)) {
        jamInvitesMap.delete(oldId);
        if (activeJamId !== oldId) {
          try { jamDocUnsubs.get(oldId)?.(); } catch (_) {}
          jamDocUnsubs.delete(oldId);
          jamDocsMap.delete(oldId);
        }
      }
    }
    if (pendingGuest && $('jamInviteModal')?.hidden) {
      const j = jamDocsMap.get(pendingGuest.jamId);
      if (!j || j.status !== 'ended') {
        showJamInviteModal({
          jamId: pendingGuest.jamId,
          hostDisplayName: pendingGuest.fromDisplayName,
          hostUsername: pendingGuest.fromUsername,
          fromAccountId: pendingGuest.fromAccountId,
          isLive: j?.status === 'live',
          isLink: false
        });
      }
    }
    pushJamsToUI();
  }, (err) => {
    handleFirestoreError(err, OperationType.LIST, `accounts/${acc.accountId}/jamInvites`);
  });

  if (activeJamId) subscribeJamDoc(activeJamId);

  unsubListeningStats = onSnapshot(doc(fsDb, 'accounts', acc.accountId, 'stats', 'listening'), (snap) => {
    currentListeningStats = snap.exists() ? normalizeListeningStats(snap.data()) : null;
    window.__youfyAppBridge?.setListeningStats?.(currentListeningStats);
  }, (err) => {
    handleFirestoreError(err, OperationType.GET, `accounts/${acc.accountId}/stats/listening`);
  });

  touchOwnSession();
  sessionHeartbeatTimer = setInterval(() => {
    if (document.visibilityState === 'visible') touchOwnSession();
  }, 120 * 1000);
}

function normalizeListeningStats(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const fallbackYear = new Date().getFullYear();
  const year = Math.max(2024, Math.min(2100, Math.round(Number(raw.year || fallbackYear))));
  return {
    totalSeconds: Math.max(0, Math.min(1000000000, Math.round(Number(raw.totalSeconds || 0)))),
    year,
    q1Seconds: Math.max(0, Math.min(100000000, Math.round(Number(raw.q1Seconds || 0)))),
    q2Seconds: Math.max(0, Math.min(100000000, Math.round(Number(raw.q2Seconds || 0)))),
    q3Seconds: Math.max(0, Math.min(100000000, Math.round(Number(raw.q3Seconds || 0)))),
    q4Seconds: Math.max(0, Math.min(100000000, Math.round(Number(raw.q4Seconds || 0))))
  };
}

async function recordListeningTime(deltaObj) {
  if (!currentAccount?.accountId || !auth.currentUser) return false;
  const totalDelta = Math.max(0, Math.min(86400, Math.round(Number(deltaObj?.total || 0))));
  const rawQ = Array.isArray(deltaObj?.q) ? deltaObj.q : [0, 0, 0, 0];
  const qDelta = [0, 1, 2, 3].map(i => Math.max(0, Math.min(86400, Math.round(Number(rawQ[i] || 0)))));
  const qSum = qDelta[0] + qDelta[1] + qDelta[2] + qDelta[3];
  const addTotal = Math.max(totalDelta, qSum);
  if (addTotal <= 0) return true;
  const nowYear = new Date().getFullYear();
  const targetYear = Math.max(2024, Math.min(2100, Math.round(Number(deltaObj?.year || nowYear))));
  const accId = currentAccount.accountId;
  const ref = doc(fsDb, 'accounts', accId, 'stats', 'listening');
  try {
    const savedStats = await runTransaction(fsDb, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        const next = {
          totalSeconds: Math.min(1000000000, addTotal),
          year: targetYear,
          q1Seconds: Math.min(100000000, qDelta[0]),
          q2Seconds: Math.min(100000000, qDelta[1]),
          q3Seconds: Math.min(100000000, qDelta[2]),
          q4Seconds: Math.min(100000000, qDelta[3])
        };
        tx.set(ref, { ...next, updatedAt: serverTimestamp() });
        return next;
      }
      const cur = normalizeListeningStats(snap.data()) || {
        totalSeconds: 0, year: targetYear, q1Seconds: 0, q2Seconds: 0, q3Seconds: 0, q4Seconds: 0
      };
      const nextTotal = Math.min(1000000000, cur.totalSeconds + addTotal);
      if (targetYear > cur.year) {
        const next = {
          totalSeconds: nextTotal,
          year: targetYear,
          q1Seconds: Math.min(100000000, qDelta[0]),
          q2Seconds: Math.min(100000000, qDelta[1]),
          q3Seconds: Math.min(100000000, qDelta[2]),
          q4Seconds: Math.min(100000000, qDelta[3])
        };
        tx.update(ref, { ...next, updatedAt: serverTimestamp() });
        return next;
      }
      if (targetYear === cur.year) {
        const next = {
          totalSeconds: nextTotal,
          year: cur.year,
          q1Seconds: Math.min(100000000, cur.q1Seconds + qDelta[0]),
          q2Seconds: Math.min(100000000, cur.q2Seconds + qDelta[1]),
          q3Seconds: Math.min(100000000, cur.q3Seconds + qDelta[2]),
          q4Seconds: Math.min(100000000, cur.q4Seconds + qDelta[3])
        };
        tx.update(ref, {
          totalSeconds: next.totalSeconds,
          q1Seconds: next.q1Seconds,
          q2Seconds: next.q2Seconds,
          q3Seconds: next.q3Seconds,
          q4Seconds: next.q4Seconds,
          updatedAt: serverTimestamp()
        });
        return next;
      }
      const next = { ...cur, totalSeconds: nextTotal };
      tx.update(ref, { totalSeconds: nextTotal, updatedAt: serverTimestamp() });
      return next;
    });
    currentListeningStats = savedStats;
    window.__youfyAppBridge?.setListeningStats?.(savedStats);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `accounts/${accId}/stats/listening`);
    return false;
  }
}

let appEntered = false;
async function pushToCloud() {
  if (!currentAccount?.accountId) return false;
  try {
    const user = await ensureAnonUser();
    if (!user) return false;
    const payload = buildLibraryPayload(window.__youfyAppBridge.getState());
    await updateDoc(doc(fsDb, 'accounts', currentAccount.accountId), {
      ...payload,
      updatedAt: serverTimestamp()
    });
    setDirtySync(false);
    clearTimeout(retrySyncTimer);
    if (!unsubAccount && currentAccount?.accountId) {
      await ensureUidMap(currentAccount.accountId);
      if (currentAccount?.accountId) attachAccountListeners(currentAccount);
    }
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `accounts/${currentAccount.accountId}`);
    clearTimeout(retrySyncTimer);
    retrySyncTimer = setTimeout(() => { if (isDirtySync()) pushToCloud(); }, 15000);
    return false;
  }
}

async function enterApp(acc, opts = {}) {
  saveLocalAccount(acc);
  revealAppFromAuthGate();
  if (auth.currentUser && !opts.offline) {
    await ensureUidMap(acc.accountId);
    if (currentAccount?.accountId !== acc.accountId) return;
    attachAccountListeners(acc);
    if (isDirtySync()) pushToCloud();
    window.__youfyAppBridge?.flushListeningTime?.(true);
    publishActivity(true);
  }
}

function scheduleSync(delay = 600) {
  if (applyingRemote) return;
  setDirtySync(true);
  if (!currentAccount?.accountId) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { pushToCloud(); }, delay);
}

async function resumeCloudSync() {
  if (!currentAccount?.accountId) return;
  try {
    await ensureAnonUser();
    if (!currentAccount?.accountId) return;
    await ensureUidMap(currentAccount.accountId);
  } catch (_) {}
  if (!currentAccount?.accountId) return;
  if (isDirtySync()) await pushToCloud();
  if (!unsubAccount) attachAccountListeners(currentAccount);
  else {
    refreshFriendsActivity(false);
    touchOwnSession();
  }
  window.__youfyAppBridge?.flushListeningTime?.(true);
  publishActivity(true);
  publishConnectPlayback(true);
}
window.addEventListener('online', () => { resumeCloudSync(); });
window.addEventListener('pageshow', () => { resumeCloudSync(); });
window.addEventListener('pagehide', sendOfflineOnClose);
window.addEventListener('beforeunload', sendOfflineOnClose);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') resumeCloudSync();
});

async function completeLogin(accountId, username, displayName, cleanupReqId = '') {
  const accSnap = await getDoc(doc(fsDb, 'accounts', accountId));
  if (!accSnap.exists()) throw new Error('Konto konnte nicht geladen werden.');
  const accData = accSnap.data();

  let hadLocalAdditions = false;
  applyingRemote = true;
  try {
    const res = window.__youfyAppBridge.mergeRemoteState(accData);
    hadLocalAdditions = !!res?.changedRemote;
  } finally {
    applyingRemote = false;
  }

  if (hadLocalAdditions || isDirtySync()) {
    setDirtySync(true);
    try {
      const payload = buildLibraryPayload(window.__youfyAppBridge.getState());
      await updateDoc(doc(fsDb, 'accounts', accountId), {
        ...payload,
        updatedAt: serverTimestamp()
      });
      setDirtySync(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `accounts/${accountId}`);
    }
  } else {
    setDirtySync(false);
  }

  const uid = auth.currentUser?.uid;
  try {
    if (uid) {
      await updateDoc(doc(fsDb, 'accounts', accountId, 'sessions', uid), {
        proof: '',
        deviceLabel: getDeviceLabel(),
        lastSeen: serverTimestamp()
      });
    }
    await updateDoc(doc(fsDb, 'usernames', username), {
      activeDeviceCount: increment(1),
      updatedAt: serverTimestamp()
    });
    if (cleanupReqId) {
      await deleteDoc(doc(fsDb, 'accounts', accountId, 'loginRequests', cleanupReqId));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `usernames/${username}`);
  }

  enterApp({ accountId, username, displayName: accData.displayName || displayName });
}

async function logout() {
  const acc = currentAccount;
  const uid = auth.currentUser?.uid;
  stopListeners(true);
  if (acc && uid) {
    try {
      await updateDoc(doc(fsDb, 'activity', acc.accountId), { playing: false, updatedAt: serverTimestamp() });
    } catch (_) {}
    try { await deleteDoc(doc(fsDb, 'uidMap', uid)); } catch (_) {}
    try {
      const uRef = doc(fsDb, 'usernames', acc.username);
      await runTransaction(fsDb, async (tx) => {
        const uSnap = await tx.get(uRef);
        if (!uSnap.exists()) return;
        const curCount = Number(uSnap.data().activeDeviceCount || 0);
        tx.update(uRef, {
          activeDeviceCount: Math.max(0, curCount - 1),
          updatedAt: serverTimestamp()
        });
      });
    } catch (_) {}
    try {
      await deleteDoc(doc(fsDb, 'accounts', acc.accountId, 'sessions', uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `accounts/${acc.accountId}/sessions/${uid}`);
    }
  }
  saveLocalAccount(null);
  saveActiveJamId('');
  pendingLogin = null;
  appEntered = false;
  lastActivitySig = '';
  clearTimeout(retrySyncTimer);
  dismissedReqIds.clear();
  dismissedJamInviteIds.clear();
  dismissedHostReadySigs.clear();
  manuallyLeftJams.clear();
  for (const id of ['regName', 'regUser', 'regPass', 'regPass2', 'loginUserIn', 'loginCodeIn', 'loginPassIn']) {
    if ($(id)) $(id).value = '';
  }
  window.__youfyAppBridge.resetLocalState();
  showAuthView('authRegisterView');
}

window.YoufyFB = {
  scheduleSync,
  logout,
  getAccount: () => currentAccount,
  getOwnUid: () => auth.currentUser?.uid || '',
  getDeviceLabel,
  getDeviceKind,
  createFriendInvite,
  openFriendInvite,
  removeFriend,
  publishActivity,
  publishConnectPlayback,
  writeConnectPlaybackNow,
  sendConnectCommand,
  refreshFriends: () => refreshFriendsActivity(false),
  requestFriendJam,
  createJamLink,
  openJamInviteLink,
  respondJamInvite,
  startWaitingJam,
  cancelOrLeaveJam,
  shareJamLink,
  publishJamState,
  sendJamChatMessage,
  setJamTyping,
  getActiveJamId: () => activeJamId,
  getJamDeviceId,
  recordListeningTime,
  getListeningStats: () => currentListeningStats
};

/* ---------- UI Event Handlers ---------- */
$('toLoginBtn').onclick = () => showAuthView('authLoginUserView');
$('toRegBtn').onclick = () => showAuthView('authRegisterView');
$('backToRegBtn').onclick = () => showAuthView('authRegisterView');
$('backToLoginUserFromCode').onclick = () => showAuthView('authLoginUserView');
$('backToLoginUserFromPass').onclick = () => showAuthView('authLoginUserView');

$('switchToPassBtn').onclick = () => {
  if (!pendingLogin) return;
  $('loginPassHint').textContent = `Melde dich mit deinem Passwort für @${pendingLogin.username} an.`;
  $('switchToCodeBtn').hidden = !(pendingLogin.activeDeviceCount > 0 && pendingLogin.reqId);
  $('loginPassIn').value = '';
  showAuthView('authLoginPassView');
  setTimeout(() => $('loginPassIn').focus(), 40);
};

$('switchToCodeBtn').onclick = () => {
  if (!pendingLogin) return;
  $('loginCodeIn').value = '';
  showAuthView('authLoginCodeView');
  setTimeout(() => $('loginCodeIn').focus(), 40);
};

$('loginAlertIgnoreBtn').onclick = async () => {
  const reqId = currentAlertReqId;
  if (!reqId || !currentAccount) return;
  dismissedReqIds.add(reqId);
  setLoginAlertOpen(false);
  currentAlertReqId = null;
  try {
    await updateDoc(doc(fsDb, 'accounts', currentAccount.accountId, 'loginRequests', reqId), {
      status: 'ignored',
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `accounts/${currentAccount.accountId}/loginRequests/${reqId}`);
  }
};

$('loginAlertCloseBtn').onclick = () => {
  if (currentAlertReqId) dismissedReqIds.add(currentAlertReqId);
  setLoginAlertOpen(false);
  currentAlertReqId = null;
};

$('friendReqDeclineBtn').onclick = () => {
  $('friendReqModal').hidden = true;
  pendingFriendReq = null;
};

$('friendReqAcceptBtn').onclick = async () => {
  const inv = pendingFriendReq;
  if (!inv || !currentAccount?.accountId) return;
  const btn = $('friendReqAcceptBtn');
  btn.disabled = true;
  try {
    await ensureAnonUser();
    await ensureUidMap(currentAccount.accountId);
    const batch = writeBatch(fsDb);
    batch.set(doc(fsDb, 'accounts', currentAccount.accountId, 'friends', inv.fromAccountId), {
      accountId: inv.fromAccountId,
      username: inv.fromUsername,
      displayName: String(inv.fromDisplayName || inv.fromUsername).slice(0, 50),
      inviteId: inv.inviteId,
      createdAt: serverTimestamp()
    });
    batch.set(doc(fsDb, 'accounts', inv.fromAccountId, 'friends', currentAccount.accountId), {
      accountId: currentAccount.accountId,
      username: currentAccount.username,
      displayName: String(currentAccount.displayName || currentAccount.username).slice(0, 50),
      inviteId: inv.inviteId,
      createdAt: serverTimestamp()
    });
    await batch.commit();
    publishActivity(true);
    refreshFriendsActivity(true);
    $('friendReqModal').hidden = true;
    pendingFriendReq = null;
    window.__youfyAppBridge.toast(`${inv.fromDisplayName || inv.fromUsername} als Freund hinzugefügt`);
    window.__youfyAppBridge.openDrawerFriends();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `accounts/${currentAccount.accountId}/friends`);
    window.__youfyAppBridge.toast('Anfrage konnte nicht angenommen werden');
  } finally {
    btn.disabled = false;
  }
};

$('jamInviteDeclineBtn')?.addEventListener('click', async () => {
  const inv = pendingJamInvite;
  if ($('jamInviteModal')) $('jamInviteModal').hidden = true;
  pendingJamInvite = null;
  if (!inv?.jamId) return;
  dismissedJamInviteIds.add(inv.jamId);
  await respondJamInvite(inv.jamId, false);
});

$('jamInviteAcceptBtn')?.addEventListener('click', async () => {
  const inv = pendingJamInvite;
  if (!inv?.jamId) return;
  const btn = $('jamInviteAcceptBtn');
  if (btn) btn.disabled = true;
  if ($('jamInviteModal')) $('jamInviteModal').hidden = true;
  pendingJamInvite = null;
  dismissedJamInviteIds.add(inv.jamId);
  await respondJamInvite(inv.jamId, true);
  if (btn) btn.disabled = false;
});

$('jamHostLaterBtn')?.addEventListener('click', () => {
  if (pendingJamHost?.sig) dismissedHostReadySigs.add(pendingJamHost.sig);
  if ($('jamHostReadyModal')) $('jamHostReadyModal').hidden = true;
  pendingJamHost = null;
  window.__youfyAppBridge?.toast?.('Jam unter „Wartende Jams“ im Menü gespeichert');
});

$('jamHostStartBtn')?.addEventListener('click', async () => {
  const info = pendingJamHost;
  if (!info?.jamId) return;
  const btn = $('jamHostStartBtn');
  if (btn) btn.disabled = true;
  await startWaitingJam(info.jamId);
  if (btn) btn.disabled = false;
});

$('regForm').onsubmit = async (e) => {
  e.preventDefault();
  const btn = $('regBtn'), errBox = $('regErr');
  errBox.textContent = '';
  const displayName = $('regName').value.trim();
  const username = $('regUser').value.trim().toLowerCase();
  const password = $('regPass').value;
  const password2 = $('regPass2').value;

  if (!displayName) { errBox.textContent = 'Bitte gib deinen Namen ein.'; return; }
  if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
    errBox.textContent = 'Benutzername: 3–30 Zeichen (nur a–z, 0–9, ., _, -).';
    return;
  }
  if (password.length < 6) {
    errBox.textContent = 'Passwort muss mindestens 6 Zeichen lang sein.';
    return;
  }
  if (password !== password2) {
    errBox.textContent = 'Die Passwörter stimmen nicht überein.';
    return;
  }

  btn.disabled = true;
  try {
    const user = await ensureAnonUser();
    const uSnap = await getDoc(doc(fsDb, 'usernames', username));
    if (uSnap.exists()) {
      errBox.textContent = 'Dieser Benutzername ist bereits vergeben.';
      return;
    }

    const accountId = 'acc_' + randomHex(12);
    const salt = randomHex(16);
    const derived = await pbkdf2Hex(password, salt);
    const passHash = await sha256Hex(derived);
    const lib = buildLibraryPayload(window.__youfyAppBridge.getState());
    const batch = writeBatch(fsDb);

    batch.set(doc(fsDb, 'usernames', username), {
      accountId,
      username,
      displayName,
      salt,
      activeDeviceCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    batch.set(doc(fsDb, 'accounts', accountId), {
      accountId,
      username,
      displayName,
      ...lib,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    batch.set(doc(fsDb, 'accounts', accountId, 'private', 'auth'), {
      passHash,
      createdAt: serverTimestamp()
    });
    batch.set(doc(fsDb, 'accounts', accountId, 'sessions', user.uid), {
      uid: user.uid,
      authMethod: 'register',
      deviceLabel: getDeviceLabel(),
      createdAt: serverTimestamp(),
      lastSeen: serverTimestamp()
    });

    await batch.commit();
    setDirtySync(false);
    enterApp({ accountId, username, displayName });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `accounts/${username}`);
    errBox.textContent = err?.code === 'auth/operation-not-allowed'
      ? 'Anonyme Anmeldung ist in Firebase Authentication noch nicht aktiviert.'
      : 'Konto konnte nicht erstellt werden. Prüfe Verbindung & Firebase-Regeln.';
  } finally {
    btn.disabled = false;
  }
};

$('loginUserForm').onsubmit = async (e) => {
  e.preventDefault();
  const btn = $('loginUserBtn'), errBox = $('loginUserErr');
  errBox.textContent = '';
  const username = $('loginUserIn').value.trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
    errBox.textContent = 'Bitte gib einen gültigen Benutzernamen ein.';
    return;
  }

  btn.disabled = true;
  try {
    const user = await ensureAnonUser();
    const uSnap = await getDoc(doc(fsDb, 'usernames', username));
    if (!uSnap.exists()) {
      errBox.textContent = 'Kein Konto mit diesem Benutzernamen gefunden.';
      return;
    }
    const uData = uSnap.data();
    pendingLogin = {
      accountId: uData.accountId,
      username: uData.username,
      displayName: uData.displayName,
      salt: uData.salt,
      activeDeviceCount: Number(uData.activeDeviceCount || 0),
      reqId: ''
    };

    if (pendingLogin.activeDeviceCount > 0) {
      const reqId = 'req_' + randomHex(10);
      await setDoc(doc(fsDb, 'accounts', pendingLogin.accountId, 'loginRequests', reqId), {
        requesterUid: user.uid,
        deviceLabel: getDeviceLabel(),
        status: 'pending',
        code: '',
        codeHash: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      pendingLogin.reqId = reqId;
      $('loginCodeHint').textContent = `Hallo ${pendingLogin.displayName}! Auf deinen angemeldeten Geräten erscheint ein Popup mit einem 6-stelligen Code.`;
      $('loginCodeIn').value = '';
      showAuthView('authLoginCodeView');
      setTimeout(() => $('loginCodeIn').focus(), 40);
    } else {
      $('loginPassHint').textContent = `Kein aktives Gerät gefunden. Gib dein Passwort für @${pendingLogin.username} ein.`;
      $('switchToCodeBtn').hidden = true;
      $('loginPassIn').value = '';
      showAuthView('authLoginPassView');
      setTimeout(() => $('loginPassIn').focus(), 40);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `usernames/${username}`);
    errBox.textContent = 'Anmeldung fehlgeschlagen. Prüfe Verbindung & Firebase-Regeln.';
  } finally {
    btn.disabled = false;
  }
};

$('loginCodeForm').onsubmit = async (e) => {
  e.preventDefault();
  if (!pendingLogin?.reqId) return;
  const btn = $('loginCodeBtn'), errBox = $('loginCodeErr');
  errBox.textContent = '';
  const code = $('loginCodeIn').value.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code)) {
    errBox.textContent = 'Bitte gib den 6-stelligen Zahlencode ein.';
    return;
  }

  btn.disabled = true;
  try {
    const user = await ensureAnonUser();
    const sessPath = `accounts/${pendingLogin.accountId}/sessions/${user.uid}`;
    try { await deleteDoc(doc(fsDb, sessPath)); } catch (_) {}
    await setDoc(doc(fsDb, sessPath), {
      uid: user.uid,
      authMethod: 'code',
      reqId: pendingLogin.reqId,
      proof: code,
      deviceLabel: getDeviceLabel(),
      createdAt: serverTimestamp(),
      lastSeen: serverTimestamp()
    });
    await completeLogin(pendingLogin.accountId, pendingLogin.username, pendingLogin.displayName, pendingLogin.reqId);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `accounts/${pendingLogin.accountId}/sessions`);
    errBox.textContent = 'Code ungültig oder abgelaufen. Prüfe das andere Gerät oder nutze dein Passwort.';
  } finally {
    btn.disabled = false;
  }
};

$('loginPassForm').onsubmit = async (e) => {
  e.preventDefault();
  if (!pendingLogin) return;
  const btn = $('loginPassBtn'), errBox = $('loginPassErr');
  errBox.textContent = '';
  const password = $('loginPassIn').value;
  if (!password) {
    errBox.textContent = 'Bitte gib dein Passwort ein.';
    return;
  }

  btn.disabled = true;
  try {
    const user = await ensureAnonUser();
    const derived = await pbkdf2Hex(password, pendingLogin.salt);
    const sessPath = `accounts/${pendingLogin.accountId}/sessions/${user.uid}`;
    try { await deleteDoc(doc(fsDb, sessPath)); } catch (_) {}
    await setDoc(doc(fsDb, sessPath), {
      uid: user.uid,
      authMethod: 'password',
      proof: derived,
      deviceLabel: getDeviceLabel(),
      createdAt: serverTimestamp(),
      lastSeen: serverTimestamp()
    });
    await completeLogin(pendingLogin.accountId, pendingLogin.username, pendingLogin.displayName, pendingLogin.reqId);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `accounts/${pendingLogin.accountId}/sessions`);
    errBox.textContent = 'Falsches Passwort.';
  } finally {
    btn.disabled = false;
  }
};

/* ---------- Boot & Auth State ---------- */
let booted = false;
let firebaseBootStarted = false;
let savedAccBoot = null;
try { savedAccBoot = JSON.parse(localStorage.getItem(ACC_KEY) || 'null'); } catch (_) {}

$('authOfflineBtn').onclick = () => {
  revealAppFromAuthGate();
  window.__youfyAppBridge.toast('Offline-Modus (lokaler Speicher aktiv)');
};

function startFirebaseBoot() {
  if (firebaseBootStarted || window.__youfyAppBlocked) return;
  firebaseBootStarted = true;

  showAuthView('authLoadingView');
  let bootFallbackTimer = 0;
  if (savedAccBoot?.accountId && savedAccBoot?.username) {
    bootFallbackTimer = setTimeout(() => {
      if (!appEntered) enterApp(savedAccBoot, { offline: true });
    }, 3500);
  }
  if (!navigator.onLine) {
    setTimeout(() => {
      if (!appEntered && !navigator.onLine) {
        if (savedAccBoot?.accountId && savedAccBoot?.username) {
          enterApp(savedAccBoot, { offline: true });
        } else {
          $('authOfflineBtn').hidden = false;
          revealAppFromAuthGate();
        }
      }
    }, 900);
  }

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        clearTimeout(bootFallbackTimer);
        console.error('Anonymous auth failed:', err);
        if (savedAccBoot?.accountId && savedAccBoot?.username) {
          enterApp(savedAccBoot, { offline: true });
          return;
        }
        showAuthView('authRegisterView');
        $('authOfflineBtn').hidden = false;
        $('regErr').textContent = err?.code === 'auth/operation-not-allowed'
          ? 'Bitte aktiviere „Anonym“ unter Firebase Authentication → Anmeldemethode.'
          : 'Keine Verbindung zu Firebase. Du kannst lokal weitermachen.';
      }
      return;
    }
    if (booted) return;
    booted = true;
    testConnection();

    let savedAcc = null;
    try { savedAcc = JSON.parse(localStorage.getItem(ACC_KEY) || 'null'); } catch (_) {}

    if (savedAcc?.accountId && savedAcc?.username) {
      try {
        const sessSnap = await getDoc(doc(fsDb, 'accounts', savedAcc.accountId, 'sessions', user.uid));
        if (sessSnap.exists()) {
          const accSnap = await getDoc(doc(fsDb, 'accounts', savedAcc.accountId));
          if (accSnap.exists()) {
            clearTimeout(bootFallbackTimer);
            const accData = accSnap.data();
            const localState = window.__youfyAppBridge.getState();
            const needsMerge = isDirtySync() || (window.__youfyAppBridge.hasLibraryData(localState) && !window.__youfyAppBridge.hasLibraryData(accData));
            let changedRemote = false;
            applyingRemote = true;
            try {
              if (needsMerge) {
                const res = window.__youfyAppBridge.mergeRemoteState(accData);
                changedRemote = !!res?.changedRemote;
              } else {
                window.__youfyAppBridge.applyRemoteState(accData);
              }
            } finally {
              applyingRemote = false;
            }
            if (needsMerge && (changedRemote || isDirtySync())) setDirtySync(true);
            else setDirtySync(false);

            enterApp({
              accountId: savedAcc.accountId,
              username: savedAcc.username,
              displayName: accData.displayName || savedAcc.displayName
            });
            return;
          }
        }
        clearTimeout(bootFallbackTimer);
        saveLocalAccount(null);
        appEntered = false;
      } catch (err) {
        clearTimeout(bootFallbackTimer);
        handleFirestoreError(err, OperationType.GET, `accounts/${savedAcc.accountId}/sessions/${user.uid}`);
        enterApp(savedAcc, { offline: true });
        return;
      }
    }

    clearTimeout(bootFallbackTimer);
    if (window.__youfyAppBridge.hasLibraryData(window.__youfyAppBridge.getState())) {
      $('authOfflineBtn').hidden = false;
    }
    showAuthView('authRegisterView');
  });
}
window.__youfyStartFirebase = startFirebaseBoot;
if (!window.__youfyAppBlocked) {
  startFirebaseBoot();
}
