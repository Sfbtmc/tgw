import type {
  WikiArticleData,
  WikiDomainGroup,
  WikiHubData,
  WikiSearchResult,
  WikiStats,
  WorldMapData,
} from '../types/wiki.ts';
import {
  buildFandomUrl,
  buildImageProxyUrl,
  parseWikiTitleFromHref,
  sanitizeAndStructureArticle,
} from './wikiParser.ts';
import {
  getGuidebookArticle,
  getGuidebookGroup,
  searchGuidebook,
} from './guidebookService.ts';

const FANDOM_API = 'https://tgw.fandom.com/ru/api.php';
const HUB_PAGE_TITLE = 'The Great Way вики:Great Way';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const articleCache = new Map<string, CacheEntry<WikiArticleData>>();
const searchCache = new Map<string, CacheEntry<WikiSearchResult[]>>();
let hubCache: CacheEntry<WikiHubData> | null = null;

const DOMAIN_GROUPS: WikiDomainGroup[] = [
  {
    id: 'character',
    title: 'Персонаж и развитие',
    subtitle: 'Создание героя, специализации и божественные покровители',
    items: [
      {
        title: 'Расы',
        pageTitle: 'Расы',
        groupId: 'character',
        description: 'Игровые и редкие народы мира, особенности внешности и жизни.',
        iconName: 'Users',
      },
      {
        title: 'Классы',
        pageTitle: 'Классы',
        groupId: 'character',
        description: 'Стартовые и выходящие классы, требования и начальные пути.',
        iconName: 'Shield',
      },
      {
        title: 'Навыки',
        pageTitle: 'Навыки',
        groupId: 'character',
        description: 'Базовые умения персонажей, проверки и пассивные таланты.',
        iconName: 'Compass',
      },
      {
        title: 'Способности',
        pageTitle: 'Способности',
        groupId: 'character',
        description: 'Активные и пассивные приёмы развития персонажа.',
        iconName: 'Sparkles',
      },
      {
        title: 'Профессии',
        pageTitle: 'Профессии',
        groupId: 'character',
        description: 'Мирные ремёсла, специализации и способы заработка.',
        iconName: 'Hammer',
      },
      {
        title: 'Божества',
        pageTitle: 'Божества',
        groupId: 'character',
        description: 'Истинные боги и возвысившиеся покровители сфер влияния.',
        iconName: 'Sun',
      },
    ],
  },
  {
    id: 'combat_magic',
    title: 'Магия и боевая система',
    subtitle: 'Школы магии, боевые техники, бардовские песни и статусы',
    items: [
      {
        title: 'Школы заклинаний',
        pageTitle: 'Школы заклинаний',
        groupId: 'combat_magic',
        description: 'Стихийные, астральные, теневые и духовные направления магии.',
        iconName: 'Flame',
      },
      {
        title: 'Шаманство',
        pageTitle: 'Шаманство',
        groupId: 'combat_magic',
        description: 'Традиции духов, тотемов и природного посредничества.',
        iconName: 'Feather',
      },
      {
        title: 'Стойки',
        pageTitle: 'Стойки',
        groupId: 'combat_magic',
        description: 'Боевые позиции, меняющие баланс защиты и атаки.',
        iconName: 'Swords',
      },
      {
        title: 'Стили',
        pageTitle: 'Стили',
        groupId: 'combat_magic',
        description: 'Школы владения оружием и боевые манеры.',
        iconName: 'Award',
      },
      {
        title: 'Строи',
        pageTitle: 'Строи',
        groupId: 'combat_magic',
        description: 'Тактические построения отряда в бою.',
        iconName: 'Grid',
      },
      {
        title: 'Песни',
        pageTitle: 'Песни',
        groupId: 'combat_magic',
        description: 'Бардовские мелодии усиления союзников и контроля.',
        iconName: 'Music',
      },
      {
        title: 'Кличи',
        pageTitle: 'Кличи',
        groupId: 'combat_magic',
        description: 'Боевые возгласы, вдохновение и устрашение.',
        iconName: 'Volume2',
      },
      {
        title: 'Эффекты',
        pageTitle: 'Эффекты',
        groupId: 'combat_magic',
        description: 'Состояния, накладываемые заклинаниями, ядами и атаками.',
        iconName: 'Zap',
      },
    ],
  },
  {
    id: 'world',
    title: 'Мир, лор и бестиарий',
    subtitle: 'География, фракции, известные герои и существа',
    items: [
      {
        title: 'Карта мира',
        pageTitle: 'Карта:Мира',
        groupId: 'world',
        description: 'Интерактивный атлас столиц, городов, деревень и ключевых мест.',
        iconName: 'Map',
      },
      {
        title: 'Государства',
        pageTitle: 'Государства',
        groupId: 'world',
        description: 'Политическая карта, державы и земли редакции.',
        iconName: 'Landmark',
      },
      {
        title: 'Гильдии',
        pageTitle: 'Гильдии',
        groupId: 'world',
        description: 'Ордены, объединения и игровые организации.',
        iconName: 'Flag',
      },
      {
        title: 'Персонажи',
        pageTitle: 'Персонажи',
        groupId: 'world',
        description: 'Хроники героев, мастеров и значимых фигур мира.',
        iconName: 'UserCheck',
      },
      {
        title: 'Монстры',
        pageTitle: 'Монстры',
        groupId: 'world',
        description: 'Опасные твари, порождения и противники в приключениях.',
        iconName: 'Skull',
      },
    ],
  },
  {
    id: 'craft',
    title: 'Снаряжение и ремесло',
    subtitle: 'Вооружение, броня, алхимия, ресурсы и кулинария',
    items: [
      {
        title: 'Виды оружия',
        pageTitle: 'Виды оружия',
        groupId: 'craft',
        description: 'Клинки, древковое оружие, луки, арбалеты и огнестрел.',
        iconName: 'Sword',
      },
      {
        title: 'Доспехи',
        pageTitle: 'Доспехи',
        groupId: 'craft',
        description: 'Типы защитного снаряжения и требования к ношению.',
        iconName: 'ShieldCheck',
      },
      {
        title: 'Материалы',
        pageTitle: 'Материалы',
        groupId: 'craft',
        description: 'Руды, сплавы, редкие ткани и компоненты для крафта.',
        iconName: 'Gem',
      },
      {
        title: 'Зелья',
        pageTitle: 'Зелья',
        groupId: 'craft',
        description: 'Алхимические эликсиры, настои и их эффекты.',
        iconName: 'FlaskConical',
      },
      {
        title: 'Кулинарные изыски',
        pageTitle: 'Кулинарные изыски',
        groupId: 'craft',
        description: 'Блюда и рецепты с временными усилениями для отряда.',
        iconName: 'Utensils',
      },
    ],
  },
];

async function fetchMediaWikiJson<T>(params: Record<string, string>): Promise<T> {
  const url = new URL(FANDOM_API);
  url.searchParams.set('format', 'json');
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'TheGreatWayCodexReader/1.0 (D&D Server Companion)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(12000),
      });

      if (!response.ok) {
        throw new Error(`Wiki API HTTP ${response.status}`);
      }
      return (await response.json()) as T;
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export async function getHubData(): Promise<WikiHubData> {
  if (hubCache && hubCache.expiresAt > Date.now()) {
    return hubCache.value;
  }

  let stats: WikiStats = {
    articles: 1507,
    pages: 2122,
    images: 448,
    edits: 8175,
  };

  try {
    const infoRes = await fetchMediaWikiJson<{
      query?: { statistics?: Partial<WikiStats> };
    }>({
      action: 'query',
      meta: 'siteinfo',
      siprop: 'statistics',
    });

    const s = infoRes.query?.statistics;
    if (s && typeof s.articles === 'number') {
      stats = {
        articles: s.articles,
        pages: s.pages ?? stats.pages,
        images: s.images ?? stats.images,
        edits: s.edits ?? stats.edits,
      };
    }
  } catch {
    // Keep sensible baseline stats if stats endpoint is transiently unavailable
  }

  const hub: WikiHubData = {
    siteTitle: 'The Great Way',
    introParagraphs: [
      'Вики по авторской редакции D&D «The Great Way». Здесь собраны расы, классы, школы магии, боевые стойки, способности, божества и карта игрового мира в чистом формате для чтения за столом и на сервере.',
    ],
    disclaimer:
      'Материалы загружаются напрямую с вики проекта и дополняются игроками. Спорные или редкие механики уточняйте у мастеров вашего сервера.',
    stats,
    groups: [getGuidebookGroup(), ...DOMAIN_GROUPS],
    featuredPages: [
      'Расы',
      'Классы',
      'Школы заклинаний',
      'Навыки',
      'Способности',
      'Божества',
      'Виды оружия',
      'Государства',
    ],
    sourceUrl: buildFandomUrl(HUB_PAGE_TITLE),
  };

  hubCache = {
    value: hub,
    expiresAt: Date.now() + 60 * 60 * 1000,
  };

  return hub;
}

async function resolveFileImageUrl(fileName: string): Promise<string> {
  const fileTitle = fileName.startsWith('Файл:') || fileName.startsWith('File:')
    ? fileName
    : `Файл:${fileName}`;

  const data = await fetchMediaWikiJson<{
    query?: {
      pages?: Record<
        string,
        {
          imageinfo?: Array<{ url?: string }>;
        }
      >;
    };
  }>({
    action: 'query',
    titles: fileTitle,
    prop: 'imageinfo',
    iiprop: 'url',
  });

  const pages = data.query?.pages || {};
  for (const page of Object.values(pages)) {
    const rawUrl = page.imageinfo?.[0]?.url;
    if (rawUrl) {
      const urlObj = new URL(rawUrl);
      if (!urlObj.searchParams.has('format')) {
        urlObj.searchParams.set('format', 'original');
      }
      return buildImageProxyUrl(urlObj.toString());
    }
  }
  return '';
}

async function fetchWorldMapArticle(title: string): Promise<WikiArticleData> {
  const revData = await fetchMediaWikiJson<{
    query?: {
      pages?: Record<
        string,
        {
          pageid?: number;
          title?: string;
          missing?: string;
          revisions?: Array<{
            contentmodel?: string;
            '*'?: string;
            slots?: { main?: { '*'?: string } };
          }>;
        }
      >;
    };
  }>({
    action: 'query',
    titles: title,
    prop: 'revisions',
    rvprop: 'content',
  });

  const pages = Object.values(revData.query?.pages || {});
  const page = pages[0];
  if (!page || page.missing !== undefined) {
    return {
      title,
      requestedTitle: title,
      pageId: 0,
      exists: false,
      isCatalog: false,
      isMap: true,
      sourceUrl: buildFandomUrl(title),
      readingTimeMinutes: 1,
      excerpt: 'Интерактивная карта мира не найдена.',
      attributes: [],
      html: '',
      toc: [],
      images: [],
      catalogItems: [],
      relatedLinks: [],
    };
  }

  const rawJsonStr =
    page.revisions?.[0]?.slots?.main?.['*'] || page.revisions?.[0]?.['*'] || '{}';

  interface RawInteractiveMap {
    mapImage?: string;
    mapBounds?: [[number, number], [number, number]];
    origin?: 'bottom-left' | 'top-left';
    categories?: Array<{ id: string; name: string; color?: string }>;
    markers?: Array<{
      id?: string;
      categoryId: string;
      position: [number, number];
      popup?: {
        title?: string;
        description?: string;
        link?: { url?: string; label?: string };
      };
    }>;
  }

  const parsedMap = JSON.parse(rawJsonStr) as RawInteractiveMap;
  const imageUrl = parsedMap.mapImage
    ? await resolveFileImageUrl(parsedMap.mapImage)
    : '';

  const width = parsedMap.mapBounds?.[1]?.[0] || 5120;
  const height = parsedMap.mapBounds?.[1]?.[1] || 1812;

  const worldMap: WorldMapData = {
    imageUrl,
    width,
    height,
    origin: parsedMap.origin === 'top-left' ? 'top-left' : 'bottom-left',
    categories: (parsedMap.categories || []).map((c) => ({
      id: String(c.id),
      name: c.name,
      color: c.color || '#9A3412',
    })),
    markers: (parsedMap.markers || []).map((m, idx) => {
      const linkUrl = m.popup?.link?.url || '';
      const targetPage =
        parseWikiTitleFromHref(linkUrl) ||
        (m.popup?.link?.label && !linkUrl.includes('redlink')
          ? m.popup.link.label
          : null);
      return {
        id: m.id || `marker-${idx}`,
        categoryId: String(m.categoryId),
        x: m.position?.[0] ?? 0,
        y: m.position?.[1] ?? 0,
        title: m.popup?.title || `Метка ${idx + 1}`,
        description: m.popup?.description || '',
        targetPage,
      };
    }),
  };

  return {
    title: 'Карта мира',
    requestedTitle: title,
    pageId: page.pageid || 0,
    exists: true,
    isCatalog: false,
    isMap: true,
    sourceUrl: buildFandomUrl(page.title || title),
    readingTimeMinutes: 1,
    excerpt: `Интерактивная карта мира (${worldMap.markers.length} локаций и ориентиров).`,
    attributes: [],
    html: '',
    toc: [],
    images: imageUrl ? [{ src: imageUrl, alt: 'Карта мира The Great Way', caption: '' }] : [],
    catalogItems: [],
    relatedLinks: [],
    worldMap,
  };
}

export async function getArticle(rawTitle: string): Promise<WikiArticleData> {
  const cleanTitle = rawTitle.trim() || HUB_PAGE_TITLE;
  const cached = articleCache.get(cleanTitle);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  if (cleanTitle === 'Карта:Мира' || cleanTitle === 'Карта мира') {
    const mapArticle = await fetchWorldMapArticle('Карта:Мира');
    articleCache.set(cleanTitle, {
      value: mapArticle,
      expiresAt: Date.now() + 30 * 60 * 1000,
    });
    return mapArticle;
  }

  const guidebookArticle = getGuidebookArticle(cleanTitle);
  if (guidebookArticle) {
    return guidebookArticle;
  }

  interface ParseApiResponse {
    error?: { code?: string; info?: string };
    parse?: {
      title: string;
      pageid: number;
      redirects?: Array<{ from: string; to: string }>;
      text?: { '*': string };
    };
  }

  let data: ParseApiResponse;
  try {
    data = await fetchMediaWikiJson<ParseApiResponse>({
      action: 'parse',
      page: cleanTitle,
      redirects: '1',
      prop: 'text',
    });
  } catch (err) {
    if (cached) {
      return cached.value;
    }
    throw err;
  }

  if (data.error || !data.parse) {
    const missingResult: WikiArticleData = {
      title: cleanTitle,
      requestedTitle: cleanTitle,
      pageId: 0,
      exists: false,
      isCatalog: false,
      isMap: false,
      sourceUrl: buildFandomUrl(cleanTitle),
      readingTimeMinutes: 1,
      excerpt: 'Эта статья ещё не создана или была переименована на вики.',
      attributes: [],
      html: '',
      toc: [],
      images: [],
      catalogItems: [],
      relatedLinks: [],
    };
    return missingResult;
  }

  const resolvedTitle = data.parse.title;
  const rawHtml = data.parse.text?.['*'] || '';
  const parsed = sanitizeAndStructureArticle(rawHtml, resolvedTitle);

  const article: WikiArticleData = {
    title: resolvedTitle,
    requestedTitle: cleanTitle,
    pageId: data.parse.pageid,
    exists: true,
    isCatalog: parsed.isCatalog,
    isMap: false,
    redirectedFrom: data.parse.redirects?.[0]?.from,
    sourceUrl: buildFandomUrl(resolvedTitle),
    readingTimeMinutes: parsed.readingTimeMinutes,
    excerpt: parsed.excerpt,
    attributes: parsed.attributes,
    html: parsed.html,
    toc: parsed.toc,
    images: parsed.images,
    catalogItems: parsed.catalogItems,
    relatedLinks: parsed.relatedLinks,
  };

  if (articleCache.size > 300) {
    const oldestKey = articleCache.keys().next().value;
    if (oldestKey) articleCache.delete(oldestKey);
  }

  articleCache.set(cleanTitle, {
    value: article,
    expiresAt: Date.now() + 15 * 60 * 1000,
  });

  return article;
}

export async function searchArticles(query: string): Promise<WikiSearchResult[]> {
  const clean = query.trim();
  if (!clean) return [];

  const cacheKey = clean.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  let wikiResults: WikiSearchResult[] = [];
  try {
    const data = await fetchMediaWikiJson<{
      query?: {
        search?: Array<{
          pageid: number;
          title: string;
          snippet: string;
          wordcount: number;
        }>;
      };
    }>({
      action: 'query',
      list: 'search',
      srsearch: clean,
      srlimit: '24',
      srnamespace: '0',
    });

    wikiResults = (data.query?.search || []).map((item) => ({
      pageid: item.pageid,
      title: item.title,
      snippet: item.snippet.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').trim(),
      wordcount: item.wordcount,
    }));
  } catch {
    // If live Fandom search experiences a hiccup, guidebook results are still returned
  }

  const guidebookResults = searchGuidebook(clean);
  const results = [...guidebookResults, ...wikiResults];

  if (searchCache.size > 150) {
    const oldest = searchCache.keys().next().value;
    if (oldest) searchCache.delete(oldest);
  }

  searchCache.set(cacheKey, {
    value: results,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  return results;
}

export async function getRandomArticleTitle(): Promise<string> {
  const data = await fetchMediaWikiJson<{
    query?: {
      random?: Array<{ title: string }>;
    };
  }>({
    action: 'query',
    list: 'random',
    rnnamespace: '0',
    rnlimit: '1',
  });

  return data.query?.random?.[0]?.title || 'Классы';
}
