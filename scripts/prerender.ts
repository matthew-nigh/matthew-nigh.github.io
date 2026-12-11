import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, type Plugin, type ResolvedConfig } from 'vite';
import type CONFIG from '../gitprofile.config';

interface ServerEntry {
  renderSite(
    config: typeof CONFIG,
    stylesheets: string[],
    themeScript: string,
  ): {
    appHtml: string;
    headHtml: string;
    pages: { path: string; html: string }[];
    notFoundHtml: string;
    sitemap: string;
  };
}

export default function prerender(
  siteConfig: typeof CONFIG,
  themeScript: string,
): Plugin {
  let config: ResolvedConfig;

  return {
    name: 'prerender-site',
    apply: (config, { command }) => command === 'build' && !config.build?.ssr,
    configResolved(resolvedConfig) {
      config = resolvedConfig;
    },
    // Workbox reads the finished HTML after writeBundle, in closeBundle.
    async writeBundle({ dir }) {
      const distDir = resolve(config.root, dir || config.build.outDir);
      const indexPath = join(distDir, 'index.html');
      const index = await readFile(indexPath, 'utf8');
      const root = '<div id="root"></div>';
      if (!index.includes(root))
        throw new Error('Missing homepage root element');
      const stylesheets = Array.from(
        index.matchAll(/<link rel="stylesheet"[^>]* href="([^"]+)"/g),
        ([, href]) => href,
      );
      if (stylesheets.length === 0)
        throw new Error('Missing compiled homepage stylesheet');

      const ssrDir = join(config.root, '.ssr-out');
      await mkdir(ssrDir, { recursive: true });
      const outDir = await mkdtemp(join(ssrDir, 'build-'));

      try {
        await build({
          configFile: false,
          root: config.root,
          base: config.base,
          mode: config.mode,
          logLevel: 'warn',
          ssr: { noExternal: ['react-helmet-async', 'react-hotjar'] },
          build: {
            ssr: 'src/entry-server.tsx',
            outDir,
            copyPublicDir: false,
            rollupOptions: { output: { entryFileNames: 'entry-server.mjs' } },
          },
        });

        const server: ServerEntry = await import(
          pathToFileURL(join(outDir, 'entry-server.mjs')).href
        );
        const { appHtml, headHtml, pages, notFoundHtml, sitemap } =
          server.renderSite(siteConfig, stylesheets, themeScript);
        await writeFile(
          indexPath,
          index
            .replace(root, () => `<div id="root">${appHtml}</div>`)
            .replace('</head>', () => `${headHtml}</head>`),
        );

        await Promise.all(
          pages.map(async ({ path, html }) => {
            const pageDir = join(distDir, path);
            await mkdir(pageDir, { recursive: true });
            await writeFile(join(pageDir, 'index.html'), html);
          }),
        );
        await Promise.all([
          writeFile(join(distDir, '404.html'), notFoundHtml),
          writeFile(join(distDir, 'sitemap.xml'), sitemap),
        ]);
      } finally {
        await rm(outDir, { recursive: true, force: true });
      }
    },
  };
}
