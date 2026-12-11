import { Fragment } from 'react';
import { getPublicationAbstract } from '../utils/publication-abstracts';
import { directoryIndex, isPreviewBuild } from '../utils/preview';
import { publicationDoiUrl, type PublicationView } from '../utils/publications';
import { getThemeConfig } from '../utils/theme';
import ThemeChanger from './theme-changer';

export interface PublicationPageConfig {
  seo: { siteUrl: string; imageURL: string };
  structuredData: { name: string };
  themeConfig?: ThemeConfig;
}

const maxTitleLength = 60;
const maxDescriptionLength = 160;
const publicationLinkClass = 'link inline-flex min-h-[30px] items-center px-2';

const PublicationPage = ({
  config,
  paper,
  canonical,
  scholarUrl,
  stylesheets,
  themeScript,
}: {
  config: PublicationPageConfig;
  paper: PublicationView;
  canonical: string;
  scholarUrl: string;
  stylesheets: string[];
  themeScript: string;
}) => {
  const details = getPublicationAbstract(paper.doi);
  const abstract = details?.abstract?.trim() ? details.abstract : undefined;
  const summary = abstract ? details?.summary : undefined;
  const openAccess = details?.openAccess || [];
  const venueAndYear = [paper.venue, paper.year].filter(Boolean).join(' ');
  const doiUrl = publicationDoiUrl(paper.doi);
  const authorName = config.structuredData.name;
  const titleSuffix = ` | ${authorName}`;
  const fallbackTitle =
    paper.title.length + titleSuffix.length <= maxTitleLength
      ? paper.title
      : 'Research Publication';
  const title = `${details?.shortTitle ?? fallbackTitle}${titleSuffix}`;
  const publicationDescription = [paper.title, venueAndYear]
    .filter(Boolean)
    .join(' — ');
  const metaDescription =
    details?.metaDescription ??
    (publicationDescription.length <= maxDescriptionLength
      ? publicationDescription
      : `Research publication listed on ${authorName}’s site.`);
  if (
    title.length > maxTitleLength ||
    metaDescription.length > maxDescriptionLength
  ) {
    throw new Error(`Publication metadata exceeds length limits: ${paper.id}`);
  }

  const article = {
    '@context': 'https://schema.org',
    '@type': 'ScholarlyArticle',
    name: paper.title,
    author: paper.authors.map((name) => ({
      '@type': 'Person',
      name,
      url: name === authorName ? config.seo.siteUrl : undefined,
    })),
    datePublished: paper.year?.toString(),
    isPartOf: paper.venue
      ? { '@type': 'CreativeWork', name: paper.venue }
      : undefined,
    identifier: paper.doi
      ? { '@type': 'PropertyValue', propertyID: 'DOI', value: paper.doi }
      : undefined,
    sameAs: doiUrl,
    url: doiUrl || canonical,
    abstract,
    description: summary || publicationDescription,
    inLanguage: 'en',
    isAccessibleForFree: openAccess.length > 0,
  };
  const homePath = import.meta.env.BASE_URL;
  const { defaultTheme, disableSwitch } = getThemeConfig(config.themeConfig);

  return (
    <html lang="en" data-theme={defaultTheme}>
      <head>
        <meta charSet="UTF-8" />
        <meta
          name="theme-color"
          content={defaultTheme === 'night' ? '#000000' : '#ffffff'}
        />
        <script
          id="site-theme"
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {isPreviewBuild && <meta name="robots" content="noindex, nofollow" />}
        <title>{title}</title>
        <meta name="description" content={metaDescription} />
        <link rel="canonical" href={canonical} />
        <link rel="icon" href={`${homePath}favicon.ico`} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={canonical} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:image" content={config.seo.imageURL} />
        <meta property="og:image:alt" content={authorName} />
        {stylesheets.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(article).replace(/</g, '\\u003c'),
          }}
        />
      </head>
      <body className="min-h-screen bg-base-200 text-base-content">
        <main className="max-w-3xl mx-auto p-4 sm:p-8">
          <nav className="mb-4 flex items-center justify-between gap-2 text-sm">
            <div className="flex flex-wrap gap-2">
              <a
                className={publicationLinkClass}
                href={`${homePath}${directoryIndex}#publications`}
              >
                Back to homepage
              </a>
              {scholarUrl && (
                <a className={publicationLinkClass} href={scholarUrl}>
                  Google Scholar profile
                </a>
              )}
              {paper.link && (
                <a className={publicationLinkClass} href={paper.link}>
                  Full Publication
                </a>
              )}
            </div>
            {!disableSwitch && <ThemeChanger />}
          </nav>
          <article className="rounded-box bg-base-100 p-6 sm:p-8 shadow-lg space-y-6">
            <header className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-bold">{paper.title}</h1>
              {paper.authors.length > 0 && (
                <p>
                  {paper.authors.map((author, index) => (
                    <Fragment key={`${author}-${index}`}>
                      {index > 0 && ', '}
                      {author === authorName ? (
                        <strong>{author}</strong>
                      ) : (
                        author
                      )}
                    </Fragment>
                  ))}
                </p>
              )}
              {venueAndYear && <p>{venueAndYear}</p>}
              {doiUrl ? (
                <p>
                  DOI:{' '}
                  <a
                    className={`${publicationLinkClass} max-w-full break-all align-middle`}
                    href={doiUrl}
                  >
                    {paper.doi}
                  </a>
                </p>
              ) : (
                paper.link && (
                  <a className={publicationLinkClass} href={paper.link}>
                    Publication link
                  </a>
                )
              )}
            </header>
            {abstract && (
              <section aria-labelledby="abstract">
                <h2 className="mb-2 text-xl font-semibold" id="abstract">
                  Abstract
                </h2>
                <p className="leading-relaxed whitespace-pre-line">
                  {abstract}
                </p>
                {details?.abstractSource && details.abstractSourceUrl && (
                  <p className="mt-2 text-sm">
                    Abstract source:{' '}
                    <a className="link" href={details.abstractSourceUrl}>
                      {details.abstractSource}
                    </a>
                  </p>
                )}
              </section>
            )}
            {summary && (
              <section aria-labelledby="summary">
                <h2 className="mb-2 text-xl font-semibold" id="summary">
                  Summary in plain language
                </h2>
                <p className="leading-relaxed whitespace-pre-line">{summary}</p>
              </section>
            )}
            {openAccess.length > 0 && (
              <section aria-labelledby="open-copies">
                <h2 className="mb-2 text-xl font-semibold" id="open-copies">
                  Open copies
                </h2>
                <ul className="ml-4 list-disc space-y-1">
                  {openAccess.map(({ label, url }) => (
                    <li key={url}>
                      <a className="link" href={url}>
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </article>
        </main>
      </body>
    </html>
  );
};

export default PublicationPage;
