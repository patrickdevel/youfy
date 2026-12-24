import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged, onIdTokenChanged } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore, doc, getDoc, getDocFromServer, setDoc, updateDoc, deleteDoc,
  collection, query, where, limit, onSnapshot, writeBatch, runTransaction,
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
function showAuthView(id) {
  $('authGate').hidden = false;
  for (const v of views) $(v).hidden = v !== id;
  for (const e of ['regErr', 'loginUserErr', 'loginCodeErr', 'loginPassErr']) $(e).textContent = '';
  resetPasswordVisibility();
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
  window.__youfyAppBridge?.setConnectDevices?.([], auth.currentUser?.uid || '');
  stopFriendsListeners();
  $('loginAlertModal').hidden = true;
  currentAlertReqId = null;
  if (clearFriendModal) {
    $('friendReqModal').hidden = true;
    pendingFriendReq = null;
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
      $('loginAlertModal').hidden = false;
    } else {
      $('loginAlertModal').hidden = true;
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

  touchOwnSession();
  sessionHeartbeatTimer = setInterval(() => {
    if (document.visibilityState === 'visible') touchOwnSession();
  }, 120 * 1000);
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
  $('authGate').hidden = true;
  syncFeatureBanner(true);
  if (!appEntered) {
    appEntered = true;
    window.__youfyAppBridge.onSignedIn();
  }
  if (auth.currentUser && !opts.offline) {
    await ensureUidMap(acc.accountId);
    if (currentAccount?.accountId !== acc.accountId) return;
    attachAccountListeners(acc);
    if (isDirtySync()) pushToCloud();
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
  pendingLogin = null;
  appEntered = false;
  lastActivitySig = '';
  clearTimeout(retrySyncTimer);
  dismissedReqIds.clear();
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
  refreshFriends: () => refreshFriendsActivity(false)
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
  $('loginAlertModal').hidden = true;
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
  $('loginAlertModal').hidden = true;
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
  $('authGate').hidden = true;
  syncFeatureBanner(true);
  if (!appEntered) {
    appEntered = true;
    window.__youfyAppBridge.onSignedIn();
  }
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
          $('authGate').hidden = true;
          syncFeatureBanner(true);
          appEntered = true;
          window.__youfyAppBridge.onSignedIn();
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
