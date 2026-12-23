import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const YoufyCache = require('./youfy-cache.js');

const MB = 1024 * 1024;

test('clampLimitMb enforces 50 MB to 1024 MB bounds and default fallback', () => {
  assert.equal(YoufyCache.clampLimitMb(null), 1024);
  assert.equal(YoufyCache.clampLimitMb(0), 1024);
  assert.equal(YoufyCache.clampLimitMb(-100), 1024);
  assert.equal(YoufyCache.clampLimitMb(10), 50);
  assert.equal(YoufyCache.clampLimitMb(50), 50);
  assert.equal(YoufyCache.clampLimitMb(250.4), 250);
  assert.equal(YoufyCache.clampLimitMb(500), 500);
  assert.equal(YoufyCache.clampLimitMb(2048), 1024);
});

test('formatBytes and formatLimitMb format cleanly in German units', () => {
  assert.equal(YoufyCache.formatBytes(0), '0,0 MB');
  assert.equal(YoufyCache.formatBytes(12 * 1024), '0,1 MB');
  assert.equal(YoufyCache.formatBytes(12.34 * MB), '12,3 MB');
  assert.equal(YoufyCache.formatBytes(256 * MB), '256 MB');
  assert.equal(YoufyCache.formatBytes(1024 * MB), '1,00 GB');

  assert.equal(YoufyCache.formatLimitMb(50), '50 MB');
  assert.equal(YoufyCache.formatLimitMb(250), '250 MB');
  assert.equal(YoufyCache.formatLimitMb(1024), '1 GB');
});

test('calcUsage computes percentage, clamped barPercent, and labels', () => {
  const empty = YoufyCache.calcUsage(0, 250 * MB);
  assert.equal(empty.percent, 0);
  assert.equal(empty.barPercent, 0);
  assert.equal(empty.limitMb, 250);
  assert.equal(empty.usedText, '0,0 MB');
  assert.equal(empty.limitText, '250 MB');

  const tiny = YoufyCache.calcUsage(100 * 1024, 1024 * MB);
  assert.equal(tiny.percent, 1);
  assert.ok(tiny.barPercent > 0 && tiny.barPercent < 1);
  assert.equal(tiny.limitText, '1 GB');

  const half = YoufyCache.calcUsage(125 * MB, 250 * MB);
  assert.equal(half.percent, 50);
  assert.equal(half.barPercent, 50);

  const over = YoufyCache.calcUsage(300 * MB, 250 * MB);
  assert.equal(over.percent, 100);
  assert.equal(over.barPercent, 100);
});

test('computeEvictions drops oldest entries first when over configured limit while protecting current song', () => {
  const items = [
    { id: 'old1', bytes: 80 * MB, lastAccess: 100 },
    { id: 'old2', bytes: 80 * MB, lastAccess: 200 },
    { id: 'new3', bytes: 80 * MB, lastAccess: 300 },
    { id: 'newest', bytes: 80 * MB, lastAccess: 400 },
  ];
  // Total = 320 MB, new limit = 250 MB (94% target = 235 MB)
  // Drop old1 -> 240 MB (> 235 MB target, dropped > 0) -> Drop old2 -> 160 MB (<= 235 MB)
  const res = YoufyCache.computeEvictions(items, 250 * MB, 'newest', 0);
  assert.deepEqual(res.dropIds, ['old1', 'old2']);
  assert.equal(res.remainingTotalBytes, 160 * MB);

  // If newest would otherwise be reached (protectId skips newest unless forceDropCount > 0)
  const tight = YoufyCache.computeEvictions(
    [
      { id: 'current', bytes: 70 * MB, lastAccess: 10 },
      { id: 'older', bytes: 70 * MB, lastAccess: 20 },
    ],
    100 * MB,
    'current',
    0
  );
  assert.deepEqual(tight.dropIds, ['older']);
  assert.equal(tight.remainingTotalBytes, 70 * MB);
});
