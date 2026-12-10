import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import CONFIG from './gitprofile.config';
import { createHtmlPlugin } from 'vite-plugin-html';
import prerender from './scripts/prerender';

// Preview builds are made only by a manual build that sets SITE_PREVIEW=1 (and
// SITE_PREVIEW_BASE, the sub-path they are served from). They add
// <meta name="robots" content="noindex, nofollow"> to every page. No workflow
// sets this flag, so the production build never has noindex.
const isPreview = process.env.SITE_PREVIEW === '1';
process.env.VITE_SITE_PREVIEW = isPreview ? '1' : '';

// https://vitejs.dev/config/
export default defineConfig({
  base: isPreview ? process.env.SITE_PREVIEW_BASE || '/' : CONFIG.base || '/',
  plugins: [
    react(),
    prerender(CONFIG),
    createHtmlPlugin({
      inject: {
        data: {
          metaTitle: CONFIG.seo.title,
          metaDescription: CONFIG.seo.description,
          metaImageURL: CONFIG.seo.imageURL,
          metaImageAlt: 'Matthew Nigh',
          siteUrl: CONFIG.seo.siteUrl,
          defaultTheme: CONFIG.themeConfig.defaultTheme,
          jsonLd: JSON.stringify(CONFIG.structuredData),
          robotsMeta: isPreview
            ? '<meta name="robots" content="noindex, nofollow" />'
            : '',
        },
      },
    }),
    ...(CONFIG.enablePWA
      ? [
          VitePWA({
            registerType: 'autoUpdate',
            workbox: {
              navigateFallback: undefined,
            },
            includeAssets: ['logo.png'],
            manifest: {
              name: 'Portfolio',
              short_name: 'Portfolio',
              description: 'Personal Portfolio',
              icons: [
                {
                  src: 'logo.png',
                  sizes: '64x64 32x32 24x24 16x16 192x192 512x512',
                  type: 'image/png',
                },
              ],
            },
          }),
        ]
      : []),
  ],
  define: {
    CONFIG: CONFIG,
  },
});
