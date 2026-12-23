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
});
