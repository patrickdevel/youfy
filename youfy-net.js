((globalScope) => {
  'use strict';

  const LABELS = {
    online: '',
    slow: 'Langsame Verbindung',
    offline: 'Du bist offline.',
  };

  function classifyConnection(input = {}) {
    const onLine = input.onLine !== false;
    const pingOk = input.pingOk !== false;
    if (!onLine || !pingOk) {
      return { status: 'offline', label: LABELS.offline };
    }

    const prevStatus = input.prevStatus || 'online';
    const et = String(input.effectiveType || '').toLowerCase();
    const downlink = Number(input.downlink) || 0;
    const rtt = Number(input.rtt) || 0;
    const netSlow = et === 'slow-2g' || et === '2g' || (downlink > 0 && downlink < 0.7) || rtt >= 900;

    const hasPing = typeof input.pingMs === 'number' && Number.isFinite(input.pingMs) && input.pingMs >= 0;
    const pingSlow = hasPing && (prevStatus === 'slow' ? input.pingMs >= 900 : input.pingMs >= 1400);

    const now = Number(input.now) || Date.now();
    const lastApiLatencyMs = Number(input.lastApiLatencyMs) || 0;
    const lastApiAt = Number(input.lastApiAt) || 0;
    const freshApiSlow = lastApiLatencyMs >= 2600 && lastApiAt > 0 && (now - lastApiAt) < 25000;
    const recoveredByFastPing = hasPing && input.pingMs < 900 && !netSlow && (now - lastApiAt) > 3500;
    const apiSlow = freshApiSlow && !recoveredByFastPing;

    if (netSlow || pingSlow || apiSlow) {
      return { status: 'slow', label: LABELS.slow };
    }
    return { status: 'online', label: LABELS.online };
  }

  function formatOfflineBackupMeta(tracks = []) {
    const count = Array.isArray(tracks) ? tracks.length : 0;
    return {
      heading: 'Kein Internet? Keine Panik.',
      title: 'Offline-Backup',
      description: 'Diese Playlist enthält Songs, die du offline wiedergeben kannst. Dein Internet mag vielleicht weg sein, deine Musik bleibt.',
      count,
      countText: `${count} ${count === 1 ? 'Song' : 'Songs'}`,
    };
  }

  const state = {
    status: typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'online',
    label: typeof navigator !== 'undefined' && navigator.onLine === false ? LABELS.offline : '',
    streamEnabled: false,
    lastPingMs: null,
    lastPingOk: true,
    lastApiLatencyMs: 0,
    lastApiAt: 0,
  };

  const listeners = new Set();
  let timerId = 0;
  let started = false;
  let probing = false;

  function emitIfChanged(next) {
    const changed = next.status !== state.status || next.label !== state.label;
    state.status = next.status;
    state.label = next.label;
    if (changed) {
      const snapshot = getState();
      listeners.forEach((fn) => {
        try { fn(snapshot); } catch (_) {}
      });
    }
  }

  function evaluateNow() {
    const conn = typeof navigator !== 'undefined'
      ? (navigator.connection || navigator.mozConnection || navigator.webkitConnection || null)
      : null;
    const onLine = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
    const next = classifyConnection({
      onLine,
      effectiveType: conn?.effectiveType || '',
      downlink: conn?.downlink || 0,
      rtt: conn?.rtt || 0,
      pingMs: state.lastPingMs,
      pingOk: state.lastPingOk,
      lastApiLatencyMs: state.lastApiLatencyMs,
      lastApiAt: state.lastApiAt,
      now: Date.now(),
      prevStatus: state.status,
    });
    emitIfChanged(next);
  }

  function scheduleNext() {
    clearTimeout(timerId);
    if (!started || typeof setTimeout === 'undefined') return;
    const delay = state.status === 'online' ? 10000 : 3500;
    timerId = setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) {
        scheduleNext();
        return;
      }
      probe();
    }, delay);
  }

  async function probe() {
    if (typeof fetch !== 'function') return getState();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      state.lastPingOk = false;
      state.lastPingMs = null;
      evaluateNow();
      scheduleNext();
      return getState();
    }
    if (probing) return getState();
    probing = true;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeout = ctrl ? setTimeout(() => ctrl.abort(), 3500) : 0;
    const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    try {
      const res = await fetch('/api/health?t=' + Date.now(), {
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined,
      });
      clearTimeout(timeout);
      const elapsed = Math.max(1, (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - t0);
      if (res.ok) {
        const d = await res.json().catch(() => null);
        if (d && typeof d.streamEnabled === 'boolean') state.streamEnabled = d.streamEnabled;
        state.lastPingOk = true;
        state.lastPingMs = elapsed;
        if (elapsed < 900) {
          state.lastApiLatencyMs = 0;
        }
      } else {
        state.lastPingOk = false;
        state.lastPingMs = null;
      }
    } catch (err) {
      clearTimeout(timeout);
      const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
      if (err && err.name === 'AbortError' && online) {
        state.lastPingOk = true;
        state.lastPingMs = 3500;
      } else {
        state.lastPingOk = false;
        state.lastPingMs = null;
      }
    } finally {
      probing = false;
      evaluateNow();
      scheduleNext();
    }
    return getState();
  }

  function startMonitor(cb) {
    if (typeof cb === 'function') listeners.add(cb);
    if (!started && typeof window !== 'undefined') {
      started = true;
      window.addEventListener('online', () => {
        state.lastPingOk = true;
        probe();
      });
      window.addEventListener('offline', () => {
        state.lastPingOk = false;
        state.lastPingMs = null;
        evaluateNow();
        scheduleNext();
      });
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
      if (conn && typeof conn.addEventListener === 'function') {
        conn.addEventListener('change', () => {
          evaluateNow();
          probe();
        });
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) probe();
        });
      }
      evaluateNow();
      probe();
    } else if (typeof cb === 'function') {
      try { cb(getState()); } catch (_) {}
    }
    return () => { if (typeof cb === 'function') listeners.delete(cb); };
  }

  function reportApiTiming(ms) {
    const val = Number(ms);
    if (!Number.isFinite(val) || val < 0) return;
    state.lastPingOk = true;
    state.lastApiLatencyMs = val;
    state.lastApiAt = Date.now();
    evaluateNow();
  }

  function reportNetworkError() {
    state.lastPingOk = false;
    state.lastPingMs = null;
    evaluateNow();
    scheduleNext();
  }

  function getState() {
    return {
      status: state.status,
      label: state.label,
      streamEnabled: state.streamEnabled,
    };
  }

  const api = {
    LABELS,
    classifyConnection,
    formatOfflineBackupMeta,
    startMonitor,
    probe,
    reportApiTiming,
    reportNetworkError,
    getState,
    isOffline: () => state.status === 'offline',
    isSlow: () => state.status === 'slow',
    isStreamEnabled: () => state.streamEnabled,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (globalScope && typeof globalScope === 'object') globalScope.YoufyNet = api;
})(typeof window !== 'undefined' ? window : globalThis);
