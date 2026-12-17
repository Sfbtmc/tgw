import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DATA = path.join(ROOT, 'public', 'data');
const PUBLIC_MEDIA = path.join(ROOT, 'public', 'media');
const BASE_URL = 'https://the-great-way.ai.studio';
const FANDOM_API = 'https://tgw.fandom.com/ru/api.php';

const CONCURRENCY = 12;

async function fetchJson(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'TheGreatWayCodexOfflineSync/1.0',
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return await res.json();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
}

async function fetchFandomAllTitles() {
  const titles = new Set();
  // Namespace 0 = main articles
  for (const ns of [0]) {
    let apcontinue = '';
    while (true) {
      const params = new URLSearchParams({
        action: 'query',
        list: 'allpages',
        apnamespace: String(ns),
        aplimit: '500',
        apfilterredir: 'nonredirects',
        format: 'json',
      });
      if (apcontinue) params.set('apcontinue', apcontinue);
      try {
        const data = await fetchJson(`${FANDOM_API}?${params.toString()}`);
        const pages = data?.query?.allpages ?? [];
        for (const p of pages) {
          if (p.title) titles.add(p.title);
        }
        apcontinue = data?.continue?.apcontinue ?? '';
        if (!apcontinue) break;
      } catch (err) {
        console.warn(`Fandom API pagination warning: ${err.message}`);
        break;
      }
    }
  }
  return titles;
}

function extractWikiLinksFromPage(page) {
  const found = [];
  if (Array.isArray(page.catalogItems)) {
    for (const item of page.catalogItems) {
      if (item.targetPage) found.push(item.targetPage);
    }
  }
  if (Array.isArray(page.relatedLinks)) {
    for (const link of page.relatedLinks) {
      if (link) found.push(link);
    }
  }
  const htmlSources = [page.html || ''];
  if (Array.isArray(page.attributes)) {
    for (const attr of page.attributes) {
      if (attr.valueHtml) htmlSources.push(attr.valueHtml);
    }
  }
  const linkRegex = /data-wiki-page="([^"]+)"/g;
  for (const src of htmlSources) {
    let match;
    while ((match = linkRegex.exec(src)) !== null) {
      if (match[1]) {
        found.push(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
      }
    }
  }
  return found;
}

function stripHtml(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

async function downloadBinary(url, destPath) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TheGreatWayCodexOfflineSync/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(destPath, buf);
  return buf.length;
}

async function main() {
  await fs.mkdir(PUBLIC_DATA, { recursive: true });
  await fs.mkdir(PUBLIC_MEDIA, { recursive: true });

  console.log('1. Fetching hub metadata...');
  const hub = await fetchJson(`${BASE_URL}/api/wiki/hub`);

  const queue = [];
  const seen = new Set();
  const enqueue = (title) => {
    const clean = String(title || '').trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    queue.push(clean);
  };

  for (const group of hub.groups ?? []) {
    for (const item of group.items ?? []) {
      enqueue(item.pageTitle);
    }
  }
  for (const title of hub.featuredPages ?? []) {
    enqueue(title);
  }
  enqueue('Карта:Мира');

  console.log('2. Querying Fandom allpages list...');
  const fandomTitles = await fetchFandomAllTitles();
  console.log(`   Discovered ${fandomTitles.size} titles from Fandom API.`);
  for (const t of fandomTitles) enqueue(t);

  console.log(`3. Fetching wiki pages from ${BASE_URL} (initial queue: ${queue.length})...`);
  const pagesByTitle = {};
  const imageSet = new Set();
  let cursor = 0;
  let completed = 0;
  let missingCount = 0;
  let errorCount = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= queue.length) break;
      const title = queue[idx];
      try {
        const page = await fetchJson(
          `${BASE_URL}/api/wiki/page?title=${encodeURIComponent(title)}`
        );
        if (page && page.exists) {
          pagesByTitle[page.title] = page;
          if (page.requestedTitle && page.requestedTitle !== page.title) {
            pagesByTitle[page.requestedTitle] = page;
          }
          for (const linked of extractWikiLinksFromPage(page)) {
            enqueue(linked);
          }
          for (const img of page.images ?? []) {
            if (img.src) imageSet.add(img.src);
          }
        } else {
          missingCount++;
        }
      } catch (err) {
        errorCount++;
        if (errorCount <= 10) {
          console.warn(`   Error fetching "${title}": ${err.message}`);
        }
      }
      completed++;
      if (completed % 150 === 0) {
        console.log(`   Progress: ${completed}/${queue.length} processed (${Object.keys(pagesByTitle).length} saved)...`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const uniquePages = new Map();
  for (const page of Object.values(pagesByTitle)) {
    uniquePages.set(page.title, page);
  }
  console.log(
    `   Done fetching pages: ${uniquePages.size} unique existing pages, ${missingCount} missing, ${errorCount} errors.`
  );

  // Download world map locally so it works 100% offline
  const mapPage = uniquePages.get('Карта мира') || pagesByTitle['Карта:Мира'];
  if (mapPage?.worldMap?.imageUrl) {
    const fullMapUrl = mapPage.worldMap.imageUrl.startsWith('http')
      ? mapPage.worldMap.imageUrl
      : `${BASE_URL}${mapPage.worldMap.imageUrl}`;
    console.log('4. Downloading offline world map image...');
    const mapBytes = await downloadBinary(fullMapUrl, path.join(PUBLIC_MEDIA, 'world-map.jpg'));
    console.log(`   Saved world-map.jpg (${(mapBytes / 1024 / 1024).toFixed(2)} MB).`);
  }

  // Build search/index manifest and split pages into chunks (~1.2MB each) for reliable PWA precaching
  const categoryMap = new Map();
  for (const group of hub.groups ?? []) {
    for (const item of group.items ?? []) {
      const catPage = pagesByTitle[item.pageTitle];
      if (catPage && Array.isArray(catPage.catalogItems)) {
        for (const ci of catPage.catalogItems) {
          if (ci.targetPage && !categoryMap.has(ci.targetPage)) {
            categoryMap.set(ci.targetPage, {
              categoryTitle: item.title,
              categoryPage: item.pageTitle,
              groupId: group.id,
              tag: ci.tag || '',
              section: ci.section || '',
            });
          }
        }
      }
    }
  }

  const indexItems = [];
  const allPagesList = Array.from(uniquePages.values());
  for (const page of allPagesList) {
    const catInfo = categoryMap.get(page.title);
    const plain = stripHtml(page.html || '').slice(0, 420);
    indexItems.push({
      title: page.title,
      pageId: page.pageId,
      isCatalog: Boolean(page.isCatalog),
      isMap: Boolean(page.isMap),
      isGuidebook: Boolean(page.isGuidebook),
      isHandbook: Boolean(page.isHandbook) || page.title.startsWith('Справочник редакции:'),
      readingTimeMinutes: page.readingTimeMinutes || 1,
      excerpt: page.excerpt || plain.slice(0, 180),
      searchBody: plain,
      categoryTitle: catInfo?.categoryTitle || (page.isGuidebook ? 'Путеводитель новичка' : page.title.startsWith('Справочник редакции:') ? 'Справочник редакции' : ''),
      categoryPage: catInfo?.categoryPage || '',
      groupId: catInfo?.groupId || (page.isGuidebook ? 'guidebook' : page.title.startsWith('Справочник редакции:') ? 'handbook' : ''),
      tag: catInfo?.tag || '',
      hasImages: (page.images?.length || 0) > 0,
      imageCount: page.images?.length || 0,
    });
  }

  // Split pages into chunks of ~1.2 MB
  const CHUNK_TARGET_BYTES = 1_200_000;
  const chunks = [];
  let currentChunk = [];
  let currentBytes = 2;

  for (const page of allPagesList) {
    const serialized = JSON.stringify(page);
    if (currentChunk.length > 0 && currentBytes + serialized.length > CHUNK_TARGET_BYTES) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentBytes = 2;
    }
    currentChunk.push(page);
    currentBytes += serialized.length + 1;
  }
  if (currentChunk.length > 0) chunks.push(currentChunk);

  const chunkFiles = [];
  // Clear old chunks if any
  const existing = await fs.readdir(PUBLIC_DATA);
  for (const f of existing) {
    if (f.startsWith('codex-pages-') && f.endsWith('.json')) {
      await fs.unlink(path.join(PUBLIC_DATA, f));
    }
  }

  for (let i = 0; i < chunks.length; i++) {
    const fname = `codex-pages-${i}.json`;
    await fs.writeFile(path.join(PUBLIC_DATA, fname), JSON.stringify(chunks[i]));
    chunkFiles.push(fname);
  }

  const aliases = {};
  for (const [reqTitle, page] of Object.entries(pagesByTitle)) {
    if (reqTitle !== page.title) {
      aliases[reqTitle] = page.title;
    }
  }

  const manifest = {
    syncedAt: new Date().toISOString(),
    sourceBaseUrl: BASE_URL,
    hub,
    totalUniquePages: allPagesList.length,
    totalUniqueImages: imageSet.size,
    chunkFiles,
    aliases,
    index: indexItems,
  };

  await fs.writeFile(path.join(PUBLIC_DATA, 'codex-manifest.json'), JSON.stringify(manifest));
  await fs.writeFile(path.join(PUBLIC_DATA, 'codex-images.json'), JSON.stringify(Array.from(imageSet)));

  const manifestStat = await fs.stat(path.join(PUBLIC_DATA, 'codex-manifest.json'));
  console.log(`5. Saved codex-manifest.json (${(manifestStat.size / 1024).toFixed(1)} KB) + ${chunkFiles.length} page chunks + ${imageSet.size} unique image URLs.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
