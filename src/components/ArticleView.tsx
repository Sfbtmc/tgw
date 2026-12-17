import { useEffect, useMemo, useState, useRef } from 'react';
import DOMPurify from 'dompurify';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  ImageOff,
  Info,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { CodexManifest, WikiPage } from '../types/codex';
import { resolveImageUrl } from '../services/codexStore';

interface ArticleViewProps {
  page: WikiPage;
  manifest: CodexManifest;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  onOpenPage: (title: string) => void;
  onRefreshPage: (title: string) => Promise<void>;
  onBack?: () => void;
}

const TAG_LABELS: Record<string, string> = {
  playable: 'Игровые (и)',
  non_playable: 'Неигровые (н)',
  wip: 'В работе (wip)',
};

export function ArticleView({
  page,
  manifest,
  isBookmarked,
  onToggleBookmark,
  onOpenPage,
  onRefreshPage,
  onBack,
}: ArticleViewProps) {
  const [catalogFilter, setCatalogFilter] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [onlyExisting, setOnlyExisting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [missingNotice, setMissingNotice] = useState<string | null>(null);
  
  // Ссылка на основной контент статьи для отслеживания скролла
  const articleContentRef = useRef<HTMLDivElement>(null);
  
  // Сохранение и восстановление позиции скролла
  const scrollPositionKey = `scroll-pos-${page.title}`;

  // Функция для сохранения позиции скролла с debounce
  const saveScrollPosition = useRef<() => void>(() => {
    // Пустая функция по умолчанию, будет заменена позже
  });

  // Восстановление позиции скролла при монтировании
  useEffect(() => {
    const savedPosition = localStorage.getItem(scrollPositionKey);
    if (savedPosition) {
      const position = parseInt(savedPosition, 10);
      if (!isNaN(position) && position > 0) {
        // Используем setTimeout для корректной работы с DOM
        setTimeout(() => {
          const viewport = document.querySelector('.scroll-viewport') as HTMLElement | null;
          if (viewport) {
            viewport.scrollTop = position;
          }
        }, 100);
      } else {
        // Если позиция равна 0 или неопределена, нужно установить скролл в начало
        setTimeout(() => {
          const viewport = document.querySelector('.scroll-viewport') as HTMLElement | null;
          if (viewport) {
            viewport.scrollTop = 0;
          }
        }, 100);
      }
    } else {
      // Если позиция не сохранена, устанавливаем в начало
      setTimeout(() => {
        const viewport = document.querySelector('.scroll-viewport') as HTMLElement | null;
        if (viewport) {
          viewport.scrollTop = 0;
        }
      }, 100);
    }
  }, [scrollPositionKey, page.title]);

  // Установка debounce функции для сохранения позиции скролла
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    
    const debouncedSaveScrollPosition = () => {
      const viewport = document.querySelector('.scroll-viewport') as HTMLElement | null;
      if (viewport) {
        const scrollTop = viewport.scrollTop;
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          localStorage.setItem(scrollPositionKey, scrollTop.toString());
        }, 300); // 300ms debounce
      }
    };
    
    saveScrollPosition.current = debouncedSaveScrollPosition;
    
    return () => {
      clearTimeout(timeoutId);
    };
  }, [scrollPositionKey]);

  // Слушатель скролла
  useEffect(() => {
    const viewport = document.querySelector('.scroll-viewport') as HTMLElement | null;
    if (viewport) {
      viewport.addEventListener('scroll', saveScrollPosition.current, { passive: true });
      
      return () => {
        viewport.removeEventListener('scroll', saveScrollPosition.current);
      };
    }
  }, [saveScrollPosition]);

  // Previous / Next chapter navigation for Guidebook & Handbook
  const chapterNeighbors = useMemo(() => {
    for (const group of manifest.hub.groups) {
      if (group.id !== 'guidebook' && group.id !== 'handbook') continue;
      const idx = group.items.findIndex(
        (i) => i.pageTitle === page.title || i.pageTitle === page.requestedTitle
      );
      if (idx >= 0) {
        return {
          groupTitle: group.title,
          prev: idx > 0 ? group.items[idx - 1] : null,
          next: idx < group.items.length - 1 ? group.items[idx + 1] : null,
        };
      }
    }
    return null;
  }, [manifest.hub.groups, page.title, page.requestedTitle]);

  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    for (const ci of page.catalogItems || []) {
      if (ci.tag) tags.add(ci.tag);
    }
    return Array.from(tags);
  }, [page.catalogItems]);

  const filteredCatalogItems = useMemo(() => {
    const q = catalogFilter.trim().toLowerCase();
    return (page.catalogItems || []).filter((ci) => {
      if (onlyExisting && !ci.exists) return false;
      if (selectedTag !== 'all' && ci.tag !== selectedTag) return false;
      if (!q) return true;
      return (
        ci.title.toLowerCase().includes(q) ||
        ci.section.toLowerCase().includes(q) ||
        ci.meta.toLowerCase().includes(q)
      );
    });
  }, [page.catalogItems, catalogFilter, selectedTag, onlyExisting]);

  const groupedCatalog = useMemo(() => {
    const map = new Map<string, typeof filteredCatalogItems>();
    for (const item of filteredCatalogItems) {
      const sec = item.section || 'Список';
      const arr = map.get(sec) || [];
      arr.push(item);
      map.set(sec, arr);
    }
    return Array.from(map.entries());
  }, [filteredCatalogItems]);

  const handleWikiClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    const missingEl = target.closest('[data-wiki-missing="true"]') as HTMLElement | null;
    if (missingEl) {
      e.preventDefault();
      setMissingNotice(`Статья «${missingEl.textContent?.trim()}» ещё не написана на вики проекта.`);
      return;
    }

    const linkEl = target.closest('a') as HTMLAnchorElement | null;
    if (!linkEl) return;

    const wikiPage = linkEl.getAttribute('data-wiki-page');
    if (wikiPage) {
      e.preventDefault();
      onOpenPage(wikiPage);
      return;
    }

    const href = linkEl.getAttribute('href') || '';
    if (href.startsWith('?page=')) {
      e.preventDefault();
      const decoded = decodeURIComponent(href.slice(6));
      onOpenPage(decoded);
      return;
    }

    if (href.startsWith('#')) {
      e.preventDefault();
      const id = decodeURIComponent(href.slice(1));
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (href.startsWith('http://') || href.startsWith('https://')) {
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
    }
  };

  const hasToc = (page.toc?.length || 0) >= 3;

  return (
    <div className="content-container" style={{ maxWidth: hasToc ? 1140 : 940 }}>
      <div className={`article-layout ${hasToc ? 'has-toc' : ''}`}>
        <article className="article-paper">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {onBack && (
                <button type="button" className="chip-btn" onClick={onBack}>
                  <ArrowLeft size={14} /> Назад
                </button>
              )}
              {chapterNeighbors && (
                <span className="tag-pill">{chapterNeighbors.groupTitle}</span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className={`chip-btn ${isBookmarked ? 'active' : ''}`}
                onClick={onToggleBookmark}
              >
                {isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                {isBookmarked ? 'В закладках' : 'В закладки'}
              </button>
              <button
                type="button"
                className="icon-btn"
                title="Обновить статью с сервера"
                aria-label="Обновить статью с сервера"
                disabled={refreshing}
                onClick={async () => {
                  setRefreshing(true);
                  try {
                    await onRefreshPage(page.title);
                  } finally {
                    setRefreshing(false);
                  }
                }}
              >
                <RefreshCw size={15} className={refreshing ? 'spin' : ''} />
              </button>
            </div>
          </div>

          <h1 className="article-title">{page.title}</h1>

          <div className="article-meta-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Clock size={14} /> ~{page.readingTimeMinutes || 1} мин чтения
            </span>
            {page.isCatalog && (
              <span className="tag-pill">
                Каталог · {page.catalogItems.length} позиций
              </span>
            )}
            {page.sourceUrl && (
              <a
                href={page.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 'auto', fontSize: 13 }}
              >
                Источник <ExternalLink size={13} />
              </a>
            )}
          </div>

          <div className="outdated-notice" role="note">
            <Info size={18} className="outdated-notice-icon" />
            <div>
              Информация в статье может быть устаревшей — редакция и правила постоянно обновляются.
              Актуальные детали уточняйте у мастеров сервера.
            </div>
          </div>

          {missingNotice && (
            <div
              style={{
                background: 'var(--status-warn-soft)',
                color: 'var(--status-warn)',
                borderRadius: 'var(--radius-sm)',
                padding: '9px 12px',
                fontSize: 13.5,
                marginBottom: 16,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span>{missingNotice}</span>
              <button
                type="button"
                className="chip-btn"
                onClick={() => setMissingNotice(null)}
              >
                <X size={13} />
              </button>
            </div>
          )}

          {page.attributes && page.attributes.length > 0 && (
            <div className="attributes-card" onClick={handleWikiClick}>
              <div className="attributes-grid">
                {page.attributes.map((attr) => (
                  <div key={attr.label}>
                    <div className="attr-label">{attr.label}</div>
                    <div
                      className="attr-value"
                      dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(attr.valueHtml || attr.valueText, {
                          ADD_ATTR: ['target', 'data-wiki-page', 'data-wiki-missing'],
                        }),
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {page.isCatalog && page.catalogItems.length > 0 && (
            <section style={{ marginBottom: 24 }}>
              <div className="filter-bar">
                <div style={{ position: 'relative', flex: 1, minWidth: 200, display: 'flex', alignItems: 'center' }}>
                  <Search
                    size={15}
                    style={{ position: 'absolute', left: 11, color: 'var(--text-muted)', pointerEvents: 'none' }}
                  />
                  <input
                    className="text-input"
                    style={{ paddingLeft: 34, width: '100%' }}
                    placeholder={`Фильтр в «${page.title}»...`}
                    value={catalogFilter}
                    onChange={(e) => setCatalogFilter(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className={`chip-btn ${onlyExisting ? 'active' : ''}`}
                  onClick={() => setOnlyExisting((v) => !v)}
                >
                  Только готовые ({page.catalogItems.filter((c) => c.exists).length})
                </button>
              </div>

              {availableTags.length > 0 && (
                <div className="cta-row" style={{ marginBottom: 14 }}>
                  <button
                    type="button"
                    className={`chip-btn ${selectedTag === 'all' ? 'active' : ''}`}
                    onClick={() => setSelectedTag('all')}
                  >
                    Все ({page.catalogItems.length})
                  </button>
                  {availableTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={`chip-btn ${selectedTag === tag ? 'active' : ''}`}
                      onClick={() => setSelectedTag(tag)}
                    >
                      {TAG_LABELS[tag] || tag} (
                      {page.catalogItems.filter((c) => c.tag === tag).length})
                    </button>
                  ))}
                </div>
              )}

              {groupedCatalog.map(([sectionName, items]) => (
                <div key={sectionName} style={{ marginBottom: 18 }}>
                  <h3
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontSize: 20,
                      margin: '0 0 10px',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {sectionName} ({items.length})
                  </h3>
                  <div className="catalog-items-grid">
                    {items.map((item) => (
                      <button
                        key={`${sectionName}-${item.title}`}
                        type="button"
                        className={`catalog-item-btn ${item.exists ? '' : 'missing'}`}
                        onClick={() => {
                          if (item.exists && item.targetPage) {
                            onOpenPage(item.targetPage);
                          } else {
                            setMissingNotice(`Статья «${item.title}» ещё не заполнена на вики.`);
                          }
                        }}
                      >
                        <span style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</span>
                        {(item.tag || item.meta) && (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {TAG_LABELS[item.tag] || item.tag || item.meta}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          {page.html && (
            <div
              ref={articleContentRef}
              className="wiki-prose"
              onClick={handleWikiClick}
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(page.html, {
                  ADD_ATTR: ['target', 'data-wiki-page', 'data-wiki-missing'],
                }),
              }}
            />
          )}

          {page.images && page.images.length > 0 && (
            <section style={{ marginTop: 28, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 22, margin: '0 0 8px' }}>
                Иллюстрации ({page.images.length})
              </h2>
              <div className="gallery-grid">
                {page.images.map((img, i) => {
                  const fullSrc = resolveImageUrl(img.src, manifest.sourceBaseUrl);
                  return (
                    <GalleryImageTile
                      key={`${img.src}-${i}`}
                      src={fullSrc}
                      alt={img.alt || page.title}
                      onOpen={() => setLightboxSrc(fullSrc)}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {page.relatedLinks && page.relatedLinks.length > 0 && (
            <section style={{ marginTop: 28, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
              <div className="attr-label" style={{ marginBottom: 8 }}>
                Связанные статьи
              </div>
              <div className="cta-row">
                {page.relatedLinks.slice(0, 14).map((title) => (
                  <button
                    key={title}
                    type="button"
                    className="chip-btn"
                    onClick={() => onOpenPage(title)}
                  >
                    {title}
                  </button>
                ))}
              </div>
            </section>
          )}

          {chapterNeighbors && (chapterNeighbors.prev || chapterNeighbors.next) && (
            <nav
              style={{
                marginTop: 28,
                paddingTop: 18,
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              {chapterNeighbors.prev ? (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => onOpenPage(chapterNeighbors.prev!.pageTitle)}
                >
                  <ArrowLeft size={15} />
                  {chapterNeighbors.prev.title}
                </button>
              ) : (
                <span />
              )}
              {chapterNeighbors.next && (
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => onOpenPage(chapterNeighbors.next!.pageTitle)}
                >
                  {chapterNeighbors.next.title}
                  <ArrowRight size={15} />
                </button>
              )}
            </nav>
          )}
        </article>

        {hasToc && (
          <aside className="toc-sticky" aria-label="Содержание статьи">
            <div className="toc-title">Содержание</div>
            {page.toc.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className={`toc-link level-${entry.level}`}
                onClick={() => {
                  document.getElementById(entry.id)?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {entry.text}
              </button>
            ))}
          </aside>
        )}
      </div>

      {lightboxSrc && (
        <div
          className="modal-backdrop"
          style={{ alignItems: 'center' }}
          onClick={() => setLightboxSrc(null)}
        >
          <div style={{ position: 'relative', maxWidth: '92vw', maxHeight: '88vh' }}>
            <img
              src={lightboxSrc}
              alt={page.title}
              style={{
                maxWidth: '92vw',
                maxHeight: '86vh',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                display: 'block',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function GalleryImageTile({
  src,
  alt,
  onOpen,
}: {
  src: string;
  alt: string;
  onOpen: () => void;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className="gallery-thumb"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          color: 'var(--text-muted)',
          fontSize: 11.5,
          padding: 8,
          textAlign: 'center',
        }}
      >
        <ImageOff size={20} />
        <span>Нужен кэш оффлайн-иллюстраций</span>
      </div>
    );
  }

  return (
    <button type="button" className="gallery-thumb" onClick={onOpen}>
      <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
    </button>
  );
}
