import type {
  BookmarkEntry,
  CatalogItem,
  HistoryEntry,
  ReaderSettings,
  WikiArticleData,
} from '../types/wiki.ts';

const BOOKMARKS_KEY = 'tgw_codex_bookmarks_v1';
const HISTORY_KEY = 'tgw_codex_history_v1';
const SETTINGS_KEY = 'tgw_codex_settings_v1';

export const DEFAULT_SETTINGS: ReaderSettings = {
  theme: 'light',
  fontSize: 'standard',
  hideMissingInCatalogs: true,
};

export function loadBookmarks(): BookmarkEntry[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BookmarkEntry =>
        typeof item?.title === 'string' && typeof item?.savedAt === 'number',
    );
  } catch {
    return [];
  }
}

export function saveBookmarks(items: BookmarkEntry[]): void {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleBookmarkItem(
  current: BookmarkEntry[],
  title: string,
  categoryHint = 'Статья',
  now = Date.now(),
): BookmarkEntry[] {
  const exists = current.some((item) => item.title === title);
  if (exists) {
    return current.filter((item) => item.title !== title);
  }
  return [{ title, categoryHint, savedAt: now }, ...current];
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryEntry =>
        typeof item?.title === 'string' && typeof item?.visitedAt === 'number',
    );
  } catch {
    return [];
  }
}

export function pushHistoryItem(
  current: HistoryEntry[],
  title: string,
  now = Date.now(),
): HistoryEntry[] {
  const filtered = current.filter((item) => item.title !== title);
  return [{ title, visitedAt: now }, ...filtered].slice(0, 18);
}

export function saveHistory(items: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function loadSettings(): ReaderSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      theme: parsed?.theme === 'dark' ? 'dark' : 'light',
      fontSize: parsed?.fontSize === 'large' ? 'large' : 'standard',
      hideMissingInCatalogs:
        typeof parsed?.hideMissingInCatalogs === 'boolean'
          ? parsed.hideMissingInCatalogs
          : true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ReaderSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function filterCatalogItems(
  items: CatalogItem[],
  options: {
    query: string;
    hideMissing: boolean;
    tagFilter: 'all' | 'playable' | 'non_playable';
  },
): CatalogItem[] {
  const normalizedQuery = options.query.trim().toLowerCase();
  return items.filter((item) => {
    if (options.hideMissing && !item.exists) return false;
    if (options.tagFilter !== 'all' && item.tag !== options.tagFilter) return false;
    if (!normalizedQuery) return true;
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.meta.toLowerCase().includes(normalizedQuery) ||
      item.section.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function formatDiscordSummary(
  article: Pick<WikiArticleData, 'title' | 'attributes' | 'excerpt'>,
  shareUrl: string,
): string {
  const lines: string[] = [`**${article.title}**`];
  if (article.attributes.length > 0) {
    for (const attr of article.attributes.slice(0, 4)) {
      lines.push(`• **${attr.label}:** ${attr.valueText}`);
    }
  } else if (article.excerpt) {
    lines.push(article.excerpt);
  }
  lines.push(`Ссылка: ${shareUrl}`);
  return lines.join('\n');
}

export interface StorageLike {
  removeItem: (key: string) => void;
}

export async function clearAllLocalData(
  storage: StorageLike | null = typeof localStorage !== 'undefined' ? localStorage : null,
): Promise<void> {
  if (storage) {
    try {
      storage.removeItem(BOOKMARKS_KEY);
      storage.removeItem(HISTORY_KEY);
      storage.removeItem(SETTINGS_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  if (typeof caches !== 'undefined') {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch {
      // Ignore cache deletion errors
    }
  }
}
