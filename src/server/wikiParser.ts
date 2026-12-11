import * as cheerio from 'cheerio';
import type {
  CatalogItem,
  WikiAttributeItem,
  WikiImageItem,
  WikiTocItem,
} from '../types/wiki.ts';

const WIKIA_HOST_RE = /^https?:\/\/(static|vignette)\.wikia\.nocookie\.net\//i;

export function buildImageProxyUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) return '';
  if (WIKIA_HOST_RE.test(trimmed)) {
    return `/api/wiki/image?url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}

export function buildFandomUrl(pageTitle: string): string {
  const normalized = pageTitle.replace(/ /g, '_');
  return `https://tgw.fandom.com/ru/wiki/${encodeURIComponent(normalized)}`;
}

export function parseWikiTitleFromHref(href: string | undefined): string | null {
  if (!href) return null;
  let path = href.trim();
  if (!path || path.startsWith('#')) return null;

  if (path.startsWith('https://tgw.fandom.com/ru/wiki/')) {
    path = path.slice('https://tgw.fandom.com'.length);
  } else if (path.startsWith('http://tgw.fandom.com/ru/wiki/')) {
    path = path.slice('http://tgw.fandom.com'.length);
  }

  if (!path.startsWith('/ru/wiki/')) {
    return null;
  }

  const rawSlug = path.slice('/ru/wiki/'.length).split('#')[0].split('?')[0];
  if (!rawSlug) return null;

  try {
    const decoded = decodeURIComponent(rawSlug).replace(/_/g, ' ').trim();
    if (
      !decoded ||
      decoded.startsWith('Файл:') ||
      decoded.startsWith('File:') ||
      decoded.startsWith('Служебная:') ||
      decoded.startsWith('Special:') ||
      decoded.startsWith('Категория:') ||
      decoded.startsWith('Category:')
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function slugifyHeadingId(text: string, usedIds: Set<string>): string {
  const base = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48) || 'section';

  let candidate = base;
  let counter = 2;
  while (usedIds.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  usedIds.add(candidate);
  return candidate;
}

function detectRaceTag(text: string): {
  cleanedMeta: string;
  tag: CatalogItem['tag'];
} {
  let tag: CatalogItem['tag'] = null;
  let cleaned = text.trim();

  if (/\(и\)/i.test(cleaned)) {
    tag = 'playable';
    cleaned = cleaned.replace(/\(и\)/gi, '').trim();
  } else if (/\(н\)/i.test(cleaned)) {
    tag = 'non_playable';
    cleaned = cleaned.replace(/\(н\)/gi, '').trim();
  } else if (/\(wip\)/i.test(cleaned)) {
    tag = 'wip';
    cleaned = cleaned.replace(/\(wip\)/gi, '').trim();
  }

  cleaned = cleaned.replace(/^[-–—:\s]+/, '').trim();
  return { cleanedMeta: cleaned, tag };
}

export interface ParsedArticleOutput {
  isCatalog: boolean;
  readingTimeMinutes: number;
  excerpt: string;
  attributes: WikiAttributeItem[];
  html: string;
  toc: WikiTocItem[];
  images: WikiImageItem[];
  catalogItems: CatalogItem[];
  relatedLinks: string[];
}

export function sanitizeAndStructureArticle(
  rawHtml: string,
  pageTitle: string,
): ParsedArticleOutput {
  const $ = cheerio.load(`<div id="codex-root">${rawHtml}</div>`);
  const root = $('#codex-root');

  // Unwrap outer MediaWiki wrapper if present
  const mwOutput = root.find('> .mw-parser-output').first();
  if (mwOutput.length > 0) {
    root.html(mwOutput.html() || '');
  }

  // Remove Fandom clutter, scripts, unsafe embeds/forms, edit buttons, TOC box, ads, and comments
  root
    .find(
      'script, style, noscript, iframe, object, embed, form, input, textarea, select, button, link, meta, base, .mw-editsection, .toc, #toc, .wikia-ad, .info-icon, .magnify, svg',
    )
    .remove();

  // Strip HTML comments
  root
    .contents()
    .filter((_, el) => el.type === 'comment')
    .remove();

  // Strip all inline event handlers (on*) and srcdoc attributes
  root.find('*').each((_, el) => {
    const attribs = (el as { attribs?: Record<string, string> }).attribs;
    if (!attribs) return;
    for (const attrName of Object.keys(attribs)) {
      const lower = attrName.toLowerCase();
      if (lower.startsWith('on') || lower === 'srcdoc') {
        $(el).removeAttr(attrName);
      }
    }
  });

  const images: WikiImageItem[] = [];
  const seenImageUrls = new Set<string>();

  const registerImage = (src: string, alt: string, caption: string) => {
    const proxied = buildImageProxyUrl(src);
    if (!proxied || seenImageUrls.has(proxied)) return proxied;
    seenImageUrls.add(proxied);
    images.push({
      src: proxied,
      alt: alt || pageTitle,
      caption: caption.trim(),
    });
    return proxied;
  };

  // Handle Fandom galleries cleanly and extract images
  root.find('.wikia-gallery').each((_, galleryEl) => {
    const gallery = $(galleryEl);
    gallery.find('.wikia-gallery-item').each((__, itemEl) => {
      const item = $(itemEl);
      const img = item.find('img').first();
      const rawSrc = img.attr('data-src') || img.attr('src') || '';
      const caption = item.find('.lightbox-caption').text().trim();
      const alt = img.attr('alt') || caption || pageTitle;
      registerImage(rawSrc, alt, caption);
    });
    gallery.remove();
  });

  // Extract standalone <figure> thumbnails cleanly into images[] without duplicating stacked figures in prose
  root.find('figure').each((_, figEl) => {
    const fig = $(figEl);
    const img = fig.find('img').first();
    const rawSrc = img.attr('data-src') || img.attr('src') || '';
    const captionText = fig.find('figcaption').text().trim();
    const alt = img.attr('alt') || captionText || pageTitle;
    registerImage(rawSrc, alt, captionText);
    fig.remove();
  });

  // Handle any remaining inline images
  root.find('img').each((_, imgEl) => {
    const img = $(imgEl);
    if (img.closest('figure.codex-inline-figure').length > 0) return;
    const rawSrc = img.attr('data-src') || img.attr('src') || '';
    const proxied = buildImageProxyUrl(rawSrc);
    if (!proxied) {
      img.remove();
      return;
    }
    const alt = img.attr('alt') || pageTitle;
    registerImage(rawSrc, alt, '');
    img
      .attr('src', proxied)
      .attr('alt', alt)
      .attr('loading', 'lazy')
      .attr('referrerpolicy', 'no-referrer')
      .removeAttr('data-src')
      .removeAttr('srcset')
      .removeAttr('width')
      .removeAttr('height')
      .removeAttr('style');
  });

  // Rewrite links and mark missing redlinks
  const relatedLinksSet = new Set<string>();
  root.find('a').each((_, aEl) => {
    const a = $(aEl);
    const href = (a.attr('href') || '').trim();

    // Neutralize dangerous URI schemes (javascript:, vbscript:, data:)
    if (/^(javascript|vbscript|data):/i.test(href)) {
      a.replaceWith($('<span></span>').text(a.text()));
      return;
    }

    // Unwrap image file links so clicking an image doesn't navigate away
    if (a.find('img').length > 0 && (href.includes('wikia.nocookie') || href.includes('/wiki/%D0%A4%D0%B0%D0%B9%D0%BB:'))) {
      a.replaceWith(a.contents());
      return;
    }

    if (a.hasClass('new') || href.includes('redlink=1')) {
      const text = a.text();
      a.replaceWith(
        $('<span></span>')
          .attr('data-wiki-missing', 'true')
          .attr('title', 'Статья ещё не написана на вики')
          .text(text),
      );
      return;
    }

    const targetTitle = parseWikiTitleFromHref(href);
    if (targetTitle) {
      relatedLinksSet.add(targetTitle);
      a.attr('href', `?page=${encodeURIComponent(targetTitle)}`)
        .attr('data-wiki-page', targetTitle)
        .removeAttr('class');
    } else if (/^https?:\/\//i.test(href)) {
      a.attr('target', '_blank').attr('rel', 'noopener noreferrer');
    }
  });

  root.find('span.new').each((_, spanEl) => {
    const span = $(spanEl);
    const text = span.text();
    span.replaceWith(
      $('<span></span>')
        .attr('data-wiki-missing', 'true')
        .attr('title', 'Статья ещё не написана на вики')
        .text(text),
    );
  });

  // Remove empty paragraphs / spans left after cleanup
  root.find('p').each((_, pEl) => {
    const p = $(pEl);
    if (!p.text().trim() && p.find('img').length === 0) {
      p.remove();
    }
  });

  // Extract structured Key: Value attribute rows from <p><b>Key:</b> value</p>
  const attributes: WikiAttributeItem[] = [];
  const candidateParagraphs: ReturnType<typeof $>[] = [];

  root.children('p').each((_, pEl) => {
    const p = $(pEl);
    const firstChild = p.contents().first();
    const isBoldLead =
      firstChild.length > 0 &&
      firstChild[0].type === 'tag' &&
      (firstChild[0].name === 'b' || firstChild[0].name === 'strong');

    if (!isBoldLead) return;
    const rawLabel = $(firstChild[0]).text().trim();
    if (!rawLabel.endsWith(':') || rawLabel.length > 52) return;

    const label = rawLabel.slice(0, -1).trim();
    const clone = p.clone();
    clone.contents().first().remove();
    const valueHtml = clone.html()?.trim() || '';
    const valueText = clone.text().trim();
    if (!valueText || valueText.length > 420) return;

    candidateParagraphs.push(p);
    attributes.push({ label, valueHtml, valueText });
  });

  // Only promote to structured metadata grid if there are at least 2 structured rows
  if (attributes.length >= 2) {
    for (const p of candidateParagraphs) {
      p.remove();
    }
  } else {
    attributes.length = 0;
  }

  // Extract TOC headings and normalize heading levels
  const toc: WikiTocItem[] = [];
  const usedIds = new Set<string>();
  root.find('h2, h3, h4').each((_, hEl) => {
    const h = $(hEl);
    const text = h.text().trim().replace(/:$/, '');
    if (!text) {
      h.remove();
      return;
    }
    const id = slugifyHeadingId(text, usedIds);
    const level = Number(hEl.tagName.slice(1));
    h.attr('id', id);
    h.find('span.mw-headline').each((__, spanEl) => {
      $(spanEl).replaceWith($(spanEl).contents());
    });
    // Strip empty anchor spans
    h.find('span:empty').remove();
    toc.push({ id, text, level });
  });

  // Detect catalog/index pages (high ratio of list items to prose paragraphs)
  const catalogItems: CatalogItem[] = [];
  let currentSection = 'Основной список';

  root.children().each((_, childEl) => {
    const el = $(childEl);
    const tag = childEl.tagName?.toLowerCase();
    if (tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const headingText = el.text().trim().replace(/:$/, '');
      if (headingText) currentSection = headingText;
      return;
    }
    if (tag === 'ul' || tag === 'ol') {
      el.find('> li').each((__, liEl) => {
        const li = $(liEl);
        const link = li.find('a[data-wiki-page]').first();
        const missing = li.find('span[data-wiki-missing="true"]').first();

        let itemTitle = '';
        let targetPage: string | null = null;
        let exists = false;

        if (link.length > 0) {
          itemTitle = link.text().trim();
          targetPage = link.attr('data-wiki-page') || itemTitle;
          exists = true;
        } else if (missing.length > 0) {
          itemTitle = missing.text().trim();
          exists = false;
        } else {
          return;
        }

        const fullText = li.text().trim();
        const remainder = fullText.replace(itemTitle, '').trim();
        const { cleanedMeta, tag: raceTag } = detectRaceTag(remainder);

        catalogItems.push({
          title: itemTitle,
          targetPage,
          exists,
          section: currentSection,
          meta: cleanedMeta,
          tag: raceTag,
        });
      });
    }
  });

  const paragraphCount = root.find('p').length;
  const isCatalog = catalogItems.length >= 10 && catalogItems.length > paragraphCount * 1.3;

  // Wrap tables cleanly so wide tables never break mobile layout
  root.find('table').each((_, tblEl) => {
    const tbl = $(tblEl);
    if (tbl.parent('.codex-table-wrap').length === 0) {
      tbl.wrap('<div class="codex-table-wrap"></div>');
    }
  });

  // Unwrap <big> tags cleanly
  root.find('big').each((_, bigEl) => {
    const big = $(bigEl);
    big.replaceWith(big.contents());
  });

  const plainText = root.text().replace(/\s+/g, ' ').trim();
  const wordCount = plainText ? plainText.split(' ').length : 0;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 180));
  const excerptSource =
    plainText ||
    attributes.map((a) => `${a.label}: ${a.valueText}`).join(' · ') ||
    pageTitle;
  const excerpt =
    excerptSource.length > 220 ? `${excerptSource.slice(0, 217).trim()}...` : excerptSource;

  return {
    isCatalog,
    readingTimeMinutes,
    excerpt,
    attributes,
    html: root.html() || '',
    toc,
    images,
    catalogItems,
    relatedLinks: Array.from(relatedLinksSet).slice(0, 40),
  };
}
