import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const YoufyNet = require('./youfy-net.js');
const YoufyCache = require('./youfy-cache.js');

test('classifyConnection detects offline from navigator.onLine or failed health ping', () => {
  assert.deepEqual(YoufyNet.classifyConnection({ onLine: false, pingOk: true }), {
    status: 'offline',
    label: 'Du bist offline.',
  });
  assert.deepEqual(YoufyNet.classifyConnection({ onLine: true, pingOk: false }), {
    status: 'offline',
    label: 'Du bist offline.',
  });
});

test('classifyConnection detects slow connection from Network Information API, ping latency, and hysteresis', () => {
  assert.deepEqual(YoufyNet.classifyConnection({ effectiveType: '2g' }), {
    status: 'slow',
    label: 'Langsame Verbindung',
  });
  assert.deepEqual(YoufyNet.classifyConnection({ effectiveType: 'slow-2g' }), {
    status: 'slow',
    label: 'Langsame Verbindung',
  });
  assert.deepEqual(YoufyNet.classifyConnection({ downlink: 0.4 }), {
    status: 'slow',
    label: 'Langsame Verbindung',
  });
  assert.deepEqual(YoufyNet.classifyConnection({ rtt: 1100 }), {
    status: 'slow',
    label: 'Langsame Verbindung',
  });
  assert.deepEqual(YoufyNet.classifyConnection({ pingMs: 1500, prevStatus: 'online' }), {
    status: 'slow',
    label: 'Langsame Verbindung',
  });
  // Hysteresis stays slow at 1000ms if previously slow, recovers below 900ms
  assert.deepEqual(YoufyNet.classifyConnection({ pingMs: 1000, prevStatus: 'slow' }), {
    status: 'slow',
    label: 'Langsame Verbindung',
  });
  assert.deepEqual(YoufyNet.classifyConnection({ pingMs: 320, prevStatus: 'slow' }), {
    status: 'online',
    label: '',
  });
});

test('classifyConnection flags slow API timings and recovers when healthy fast ping follows', () => {
  const now = 50000;
  assert.deepEqual(
    YoufyNet.classifyConnection({ lastApiLatencyMs: 3100, lastApiAt: now - 1500, pingMs: 1100, now }),
    { status: 'slow', label: 'Langsame Verbindung' }
  );
  assert.deepEqual(
    YoufyNet.classifyConnection({ lastApiLatencyMs: 3100, lastApiAt: now - 5000, pingMs: 120, now }),
    { status: 'online', label: '' }
  );
});

test('formatOfflineBackupMeta produces expected card metadata and count', () => {
  const meta1 = YoufyNet.formatOfflineBackupMeta([{ id: 'a' }]);
  assert.equal(meta1.heading, 'Kein Internet? Keine Panik.');
  assert.equal(meta1.title, 'Offline-Backup');
  assert.equal(meta1.count, 1);
  assert.equal(meta1.countText, '1 Song');

  const meta3 = YoufyNet.formatOfflineBackupMeta([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
  assert.equal(meta3.count, 3);
  assert.equal(meta3.countText, '3 Songs');
});

test('filterOfflinePlayable keeps only deduplicated tracks with cached audio sorted newest-first', () => {
  const records = [
    { id: 'metaOnly', track: { id: 'metaOnly', title: 'Only Meta', artist: 'A' }, lastAccess: 900 },
    { id: 'audioOld', track: { id: 'audioOld', title: 'Old Song', artist: 'B' }, audioBlob: { size: 1024 }, lastAccess: 100 },
    { id: 'audioNew', track: { id: 'audioNew', title: 'New Song', artist: 'C' }, audioBlob: { size: 2048 }, coverBlob: { size: 512 }, lastAccess: 500 },
    { id: 'audioNew', track: { id: 'audioNew', title: 'Duplicate', artist: 'C' }, audioBlob: { size: 2048 }, lastAccess: 999 },
  ];

  const offlineOnly = YoufyCache.filterOfflinePlayable(records, { audioOnly: true });
  assert.equal(offlineOnly.length, 2);
  assert.equal(offlineOnly[0].id, 'audioNew');
  assert.equal(offlineOnly[0].hasAudio, true);
  assert.equal(offlineOnly[0].hasCover, true);
  assert.equal(offlineOnly[1].id, 'audioOld');

  const allCached = YoufyCache.filterOfflinePlayable(records, { audioOnly: false });
  assert.equal(allCached.length, 3);
  assert.equal(allCached[0].id, 'audioNew');
  assert.equal(allCached[1].id, 'audioOld');
  assert.equal(allCached[2].id, 'metaOnly');
  assert.equal(allCached[2].hasAudio, false);
});

test('probe treats HTTP 404 (via fallback) and HTTP 503 as online rather than false offline', async () => {
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (url) => {
      if (String(url).includes('/api/health')) return { ok: false, status: 404, json: async () => ({}) };
      if (String(url).includes('/icon.svg')) return { ok: true, status: 200, json: async () => ({}) };
      throw new Error('unexpected url: ' + url);
    };
    const st404 = await YoufyNet.probe();
    assert.equal(st404.status, 'online');

    globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
    const st503 = await YoufyNet.probe();
    assert.equal(st503.status, 'online');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('probe treats AbortError timeout while online as slow rather than offline and requires two consecutive transport failures', async () => {
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => {
      const e = new Error('The operation was aborted.');
      e.name = 'AbortError';
      throw e;
    };
    const stSlow = await YoufyNet.probe();
    assert.equal(stSlow.status, 'slow');

    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const stFirstFail = await YoufyNet.probe();
    assert.notEqual(stFirstFail.status, 'offline');
    const stSecondFail = await YoufyNet.probe();
    assert.equal(stSecondFail.status, 'offline');

    // Recovery back to online
    globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, streamEnabled: false }) });
    const stBack = await YoufyNet.probe();
    assert.equal(stBack.status, 'online');
  } finally {
    globalThis.fetch = origFetch;
  }
});

