import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Eye,
  EyeOff,
  MapPin,
  Move,
  RotateCcw,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { WorldMapData, WorldMapMarker } from '../types/wiki';
import {
  centerPanOnMarker,
  clampPan,
  getCenteredPan,
  getCoverBaseSize,
  getMarkerPositionPercent,
  getMinZoom,
  zoomAroundPoint,
  type Point2D,
  type Size2D,
} from '../utils/mapMath';

interface WorldMapViewProps {
  title: string;
  sourceUrl: string;
  worldMap: WorldMapData;
  onSelectPage: (title: string) => void;
}

const MAX_ZOOM = 5.5;

export function WorldMapView({
  title,
  sourceUrl,
  worldMap,
  onSelectPage,
}: WorldMapViewProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<Size2D>({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point2D>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [sharpenEnabled, setSharpenEnabled] = useState(true);

  const [enabledCategoryIds, setEnabledCategoryIds] = useState<Set<string>>(
    () => new Set(worldMap.categories.map((c) => c.id)),
  );
  const [markerQuery, setMarkerQuery] = useState('');
  const [selectedMarker, setSelectedMarker] = useState<WorldMapMarker | null>(
    worldMap.markers[0] || null,
  );

  const mapSize = useMemo<Size2D>(
    () => ({ width: worldMap.width || 1, height: worldMap.height || 1 }),
    [worldMap.width, worldMap.height],
  );

  const baseSize = useMemo(
    () => getCoverBaseSize(mapSize, viewportSize),
    [mapSize, viewportSize],
  );

  const minZoom = useMemo(
    () => getMinZoom(mapSize, viewportSize),
    [mapSize, viewportSize],
  );

  // Refs to keep event handlers fresh without re-binding listeners
  const stateRef = useRef({ zoom, pan, baseSize, viewportSize, minZoom });
  stateRef.current = { zoom, pan, baseSize, viewportSize, minZoom };

  const hasInitializedPanRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPan: Point2D;
    didDrag: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  // Measure viewport with ResizeObserver and initialize centered pan
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = (width: number, height: number) => {
      if (width <= 0 || height <= 0) return;
      const nextViewport = { width, height };
      const nextBase = getCoverBaseSize(mapSize, nextViewport);
      setViewportSize(nextViewport);

      if (!hasInitializedPanRef.current) {
        hasInitializedPanRef.current = true;
        setPan(getCenteredPan(nextBase, stateRef.current.zoom, nextViewport));
      } else {
        setPan((prev) =>
          clampPan(
            prev,
            {
              width: nextBase.width * stateRef.current.zoom,
              height: nextBase.height * stateRef.current.zoom,
            },
            nextViewport,
          ),
        );
      }
    };

    const rect = el.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [mapSize]);

  // Attach non-passive wheel listener for smooth zoom toward cursor
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const {
        zoom: currentZoom,
        pan: currentPan,
        baseSize: currentBase,
        viewportSize: currentViewport,
        minZoom: currentMinZoom,
      } = stateRef.current;

      if (currentViewport.width <= 0 || currentViewport.height <= 0) return;

      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const nextZoom = Math.min(
        MAX_ZOOM,
        Math.max(currentMinZoom, Number((currentZoom * factor).toFixed(2))),
      );
      if (nextZoom === currentZoom) return;

      const rect = el.getBoundingClientRect();
      const anchor = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
      const nextPan = zoomAroundPoint({
        currentZoom,
        nextZoom,
        currentPan,
        anchor,
        baseSize: currentBase,
        viewport: currentViewport,
      });

      setZoom(nextZoom);
      setPan(nextPan);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const applyZoomToCenter = useCallback((targetZoom: number) => {
    const {
      zoom: currentZoom,
      pan: currentPan,
      baseSize: currentBase,
      viewportSize: currentViewport,
      minZoom: currentMinZoom,
    } = stateRef.current;

    const clampedZoom = Math.min(
      MAX_ZOOM,
      Math.max(currentMinZoom, Number(targetZoom.toFixed(2))),
    );
    const nextPan = zoomAroundPoint({
      currentZoom,
      nextZoom: clampedZoom,
      currentPan,
      anchor: {
        x: currentViewport.width / 2,
        y: currentViewport.height / 2,
      },
      baseSize: currentBase,
      viewport: currentViewport,
    });
    setZoom(clampedZoom);
    setPan(nextPan);
  }, []);

  const handleResetView = useCallback(() => {
    const { baseSize: currentBase, viewportSize: currentViewport } = stateRef.current;
    setZoom(1);
    setPan(getCenteredPan(currentBase, 1, currentViewport));
  }, []);

  const handleFocusMarker = useCallback(
    (marker: WorldMapMarker) => {
      setSelectedMarker(marker);
      setEnabledCategoryIds((prev) => {
        if (prev.has(marker.categoryId)) return prev;
        const next = new Set(prev);
        next.add(marker.categoryId);
        return next;
      });
      const { zoom: currentZoom, baseSize: currentBase, viewportSize: currentViewport } =
        stateRef.current;
      if (currentViewport.width > 0 && currentViewport.height > 0) {
        setPan(
          centerPanOnMarker({
            x: marker.x,
            y: marker.y,
            mapWidth: mapSize.width,
            mapHeight: mapSize.height,
            origin: worldMap.origin,
            baseSize: currentBase,
            zoom: currentZoom,
            viewport: currentViewport,
          }),
        );
      }
    },
    [mapSize.width, mapSize.height, worldMap.origin],
  );

  const handleShowAll = useCallback(() => {
    setEnabledCategoryIds(new Set(worldMap.categories.map((c) => c.id)));
  }, [worldMap.categories]);

  const handleHideAll = useCallback(() => {
    setEnabledCategoryIds(new Set());
    setSelectedMarker(null);
  }, []);

  const handleToggleCategory = useCallback(
    (catId: string) => {
      setEnabledCategoryIds((prev) => {
        const next = new Set(prev);
        if (next.has(catId)) {
          next.delete(catId);
          if (selectedMarker?.categoryId === catId) {
            setSelectedMarker(null);
          }
        } else {
          next.add(catId);
        }
        return next;
      });
    },
    [selectedMarker],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPan: stateRef.current.pan,
      didDrag: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;

    if (!drag.didDrag) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.didDrag = true;
      setIsDragging(true);
      try {
        viewportRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    }

    const { zoom: currentZoom, baseSize: currentBase, viewportSize: currentViewport } =
      stateRef.current;
    const nextPan = clampPan(
      {
        x: drag.startPan.x + dx,
        y: drag.startPan.y + dy,
      },
      {
        width: currentBase.width * currentZoom,
        height: currentBase.height * currentZoom,
      },
      currentViewport,
    );
    setPan(nextPan);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (drag.didDrag) {
      suppressNextClickRef.current = true;
      setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 0);
      try {
        viewportRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
      suppressNextClickRef.current = false;
    }
  };

  const handleViewportClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) return;
    const target = e.target as HTMLElement | null;
    if (target && !target.closest('[data-map-pin="true"]')) {
      setSelectedMarker(null);
    }
  };

  const categoryMap = useMemo(() => {
    const map = new Map<string, { name: string; color: string }>();
    for (const c of worldMap.categories) {
      map.set(c.id, { name: c.name, color: c.color });
    }
    return map;
  }, [worldMap.categories]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of worldMap.markers) {
      counts.set(m.categoryId, (counts.get(m.categoryId) || 0) + 1);
    }
    return counts;
  }, [worldMap.markers]);

  const visibleMarkers = useMemo(() => {
    const q = markerQuery.trim().toLowerCase();
    return worldMap.markers.filter((m) => {
      if (!enabledCategoryIds.has(m.categoryId)) {
        return false;
      }
      if (q && !m.title.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [worldMap.markers, enabledCategoryIds, markerQuery]);

  const getPinStyle = (marker: WorldMapMarker) => {
    const { leftPct, topPct } = getMarkerPositionPercent({
      x: marker.x,
      y: marker.y,
      mapWidth: worldMap.width,
      mapHeight: worldMap.height,
      origin: worldMap.origin,
    });

    return {
      left: `${leftPct}%`,
      top: `${topPct}%`,
    };
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E2DACB] dark:border-[#2C2825] pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-600 dark:text-stone-400">
            Интерактивный атлас
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
            {title}
          </h1>
          <p className="mt-1 text-xs text-stone-600 dark:text-stone-400 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Move className="w-3.5 h-3.5" aria-hidden="true" />
              Перетаскивайте карту мышкой и меняйте масштаб колёсиком
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {enabledCategoryIds.size > 0 ? (
                <>
                  Найдено меток:{' '}
                  <span className="font-mono-num font-semibold text-stone-800 dark:text-stone-200">
                    {visibleMarkers.length}
                  </span>
                  <span className="text-stone-600 dark:text-stone-400"> / {worldMap.markers.length}</span>
                </>
              ) : (
                <span className="italic text-stone-600 dark:text-stone-400">
                  Все метки скрыты
                </span>
              )}
            </span>
          </p>
        </div>

        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
        >
          <span>Оригинал на Fandom</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </header>

      {/* Controls */}
      <div className="p-4 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/60 dark:bg-[#1B1917] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <label htmlFor="map-marker-search" className="sr-only">
              Поиск локации на карте
            </label>
            <input
              id="map-marker-search"
              type="text"
              value={markerQuery}
              onChange={(e) => setMarkerQuery(e.target.value)}
              placeholder="Найти место..."
              className="pl-8 pr-3 py-1.5 min-h-[36px] w-48 rounded-md border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110] text-xs text-stone-900 dark:text-[#F0EBE1] placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:border-[#9A3412] dark:focus:border-[#FB923C]"
            />
          </div>

          <div className="inline-flex items-center p-0.5 rounded-md border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110] text-xs">
            <button
              type="button"
              onClick={handleShowAll}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                enabledCategoryIds.size === worldMap.categories.length
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                  : 'text-stone-700 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white'
              }`}
            >
              Все метки
            </button>
            <button
              type="button"
              onClick={handleHideAll}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                enabledCategoryIds.size === 0
                  ? 'bg-[#9A3412] dark:bg-[#C2410C] text-white'
                  : 'text-stone-700 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white'
              }`}
            >
              Скрыть все
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSharpenEnabled((v) => !v)}
            aria-pressed={sharpenEnabled}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              sharpenEnabled
                ? 'border-[#9A3412] dark:border-[#EA580C] bg-[#9A3412]/10 dark:bg-[#EA580C]/15 text-[#9A3412] dark:text-[#FB923C]'
                : 'border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110] text-stone-700 dark:text-stone-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Чёткость</span>
          </button>

          <div className="flex items-center gap-1 p-0.5 rounded-md border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110]">
            <button
              type="button"
              onClick={() => applyZoomToCenter(zoom - 0.35)}
              aria-label="Уменьшить масштаб карты"
              className="p-1.5 rounded text-stone-700 dark:text-stone-300 hover:bg-[#EBE5D9] dark:hover:bg-[#24211E]"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="font-mono-num text-xs px-1.5 text-stone-700 dark:text-stone-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => applyZoomToCenter(zoom + 0.35)}
              aria-label="Увеличить масштаб карты"
              className="p-1.5 rounded text-stone-700 dark:text-stone-300 hover:bg-[#EBE5D9] dark:hover:bg-[#24211E]"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Сбросить масштаб карты"
              className="p-1.5 rounded text-stone-700 dark:text-stone-300 hover:bg-[#EBE5D9] dark:hover:bg-[#24211E]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* SVG Unsharp-Mask Filter for crisp labels and roads */}
      <svg aria-hidden="true" className="sr-only" width="0" height="0">
        <defs>
          <filter id="tgw-map-sharpen">
            <feConvolveMatrix
              order="3"
              kernelMatrix="0 -0.24 0 -0.24 1.96 -0.24 0 -0.24 0"
              preserveAlpha="true"
            />
          </filter>
        </defs>
      </svg>

      {/* Map Canvas + Location Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_280px] gap-6 items-start">
        <div
          ref={viewportRef}
          data-testid="world-map-viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onClickCapture={handleClickCapture}
          onClick={handleViewportClick}
          className={`relative isolate rounded-xl border border-[#E2DACB] dark:border-[#2C2825] bg-[#EBE5D9] dark:bg-[#1B1917] overflow-hidden h-[56vh] min-h-[380px] max-h-[620px] touch-none select-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            data-testid="world-map-surface"
            data-pan-x={Math.round(pan.x)}
            data-pan-y={Math.round(pan.y)}
            data-zoom={zoom}
            className={`relative origin-top-left ${
              isDragging ? 'transition-none' : 'transition-[transform,width,height] duration-150 ease-out'
            }`}
            style={{
              width: viewportSize.width > 0 ? `${baseSize.width * zoom}px` : '100%',
              height: viewportSize.width > 0 ? `${baseSize.height * zoom}px` : 'auto',
              aspectRatio:
                viewportSize.width > 0
                  ? undefined
                  : `${worldMap.width} / ${worldMap.height}`,
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
            }}
          >
            {worldMap.imageUrl ? (
              <img
                src={worldMap.imageUrl}
                alt="Карта мира The Great Way"
                referrerPolicy="no-referrer"
                decoding="async"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                style={{
                  filter: sharpenEnabled
                    ? 'url(#tgw-map-sharpen) contrast(1.04) saturate(1.04)'
                    : undefined,
                }}
                className="w-full h-full object-cover select-none block pointer-events-none"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-stone-500">
                Изображение карты недоступно
              </div>
            )}

            {visibleMarkers.map((marker) => {
              const cat = categoryMap.get(marker.categoryId);
              const isSelected = selectedMarker?.id === marker.id;
              return (
                <button
                  key={marker.id}
                  type="button"
                  data-map-pin="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedMarker(marker);
                  }}
                  aria-label={`${marker.title} (${cat?.name || 'Метка'})`}
                  style={{
                    ...getPinStyle(marker),
                    backgroundColor: cat?.color || '#9A3412',
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md transition-transform focus-visible:outline-2 focus-visible:outline-white ${
                    isSelected
                      ? 'w-5 h-5 scale-125 z-20 ring-2 ring-stone-900'
                      : 'w-3.5 h-3.5 hover:scale-125 z-10'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Selected Location Inspector & Quick List */}
        <div className="space-y-4">
          {/* Category Filter Checklist (Reference Match) */}
          <div
            data-testid="category-filter-panel"
            className="p-3.5 rounded-xl border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#1A1816] shadow-xs space-y-2.5"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E2DACB] dark:border-[#2C2825] px-1">
              <button
                type="button"
                onClick={handleShowAll}
                className="text-xs font-semibold text-stone-800 dark:text-[#F0EBE1] hover:text-[#9A3412] dark:hover:text-[#EA580C] transition-colors py-1 px-1.5 rounded hover:bg-[#EBE5D9]/70 dark:hover:bg-[#262320]"
              >
                Show All
              </button>
              <button
                type="button"
                onClick={handleHideAll}
                className="text-xs font-semibold text-stone-800 dark:text-[#F0EBE1] hover:text-[#9A3412] dark:hover:text-[#EA580C] transition-colors py-1 px-1.5 rounded hover:bg-[#EBE5D9]/70 dark:hover:bg-[#262320]"
              >
                Hide All
              </button>
            </div>

            <ul className="space-y-1">
              {worldMap.categories.map((cat) => {
                const isChecked = enabledCategoryIds.has(cat.id);
                const count = categoryCounts.get(cat.id) || 0;
                return (
                  <li key={cat.id}>
                    <label
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors select-none ${
                        isChecked
                          ? 'bg-[#F3EFE6]/70 dark:bg-[#24211E] text-stone-900 dark:text-[#F0EBE1]'
                          : 'text-stone-500 dark:text-stone-400 hover:bg-[#F3EFE6]/40 dark:hover:bg-[#1E1C1A]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleCategory(cat.id)}
                          className="w-4 h-4 rounded border-[#C4B9A5] dark:border-stone-600 text-[#9A3412] dark:text-[#EA580C] focus:ring-[#9A3412] bg-white dark:bg-[#121110] cursor-pointer"
                        />
                        <span className="relative flex items-center justify-center shrink-0 w-4 h-4">
                          <MapPin
                            className="w-4 h-4 drop-shadow-xs"
                            style={{
                              color: cat.color,
                              fill: cat.color,
                            }}
                          />
                          <span className="absolute top-[4px] w-1.5 h-1.5 rounded-full bg-white shadow-2xs pointer-events-none" />
                        </span>
                        <span className="text-xs sm:text-sm font-medium truncate">
                          {cat.name}
                        </span>
                      </div>
                      <span className="font-mono-num text-xs sm:text-sm font-bold text-stone-800 dark:text-stone-200 pl-2">
                        {count}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          {selectedMarker ? (
            <div className="p-4 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/60 dark:bg-[#1B1917] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
                  <MapPin
                    className="w-3.5 h-3.5 shrink-0"
                    style={{
                      color:
                        categoryMap.get(selectedMarker.categoryId)?.color ||
                        '#9A3412',
                    }}
                  />
                  <span>
                    {categoryMap.get(selectedMarker.categoryId)?.name || 'Локация'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMarker(null)}
                  aria-label="Убрать отображение локации"
                  title="Убрать отображение локации"
                  className="p-1 -mr-1 rounded text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-[#E2DACB]/60 dark:hover:bg-[#2C2825] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F0EBE1]">
                {selectedMarker.title}
              </h2>

              {selectedMarker.description && (
                <p className="text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                  {selectedMarker.description}
                </p>
              )}

              <div className="flex items-center gap-2 pt-1">
                {selectedMarker.targetPage && (
                  <button
                    type="button"
                    onClick={() => onSelectPage(selectedMarker.targetPage!)}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[38px] rounded-lg bg-[#9A3412] hover:bg-[#7C2D12] dark:bg-[#C2410C] dark:hover:bg-[#9A3412] text-white text-xs font-medium transition-colors"
                  >
                    <span>Открыть статью</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedMarker(null)}
                  className="px-3 py-2 min-h-[38px] rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110] hover:bg-[#EBE5D9] dark:hover:bg-[#24211E] text-stone-700 dark:text-stone-300 text-xs font-medium transition-colors"
                >
                  Скрыть
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-lg border border-dashed border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/40 dark:bg-[#1B1917]/40 text-xs text-stone-600 dark:text-stone-400 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0" aria-hidden="true" />
              <span>Нажмите на метку на карте или выберите место из списка ниже.</span>
            </div>
          )}

          <div className="rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#171513] overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#E2DACB] dark:border-[#2C2825] text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 flex items-center justify-between">
              <span>Список локаций ({visibleMarkers.length})</span>
              {selectedMarker && (
                <button
                  type="button"
                  onClick={() => setSelectedMarker(null)}
                  className="text-[11px] normal-case font-normal text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200"
                >
                  Сбросить выбор
                </button>
              )}
            </div>
            <ul className="max-h-72 overflow-y-auto divide-y divide-[#E2DACB] dark:divide-[#2C2825]">
              {visibleMarkers.map((marker) => {
                const cat = categoryMap.get(marker.categoryId);
                const active = selectedMarker?.id === marker.id;
                return (
                  <li key={marker.id}>
                    <button
                      type="button"
                      onClick={() => handleFocusMarker(marker)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                        active
                          ? 'bg-[#9A3412]/10 dark:bg-[#EA580C]/15 font-semibold text-[#9A3412] dark:text-[#FB923C]'
                          : 'text-stone-700 dark:text-stone-300 hover:bg-[#F3EFE6]/60 dark:hover:bg-[#1B1917]'
                      }`}
                    >
                      <span className="truncate">{marker.title}</span>
                      <span className="text-[11px] text-stone-600 dark:text-stone-400 shrink-0">
                        {cat?.name}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
