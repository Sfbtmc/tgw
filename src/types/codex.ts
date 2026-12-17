export interface HubItem {
  title: string;
  pageTitle: string;
  groupId: string;
  description: string;
  iconName: string;
}

export interface HubGroup {
  id: string;
  title: string;
  subtitle: string;
  items: HubItem[];
}

export interface HubData {
  siteTitle: string;
  introParagraphs: string[];
  disclaimer: string;
  stats: {
    articles: number;
    pages: number;
    images: number;
    edits: number;
  };
  groups: HubGroup[];
  featuredPages: string[];
  sourceUrl: string;
}

export interface PageAttribute {
  label: string;
  valueHtml: string;
  valueText: string;
}

export interface TocEntry {
  id: string;
  text: string;
  level: number;
}

export interface PageImage {
  src: string;
  alt: string;
  caption: string;
}

export interface CatalogItem {
  title: string;
  targetPage: string;
  exists: boolean;
  section: string;
  meta: string;
  tag: string;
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
  origin: string;
  categories: WorldMapCategory[];
  markers: WorldMapMarker[];
}

export interface WikiPage {
  title: string;
  requestedTitle: string;
  pageId: number;
  exists: boolean;
  isCatalog: boolean;
  isMap: boolean;
  isGuidebook?: boolean;
  isHandbook?: boolean;
  sourceUrl: string;
  readingTimeMinutes: number;
  excerpt: string;
  attributes: PageAttribute[];
  html: string;
  toc: TocEntry[];
  images: PageImage[];
  catalogItems: CatalogItem[];
  relatedLinks: string[];
  worldMap?: WorldMapData;
}

export interface CodexIndexItem {
  title: string;
  pageId: number;
  isCatalog: boolean;
  isMap: boolean;
  isGuidebook: boolean;
  isHandbook: boolean;
  readingTimeMinutes: number;
  excerpt: string;
  searchBody: string;
  categoryTitle: string;
  categoryPage: string;
  groupId: string;
  tag: string;
  hasImages: boolean;
  imageCount: number;
}

export interface CodexManifest {
  syncedAt: string;
  sourceBaseUrl: string;
  hub: HubData;
  totalUniquePages: number;
  totalUniqueImages: number;
  chunkFiles: string[];
  aliases: Record<string, string>;
  index: CodexIndexItem[];
}

export type ThemeMode = 'parchment' | 'folio' | 'amoled';
export type FontFamily = 'serif' | 'sans' | 'mono';
export type FontScale = 'normal' | 'large';
export type PrimaryTab = 'home' | 'catalog' | 'map' | 'bookmarks';

export interface HistoryEntry {
  title: string;
  visitedAt: number;
  categoryTitle?: string;
}

export interface BookmarkEntry {
  title: string;
  addedAt: number;
  categoryTitle?: string;
  excerpt?: string;
}
