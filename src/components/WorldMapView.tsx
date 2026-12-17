import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { WorldMapData, WorldMapMarker } from '../types/codex';

interface WorldMapViewProps {
  mapData: WorldMapData;
  onOpenPage: (title: string) => void;
}

export function WorldMapView({ mapData, onOpenPage }: WorldMapViewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.55);
  const [offset, setOffset] = useState({ x: -1350, y: -220 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const [visibleCats, setVisibleCats] = useState<Set<string>>(
    () => new Set(mapData.categories.map((c) => c.id))
  );
  const [search, setSearch] = useState('');
  const [selectedMarker, setSelectedMarker] = useState<WorldMapMarker | null>(null);
  const [crisp, setCrisp] = useState(false);

  const fitMap = () => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = Math.max(0.2, Math.min(rect.width / mapData.width, rect.height / mapData.height));
    setScale(Number(s.toFixed(2)));
    setOffset({
      x: (rect.width - mapData.width * s) / 2,
      y: (rect.height - mapData.height * s) / 2,
    });
  };

  useEffect(() => {
    // Center around the Great City (~3334, 972 from bottom-left) on initial mount
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const initialScale = 0.65;
    const cityTopY = mapData.height - 972;
    setScale(initialScale);
    setOffset({
      x: rect.width / 2 - 3300 * initialScale,
      y: rect.height / 2 - cityTopY * initialScale,
    });
  }, [mapData.height]);

  const catMap = useMemo(() => {
    const m = new Map<string, { name: string; color: string }>();
    for (const c of mapData.categories) m.set(c.id, { name: c.name, color: c.color });
    return m;
  }, [mapData.categories]);

  const filteredMarkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mapData.markers.filter((m) => {
      if (!visibleCats.has(m.categoryId)) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    });
  }, [mapData.markers, visibleCats, search]);

  const focusMarker = (marker: WorldMapMarker) => {
    setSelectedMarker(marker);
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nextScale = Math.max(scale, 0.9);
    const topY = mapData.origin === 'bottom-left' ? mapData.height - marker.y : marker.y;
    setScale(nextScale);
    setOffset({
      x: rect.width / 2 - marker.x * nextScale,
      y: rect.height / 2 - topY * nextScale,
    });
  };

  const zoomBy = (factor: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const nextScale = Math.min(2.6, Math.max(0.18, Number((scale * factor).toFixed(2))));
    const ratio = nextScale / scale;
    setScale(nextScale);
    setOffset({
      x: cx - (cx - offset.x) * ratio,
      y: cy - (cy - offset.y) * ratio,
    });
  };

  const toggleCategory = (id: string) => {
    setVisibleCats((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="content-container" style={{ maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <div>
          <h1 className="article-title" style={{ marginBottom: 4 }}>
            Карта мира
          </h1>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Оффлайн-атлас ({mapData.width}×{mapData.height}) · {filteredMarkers.length} из {mapData.markers.length} локаций
          </div>
        </div>
      </div>

      <div className="map-shell">
        <div className="map-toolbar">
          <div style={{ position: 'relative', flex: 1, minWidth: 180, display: 'flex', alignItems: 'center' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, color: 'var(--text-muted)' }} />
            <input
              className="text-input"
              style={{ padding: '7px 10px 7px 32px', width: '100%' }}
              placeholder="Найти место на карте..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="chip-btn"
            onClick={() => setVisibleCats(new Set(mapData.categories.map((c) => c.id)))}
          >
            <Eye size={14} /> Все
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => setVisibleCats(new Set())}
          >
            <EyeOff size={14} /> Скрыть
          </button>
          <button
            type="button"
            className={`chip-btn ${crisp ? 'active' : ''}`}
            onClick={() => setCrisp((v) => !v)}
          >
            Чёткость
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button type="button" className="icon-btn" onClick={() => zoomBy(0.8)} aria-label="Отдалить">
              <Minus size={16} />
            </button>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, minWidth: 44, textAlign: 'center' }}>
              {Math.round(scale * 100)}%
            </span>
            <button type="button" className="icon-btn" onClick={() => zoomBy(1.25)} aria-label="Приблизить">
              <Plus size={16} />
            </button>
            <button type="button" className="icon-btn" onClick={fitMap} aria-label="Показать всю карту" title="Вся карта">
              <RotateCcw size={15} />
            </button>
          </div>
        </div>

        <div className="cta-row">
          {mapData.categories.map((cat) => {
            const active = visibleCats.has(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                className="chip-btn"
                style={{
                  opacity: active ? 1 : 0.48,
                  borderColor: active ? cat.color : undefined,
                }}
                onClick={() => toggleCategory(cat.id)}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: cat.color,
                    display: 'inline-block',
                  }}
                />
                {cat.name}
              </button>
            );
          })}
        </div>

        <div
          ref={stageRef}
          className="map-stage"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            setDragging(true);
            dragStart.current = {
              x: e.clientX,
              y: e.clientY,
              ox: offset.x,
              oy: offset.y,
            };
          }}
          onPointerMove={(e) => {
            if (!dragging || !dragStart.current) return;
            setOffset({
              x: dragStart.current.ox + (e.clientX - dragStart.current.x),
              y: dragStart.current.oy + (e.clientY - dragStart.current.y),
            });
          }}
          onPointerUp={() => {
            setDragging(false);
            dragStart.current = null;
          }}
          onWheel={(e) => {
            e.preventDefault();
            zoomBy(e.deltaY < 0 ? 1.12 : 0.89);
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: mapData.width,
              height: mapData.height,
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              transformOrigin: '0 0',
            }}
          >
            <img
              src="./media/world-map.jpg"
              alt="Карта мира The Great Way"
              draggable={false}
              style={{
                width: mapData.width,
                height: mapData.height,
                display: 'block',
                imageRendering: crisp ? 'pixelated' : 'auto',
              }}
            />

            {filteredMarkers.map((marker) => {
              const cat = catMap.get(marker.categoryId);
              const isSelected = selectedMarker?.id === marker.id;
              const topY =
                mapData.origin === 'bottom-left'
                  ? mapData.height - marker.y
                  : marker.y;
              return (
                <button
                  key={marker.id}
                  type="button"
                  className={`map-pin ${isSelected ? 'selected' : ''}`}
                  style={{
                    left: marker.x,
                    top: topY,
                    background: cat?.color || '#d46b47',
                    transform: `translate(-50%, -50%) scale(${(1 / scale) * (isSelected ? 1.35 : 0.95)})`,
                  }}
                  onClick={() => setSelectedMarker(marker)}
                  title={marker.title}
                >
                  {(isSelected || scale >= 0.72) && (
                    <span className="map-pin-label">{marker.title}</span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedMarker && (
            <div
              style={{
                position: 'absolute',
                left: 14,
                bottom: 14,
                right: 14,
                maxWidth: 400,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 14px',
                boxShadow: 'var(--shadow-lg)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MapPin size={16} style={{ color: catMap.get(selectedMarker.categoryId)?.color }} />
                  <strong>{selectedMarker.title}</strong>
                </div>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => setSelectedMarker(null)}
                >
                  Закрыть
                </button>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                {catMap.get(selectedMarker.categoryId)?.name} · Координаты: {Math.round(selectedMarker.x)}, {Math.round(selectedMarker.y)}
              </div>
              {selectedMarker.description && (
                <p style={{ fontSize: 13.5, margin: '8px 0 0', color: 'var(--text-secondary)' }}>
                  {selectedMarker.description}
                </p>
              )}
              {selectedMarker.targetPage && (
                <button
                  type="button"
                  className="primary-btn"
                  style={{ marginTop: 10, padding: '6px 12px', fontSize: 13 }}
                  onClick={() => onOpenPage(selectedMarker.targetPage!)}
                >
                  Открыть статью
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <section style={{ marginTop: 22 }}>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 22, marginBottom: 10 }}>
          Все локации ({filteredMarkers.length})
        </h2>
        <div className="catalog-items-grid">
          {filteredMarkers.map((marker) => {
            const cat = catMap.get(marker.categoryId);
            return (
              <button
                key={marker.id}
                type="button"
                className="catalog-item-btn"
                onClick={() => focusMarker(marker)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{marker.title}</span>
                  <LocateFixed size={14} style={{ color: 'var(--text-muted)' }} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: cat?.color,
                    }}
                  />
                  {cat?.name}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
