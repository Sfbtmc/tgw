import { useState } from 'react';
import {
  Bookmark,
  Clock,
  DownloadCloud,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { BookmarkEntry, CodexManifest, HistoryEntry } from '../types/codex';
import { prefetchAllImagesForOffline, syncCodexFromServer } from '../services/codexStore';

interface BookmarksViewProps {
  manifest: CodexManifest;
  bookmarks: BookmarkEntry[];
  history: HistoryEntry[];
  onOpenPage: (title: string) => void;
  onRemoveBookmark: (title: string) => void;
  onClearHistory: () => void;
  onClearAll: () => void;
  onManifestUpdated: (manifest: CodexManifest) => void;
}

export function BookmarksView({
  manifest,
  bookmarks,
  history,
  onOpenPage,
  onRemoveBookmark,
  onClearHistory,
  onClearAll,
  onManifestUpdated,
}: BookmarksViewProps) {
  const [imgProgress, setImgProgress] = useState<{ done: number; total: number } | null>(null);
  const [imgResult, setImgResult] = useState<string | null>(null);
  const [syncProgress, setSyncProgress] = useState<{ done: number; total: number } | null>(null);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  const handleServerSync = async (fullSync: boolean) => {
    setSyncResult(null);
    setSyncProgress({ done: 0, total: fullSync ? manifest.totalUniquePages : 45 });
    try {
      const res = await syncCodexFromServer(manifest, fullSync, (done, total) =>
        setSyncProgress({ done, total })
      );
      onManifestUpdated(res.manifest);
      setSyncResult(`Синхронизация завершена: обновлено ${res.updated} стр., ошибок ${res.failed}.`);
    } catch (err) {
      setSyncResult(err instanceof Error ? err.message : 'Ошибка синхронизации с сайтом');
    } finally {
      setSyncProgress(null);
    }
  };

  const handleDownloadImages = async () => {
    setImgResult(null);
    setImgProgress({ done: 0, total: manifest.totalUniqueImages || 1 });
    try {
      const res = await prefetchAllImagesForOffline(
        manifest.sourceBaseUrl,
        (done, total) => setImgProgress({ done, total })
      );
      setImgResult(`Готово: сохранено ${res.cached}, не удалось ${res.failed}.`);
    } catch (err) {
      setImgResult(
        err instanceof Error ? err.message : 'Ошибка загрузки иллюстраций'
      );
    } finally {
      setImgProgress(null);
    }
  };

  return (
    <div className="content-container">
      <h1 className="article-title" style={{ marginBottom: 6 }}>
        Закладки и оффлайн-данные
      </h1>
      <p style={{ color: 'var(--text-secondary)', marginTop: 0, marginBottom: 22 }}>
        Сохранённые статьи, история чтения и управление локальным оффлайн-пакетом.
      </p>

      <section className="hero-card" style={{ padding: '20px 22px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <strong style={{ fontSize: 16 }}>Автономный пакет кодекса</strong>
            <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 4 }}>
              Тексты всех {manifest.totalUniquePages.toLocaleString('ru-RU')} статей и карта мира уже внутри приложения. Последняя синхронизация: {new Date(manifest.syncedAt).toLocaleString('ru-RU')}.
            </div>
          </div>
          <div className="cta-row">
            <button
              type="button"
              className="secondary-btn"
              disabled={Boolean(syncProgress) || Boolean(imgProgress)}
              onClick={() => handleServerSync(false)}
            >
              <RefreshCw size={15} />
              {syncProgress
                ? `Синхронизация (${syncProgress.done}/${syncProgress.total})`
                : 'Синхронизировать разделы'}
            </button>
            <button
              type="button"
              className="secondary-btn"
              disabled={Boolean(syncProgress) || Boolean(imgProgress)}
              onClick={() => handleServerSync(true)}
            >
              <RefreshCw size={15} />
              Обновить все статьи
            </button>
            <button
              type="button"
              className="primary-btn"
              disabled={Boolean(imgProgress) || Boolean(syncProgress)}
              onClick={handleDownloadImages}
            >
              {imgProgress ? (
                <>
                  <RefreshCw size={15} />
                  Загрузка ({imgProgress.done}/{imgProgress.total})
                </>
              ) : (
                <>
                  <DownloadCloud size={15} />
                  Скачать иллюстрации ({manifest.totalUniqueImages})
                </>
              )}
            </button>
          </div>
        </div>
        {syncResult && (
          <div style={{ marginTop: 10, fontSize: 13, color: 'var(--status-ok)' }}>
            {syncResult}
          </div>
        )}
        {imgResult && (
          <div style={{ marginTop: 10, fontSize: 13, color: 'var(--status-ok)' }}>
            {imgResult}
          </div>
        )}
      </section>

      <section style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Bookmark size={18} style={{ color: 'var(--accent)' }} />
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, margin: 0 }}>
            Закладки ({bookmarks.length})
          </h2>
        </div>

        {bookmarks.length === 0 ? (
          <div className="stat-card" style={{ color: 'var(--text-muted)' }}>
            Пока нет сохранённых статей. Нажмите «В закладки» при чтении любого материала.
          </div>
        ) : (
          <div className="cards-grid">
            {bookmarks.map((bm) => (
              <div key={bm.title} className="codex-card" style={{ cursor: 'default' }}>
                <div className="codex-card-top">
                  <button
                    type="button"
                    style={{
                      border: 'none',
                      background: 'none',
                      padding: 0,
                      textAlign: 'left',
                      fontWeight: 700,
                      fontSize: 15,
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                    }}
                    onClick={() => onOpenPage(bm.title)}
                  >
                    {bm.title}
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Удалить закладку"
                    onClick={() => onRemoveBookmark(bm.title)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                {bm.categoryTitle && (
                  <span className="tag-pill" style={{ alignSelf: 'flex-start' }}>
                    {bm.categoryTitle}
                  </span>
                )}
                {bm.excerpt && <div className="codex-card-desc">{bm.excerpt}</div>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={18} style={{ color: 'var(--accent)' }} />
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, margin: 0 }}>
              История чтения ({history.length})
            </h2>
          </div>
          {history.length > 0 && (
            <button type="button" className="chip-btn" onClick={onClearHistory}>
              Очистить историю
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="stat-card" style={{ color: 'var(--text-muted)' }}>
            История просмотров пуста.
          </div>
        ) : (
          <div className="catalog-items-grid">
            {history.map((h) => (
              <button
                key={h.title}
                type="button"
                className="catalog-item-btn"
                onClick={() => onOpenPage(h.title)}
              >
                <span style={{ fontWeight: 700, fontSize: 14 }}>{h.title}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {new Date(h.visitedAt).toLocaleString('ru-RU')}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
        <button type="button" className="chip-btn" onClick={onClearAll}>
          <Trash2 size={14} /> Сбросить закладки, историю и настройки
        </button>
      </section>
    </div>
  );
}
