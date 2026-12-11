import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import CONFIG from './gitprofile.config';
import { createHtmlPlugin } from 'vite-plugin-html';
import prerender from './scripts/prerender';
import { createThemeScript, getThemeConfig } from './src/utils/theme';

// PR previews and manual snapshots set SITE_PREVIEW=1 and SITE_PREVIEW_BASE.
// Preview builds add noindex, nofollow and keep canonical production URLs.
const isPreview = process.env.SITE_PREVIEW === '1';
process.env.VITE_SITE_PREVIEW = isPreview ? '1' : '';
const themeConfig = getThemeConfig(CONFIG.themeConfig);
const themeScript = createThemeScript(themeConfig);

// https://vitejs.dev/config/
export default defineConfig({
  base: isPreview ? process.env.SITE_PREVIEW_BASE || '/' : CONFIG.base || '/',
  plugins: [
    react(),
    prerender(CONFIG, themeScript),
    createHtmlPlugin({
      inject: {
        data: {
          metaTitle: CONFIG.seo.title,
          metaDescription: CONFIG.seo.description,
          metaImageURL: CONFIG.seo.imageURL,
          metaImageAlt: 'Matthew Nigh',
          siteUrl: CONFIG.seo.siteUrl,
          defaultTheme: themeConfig.defaultTheme,
          themeColor:
            themeConfig.defaultTheme === 'night' ? '#000000' : '#ffffff',
          themeScript,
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
