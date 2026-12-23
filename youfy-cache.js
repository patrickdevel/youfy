((globalScope) => {
  'use strict';
  const DB_NAME = 'youfy_song_cache_v1';
  const DB_VERSION = 1;
  const STORE = 'songs';
  const LS_INDEX_KEY = 'youfy.songCache.v1';
  const LS_LIMIT_KEY = 'youfy.cacheLimitMb';
  const MIN_LIMIT_MB = 50;
  const MAX_LIMIT_MB = 1024;
  const DEFAULT_LIMIT_MB = 1024;
  const MAX_BYTES = MAX_LIMIT_MB * 1024 * 1024;

  const blobUrls = new Map();
  const audioBlobUrls = new Map();
  const memEntries = new Map();
  let dbPromise = null;

  function clampLimitMb(raw) {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return DEFAULT_LIMIT_MB;
    return Math.max(MIN_LIMIT_MB, Math.min(MAX_LIMIT_MB, Math.round(n)));
  }

  function getLimitMb() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_LIMIT_KEY) : null;
      return raw === null ? DEFAULT_LIMIT_MB : clampLimitMb(raw);
    } catch (_) {
      return DEFAULT_LIMIT_MB;
    }
  }

  function getMaxBytes() {
    return getLimitMb() * 1024 * 1024;
  }

  function formatBytes(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    const mb = b / (1024 * 1024);
    if (mb >= 1024) return `${(mb / 1024).toFixed(2).replace('.', ',')} GB`;
    if (mb >= 100) return `${Math.round(mb)} MB`;
    if (mb >= 1) return `${mb.toFixed(1).replace('.', ',')} MB`;
    if (b === 0) return '0,0 MB';
    return `${Math.max(0.1, mb).toFixed(1).replace('.', ',')} MB`;
  }

  function formatLimitMb(mb) {
    const c = clampLimitMb(mb);
    if (c >= 1024) return '1 GB';
    return `${c} MB`;
  }

  function calcUsage(totalBytes, maxBytesOverride) {
    const maxB = Math.max(MIN_LIMIT_MB * 1024 * 1024, Number(maxBytesOverride) || getMaxBytes());
    const usedB = Math.max(0, Number(totalBytes) || 0);
    const limitMb = Math.round(maxB / (1024 * 1024));
    const exactPct = maxB > 0 ? (usedB / maxB) * 100 : 0;
    const percent = usedB > 0 ? Math.min(100, Math.max(1, Math.round(exactPct))) : 0;
    const barPercent = Math.min(100, Math.max(0, exactPct));
    return {
      totalBytes: usedB,
      maxBytes: maxB,
      limitMb,
      percent,
      barPercent,
      usedText: formatBytes(usedB),
      limitText: formatLimitMb(limitMb),
    };
  }

  function computeEvictions(sortedItems, maxBytes, protectId = null, forceDropCount = 0) {
    const list = Array.isArray(sortedItems) ? sortedItems : [];
    const limit = Math.max(MIN_LIMIT_MB * 1024 * 1024, Number(maxBytes) || MAX_BYTES);
    let total = list.reduce((s, r) => s + (Number(r?.bytes) || 0), 0);
    let dropped = 0;
    const targetBytes = Math.floor(limit * 0.94);
    const dropIds = [];

    for (const item of list) {
      if (!item) continue;
      if (item.id === protectId && forceDropCount === 0) continue;
      const needSizeDrop = total > limit || (dropped > 0 && total > targetBytes);
      const needForceDrop = dropped < forceDropCount;
      if (!needSizeDrop && !needForceDrop) break;
      dropIds.push(item.id);
      total -= Number(item.bytes) || 0;
      dropped++;
    }
    return { dropIds, remainingTotalBytes: Math.max(0, total) };
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) {
            const st = db.createObjectStore(STORE, { keyPath: 'id' });
            st.createIndex('byLastAccess', 'lastAccess', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function estimateBytes(rec) {
    let size = 0;
    try {
      const metaOnly = {
        id: rec.id,
        track: rec.track,
        songMeta: rec.songMeta,
        radio: rec.radio,
        lyrics: rec.lyrics,
        artistInfo: rec.artistInfo,
        animCoverUrl: rec.animCoverUrl,
      };
      size += JSON.stringify(metaOnly).length * 2;
    } catch (_) {
      size += 1024;
    }
    if (rec.coverBlob && typeof rec.coverBlob.size === 'number') size += rec.coverBlob.size;
    if (rec.audioBlob && typeof rec.audioBlob.size === 'number') size += rec.audioBlob.size;
    return size;
  }

  function readLsIndex() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_INDEX_KEY) || '{}');
      return {
        totalBytes: Number(raw.totalBytes) || 0,
        entries: raw.entries && typeof raw.entries === 'object' ? raw.entries : {},
      };
    } catch (_) {
      return { totalBytes: 0, entries: {} };
    }
  }

  function writeLsIndexFromMap(mapEntries, totalBytes) {
    try {
      const sorted = [...mapEntries].sort((a, b) => (b.lastAccess || 0) - (a.lastAccess || 0)).slice(0, 300);
      const entries = {};
      for (const e of sorted) {
        entries[e.id] = {
          id: e.id,
          title: e.track?.title || '',
          artist: e.track?.artist || '',
          album: e.track?.album || '',
          bytes: e.bytes || 0,
          lastAccess: e.lastAccess || 0,
        };
      }
      localStorage.setItem(LS_INDEX_KEY, JSON.stringify({
        totalBytes,
        limitMb: getLimitMb(),
        count: mapEntries.length,
        entries,
      }));
    } catch (_) {}
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('idb tx failed'));
      tx.onabort = () => reject(tx.error || new Error('idb tx aborted'));
    });
  }

  function reqPromise(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('idb req failed'));
    });
  }

  async function evictLru(db, protectId = null, forceDropCount = 0) {
    if (!db) return;
    try {
      const tx = db.transaction(STORE, 'readwrite');
      const st = tx.objectStore(STORE);
      const idx = st.index('byLastAccess');
      const all = await reqPromise(idx.getAll());
      const { dropIds, remainingTotalBytes } = computeEvictions(all, getMaxBytes(), protectId, forceDropCount);
      const dropSet = new Set(dropIds);

      for (const dropId of dropIds) {
        st.delete(dropId);
        memEntries.delete(dropId);
        if (blobUrls.has(dropId)) {
          try { URL.revokeObjectURL(blobUrls.get(dropId)); } catch (_) {}
          blobUrls.delete(dropId);
        }
        if (audioBlobUrls.has(dropId)) {
          try { URL.revokeObjectURL(audioBlobUrls.get(dropId)); } catch (_) {}
          audioBlobUrls.delete(dropId);
        }
      }
      await txDone(tx);
      const remaining = all.filter((x) => !dropSet.has(x.id));
      writeLsIndexFromMap(remaining, remainingTotalBytes);
    } catch (_) {}
  }

  async function syncLsSummary(db) {
    if (!db) return;
    try {
      const tx = db.transaction(STORE, 'readonly');
      const all = await reqPromise(tx.objectStore(STORE).getAll());
      const total = all.reduce((s, r) => s + (Number(r.bytes) || 0), 0);
      writeLsIndexFromMap(all, total);
    } catch (_) {}
  }

  async function get(id) {
    if (!id) return null;
    if (memEntries.has(id)) {
      const cached = memEntries.get(id);
      cached.lastAccess = Date.now();
      touch(id).catch(() => {});
      return cached;
    }
    const db = await openDb();
    if (!db) return null;
    try {
      const tx = db.transaction(STORE, 'readonly');
      const rec = await reqPromise(tx.objectStore(STORE).get(id));
      if (!rec) return null;
      rec.lastAccess = Date.now();
      memEntries.set(id, rec);
      touch(id).catch(() => {});
      return rec;
    } catch (_) {
      return null;
    }
  }

  async function touch(id) {
    if (!id) return;
    const db = await openDb();
    if (!db) return;
    try {
      const tx = db.transaction(STORE, 'readwrite');
      const st = tx.objectStore(STORE);
      const rec = await reqPromise(st.get(id));
      if (rec) {
        rec.lastAccess = Date.now();
        st.put(rec);
        memEntries.set(id, rec);
      }
      await txDone(tx);
    } catch (_) {}
  }

  async function put(id, patch) {
    if (!id || !patch || typeof patch !== 'object') return null;
    const db = await openDb();
    const now = Date.now();
    const prev = memEntries.get(id) || (db ? await (async () => {
      try {
        const tx = db.transaction(STORE, 'readonly');
        return await reqPromise(tx.objectStore(STORE).get(id));
      } catch (_) { return null; }
    })() : null);

    const next = {
      ...(prev || {}),
      ...patch,
      id,
      track: patch.track ? { ...(prev?.track || {}), ...patch.track } : (prev?.track || null),
      lastAccess: now,
      updatedAt: now,
    };
    next.bytes = estimateBytes(next);
    memEntries.set(id, next);

    if (!db) {
      const ls = readLsIndex();
      ls.entries[id] = { id, title: next.track?.title || '', artist: next.track?.artist || '', album: next.track?.album || '', bytes: next.bytes, lastAccess: now };
      writeLsIndexFromMap(Object.values(ls.entries), ls.totalBytes);
      return next;
    }

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(next);
        await txDone(tx);
        await evictLru(db, id, 0);
        await syncLsSummary(db);
        return next;
      } catch (err) {
        if (err && (err.name === 'QuotaExceededError' || String(err).includes('Quota'))) {
          await evictLru(db, id, Math.max(4, Math.ceil(memEntries.size * 0.25)));
        } else {
          break;
        }
      }
    }
    return next;
  }

  async function cacheCover(id, url) {
    if (!id || !url || String(url).startsWith('icon') || String(url).startsWith('blob:')) return null;
    if (blobUrls.has(id)) return blobUrls.get(id);
    const existing = await get(id);
    if (existing?.coverBlob instanceof Blob && existing.coverBlob.size > 0) {
      const u = URL.createObjectURL(existing.coverBlob);
      blobUrls.set(id, u);
      return u;
    }
    try {
      const r = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' });
      if (!r.ok) return null;
      const blob = await r.blob();
      if (!blob || !blob.size || (blob.type && !blob.type.startsWith('image/'))) return null;
      const objUrl = URL.createObjectURL(blob);
      blobUrls.set(id, objUrl);
      put(id, { coverBlob: blob }).catch(() => {});
      return objUrl;
    } catch (_) {
      return null;
    }
  }

  function getCachedCoverSync(id) {
    if (blobUrls.has(id)) return blobUrls.get(id);
    const mem = memEntries.get(id);
    if (mem?.coverBlob instanceof Blob && mem.coverBlob.size > 0) {
      const u = URL.createObjectURL(mem.coverBlob);
      blobUrls.set(id, u);
      return u;
    }
    return '';
  }

  async function getPlayableAudioUrl(id) {
    if (!id) return null;
    if (audioBlobUrls.has(id)) return audioBlobUrls.get(id);
    const existing = await get(id);
    if (existing?.audioBlob instanceof Blob && existing.audioBlob.size > 0) {
      const u = URL.createObjectURL(existing.audioBlob);
      audioBlobUrls.set(id, u);
      return u;
    }
    return null;
  }

  function isTrackPlayableOffline(rec) {
    if (!rec || typeof rec !== 'object') return false;
    if (rec.hasAudio === true) return true;
    return Boolean(rec.audioBlob && Number(rec.audioBlob.size) > 0);
  }

  function filterOfflinePlayable(records = [], options = {}) {
    const audioOnly = options.audioOnly !== false;
    const out = [];
    const seen = new Set();
    for (const rec of (Array.isArray(records) ? records : [])) {
      if (!rec?.id || !rec?.track || seen.has(rec.id)) continue;
      const hasAudio = isTrackPlayableOffline(rec);
      if (audioOnly && !hasAudio) continue;
      seen.add(rec.id);
      out.push({
        ...rec.track,
        id: rec.id,
        hasAudio,
        hasCover: Boolean(rec.hasCover || (rec.coverBlob && Number(rec.coverBlob.size) > 0)),
        lastAccess: Number(rec.lastAccess || rec.updatedAt) || 0,
      });
    }
    out.sort((a, b) => (Number(b.hasAudio) - Number(a.hasAudio)) || ((b.lastAccess || 0) - (a.lastAccess || 0)));
    return out;
  }

  async function getOfflineTracks(options = { audioOnly: true }) {
    const audioOnly = options?.audioOnly !== false;
    const db = await openDb();
    if (!db) {
      const memList = [...memEntries.values()];
      if (memList.length) return filterOfflinePlayable(memList, { audioOnly });
      if (audioOnly) return [];
      const ls = readLsIndex();
      return filterOfflinePlayable(Object.values(ls.entries).map(e => ({
        id: e.id,
        track: { id: e.id, title: e.title, artist: e.artist, album: e.album, cover: '' },
        lastAccess: e.lastAccess,
      })), { audioOnly: false });
    }
    try {
      const tx = db.transaction(STORE, 'readonly');
      const all = await reqPromise(tx.objectStore(STORE).getAll());
      return filterOfflinePlayable(all, { audioOnly });
    } catch (_) {
      return [];
    }
  }

  async function cacheAudio(id, streamEnabled = false) {
    if (!id || !streamEnabled) return null;
    if (audioBlobUrls.has(id)) return audioBlobUrls.get(id);
    const existing = await get(id);
    if (existing?.audioBlob && Number(existing.audioBlob.size) > 0) {
      const u = URL.createObjectURL(existing.audioBlob);
      audioBlobUrls.set(id, u);
      return u;
    }
    try {
      const r = await fetch(`/api/stream?id=${encodeURIComponent(id)}`);
      if (!r.ok) return null;
      const blob = await r.blob();
      if (!blob || !blob.size) return null;
      const u = URL.createObjectURL(blob);
      audioBlobUrls.set(id, u);
      await put(id, { audioBlob: blob });
      return u;
    } catch (_) {
      return null;
    }
  }

  async function setLimitMb(mb) {
    const clamped = clampLimitMb(mb);
    try { localStorage.setItem(LS_LIMIT_KEY, String(clamped)); } catch (_) {}
    const db = await openDb();
    if (db) {
      await evictLru(db, null, 0);
      await syncLsSummary(db);
    }
    return stats();
  }

  async function stats() {
    const maxBytes = getMaxBytes();
    const db = await openDb();
    if (!db) {
      const ls = readLsIndex();
      return { count: Object.keys(ls.entries).length, ...calcUsage(ls.totalBytes, maxBytes) };
    }
    try {
      const tx = db.transaction(STORE, 'readonly');
      const all = await reqPromise(tx.objectStore(STORE).getAll());
      const totalBytes = all.reduce((s, r) => s + (Number(r.bytes) || 0), 0);
      return { count: all.length, ...calcUsage(totalBytes, maxBytes) };
    } catch (_) {
      return { count: 0, ...calcUsage(0, maxBytes) };
    }
  }

  async function clear() {
    for (const u of blobUrls.values()) { try { URL.revokeObjectURL(u); } catch (_) {} }
    for (const u of audioBlobUrls.values()) { try { URL.revokeObjectURL(u); } catch (_) {} }
    blobUrls.clear();
    audioBlobUrls.clear();
    memEntries.clear();
    try { localStorage.removeItem(LS_INDEX_KEY); } catch (_) {}
    const db = await openDb();
    if (!db) return;
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
      await txDone(tx);
    } catch (_) {}
  }

  const api = {
    MIN_LIMIT_MB,
    MAX_LIMIT_MB,
    DEFAULT_LIMIT_MB,
    MAX_BYTES,
    clampLimitMb,
    getLimitMb,
    getMaxBytes,
    setLimitMb,
    formatBytes,
    formatLimitMb,
    calcUsage,
    computeEvictions,
    isTrackPlayableOffline,
    filterOfflinePlayable,
    getOfflineTracks,
    cacheAudio,
    get,
    put,
    touch,
    cacheCover,
    getCachedCoverSync,
    getPlayableAudioUrl,
    stats,
    clear,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (globalScope && typeof globalScope === 'object') globalScope.YoufyCache = api;
})(typeof window !== 'undefined' ? window : globalThis);
