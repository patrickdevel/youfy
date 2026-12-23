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
  let consecutiveFailures = 0;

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

  function scheduleNext(customDelayMs = 0) {
    clearTimeout(timerId);
    if (!started || typeof setTimeout === 'undefined') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const delay = customDelayMs > 0
      ? customDelayMs
      : (state.status === 'online' ? 30000 : state.status === 'slow' ? 8000 : 5000);
    timerId = setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) {
        scheduleNext();
        return;
      }
      probe();
    }, delay);
  }

  async function timedFetch(url, timeoutMs) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeout = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : 0;
    const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined,
      });
      clearTimeout(timeout);
      const elapsed = Math.max(1, (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - t0);
      return { ok: true, res, elapsed, aborted: false };
    } catch (err) {
      clearTimeout(timeout);
      return { ok: false, err, aborted: Boolean(err && err.name === 'AbortError') };
    }
  }

  async function probe() {
    if (typeof fetch !== 'function') return getState();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      consecutiveFailures = 2;
      state.lastPingOk = false;
      state.lastPingMs = null;
      evaluateNow();
      return getState();
    }
    if (probing) return getState();
    probing = true;
    let retryQuick = false;
    try {
      let attempt = await timedFetch('/api/health?t=' + Date.now(), 5000);
      if (attempt.ok && attempt.res) {
        if (attempt.res.ok) {
          const d = await attempt.res.json().catch(() => null);
          if (d && typeof d.streamEnabled === 'boolean') state.streamEnabled = d.streamEnabled;
        } else if (attempt.res.status === 404 || attempt.res.status === 405) {
          const alt = await timedFetch('/icon.svg?t=' + Date.now(), 4000);
          if (alt.ok) attempt = alt;
        }
        // Any HTTP response confirms network reachability
        consecutiveFailures = 0;
        state.lastPingOk = true;
        state.lastPingMs = attempt.elapsed;
        if (attempt.elapsed < 900) {
          state.lastApiLatencyMs = 0;
        }
      } else if (attempt.aborted && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        consecutiveFailures = 0;
        state.lastPingOk = true;
        state.lastPingMs = 5000;
      } else {
        // Fallback probe before counting a transport failure
        const alt = await timedFetch('/icon.svg?t=' + Date.now(), 4000);
        if (alt.ok) {
          consecutiveFailures = 0;
          state.lastPingOk = true;
          state.lastPingMs = alt.elapsed;
        } else if (alt.aborted && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          consecutiveFailures = 0;
          state.lastPingOk = true;
          state.lastPingMs = 4000;
        } else if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          consecutiveFailures = 2;
          state.lastPingOk = false;
          state.lastPingMs = null;
        } else {
          consecutiveFailures++;
          if (consecutiveFailures >= 2) {
            state.lastPingOk = false;
            state.lastPingMs = null;
          } else {
            retryQuick = true;
          }
        }
      }
    } finally {
      probing = false;
      evaluateNow();
      scheduleNext(retryQuick ? 1500 : 0);
    }
    return getState();
  }

  function startMonitor(cb) {
    if (typeof cb === 'function') listeners.add(cb);
    if (!started && typeof window !== 'undefined') {
      started = true;
      window.addEventListener('online', () => {
        consecutiveFailures = 0;
        state.lastPingOk = true;
        evaluateNow();
        probe();
      });
      window.addEventListener('offline', () => {
        consecutiveFailures = 2;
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
    consecutiveFailures = 0;
    state.lastPingOk = true;
    state.lastApiLatencyMs = val;
    state.lastApiAt = Date.now();
    evaluateNow();
  }

  function reportNetworkError() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      consecutiveFailures = 2;
      state.lastPingOk = false;
      state.lastPingMs = null;
      evaluateNow();
      return;
    }
    // Verify with health probe instead of assuming offline from a single API error
    probe();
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
