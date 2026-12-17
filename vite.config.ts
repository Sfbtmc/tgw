import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'media/world-map.jpg'],
      manifest: {
        name: 'The Great Way — Оффлайн Кодекс D&D',
        short_name: 'Great Way',
        description:
          'Оффлайн-справочник правил, рас, классов, магии, лора и карта мира D&D редакции The Great Way.',
        theme_color: '#8C2F18',
        background_color: '#FAF6EE',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        scope: './',
        lang: 'ru',
        icons: [
          {
            src: './icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff,woff2,json}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/static\.wikia\.nocookie\.net\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tgw-wiki-images',
              expiration: {
                maxEntries: 1200,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/the-great-way\.ai\.studio\/api\/wiki\/image.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tgw-proxy-images',
              expiration: {
                maxEntries: 1200,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1200,
  },
});
