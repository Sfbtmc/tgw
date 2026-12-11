import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ArticleReader } from './components/ArticleReader';
import { BookmarksView } from './components/BookmarksView';
import { CodexSidebar } from './components/CodexSidebar';
import { HomeHub } from './components/HomeHub';
import { LegalInfoModal, type LegalTab } from './components/LegalInfoModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SearchModal } from './components/SearchModal';
import { TopBar, type ActiveNavSection } from './components/TopBar';
import { WorldMapView } from './components/WorldMapView';
import type {
  BookmarkEntry,
  HistoryEntry,
  ReaderSettings,
  WikiArticleData,
  WikiHubData,
} from './types/wiki';
import {
  clearAllLocalData,
  DEFAULT_SETTINGS,
  loadBookmarks,
  loadHistory,
  loadSettings,
  pushHistoryItem,
  saveBookmarks,
  saveHistory,
  saveSettings,
  toggleBookmarkItem,
} from './utils/bookmarks';

type ViewMode =
  | { kind: 'home' }
  | { kind: 'bookmarks' }
  | { kind: 'article'; title: string };

function readInitialViewFromUrl(): ViewMode {
  const params = new URLSearchParams(window.location.search);
  const page = params.get('page');
  if (page) return { kind: 'article', title: page };
  if (params.get('view') === 'bookmarks') return { kind: 'bookmarks' };
  return { kind: 'home' };
}

export default function App() {
  const [view, setView] = useState<ViewMode>(() => readInitialViewFromUrl());
  const [hub, setHub] = useState<WikiHubData | null>(null);
  const [hubError, setHubError] = useState<string | null>(null);

  const [article, setArticle] = useState<WikiArticleData | null>(null);
  const [articleLoading, setArticleLoading] = useState(false);
  const [articleError, setArticleError] = useState<string | null>(null);

  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>(() => loadBookmarks());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [settings, setSettings] = useState<ReaderSettings>(() => loadSettings());

  const [navStack, setNavStack] = useState<string[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: LegalTab }>({
    open: false,
    tab: 'privacy',
  });

  // Sync theme class on <html> and PWA theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'dark' ? '#121110' : '#FBF9F5',
      );
    }
  }, [settings.theme]);

  // Sync reader font size globally on <html> so all pages (articles, catalogs, hub, map) scale
  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = settings.fontSize === 'large' ? '18px' : '16px';
    root.dataset.fontSize = settings.fontSize;
  }, [settings.fontSize]);

  // Global Ctrl+K / Cmd+K shortcut for search & Escape to close mobile menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchInitialQuery('');
        setSearchOpen(true);
      } else if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  // Load hub index
  const fetchHub = useCallback(async () => {
    setHubError(null);
    try {
      const res = await fetch('/api/wiki/hub');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as WikiHubData;
      setHub(data);
    } catch {
      setHubError('Не удалось загрузить структуру справочника с вики.');
    }
  }, []);

  useEffect(() => {
    fetchHub();
  }, [fetchHub]);

  // Load article whenever view.kind === 'article'
  const fetchArticle = useCallback(async (title: string) => {
    setArticleLoading(true);
    setArticleError(null);
    try {
      const res = await fetch(`/api/wiki/page?title=${encodeURIComponent(title)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as WikiArticleData;
      setArticle(data);
      if (data.exists) {
        setHistory((prev) => {
          const next = pushHistoryItem(prev, data.title);
          saveHistory(next);
          return next;
        });
      }
    } catch {
      setArticleError('Не удалось загрузить статью. Проверьте соединение и повторите попытку.');
    } finally {
      setArticleLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view.kind === 'article') {
      fetchArticle(view.title);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [view, fetchArticle]);

  // Browser back/forward sync
  useEffect(() => {
    const onPopState = () => {
      setView(readInitialViewFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToUrl = (nextView: ViewMode) => {
    const url = new URL(window.location.href);
    url.searchParams.delete('page');
    url.searchParams.delete('view');
    if (nextView.kind === 'article') {
      url.searchParams.set('page', nextView.title);
    } else if (nextView.kind === 'bookmarks') {
      url.searchParams.set('view', 'bookmarks');
    }
    window.history.pushState({}, '', url.toString());
    setView(nextView);
  };

  const handleSelectPage = (title: string) => {
    if (view.kind === 'article' && view.title !== title) {
      setNavStack((prev) => [...prev.slice(-15), view.title]);
    }
    navigateToUrl({ kind: 'article', title });
  };

  const handleGoBack = () => {
    if (navStack.length > 0) {
      const prevTitle = navStack[navStack.length - 1];
      setNavStack((prev) => prev.slice(0, -1));
      navigateToUrl({ kind: 'article', title: prevTitle });
    } else {
      navigateToUrl({ kind: 'home' });
    }
  };

  const handleToggleBookmark = (title: string) => {
    setBookmarks((prev) => {
      const categoryHint = article?.isCatalog
        ? 'Раздел каталога'
        : article?.isMap
          ? 'Карта'
          : 'Статья';
      const next = toggleBookmarkItem(prev, title, categoryHint);
      saveBookmarks(next);
      return next;
    });
  };

  const handleUpdateSettings = (patch: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
  };

  const handleDeleteAllLocalData = async () => {
    await clearAllLocalData();
    setBookmarks([]);
    setHistory([]);
    setSettings(DEFAULT_SETTINGS);
  };

  const activeNavSection: ActiveNavSection =
    view.kind === 'bookmarks'
      ? 'bookmarks'
      : view.kind === 'article' && view.title === 'Карта:Мира'
        ? 'map'
        : view.kind === 'article'
          ? 'directory'
          : 'home';

  const currentPageTitle = view.kind === 'article' ? view.title : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] dark:bg-[#121110] text-stone-900 dark:text-[#F0EBE1]">
      <a href="#main-content" className="skip-to-content">
        Перейти к основному содержимому
      </a>
      <TopBar
        activeSection={activeNavSection}
        bookmarksCount={bookmarks.length}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        onNavigateHome={() => navigateToUrl({ kind: 'home' })}
        onNavigateDirectory={() => {
          if (view.kind === 'home') {
            document
              .getElementById('directory-section')
              ?.scrollIntoView({ behavior: 'smooth' });
          } else {
            navigateToUrl({ kind: 'home' });
            setTimeout(() => {
              document
                .getElementById('directory-section')
                ?.scrollIntoView({ behavior: 'smooth' });
            }, 60);
          }
        }}
        onNavigateMap={() => handleSelectPage('Карта:Мира')}
        onNavigateBookmarks={() => navigateToUrl({ kind: 'bookmarks' })}
        onOpenSearch={() => {
          setSearchInitialQuery('');
          setSearchOpen(true);
        }}
      />

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && hub && (
        <div
          className="lg:hidden fixed inset-0 z-40 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Навигация по разделам"
        >
          <div
            className="fixed inset-0 bg-stone-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85vw] h-full overflow-y-auto bg-[#FBF9F5] dark:bg-[#121110] border-r border-[#E2DACB] dark:border-[#2C2825] p-5">
            <div className="mb-4 flex items-center gap-2 pb-3 border-b border-[#E2DACB] dark:border-[#2C2825]">
              <button
                type="button"
                onClick={() => {
                  navigateToUrl({ kind: 'home' });
                  setMobileMenuOpen(false);
                }}
                className="text-xs font-semibold text-[#9A3412] dark:text-[#FB923C]"
              >
                Обзор
              </button>
              <span aria-hidden="true" className="text-stone-400">
                ·
              </span>
              <button
                type="button"
                onClick={() => {
                  handleSelectPage('Карта:Мира');
                  setMobileMenuOpen(false);
                }}
                className="text-xs font-semibold text-stone-700 dark:text-stone-200"
              >
                Карта мира
              </button>
              <span aria-hidden="true" className="text-stone-400">
                ·
              </span>
              <button
                type="button"
                onClick={() => {
                  navigateToUrl({ kind: 'bookmarks' });
                  setMobileMenuOpen(false);
                }}
                className="text-xs font-semibold text-stone-700 dark:text-stone-200"
              >
                Закладки ({bookmarks.length})
              </button>
            </div>
            <CodexSidebar
              groups={hub.groups}
              currentPage={currentPageTitle}
              bookmarks={bookmarks}
              settings={settings}
              onSelectPage={handleSelectPage}
              onUpdateSettings={handleUpdateSettings}
              onOpenBookmarks={() => navigateToUrl({ kind: 'bookmarks' })}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-10 items-start">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
          {hub ? (
            <CodexSidebar
              groups={hub.groups}
              currentPage={currentPageTitle}
              bookmarks={bookmarks}
              settings={settings}
              onSelectPage={handleSelectPage}
              onUpdateSettings={handleUpdateSettings}
              onOpenBookmarks={() => navigateToUrl({ kind: 'bookmarks' })}
            />
          ) : (
            <div className="space-y-3 animate-pulse">
              <div className="h-28 rounded-lg bg-[#EBE5D9] dark:bg-[#1B1917]" />
              <div className="h-8 rounded bg-[#EBE5D9] dark:bg-[#1B1917]" />
              <div className="h-8 rounded bg-[#EBE5D9] dark:bg-[#1B1917]" />
            </div>
          )}
        </div>

        {/* Main Content Area */}
        <main id="main-content" tabIndex={-1} className="min-w-0 focus:outline-none">
          {view.kind === 'bookmarks' && (
            <BookmarksView
              bookmarks={bookmarks}
              history={history}
              onSelectPage={handleSelectPage}
              onRemoveBookmark={handleToggleBookmark}
              onClearHistory={handleClearHistory}
              onDeleteAllLocalData={handleDeleteAllLocalData}
            />
          )}

          {view.kind === 'home' && (
            <>
              {hubError && (
                <div className="p-6 rounded-xl border border-red-300 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 flex items-center justify-between gap-4">
                  <p className="text-sm text-red-800 dark:text-red-300">
                    {hubError}
                  </p>
                  <button
                    type="button"
                    onClick={fetchHub}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-700 text-white text-xs font-medium"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Повторить</span>
                  </button>
                </div>
              )}

              {!hub && !hubError && (
                <div className="space-y-8 animate-pulse">
                  <div className="h-72 rounded-xl bg-[#EBE5D9] dark:bg-[#1B1917]" />
                  <div className="h-14 rounded-lg bg-[#EBE5D9] dark:bg-[#1B1917]" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="h-64 rounded-xl bg-[#EBE5D9] dark:bg-[#1B1917]" />
                    <div className="h-64 rounded-xl bg-[#EBE5D9] dark:bg-[#1B1917]" />
                  </div>
                </div>
              )}

              {hub && (
                <HomeHub
                  hub={hub}
                  history={history}
                  onSelectPage={handleSelectPage}
                  onOpenSearch={() => {
                    setSearchInitialQuery('');
                    setSearchOpen(true);
                  }}
                />
              )}
            </>
          )}

          {view.kind === 'article' && (
            <>
              {articleLoading && (
                <div className="max-w-3xl space-y-6 animate-pulse">
                  <div className="h-4 w-40 rounded bg-[#EBE5D9] dark:bg-[#1B1917]" />
                  <div className="h-12 w-2/3 rounded bg-[#EBE5D9] dark:bg-[#1B1917]" />
                  <div className="h-28 rounded-lg bg-[#EBE5D9] dark:bg-[#1B1917]" />
                  <div className="space-y-3">
                    <div className="h-4 rounded bg-[#EBE5D9] dark:bg-[#1B1917]" />
                    <div className="h-4 rounded bg-[#EBE5D9] dark:bg-[#1B1917]" />
                    <div className="h-4 w-5/6 rounded bg-[#EBE5D9] dark:bg-[#1B1917]" />
                  </div>
                </div>
              )}

              {!articleLoading && articleError && (
                <div className="max-w-2xl p-6 rounded-xl border border-red-300 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 space-y-3">
                  <p className="text-sm text-red-800 dark:text-red-300">
                    {articleError}
                  </p>
                  <button
                    type="button"
                    onClick={() => fetchArticle(view.title)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9A3412] text-white text-xs font-medium"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Повторить загрузку</span>
                  </button>
                </div>
              )}

              {!articleLoading && !articleError && article && (
                <>
                  {article.isMap && article.worldMap ? (
                    <WorldMapView
                      title={article.title}
                      sourceUrl={article.sourceUrl}
                      worldMap={article.worldMap}
                      onSelectPage={handleSelectPage}
                    />
                  ) : (
                    <ArticleReader
                      article={article}
                      isBookmarked={bookmarks.some(
                        (b) => b.title === article.title,
                      )}
                      settings={settings}
                      canGoBack={navStack.length > 0 || view.kind === 'article'}
                      onBack={handleGoBack}
                      onSelectPage={handleSelectPage}
                      onToggleBookmark={handleToggleBookmark}
                      onUpdateSettings={handleUpdateSettings}
                      onOpenSearchWithQuery={(q) => {
                        setSearchInitialQuery(q);
                        setSearchOpen(true);
                      }}
                    />
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>

      <footer className="border-t border-[#E2DACB] dark:border-[#2C2825] mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-600 dark:text-stone-400">
          <span>
            Некоммерческий справочник D&amp;D-сервера The Great Way · Материалы загружаются из публичной вики
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigateToUrl({ kind: 'home' })}
              className="hover:text-stone-900 dark:hover:text-stone-200"
            >
              Главная
            </button>
            <button
              type="button"
              onClick={() => navigateToUrl({ kind: 'bookmarks' })}
              className="hover:text-stone-900 dark:hover:text-stone-200"
            >
              Закладки
            </button>
            <button
              type="button"
              onClick={() => setLegalModal({ open: true, tab: 'privacy' })}
              className="hover:text-stone-900 dark:hover:text-stone-200 underline underline-offset-2"
            >
              Конфиденциальность и данные
            </button>
            <button
              type="button"
              onClick={() => setLegalModal({ open: true, tab: 'terms' })}
              className="hover:text-stone-900 dark:hover:text-stone-200 underline underline-offset-2"
            >
              Соглашение и лицензии
            </button>
            <a
              href="https://tgw.fandom.com/ru/wiki/The_Great_Way_%D0%B2%D0%B8%D0%BA%D0%B8:Great_Way"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-stone-900 dark:hover:text-stone-200"
            >
              Оригинал на Fandom
            </a>
          </div>
        </div>
      </footer>

      <SearchModal
        open={searchOpen}
        initialQuery={searchInitialQuery}
        onClose={() => setSearchOpen(false)}
        onSelectPage={handleSelectPage}
      />
      <LegalInfoModal
        open={legalModal.open}
        initialTab={legalModal.tab}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
        onDeleteAllLocalData={handleDeleteAllLocalData}
      />
      <OfflineIndicator />
    </div>
  );
}
