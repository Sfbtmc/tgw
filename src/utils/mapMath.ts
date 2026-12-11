export interface Size2D {
  width: number;
  height: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export function getCoverBaseSize(mapSize: Size2D, viewport: Size2D): Size2D {
  if (
    mapSize.width <= 0 ||
    mapSize.height <= 0 ||
    viewport.width <= 0 ||
    viewport.height <= 0
  ) {
    return { width: mapSize.width || 1, height: mapSize.height || 1 };
  }
  const coverScale = Math.max(
    viewport.width / mapSize.width,
    viewport.height / mapSize.height,
  );
  return {
    width: mapSize.width * coverScale,
    height: mapSize.height * coverScale,
  };
}

export function getMinZoom(mapSize: Size2D, viewport: Size2D): number {
  if (
    mapSize.width <= 0 ||
    mapSize.height <= 0 ||
    viewport.width <= 0 ||
    viewport.height <= 0
  ) {
    return 0.6;
  }
  const base = getCoverBaseSize(mapSize, viewport);
  const fitScale = Math.min(
    viewport.width / mapSize.width,
    viewport.height / mapSize.height,
  );
  const fitZoom = (mapSize.width * fitScale) / base.width;
  return Math.max(0.45, Math.min(1, Number(fitZoom.toFixed(2))));
}

export function clampPan(
  pan: Point2D,
  scaledSize: Size2D,
  viewport: Size2D,
): Point2D {
  const clampAxis = (value: number, content: number, view: number): number => {
    if (content <= view) {
      return (view - content) / 2;
    }
    const min = view - content;
    const max = 0;
    return Math.min(max, Math.max(min, value));
  };

  return {
    x: clampAxis(pan.x, scaledSize.width, viewport.width),
    y: clampAxis(pan.y, scaledSize.height, viewport.height),
  };
}

export function getCenteredPan(
  baseSize: Size2D,
  zoom: number,
  viewport: Size2D,
): Point2D {
  const scaled = {
    width: baseSize.width * zoom,
    height: baseSize.height * zoom,
  };
  return clampPan(
    {
      x: (viewport.width - scaled.width) / 2,
      y: (viewport.height - scaled.height) / 2,
    },
    scaled,
    viewport,
  );
}

export function zoomAroundPoint(params: {
  currentZoom: number;
  nextZoom: number;
  currentPan: Point2D;
  anchor: Point2D;
  baseSize: Size2D;
  viewport: Size2D;
}): Point2D {
  const { currentZoom, nextZoom, currentPan, anchor, baseSize, viewport } = params;
  const currentW = baseSize.width * currentZoom;
  const currentH = baseSize.height * currentZoom;
  const nextW = baseSize.width * nextZoom;
  const nextH = baseSize.height * nextZoom;

  if (currentW <= 0 || currentH <= 0) {
    return getCenteredPan(baseSize, nextZoom, viewport);
  }

  const ratioX = (anchor.x - currentPan.x) / currentW;
  const ratioY = (anchor.y - currentPan.y) / currentH;

  return clampPan(
    {
      x: anchor.x - ratioX * nextW,
      y: anchor.y - ratioY * nextH,
    },
    { width: nextW, height: nextH },
    viewport,
  );
}

export function getMarkerPositionPercent(params: {
  x: number;
  y: number;
  mapWidth: number;
  mapHeight: number;
  origin: 'bottom-left' | 'top-left';
}): { leftPct: number; topPct: number } {
  const { x, y, mapWidth, mapHeight, origin } = params;
  const rawLeft = (x / mapWidth) * 100;
  const rawTop =
    origin === 'bottom-left'
      ? ((mapHeight - y) / mapHeight) * 100
      : (y / mapHeight) * 100;

  return {
    leftPct: Math.min(99, Math.max(1, rawLeft)),
    topPct: Math.min(99, Math.max(1, rawTop)),
  };
}

export function centerPanOnMarker(params: {
  x: number;
  y: number;
  mapWidth: number;
  mapHeight: number;
  origin: 'bottom-left' | 'top-left';
  baseSize: Size2D;
  zoom: number;
  viewport: Size2D;
}): Point2D {
  const { x, y, mapWidth, mapHeight, origin, baseSize, zoom, viewport } = params;
  const { leftPct, topPct } = getMarkerPositionPercent({
    x,
    y,
    mapWidth,
    mapHeight,
    origin,
  });
  const scaledW = baseSize.width * zoom;
  const scaledH = baseSize.height * zoom;

  return clampPan(
    {
      x: viewport.width / 2 - (leftPct / 100) * scaledW,
      y: viewport.height / 2 - (topPct / 100) * scaledH,
    },
    { width: scaledW, height: scaledH },
    viewport,
  );
}
