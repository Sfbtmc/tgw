import fs from 'node:fs';
import type {
  WikiArticleData,
  WikiDomainGroup,
  WikiSearchResult,
  WikiTocItem,
} from '../types/wiki.ts';

interface GuidebookChapterRecord {
  pageTitle: string;
  shortTitle: string;
  description: string;
  excerpt: string;
  html: string;
  toc: WikiTocItem[];
  readingTimeMinutes: number;
  plainText: string;
}

interface GuidebookFile {
  title: string;
  subtitle: string;
  driveId: string;
  sourceUrl: string;
  chapters: GuidebookChapterRecord[];
}

let cachedBook: GuidebookFile | null = null;

function loadGuidebook(): GuidebookFile {
  if (cachedBook) return cachedBook;
  const raw = fs.readFileSync(
    new URL('../data/guidebook.json', import.meta.url),
    'utf8',
  );
  cachedBook = JSON.parse(raw) as GuidebookFile;
  return cachedBook;
}

export function getGuidebookSourceUrl(): string {
  return loadGuidebook().sourceUrl;
}

export function getGuidebookGroup(): WikiDomainGroup {
  const book = loadGuidebook();
  return {
    id: 'guidebook',
    title: 'Путеводитель новичка',
    subtitle: 'Электронная книга редакции (65 страниц PDF в удобном чтении)',
    items: book.chapters.map((ch) => ({
      title: ch.shortTitle,
      pageTitle: ch.pageTitle,
      groupId: 'guidebook',
      description: ch.description,
      iconName: 'BookOpen',
    })),
  };
}

export function getGuidebookArticle(title: string): WikiArticleData | null {
  const normalized = title.trim();
  const book = loadGuidebook();
  const chapterIndex = book.chapters.findIndex(
    (c) =>
      c.pageTitle.toLowerCase() === normalized.toLowerCase() ||
      c.shortTitle.toLowerCase() === normalized.toLowerCase(),
  );

  if (chapterIndex === -1) {
    return null;
  }

  const ch = book.chapters[chapterIndex];
  const prevChapter = chapterIndex > 0 ? book.chapters[chapterIndex - 1] : null;
  const nextChapter =
    chapterIndex < book.chapters.length - 1
      ? book.chapters[chapterIndex + 1]
      : null;

  const relatedLinks: string[] = [];
  if (prevChapter) relatedLinks.push(prevChapter.pageTitle);
  if (nextChapter) relatedLinks.push(nextChapter.pageTitle);

  return {
    title: ch.pageTitle,
    requestedTitle: title,
    pageId: 900000 + chapterIndex,
    exists: true,
    isCatalog: false,
    isMap: false,
    isGuidebook: true,
    sourceUrl: book.sourceUrl,
    readingTimeMinutes: ch.readingTimeMinutes,
    excerpt: ch.excerpt,
    attributes: [
      {
        label: 'Издание',
        valueHtml: `${book.title} · ${book.subtitle}`,
        valueText: `${book.title} · ${book.subtitle}`,
      },
      {
        label: 'Раздел книги',
        valueHtml: `Глава ${chapterIndex + 1} из ${book.chapters.length} — ${ch.shortTitle}`,
        valueText: `Глава ${chapterIndex + 1} из ${book.chapters.length} — ${ch.shortTitle}`,
      },
    ],
    html: ch.html,
    toc: ch.toc,
    images: [],
    catalogItems: [],
    relatedLinks,
  };
}

export function searchGuidebook(query: string): WikiSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const book = loadGuidebook();
  const matches: WikiSearchResult[] = [];

  for (let i = 0; i < book.chapters.length; i++) {
    const ch = book.chapters[i];
    const inTitle =
      ch.pageTitle.toLowerCase().includes(q) ||
      ch.shortTitle.toLowerCase().includes(q);
    const bodyIdx = ch.plainText.toLowerCase().indexOf(q);

    if (!inTitle && bodyIdx === -1) continue;

    let snippet = ch.description;
    if (bodyIdx !== -1) {
      const start = Math.max(0, bodyIdx - 50);
      const end = Math.min(ch.plainText.length, bodyIdx + q.length + 110);
      snippet =
        (start > 0 ? '...' : '') +
        ch.plainText.slice(start, end).trim() +
        (end < ch.plainText.length ? '...' : '');
    }

    matches.push({
      pageid: 900000 + i,
      title: ch.pageTitle,
      snippet,
      wordcount: ch.plainText.split(/\s+/).filter(Boolean).length,
    });
  }

  return matches;
}
