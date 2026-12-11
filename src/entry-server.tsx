import { StrictMode } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import type { HelmetServerState } from 'react-helmet-async';
import GitProfile from './components/gitprofile';
import NotFoundPage from './components/not-found-page';
import PublicationPage, {
  type PublicationPageConfig,
} from './components/publication-page';
import { publicationPath, publicationView } from './utils/publications';

export const renderSite = (
  config: Config & PublicationPageConfig,
  stylesheets: string[],
  themeScript: string,
) => {
  const helmetContext: { helmet?: HelmetServerState } = {};
  const appHtml = renderToString(
    <StrictMode>
      <GitProfile config={config} helmetContext={helmetContext} />
    </StrictMode>,
  );
  const { helmet } = helmetContext;
  const headHtml = helmet
    ? `${helmet.meta.toString()}${helmet.script.toString()}`
    : '';

  const pages = publicationView.papers.map((paper) => {
    const path = publicationPath(paper.slug);
    const canonical = new URL(path, config.seo.siteUrl).href;
    const html = renderToStaticMarkup(
      <PublicationPage
        config={config}
        paper={paper}
        canonical={canonical}
        scholarUrl={publicationView.scholarUrl}
        stylesheets={stylesheets}
        themeScript={themeScript}
      />,
    );

    return { path, canonical, html: `<!doctype html>${html}` };
  });

  const notFoundHtml = renderToStaticMarkup(
    <NotFoundPage
      authorName={config.structuredData.name}
      themeConfig={config.themeConfig}
      stylesheets={stylesheets}
      themeScript={themeScript}
    />,
  );

  const urls = [config.seo.siteUrl, ...pages.map(({ canonical }) => canonical)];
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (url) =>
        `  <url><loc>${new URL(url).href.replace(/&/g, '&amp;')}</loc></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  return {
    appHtml,
    headHtml,
    pages,
    notFoundHtml: `<!doctype html>${notFoundHtml}`,
    sitemap,
  };
};
