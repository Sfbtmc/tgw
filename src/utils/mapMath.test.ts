import test from 'node:test';
import assert from 'node:assert/strict';
import {
  centerPanOnMarker,
  clampPan,
  getCenteredPan,
  getCoverBaseSize,
  getMarkerPositionPercent,
  getMinZoom,
  zoomAroundPoint,
} from './mapMath';

test('getCoverBaseSize fills viewport without blank strips', () => {
  const map = { width: 5120, height: 1812 };
  const viewport = { width: 880, height: 500 };
  const base = getCoverBaseSize(map, viewport);

  assert.ok(base.width >= viewport.width);
  assert.ok(base.height >= viewport.height);
  assert.ok(Math.abs(base.height - viewport.height) < 0.01);
});

test('getMinZoom computes fit-width zoom below 1 for wide maps', () => {
  const map = { width: 5120, height: 1812 };
  const viewport = { width: 880, height: 500 };
  const minZoom = getMinZoom(map, viewport);

  assert.ok(minZoom < 1);
  assert.ok(minZoom >= 0.45);
});

test('clampPan constrains panning within bounds and centers smaller content', () => {
  const viewport = { width: 800, height: 500 };

  const clampedOverflow = clampPan(
    { x: 120, y: -400 },
    { width: 1400, height: 700 },
    viewport,
  );
  assert.deepEqual(clampedOverflow, { x: 0, y: -200 });

  const centeredSmall = clampPan(
    { x: 50, y: 50 },
    { width: 600, height: 300 },
    viewport,
  );
  assert.deepEqual(centeredSmall, { x: 100, y: 100 });
});

test('zoomAroundPoint preserves anchor point on screen', () => {
  const viewport = { width: 800, height: 500 };
  const baseSize = { width: 1400, height: 500 };
  const currentPan = getCenteredPan(baseSize, 1, viewport); // { x: -300, y: 0 }
  const anchor = { x: 400, y: 250 }; // viewport center

  const nextPan = zoomAroundPoint({
    currentZoom: 1,
    nextZoom: 2,
    currentPan,
    anchor,
    baseSize,
    viewport,
  });

  // At 1x, viewport center maps to world center (700, 250).
  // At 2x, content is 2800x1000, so keeping world center at (400, 250) puts pan at (-1000, -250).
  assert.deepEqual(nextPan, { x: -1000, y: -250 });
});

test('getMarkerPositionPercent converts bottom-left and top-left coordinates', () => {
  const pos = getMarkerPositionPercent({
    x: 2560,
    y: 906,
    mapWidth: 5120,
    mapHeight: 1812,
    origin: 'bottom-left',
  });
  assert.deepEqual(pos, { leftPct: 50, topPct: 50 });

  const clamped = getMarkerPositionPercent({
    x: 0,
    y: 0,
    mapWidth: 5120,
    mapHeight: 1812,
    origin: 'bottom-left',
  });
  assert.deepEqual(clamped, { leftPct: 1, topPct: 99 });
});

test('centerPanOnMarker centers marker when within pan bounds', () => {
  const viewport = { width: 800, height: 500 };
  const baseSize = { width: 1400, height: 500 };
  const pan = centerPanOnMarker({
    x: 2560,
    y: 906,
    mapWidth: 5120,
    mapHeight: 1812,
    origin: 'bottom-left',
    baseSize,
    zoom: 2,
    viewport,
  });

  assert.deepEqual(pan, { x: -1000, y: -250 });
});
