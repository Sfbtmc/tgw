export interface WikiDomainCategory {
  title: string;
  pageTitle: string;
  groupId: 'guidebook' | 'character' | 'combat_magic' | 'world' | 'craft';
  description: string;
  iconName: string;
}

export interface WikiDomainGroup {
  id: 'guidebook' | 'character' | 'combat_magic' | 'world' | 'craft';
  title: string;
  subtitle: string;
  items: WikiDomainCategory[];
}

export interface WikiStats {
  articles: number;
  pages: number;
  images: number;
  edits: number;
}

export interface WikiHubData {
  siteTitle: string;
  introParagraphs: string[];
  disclaimer: string;
  stats: WikiStats;
  groups: WikiDomainGroup[];
  featuredPages: string[];
  sourceUrl: string;
}

export interface WikiTocItem {
  id: string;
  text: string;
  level: number;
}

export interface WikiAttributeItem {
  label: string;
  valueHtml: string;
  valueText: string;
}

export interface WikiImageItem {
  src: string;
  alt: string;
  caption: string;
  width?: number;
  height?: number;
}

export interface CatalogItem {
  title: string;
  targetPage: string | null;
  exists: boolean;
  section: string;
  meta: string;
  tag: 'playable' | 'non_playable' | 'wip' | null;
}

export interface WorldMapCategory {
  id: string;
  name: string;
  color: string;
}

export interface WorldMapMarker {
  id: string;
  categoryId: string;
  x: number;
  y: number;
  title: string;
  description: string;
  targetPage: string | null;
}

export interface WorldMapData {
  imageUrl: string;
  width: number;
  height: number;
  origin: 'bottom-left' | 'top-left';
  categories: WorldMapCategory[];
  markers: WorldMapMarker[];
}

export interface WikiArticleData {
  title: string;
  requestedTitle: string;
  pageId: number;
  exists: boolean;
  isCatalog: boolean;
  isMap: boolean;
  isGuidebook?: boolean;
  redirectedFrom?: string;
  sourceUrl: string;
  readingTimeMinutes: number;
  excerpt: string;
  attributes: WikiAttributeItem[];
  html: string;
  toc: WikiTocItem[];
  images: WikiImageItem[];
  catalogItems: CatalogItem[];
  relatedLinks: string[];
  worldMap?: WorldMapData;
}

export interface WikiSearchResult {
  pageid: number;
  title: string;
  snippet: string;
  wordcount: number;
}

export interface BookmarkEntry {
  title: string;
  categoryHint: string;
  savedAt: number;
}

export interface HistoryEntry {
  title: string;
  visitedAt: number;
}

export interface ReaderSettings {
  theme: 'light' | 'dark';
  fontSize: 'standard' | 'large';
  hideMissingInCatalogs: boolean;
}
