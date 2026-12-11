import { useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Moon,
  Sun,
} from 'lucide-react';
import type {
  BookmarkEntry,
  ReaderSettings,
  WikiDomainGroup,
} from '../types/wiki';
import { PWAInstallButton } from './PWAInstallButton';

interface CodexSidebarProps {
  groups: WikiDomainGroup[];
  currentPage: string | null;
  bookmarks: BookmarkEntry[];
  settings: ReaderSettings;
  onSelectPage: (pageTitle: string) => void;
  onUpdateSettings: (next: Partial<ReaderSettings>) => void;
  onOpenBookmarks: () => void;
  onCloseMobile?: () => void;
}

export function CodexSidebar({
  groups,
  currentPage,
  bookmarks,
  settings,
  onSelectPage,
  onUpdateSettings,
  onOpenBookmarks,
  onCloseMobile,
}: CodexSidebarProps) {
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLinkClick = (pageTitle: string) => {
    onSelectPage(pageTitle);
    onCloseMobile?.();
  };

  return (
    <aside
      aria-label="Разделы кодекса и настройки чтения"
      className="flex flex-col gap-6 text-sm"
    >
      <div className="p-4 rounded-lg border border-[#E2DACB] dark:border-[#2C2825] bg-[#F3EFE6]/70 dark:bg-[#1B1917] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-stone-600 dark:text-stone-400 whitespace-nowrap">
            Тема
          </span>
          <div className="flex items-center gap-1 p-0.5 rounded-md border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110]">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              aria-pressed={settings.theme === 'light'}
              aria-label="Светлая тема Пергамент"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                settings.theme === 'light'
                  ? 'bg-[#9A3412] text-white'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Светлая</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              aria-pressed={settings.theme === 'dark'}
              aria-label="Тёмная тема Фолиант"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                settings.theme === 'dark'
                  ? 'bg-[#C2410C] text-white'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Тёмная</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-stone-600 dark:text-stone-400 whitespace-nowrap">
            Шрифт
          </span>
          <div className="flex items-center gap-1 p-0.5 rounded-md border border-[#E2DACB] dark:border-[#2C2825] bg-[#FBF9F5] dark:bg-[#121110]">
            <button
              type="button"
              onClick={() => onUpdateSettings({ fontSize: 'standard' })}
              aria-pressed={settings.fontSize === 'standard'}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                settings.fontSize === 'standard'
                  ? 'bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-900'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Обычный
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ fontSize: 'large' })}
              aria-pressed={settings.fontSize === 'large'}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                settings.fontSize === 'large'
                  ? 'bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-900'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Крупный
            </button>
          </div>
        </div>

        <PWAInstallButton variant="sidebar" />
      </div>

      {bookmarks.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400">
              Закладки отряда
            </h2>
            <button
              type="button"
              onClick={() => {
                onOpenBookmarks();
                onCloseMobile?.();
              }}
              className="text-xs font-medium text-[#9A3412] dark:text-[#FB923C] hover:underline"
            >
              Все ({bookmarks.length})
            </button>
          </div>
          <ul className="space-y-0.5">
            {bookmarks.slice(0, 5).map((item) => {
              const active = currentPage === item.title;
              return (
                <li key={item.title}>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(item.title)}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-left text-sm transition-colors ${
                      active
                        ? 'bg-[#9A3412]/10 dark:bg-[#EA580C]/15 text-[#9A3412] dark:text-[#FB923C] font-semibold'
                        : 'text-stone-700 dark:text-stone-300 hover:bg-[#F3EFE6] dark:hover:bg-[#1B1917]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <nav aria-label="Категории справочника" className="space-y-4">
        {groups.map((group) => {
          const isCollapsed = Boolean(collapsedGroups[group.id]);
          return (
            <div key={group.id} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={!isCollapsed}
                className="w-full flex items-center justify-between px-1 py-1 text-left text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition-colors"
              >
                <span>{group.title}</span>
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {!isCollapsed && (
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = currentPage === item.pageTitle;
                    return (
                      <li key={item.pageTitle}>
                        <button
                          type="button"
                          onClick={() => handleLinkClick(item.pageTitle)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-left text-sm transition-colors ${
                            active
                              ? 'bg-[#9A3412]/10 dark:bg-[#EA580C]/15 text-[#9A3412] dark:text-[#FB923C] font-semibold'
                              : 'text-stone-700 dark:text-stone-300 hover:bg-[#F3EFE6] dark:hover:bg-[#1B1917]'
                          }`}
                        >
                          <span className="truncate">{item.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
