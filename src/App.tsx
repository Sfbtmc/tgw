import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Compass,
  Home,
  Map as MapIcon,
  Menu,
  Moon,
  Search,
  Sun,
  Type,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  BookmarkEntry,
  CodexManifest,
  FontFamily,
  FontScale,
  HistoryEntry,
  PrimaryTab,
  ThemeMode,
  WikiPage,
} from './types/codex';
import {
  clearAllUserData,
  clearHistory,
  ensureAllChunksInIndexedDB,
  getBookmarks,
  getHistory,
  getPageByTitle,
  getSavedFontFamily,
  getSavedTheme,
  loadManifest,
  recordHistory,
  refreshPageFromServer,
  saveFontFamily,
  saveTheme,
  toggleBookmark,
} from './services/codexStore';
import { HomeView } from './components/HomeView';
import { DirectoryView } from './components/DirectoryView';
import { ArticleView } from './components/ArticleView';
import { WorldMapView } from './components/WorldMapView';
import { BookmarksView } from './components/BookmarksView';
import { SearchModal } from './components/SearchModal';

type RouteState =
  | { kind: 'tab'; tab: PrimaryTab }
  | { kind: 'page'; title: string };

export function App() {
  const [manifest, setManifest] = useState<CodexManifest | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [routeStack, setRouteStack] = useState<RouteState[]>([{ kind: 'tab', tab: 'home' }]);
  const [activePage, setActivePage] = useState<WikiPage | null>(null);
  const [mapPage, setMapPage] = useState<WikiPage | null>(null);
  const [pageLoading, setPageLoading] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(getSavedTheme);
  const [fontFamily, setFontFamily] = useState<FontFamily>(getSavedFontFamily);
  const [fontScale, setFontScale] = useState<FontScale>('normal');
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(['guidebook', 'handbook'])
  );

  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  const viewportRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const currentRoute = routeStack[routeStack.length - 1];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-family', fontFamily);
    saveFontFamily(fontFamily);
  }, [fontFamily]);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', fontScale);
    // saveFontScale(fontScale);  // Убрано так как не используется
  }, [fontScale]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [m, bms, hist] = await Promise.all([
          loadManifest(),
          getBookmarks(),
          getHistory(),
        ]);
        if (!active) return;
        setManifest(m);
        setBookmarks(bms);
        setHistory(hist);

        ensureAllChunksInIndexedDB(m).catch(() => {});
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Ошибка инициализации базы');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const openPage = useCallback(
    async (title: string) => {
      if (!manifest) return;
      if (title === 'Карта:Мира' || title === 'Карта мира') {
        setRouteStack((prev) => [...prev, { kind: 'tab', tab: 'map' }]);
        setDrawerOpen(false);
        return;
      }

      setPageLoading(true);
      setDrawerOpen(false);
      setRouteStack((prev) => {
        const last = prev[prev.length - 1];
        if (last.kind === 'page' && last.title === title) return prev;
        return [...prev, { kind: 'page', title }];
      });

      const page = await getPageByTitle(title, manifest);
      setActivePage(page);
      setPageLoading(false);

      if (page) {
        const indexMeta = manifest.index.find((i) => i.title === page.title);
        const updatedHistory = await recordHistory({
          title: page.title,
          visitedAt: Date.now(),
          categoryTitle: indexMeta?.categoryTitle,
        });
        setHistory(updatedHistory);
      }
    },
    [manifest]
  );

  const openTab = useCallback(
    (tab: PrimaryTab) => {
      setDrawerOpen(false);
      setRouteStack([{ kind: 'tab', tab }]);
      // Сброс скролла при переходе на вкладки
      const viewport = document.querySelector('.scroll-viewport') as HTMLElement | null;
      if (viewport) {
        viewport.scrollTop = 0;
      }
    },
    []
  );

  const goBack = useCallback(() => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  // Load map data whenever map tab becomes active
  useEffect(() => {
    if (!manifest || currentRoute.kind !== 'tab' || currentRoute.tab !== 'map') return;
    if (mapPage) return;
    getPageByTitle('Карта:Мира', manifest).then((p) => {
      if (p) setMapPage(p);
    });
  }, [manifest, currentRoute, mapPage]);

  // Sync activePage when navigating back to a previous page route
  useEffect(() => {
    if (!manifest || currentRoute.kind !== 'page') return;
    if (activePage && (activePage.title === currentRoute.title || activePage.requestedTitle === currentRoute.title)) {
      return;
    }
    setPageLoading(true);
    getPageByTitle(currentRoute.title, manifest).then((p) => {
      setActivePage(p);
      setPageLoading(false);
    });
  }, [manifest, currentRoute, activePage]);

  const activeTab: PrimaryTab = useMemo(() => {
    if (currentRoute.kind === 'tab') return currentRoute.tab;
    return 'catalog';
  }, [currentRoute]);

  const isCurrentBookmarked = useMemo(() => {
    if (!activePage) return false;
    return bookmarks.some((b) => b.title === activePage.title);
  }, [activePage, bookmarks]);

  const handleToggleCurrentBookmark = async () => {
    if (!activePage || !manifest) return;
    const meta = manifest.index.find((i) => i.title === activePage.title);
    const next = await toggleBookmark({
      title: activePage.title,
      addedAt: Date.now(),
      categoryTitle: meta?.categoryTitle,
      excerpt: activePage.excerpt,
    });
    setBookmarks(next);
  };

  const handleRefreshPage = async (title: string) => {
    if (!manifest) return;
    const fresh = await refreshPageFromServer(title, manifest.sourceBaseUrl);
    if (fresh) setActivePage(fresh);
  };

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (loadError) {
    return (
      <div style={{ padding: 32, maxWidth: 520, margin: '60px auto', textAlign: 'center' }}>
        <h1 style={{ fontFamily: 'var(--font-serif)' }}>Ошибка загрузки кодекса</h1>
        <p style={{ color: 'var(--text-secondary)' }}>{loadError}</p>
      </div>
    );
  }

  if (!manifest) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)' }}>
        Открываем оффлайн-кодекс The Great Way...
      </div>
    );
  }

  const renderSidebarContent = () => (
    <>
      <div className="sidebar-brand" onClick={() => openTab('home')}>
        <img src="./icon.svg" alt="" className="sidebar-brand-mark" />
        <div>
          <div className="sidebar-brand-title">The Great Way</div>
          <div className="sidebar-brand-sub">Оффлайн Кодекс</div>
        </div>
      </div>

      <button
        type="button"
        className="sidebar-search-btn"
        onClick={() => {
          setDrawerOpen(false);
          setSearchOpen(true);
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Search size={15} /> Поиск по кодексу
        </span>
        <span className="kbd-pill">⌘K</span>
      </button>

      <nav className="sidebar-nav" aria-label="Навигация">
        <button
          type="button"
          className={`nav-item ${currentRoute.kind === 'tab' && currentRoute.tab === 'home' ? 'active' : ''}`}
          onClick={() => openTab('home')}
        >
          <Home size={17} /> Обзор
        </button>
        <button
          type="button"
          className={`nav-item ${currentRoute.kind === 'tab' && currentRoute.tab === 'catalog' ? 'active' : ''}`}
          onClick={() => openTab('catalog')}
        >
          <Compass size={17} /> Справочник
        </button>
        <button
          type="button"
          className={`nav-item ${currentRoute.kind === 'tab' && currentRoute.tab === 'map' ? 'active' : ''}`}
          onClick={() => openTab('map')}
        >
          <MapIcon size={17} /> Карта мира
        </button>
        <button
          type="button"
          className={`nav-item ${currentRoute.kind === 'tab' && currentRoute.tab === 'bookmarks' ? 'active' : ''}`}
          onClick={() => openTab('bookmarks')}
        >
          <Bookmark size={17} /> Закладки ({bookmarks.length})
        </button>

        <div className="sidebar-section-label">Разделы и главы</div>
        {manifest.hub.groups.map((group) => {
          const isOpen = expandedGroups.has(group.id);
          return (
            <div key={group.id}>
              <button
                type="button"
                className="sidebar-group-btn"
                onClick={() => toggleGroup(group.id)}
              >
                <span>{group.title}</span>
                {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              </button>
              {isOpen && (
                <div className="sidebar-sublist">
                  {group.items.map((item) => {
                    const isActive =
                      currentRoute.kind === 'page' &&
                      (currentRoute.title === item.pageTitle || currentRoute.title === item.title);
                    return (
                      <button
                        key={item.pageTitle}
                        type="button"
                        className={`sidebar-sublink ${isActive ? 'active' : ''}`}
                        onClick={() => openPage(item.pageTitle)}
                      >
                        {item.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-controls-row">
          <button
            type="button"
            className={`chip-btn flex1 ${theme === 'amoled' ? 'active' : ''}`}
            onClick={() => setTheme((t) => t === 'amoled' ? 'parchment' : (t === 'parchment' ? 'folio' : 'amoled'))}
          >
            {theme === 'amoled' ? <Moon size={14} /> : theme === 'folio' ? <Sun size={14} /> : <Moon size={14} />}
            {theme === 'amoled' ? 'Ночь / AMOLED' : theme === 'folio' ? 'Фолиант' : 'Пергамент'}
          </button>
          <button
            type="button"
            className={`chip-btn ${fontScale === 'large' ? 'active' : ''}`}
            onClick={() => setFontScale((s) => (s === 'normal' ? 'large' : 'normal'))}
            title="Размер шрифта"
          >
            <Type size={14} /> {fontScale === 'large' ? 'Крупный' : 'Обычный'}
          </button>
        </div>
        <div className="sidebar-controls-row" style={{ marginTop: 6 }}>
          <button
            type="button"
            className={`chip-btn flex1 ${fontFamily === 'serif' ? 'active' : ''}`}
            onClick={() => setFontFamily((f) => f === 'serif' ? 'sans' : (f === 'sans' ? 'mono' : 'serif'))}
          >
            {fontFamily === 'serif' ? 'Книжный' : fontFamily === 'mono' ? 'Моноширинный' : 'Современный'}
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)', marginTop: 8 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
            {isOnline ? 'Онлайн (синхронизация доступна)' : 'Автономный режим'}
          </span>
        </div>
      </div>
    </>
  );

  const headerTitle =
    currentRoute.kind === 'page'
      ? currentRoute.title
      : currentRoute.tab === 'home'
        ? 'The Great Way'
        : currentRoute.tab === 'catalog'
          ? 'Справочник разделов'
          : currentRoute.tab === 'map'
            ? 'Карта мира'
            : 'Закладки и оффлайн';

  return (
    <div className="app-shell">
      <aside className="desktop-sidebar">{renderSidebarContent()}</aside>

      <div className="main-column">
        <header className="top-header">
          <div className="top-header-left">
            <button
              type="button"
              className="icon-btn mobile-only"
              aria-label="Открыть меню"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={18} />
            </button>

            {routeStack.length > 1 && (
              <button
                type="button"
                className="icon-btn"
                aria-label="Назад"
                onClick={goBack}
              >
                <ArrowLeft size={17} />
              </button>
            )}

            <div className="top-header-title">{headerTitle}</div>
          </div>

          <div className="top-header-actions">
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setTheme((t) => t === 'amoled' ? 'parchment' : (t === 'parchment' ? 'folio' : 'amoled'))}
              aria-label="Сменить тему"
            >
              {theme === 'amoled' ? <Moon size={16} /> : theme === 'folio' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              className="icon-btn accent"
              onClick={() => setSearchOpen(true)}
              aria-label="Поиск"
            >
              <Search size={17} />
            </button>
          </div>
        </header>

        <div
          ref={viewportRef}
          className="scroll-viewport"
          onTouchStart={(e) => {
            const touch = e.touches[0];
            if (touch.clientX < 40) {
              touchStartRef.current = { x: touch.clientX, y: touch.clientY };
            } else {
              touchStartRef.current = null;
            }
          }}
          onTouchEnd={(e) => {
            if (!touchStartRef.current) return;
            const touch = e.changedTouches[0];
            const dx = touch.clientX - touchStartRef.current.x;
            const dy = Math.abs(touch.clientY - touchStartRef.current.y);
            touchStartRef.current = null;
            if (dx > 70 && dy < 50 && routeStack.length > 1) {
              goBack();
            }
          }}
        >
          {currentRoute.kind === 'tab' && currentRoute.tab === 'home' && (
            <HomeView
              manifest={manifest}
              history={history}
              onOpenPage={openPage}
              onOpenMap={() => openTab('map')}
              onOpenSearch={() => setSearchOpen(true)}
              onOpenDirectory={() => openTab('catalog')}
            />
          )}

          {currentRoute.kind === 'tab' && currentRoute.tab === 'catalog' && (
            <DirectoryView
              manifest={manifest}
              onOpenPage={openPage}
              onOpenMap={() => openTab('map')}
            />
          )}

          {currentRoute.kind === 'tab' && currentRoute.tab === 'map' && (
            mapPage?.worldMap ? (
              <WorldMapView mapData={mapPage.worldMap} onOpenPage={openPage} />
            ) : (
              <div className="content-container" style={{ color: 'var(--text-muted)' }}>
                Загрузка карты мира...
              </div>
            )
          )}

          {currentRoute.kind === 'tab' && currentRoute.tab === 'bookmarks' && (
            <BookmarksView
              manifest={manifest}
              bookmarks={bookmarks}
              history={history}
              onOpenPage={openPage}
              onRemoveBookmark={async (title) => {
                const next = await toggleBookmark({ title, addedAt: Date.now() });
                setBookmarks(next);
              }}
              onClearHistory={async () => {
                await clearHistory();
                setHistory([]);
              }}
              onClearAll={async () => {
                await clearAllUserData();
                setBookmarks([]);
                setHistory([]);
                setTheme('parchment');
                setFontScale('normal');
              }}
              onManifestUpdated={(updated) => setManifest(updated)}
            />
          )}

          {currentRoute.kind === 'page' && (
            pageLoading ? (
              <div className="content-container" style={{ color: 'var(--text-muted)' }}>
                Открываем статью «{currentRoute.title}»...
              </div>
            ) : activePage ? (
              <ArticleView
                page={activePage}
                manifest={manifest}
                isBookmarked={isCurrentBookmarked}
                onToggleBookmark={handleToggleCurrentBookmark}
                onOpenPage={openPage}
                onRefreshPage={handleRefreshPage}
                onBack={routeStack.length > 1 ? goBack : undefined}
              />
            ) : (
              <div className="content-container">
                <div className="article-paper">
                  <h1 className="article-title">{currentRoute.title}</h1>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    Статья не найдена в локальном оффлайн-архиве (возможно, она ещё не создана на вики проекта).
                  </p>
                  <button type="button" className="secondary-btn" onClick={goBack}>
                    <ArrowLeft size={15} /> Назад
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      <nav className="mobile-bottom-bar" aria-label="Нижняя навигация">
        <button
          type="button"
          className={`mobile-tab-btn ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => openTab('home')}
        >
          <Home size={19} />
          <span>Обзор</span>
        </button>
        <button
          type="button"
          className={`mobile-tab-btn ${activeTab === 'catalog' ? 'active' : ''}`}
          onClick={() => openTab('catalog')}
        >
          <Compass size={19} />
          <span>Справочник</span>
        </button>
        <button
          type="button"
          className={`mobile-tab-btn ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => openTab('map')}
        >
          <MapIcon size={19} />
          <span>Карта</span>
        </button>
        <button
          type="button"
          className={`mobile-tab-btn ${activeTab === 'bookmarks' ? 'active' : ''}`}
          onClick={() => openTab('bookmarks')}
        >
          <Bookmark size={19} />
          <span>Закладки</span>
        </button>
      </nav>

      {drawerOpen && (
        <div
          className="drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="drawer-panel">
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '10px 12px 0' }}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDrawerOpen(false)}
                aria-label="Закрыть меню"
              >
                <X size={17} />
              </button>
            </div>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <SearchModal
        open={searchOpen}
        index={manifest.index}
        quickPages={manifest.hub.featuredPages}
        onClose={() => setSearchOpen(false)}
        onSelectPage={openPage}
      />
    </div>
  );
}
