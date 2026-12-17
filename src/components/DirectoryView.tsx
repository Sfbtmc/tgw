import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { CodexManifest } from '../types/codex';
import { CodexIcon } from './CodexIcon';

interface DirectoryViewProps {
  manifest: CodexManifest;
  onOpenPage: (title: string) => void;
  onOpenMap: () => void;
}

export function DirectoryView({
  manifest,
  onOpenPage,
  onOpenMap,
}: DirectoryViewProps) {
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [filterText, setFilterText] = useState('');

  const filteredGroups = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return manifest.hub.groups
      .filter((g) => selectedGroup === 'all' || g.id === selectedGroup)
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (i) =>
            !q ||
            i.title.toLowerCase().includes(q) ||
            i.description.toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [manifest.hub.groups, selectedGroup, filterText]);

  return (
    <div className="content-container">
      <h1 className="article-title" style={{ marginBottom: 6 }}>
        Справочник разделов
      </h1>
      <p style={{ color: 'var(--text-secondary)', marginTop: 0, marginBottom: 18 }}>
        Все {manifest.hub.groups.length} групп кодекса и быстрая фильтрация по главам и каталогам.
      </p>

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: 1, minWidth: 220, display: 'flex', alignItems: 'center' }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, color: 'var(--text-muted)', pointerEvents: 'none' }}
          />
          <input
            className="text-input"
            style={{ paddingLeft: 36, width: '100%' }}
            placeholder="Фильтр по названию раздела или описанию..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
        </div>
      </div>

      <div className="cta-row" style={{ marginBottom: 22 }}>
        <button
          type="button"
          className={`chip-btn ${selectedGroup === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedGroup('all')}
        >
          Все группы
        </button>
        {manifest.hub.groups.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`chip-btn ${selectedGroup === g.id ? 'active' : ''}`}
            onClick={() => setSelectedGroup(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      {filteredGroups.map((group) => (
        <section key={group.id} className="group-block">
          <div className="group-header">
            <div>
              <h2 className="group-title">{group.title}</h2>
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
