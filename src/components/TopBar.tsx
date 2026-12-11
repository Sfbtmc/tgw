import { Menu, Search, X } from 'lucide-react';

export type ActiveNavSection = 'home' | 'directory' | 'map' | 'bookmarks';

interface TopBarProps {
  activeSection: ActiveNavSection;
  bookmarksCount: number;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  onNavigateHome: () => void;
  onNavigateDirectory: () => void;
  onNavigateMap: () => void;
  onNavigateBookmarks: () => void;
  onOpenSearch: () => void;
}

export function TopBar({
  activeSection,
  bookmarksCount,
  mobileMenuOpen,
  onToggleMobileMenu,
  onNavigateHome,
  onNavigateDirectory,
  onNavigateMap,
  onNavigateBookmarks,
  onOpenSearch,
}: TopBarProps) {
  const linkClass = (isActive: boolean) =>
    `whitespace-nowrap shrink-0 py-1.5 text-sm font-medium transition-colors duration-150 border-b ${
      isActive
        ? 'text-[#9A3412] dark:text-[#FB923C] border-[#9A3412] dark:border-[#FB923C]'
        : 'text-stone-600 dark:text-stone-300 border-transparent hover:text-stone-900 dark:hover:text-stone-100 hover:border-stone-300 dark:hover:border-stone-700'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5]/95 dark:bg-[#121110]/95 backdrop-blur-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label={mobileMenuOpen ? 'Закрыть меню разделов' : 'Открыть меню разделов'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-lg text-stone-700 dark:text-stone-200 hover:bg-[#F3EFE6] dark:hover:bg-[#1B1917] focus-visible:outline-2 focus-visible:outline-[#9A3412]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-stone-900 dark:text-[#F0EBE1] whitespace-nowrap shrink-0"
          >
            The Great Way
          </a>
        </div>

        <nav
          aria-label="Основная навигация"
          className="hidden md:flex items-center gap-6 lg:gap-8"
        >
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className={linkClass(activeSection === 'home')}
          >
            Обзор
          </a>
          <a
            href="#directory"
            onClick={(e) => {
              e.preventDefault();
              onNavigateDirectory();
            }}
            className={linkClass(activeSection === 'directory')}
          >
            Справочник
          </a>
          <a
            href="#map"
            onClick={(e) => {
              e.preventDefault();
              onNavigateMap();
            }}
            className={linkClass(activeSection === 'map')}
          >
            Карта мира
          </a>
          <a
            href="#bookmarks"
            onClick={(e) => {
              e.preventDefault();
              onNavigateBookmarks();
            }}
            className={linkClass(activeSection === 'bookmarks')}
          >
            {bookmarksCount > 0 ? `Закладки (${bookmarksCount})` : 'Закладки'}
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#9A3412] hover:bg-[#7C2D12] dark:bg-[#C2410C] dark:hover:bg-[#9A3412] text-white text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412]"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Поиск</span>
          </button>
        </div>
      </div>
    </header>
  );
}
