(() => {
  'use strict';
  const DB_NAME = 'youfy_song_cache_v1';
  const DB_VERSION = 1;
  const STORE = 'songs';
  const LS_INDEX_KEY = 'youfy.songCache.v1';
  const MAX_BYTES = 1024 * 1024 * 1024; // 1 GB max LRU cache

  const blobUrls = new Map();
  const audioBlobUrls = new Map();
  const memEntries = new Map();
  let dbPromise = null;
  let streamProbeState = null; // null = unknown, true = configured, false = 404/unavailable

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
      localStorage.setItem(LS_INDEX_KEY, JSON.stringify({ totalBytes, count: mapEntries.length, entries }));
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

  async function evictLru(db, protectId, forceDropCount = 0) {
    if (!db) return;
    try {
      const tx = db.transaction(STORE, 'readwrite');
      const st = tx.objectStore(STORE);
      const idx = st.index('byLastAccess');
      const all = await reqPromise(idx.getAll());
      let total = all.reduce((s, r) => s + (Number(r.bytes) || 0), 0);
      let dropped = 0;
      const targetBytes = Math.floor(MAX_BYTES * 0.94);

      for (const item of all) {
        if (item.id === protectId && forceDropCount === 0) continue;
        const needSizeDrop = total > MAX_BYTES || (dropped > 0 && total > targetBytes);
        const needForceDrop = dropped < forceDropCount;
        if (!needSizeDrop && !needForceDrop) break;
        st.delete(item.id);
        memEntries.delete(item.id);
        if (blobUrls.has(item.id)) {
          try { URL.revokeObjectURL(blobUrls.get(item.id)); } catch (_) {}
          blobUrls.delete(item.id);
        }
        if (audioBlobUrls.has(item.id)) {
          try { URL.revokeObjectURL(audioBlobUrls.get(item.id)); } catch (_) {}
          audioBlobUrls.delete(item.id);
        }
        total -= Number(item.bytes) || 0;
        dropped++;
      }
      await txDone(tx);
      const remaining = all.filter((x) => memEntries.has(x.id) || (x.id === protectId));
      writeLsIndexFromMap(remaining, Math.max(0, total));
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

  async function stats() {
    const db = await openDb();
    if (!db) {
      const ls = readLsIndex();
      return { count: Object.keys(ls.entries).length, totalBytes: ls.totalBytes, maxBytes: MAX_BYTES };
    }
    try {
      const tx = db.transaction(STORE, 'readonly');
      const all = await reqPromise(tx.objectStore(STORE).getAll());
      const totalBytes = all.reduce((s, r) => s + (Number(r.bytes) || 0), 0);
      return { count: all.length, totalBytes, maxBytes: MAX_BYTES };
    } catch (_) {
      return { count: 0, totalBytes: 0, maxBytes: MAX_BYTES };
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

  window.YoufyCache = {
    MAX_BYTES,
    get,
    put,
    touch,
    cacheCover,
    getCachedCoverSync,
    getPlayableAudioUrl,
    stats,
    clear,
  };
})();
