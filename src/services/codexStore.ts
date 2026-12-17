import { openDB, type IDBPDatabase } from 'idb';
import type {
  BookmarkEntry,
  CodexIndexItem,
  CodexManifest,
  FontFamily,
  HistoryEntry,
  ThemeMode,
  WikiPage,
} from '../types/codex';

const DB_NAME = 'tgw-codex-offline-db';
const DB_VERSION = 1;

interface CodexDB {
  pages: {
    key: string;
    value: WikiPage;
  };
  meta: {
    key: string;
    value: unknown;
  };
  bookmarks: {
    key: string;
    value: BookmarkEntry;
  };
  history: {
    key: string;
    value: HistoryEntry;
  };
}

let dbPromise: Promise<IDBPDatabase<CodexDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<CodexDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('pages')) {
          db.createObjectStore('pages', { keyPath: 'title' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
        if (!db.objectStoreNames.contains('bookmarks')) {
          db.createObjectStore('bookmarks', { keyPath: 'title' });
        }
        if (!db.objectStoreNames.contains('history')) {
          db.createObjectStore('history', { keyPath: 'title' });
        }
      },
    });
  }
  return dbPromise;
}

const memoryPageCache = new Map<string, WikiPage>();

export async function loadManifest(): Promise<CodexManifest> {
  const db = await getDb();
  const cached = (await db.get('meta', 'manifest')) as CodexManifest | undefined;
  try {
    const res = await fetch('./data/codex-manifest.json');
    if (res.ok) {
      const fresh = (await res.json()) as CodexManifest;
      if (!cached || cached.syncedAt !== fresh.syncedAt) {
        await db.put('meta', fresh, 'manifest');
        await db.put('meta', false, 'chunksLoaded');
      }
      return fresh;
    }
  } catch {
    if (cached) return cached;
  }
  if (cached) return cached;
  throw new Error('Не удалось загрузить манифест оффлайн-базы');
}

export async function ensureAllChunksInIndexedDB(
  manifest: CodexManifest,
  onProgress?: (loaded: number, total: number) => void
): Promise<void> {
  const db = await getDb();
  const alreadyLoaded = (await db.get('meta', 'chunksLoaded')) as boolean | undefined;
  const loadedSyncAt = (await db.get('meta', 'chunksSyncedAt')) as string | undefined;

  if (alreadyLoaded && loadedSyncAt === manifest.syncedAt) {
    onProgress?.(manifest.chunkFiles.length, manifest.chunkFiles.length);
    return;
  }

  for (let i = 0; i < manifest.chunkFiles.length; i++) {
    const chunkFile = manifest.chunkFiles[i];
    const res = await fetch(`./data/${chunkFile}`);
    if (!res.ok) continue;
    const pages = (await res.json()) as WikiPage[];
    const tx = db.transaction('pages', 'readwrite');
    for (const p of pages) {
      memoryPageCache.set(p.title, p);
      tx.store.put(p);
    }
    await tx.done;
    onProgress?.(i + 1, manifest.chunkFiles.length);
  }

  await db.put('meta', true, 'chunksLoaded');
  await db.put('meta', manifest.syncedAt, 'chunksSyncedAt');
}

export async function getPageByTitle(
  rawTitle: string,
  manifest: CodexManifest
): Promise<WikiPage | null> {
  const normalized = manifest.aliases[rawTitle] || rawTitle;
  const mem = memoryPageCache.get(normalized);
  if (mem) return mem;

  const db = await getDb();
  const fromDb = await db.get('pages', normalized);
  if (fromDb) {
    memoryPageCache.set(normalized, fromDb);
    return fromDb;
  }

  // Fallback: scan chunks if background hydration hasn't reached this page yet
  for (const chunkFile of manifest.chunkFiles) {
    try {
      const res = await fetch(`./data/${chunkFile}`);
      if (!res.ok) continue;
      const pages = (await res.json()) as WikiPage[];
      const match = pages.find(
        (p) => p.title === normalized || p.requestedTitle === rawTitle
      );
      if (match) {
        memoryPageCache.set(match.title, match);
        await db.put('pages', match);
        return match;
      }
    } catch {
      // ignore offline chunk error
    }
  }

  // Online fallback if connected and article was updated/added after bundle
  if (navigator.onLine) {
    try {
      const res = await fetch(
        `${manifest.sourceBaseUrl}/api/wiki/page?title=${encodeURIComponent(rawTitle)}`
      );
      if (res.ok) {
        const livePage = (await res.json()) as WikiPage;
        if (livePage && livePage.exists) {
          memoryPageCache.set(livePage.title, livePage);
          await db.put('pages', livePage);
          return livePage;
        }
      }
    } catch {
      // ignore network failure
    }
  }

  return null;
}

export async function refreshPageFromServer(
  title: string,
  sourceBaseUrl: string
): Promise<WikiPage | null> {
  const res = await fetch(
    `${sourceBaseUrl}/api/wiki/page?title=${encodeURIComponent(title)}`
  );
  if (!res.ok) return null;
  const page = (await res.json()) as WikiPage;
  if (!page?.exists) return null;
  const db = await getDb();
  memoryPageCache.set(page.title, page);
  await db.put('pages', page);
  return page;
}

export interface SearchHit {
  item: CodexIndexItem;
  score: number;
}

export function searchCodexIndex(
  index: CodexIndexItem[],
  query: string,
  limit = 60
): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const hits: SearchHit[] = [];

  for (const item of index) {
    const titleLower = item.title.toLowerCase();
    const catLower = item.categoryTitle.toLowerCase();
    const bodyLower = `${item.excerpt} ${item.searchBody}`.toLowerCase();

    let allMatch = true;
    let score = 0;

    for (const t of terms) {
      const inTitle = titleLower.indexOf(t);
      const inCat = catLower.indexOf(t);
      const inBody = bodyLower.indexOf(t);

      if (inTitle === -1 && inCat === -1 && inBody === -1) {
        allMatch = false;
        break;
      }

      if (titleLower === q) score += 200;
      else if (inTitle === 0) score += 90;
      else if (inTitle > 0) score += 45;
      if (inCat >= 0) score += 20;
      if (inBody >= 0) score += 10;
    }

    if (allMatch) {
      if (item.isGuidebook || item.isHandbook) score += 8;
      hits.push({ item, score });
    }
  }

  hits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'ru'));
  return hits.slice(0, limit);
}

export async function getBookmarks(): Promise<BookmarkEntry[]> {
  const db = await getDb();
  const list = await db.getAll('bookmarks');
  return list.sort((a, b) => b.addedAt - a.addedAt);
}

export async function toggleBookmark(entry: BookmarkEntry): Promise<BookmarkEntry[]> {
  const db = await getDb();
  const existing = await db.get('bookmarks', entry.title);
  if (existing) {
    await db.delete('bookmarks', entry.title);
  } else {
    await db.put('bookmarks', entry);
  }
  return getBookmarks();
}

export async function getHistory(): Promise<HistoryEntry[]> {
  const db = await getDb();
  const list = await db.getAll('history');
  return list.sort((a, b) => b.visitedAt - a.visitedAt).slice(0, 50);
}

export async function recordHistory(entry: HistoryEntry): Promise<HistoryEntry[]> {
  const db = await getDb();
  await db.put('history', entry);
  return getHistory();
}

export async function clearHistory(): Promise<void> {
  const db = await getDb();
  await db.clear('history');
}

export async function clearAllUserData(): Promise<void> {
  const db = await getDb();
  await db.clear('bookmarks');
  await db.clear('history');
  localStorage.removeItem('tgw_theme');
  localStorage.removeItem('tgw_font_scale');
  localStorage.removeItem('tgw_font_family');
}

export function getSavedTheme(): ThemeMode {
  const v = localStorage.getItem('tgw_theme');
  if (v === 'folio' || v === 'amoled') return v;
  return 'parchment';
}

export function saveTheme(theme: ThemeMode): void {
  localStorage.setItem('tgw_theme', theme);
}

export function getSavedFontFamily(): FontFamily {
  const v = localStorage.getItem('tgw_font_family');
  if (v === 'serif' || v === 'mono') return v;
  return 'sans';
}

export function saveFontFamily(family: FontFamily): void {
  localStorage.setItem('tgw_font_family', family);
}

export function resolveImageUrl(src: string, sourceBaseUrl: string): string {
  if (!src) return '';
  if (src.startsWith('./') || src.startsWith('http://') || src.startsWith('https://')) {
    return src;
  }
  if (src.startsWith('/api/wiki/image?')) {
    return `${sourceBaseUrl}${src}`;
  }
  return src;
}

export async function prefetchAllImagesForOffline(
  sourceBaseUrl: string,
  onProgress: (done: number, total: number) => void
): Promise<{ cached: number; failed: number }> {
  const res = await fetch('./data/codex-images.json');
  if (!res.ok) throw new Error('Список изображений не найден');
  const urls = (await res.json()) as string[];
  let cached = 0;
  let failed = 0;
  const cache = 'caches' in window ? await caches.open('tgw-proxy-images') : null;
  let cursor = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= urls.length) break;
      const fullUrl = resolveImageUrl(urls[idx], sourceBaseUrl);
      try {
        if (cache) {
          const hit = await cache.match(fullUrl);
          if (!hit) {
            const imgRes = await fetch(fullUrl);
            if (imgRes.ok) {
              await cache.put(fullUrl, imgRes);
              cached++;
            } else {
              failed++;
            }
          } else {
            cached++;
          }
        }
      } catch {
        failed++;
      }
      if ((cached + failed) % 10 === 0 || cached + failed === urls.length) {
        onProgress(cached + failed, urls.length);
      }
    }
  }

  await Promise.all(Array.from({ length: 6 }, () => worker()));
  return { cached, failed };
}

export async function syncCodexFromServer(
  manifest: CodexManifest,
  fullSync: boolean,
  onProgress: (done: number, total: number) => void
): Promise<{ manifest: CodexManifest; updated: number; failed: number }> {
  const baseUrl = manifest.sourceBaseUrl;
  const hubRes = await fetch(`${baseUrl}/api/wiki/hub`);
  if (!hubRes.ok) {
    throw new Error(`Сервер недоступен (HTTP ${hubRes.status})`);
  }
  const freshHub = await hubRes.json();

  const titles = new Set<string>();
  for (const group of freshHub.groups ?? []) {
    for (const item of group.items ?? []) {
      if (item.pageTitle) titles.add(item.pageTitle);
    }
  }
  for (const title of freshHub.featuredPages ?? []) {
    titles.add(title);
  }
  titles.add('Карта:Мира');

  if (fullSync) {
    for (const item of manifest.index) {
      titles.add(item.title);
    }
  }

  const queue = Array.from(titles);
  const db = await getDb();
  let updated = 0;
  let failed = 0;
  let cursor = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= queue.length) break;
      const title = queue[idx];
      try {
        const res = await fetch(
          `${baseUrl}/api/wiki/page?title=${encodeURIComponent(title)}`
        );
        if (res.ok) {
          const page = (await res.json()) as WikiPage;
          if (page?.exists) {
            memoryPageCache.set(page.title, page);
            await db.put('pages', page);
            updated++;
          }
        } else {
          failed++;
        }
      } catch {
        failed++;
      }
      const done = updated + failed;
      if (done % 10 === 0 || done === queue.length) {
        onProgress(done, queue.length);
      }
    }
  }

  await Promise.all(Array.from({ length: 8 }, () => worker()));

  const updatedManifest: CodexManifest = {
    ...manifest,
    syncedAt: new Date().toISOString(),
    hub: freshHub,
  };
  await db.put('meta', updatedManifest, 'manifest');
  return { manifest: updatedManifest, updated, failed };
}
