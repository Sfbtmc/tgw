import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getArticle,
  getHubData,
  getRandomArticleTitle,
  searchArticles,
} from './src/server/wikiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_HOST_RE = /^https:\/\/(static|vignette)\.wikia\.nocookie\.net\//i;

async function createServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/wiki/hub', async (_req, res) => {
    try {
      const hub = await getHubData();
      res.json(hub);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load wiki hub';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/wiki/page', async (req, res) => {
    const title = typeof req.query.title === 'string' ? req.query.title : '';
    if (!title.trim() || title.length > 250) {
      res.status(400).json({ error: 'Некорректное название статьи' });
      return;
    }

    try {
      const article = await getArticle(title);
      res.json(article);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load article';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/wiki/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    if (!q.trim()) {
      res.json({ results: [] });
      return;
    }
    if (q.length > 160) {
      res.status(400).json({ error: 'Слишком длинный поисковый запрос' });
      return;
    }

    try {
      const results = await searchArticles(q);
      res.json({ results });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Search failed';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/wiki/random', async (_req, res) => {
    try {
      const title = await getRandomArticleTitle();
      res.json({ title });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Random page failed';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/wiki/image', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!ALLOWED_IMAGE_HOST_RE.test(rawUrl)) {
      res.status(400).json({ error: 'Invalid image origin' });
      return;
    }

    try {
      const wantsOriginal = rawUrl.includes('format=original');
      const upstream = await fetch(rawUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Referer: 'https://tgw.fandom.com/',
          Accept: wantsOriginal
            ? 'image/jpeg,image/png,*/*;q=0.8'
            : 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(15000),
      });

      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      const arrayBuf = await upstream.arrayBuffer();
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(Buffer.from(arrayBuf));
    } catch {
      res.status(502).end();
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (!transformed) {
          next();
          return;
        }
        const codeWithoutWs = transformed.code.replace(
          /new WebSocket\([^)]*\)/g,
          '({ readyState: 1, OPEN: 1, addEventListener() {}, send() {}, close() {} })',
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(codeWithoutWs);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`The Great Way Codex listening on http://localhost:${port}`);
  });
}

createServer();
