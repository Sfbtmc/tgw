import {
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  Map as MapIcon,
  Search,
} from 'lucide-react';
import type { CodexManifest, HistoryEntry } from '../types/codex';
import { CodexIcon } from './CodexIcon';

interface HomeViewProps {
  manifest: CodexManifest;
  history: HistoryEntry[];
  onOpenPage: (title: string) => void;
  onOpenMap: () => void;
  onOpenSearch: () => void;
  onOpenDirectory: () => void;
}

export function HomeView({
  manifest,
  history,
  onOpenPage,
  onOpenMap,
  onOpenSearch,
  onOpenDirectory,
}: HomeViewProps) {
  const { hub } = manifest;

  return (
    <div className="content-container">
      <section className="hero-card">
        <div className="eyebrow">
          СПРАВОЧНИК РЕДАКЦИИ D&amp;D · АВТОНОМНЫЙ КОДЕКС
        </div>

        <h1 className="hero-title">Кодекс {hub.siteTitle}</h1>
        <p className="hero-lead">{hub.introParagraphs?.[0]}</p>

        <div className="cta-row">
          <button
            type="button"
            className="primary-btn"
            onClick={() => onOpenPage('Путеводитель: Введение в мир')}
          >
            <BookOpen size={16} />
            Путеводитель новичка
            <ArrowRight size={16} />
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => onOpenPage('Классы')}
          >
            Классы
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => onOpenPage('Расы')}
          >
            Расы
          </button>
          <button type="button" className="secondary-btn" onClick={onOpenMap}>
            <MapIcon size={16} />
            Карта мира
          </button>
          <button type="button" className="secondary-btn" onClick={onOpenSearch}>
            <Search size={16} />
            Поиск по базе
          </button>
        </div>
        {hub.disclaimer && (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '14px 0 0' }}>
            {hub.disclaimer}
          </p>
        )}
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{manifest.totalUniquePages.toLocaleString('ru-RU')}</div>
          <div className="stat-label">Статей и глав в оффлайне</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {hub.groups.reduce((acc, g) => acc + g.items.length, 0)}
          </div>
          <div className="stat-label">Разделов и глав кодекса</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{manifest.totalUniqueImages.toLocaleString('ru-RU')}</div>
          <div className="stat-label">Иллюстраций в каталоге</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {new Date(manifest.syncedAt).toLocaleDateString('ru-RU')}
          </div>
          <div className="stat-label">Дата синхронизации</div>
        </div>
      </section>

      {history.length > 0 && (
        <section style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Clock size={16} style={{ color: 'var(--accent)' }} />
            <strong style={{ fontSize: 14 }}>Недавно открытые</strong>
          </div>
          <div className="cta-row">
            {history.slice(0, 8).map((item) => (
              <button
                key={item.title}
                type="button"
                className="chip-btn"
                onClick={() => onOpenPage(item.title)}
              >
                {item.title}
              </button>
            ))}
          </div>
        </section>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 26, margin: 0 }}>
          Разделы кодекса
        </h2>
        <button type="button" className="chip-btn" onClick={onOpenDirectory}>
          <Compass size={14} /> Все разделы списком
        </button>
      </div>

      {hub.groups.map((group, idx) => (
        <section key={group.id} className="group-block">
          <div className="group-header">
            <div>
              <h3 className="group-title">
                0{idx + 1}. {group.title}
              </h3>
              <p className="group-subtitle">{group.subtitle}</p>
            </div>
          </div>
          <div className="cards-grid">
            {group.items.map((item) => (
              <button
                key={item.pageTitle}
                type="button"
                className="codex-card"
                onClick={() =>
                  item.pageTitle === 'Карта:Мира'
                    ? onOpenMap()
                    : onOpenPage(item.pageTitle)
                }
              >
                <div className="codex-card-top">
                  <div className="codex-card-title">{item.title}</div>
                  <div className="codex-card-icon">
                    <CodexIcon name={item.iconName} size={17} />
                  </div>
                </div>
                <div className="codex-card-desc">{item.description}</div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
