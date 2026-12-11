import catalogJson from '../data/publications.json';
import overridesJson from '../data/publication-overrides.json';
import slugsJson from '../data/publication-slugs.json';

export interface CatalogPaper {
  id: string;
  title: string;
  year?: number;
  venue?: string;
  authors?: string[];
  doi?: string;
  url?: string;
  citationCount?: number;
}

interface MatchRule {
  titleIncludes?: string;
  year?: number;
  venueIncludes?: string;
}

interface OverrideEntry {
  id: string;
  match?: MatchRule;
  venue?: string;
  authors?: string[];
  omitDoi?: boolean;
  url?: string;
  order?: number;
  highlight?: boolean;
  badge?: string;
  note?: string;
  fallback?: {
    authors?: string[];
    title: string;
    venue?: string;
    year?: number | null;
    doi?: string;
    url?: string;
  };
}

interface CatalogFile {
  papers?: CatalogPaper[];
}

interface OverridesFile {
  scholarUrl?: string;
  entries?: OverrideEntry[];
}

export interface PublicationView {
  id: string;
  slug: string;
  title: string;
  venue: string;
  year: number | null;
  authors: string[];
  doi?: string;
  link: string;
  description: string;
  badges: string[];
  order: number | null;
}

const configuredSlugs = new Map(Object.entries(slugsJson));

export const publicationPath = (slug: string): string =>
  `publications/${slug}/`;

export const publicationDoiUrl = (doi?: string): string | undefined =>
  doi && `https://doi.org/${doi}`;

const slugifyTitle = (title: string): string =>
  title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64)
    .replace(/-$/, '') || 'paper';

const matches = (
  paper: { title?: string; year?: number | null; venue?: string },
  match?: MatchRule,
): boolean => {
  if (
    !match?.titleIncludes &&
    match?.year === undefined &&
    !match?.venueIncludes
  ) {
    return false;
  }
  if (
    match.titleIncludes &&
    !(paper.title || '')
      .toLowerCase()
      .includes(match.titleIncludes.toLowerCase())
  ) {
    return false;
  }
  if (typeof match.year === 'number' && paper.year !== match.year) return false;
  if (
    match.venueIncludes &&
    !(paper.venue || '')
      .toLowerCase()
      .includes(match.venueIncludes.toLowerCase())
  ) {
    return false;
  }
  return true;
};

export const buildPublicationView = (
  catalog: CatalogFile,
  overrides: OverridesFile,
): { scholarUrl: string; papers: PublicationView[] } => {
  const scholarUrl = overrides.scholarUrl || '';
  const entries = overrides.entries || [];
  const used = new Set<string>();
  const reservedSlugs = new Set(configuredSlugs.values());
  const getSlug = (title: string, entry?: OverrideEntry): string => {
    if (entry && !used.has(entry.id)) {
      const configuredSlug = configuredSlugs.get(entry.id);
      if (configuredSlug) return configuredSlug;
    }

    const baseSlug = slugifyTitle(title);
    let slug = baseSlug;
    for (let suffix = 2; reservedSlugs.has(slug); suffix++) {
      slug = `${baseSlug}-${suffix}`;
    }
    reservedSlugs.add(slug);
    return slug;
  };

  const cards: PublicationView[] = (catalog.papers || []).map((paper) => {
    const entry = entries.find((candidate) => matches(paper, candidate.match));
    const slug = getSlug(paper.title, entry);
    const doi = entry?.omitDoi ? undefined : entry?.fallback?.doi || paper.doi;
    if (entry) used.add(entry.id);
    return {
      id: paper.id,
      slug,
      title: paper.title.replace(/mmwave/gi, 'mmWave'),
      venue: entry?.venue ?? paper.venue ?? '',
      year: paper.year ?? null,
      authors: entry?.authors || paper.authors || [],
      doi,
      link:
        publicationDoiUrl(doi) ||
        entry?.url ||
        (entry?.omitDoi && /doi\.org/i.test(paper.url || '')
          ? scholarUrl
          : paper.url) ||
        scholarUrl,
      description: entry?.note || '',
      badges: entry?.badge ? [entry.badge] : [],
      order: entry?.order ?? null,
    };
  });

  entries.forEach((entry) => {
    if (used.has(entry.id) || !entry.fallback) return;
    const doi = entry.omitDoi ? undefined : entry.fallback.doi;
    cards.push({
      id: entry.id,
      slug: getSlug(entry.fallback.title, entry),
      title: entry.fallback.title,
      venue: entry.venue ?? entry.fallback.venue ?? '',
      year: entry.fallback.year ?? null,
      authors: entry.authors || entry.fallback.authors || [],
      doi,
      link:
        publicationDoiUrl(doi) || entry.url || entry.fallback.url || scholarUrl,
      description: entry.note || '',
      badges: entry.badge ? [entry.badge] : [],
      order: entry.order ?? null,
    });
  });

  cards.sort(
    (left, right) =>
      Number(right.authors[0] === 'Matthew Nigh') -
        Number(left.authors[0] === 'Matthew Nigh') ||
      (right.year ?? 0) - (left.year ?? 0) ||
      (left.order ?? Number.MAX_SAFE_INTEGER) -
        (right.order ?? Number.MAX_SAFE_INTEGER) ||
      left.title.localeCompare(right.title),
  );

  return { scholarUrl, papers: cards };
};

export const publicationView = buildPublicationView(
  catalogJson as CatalogFile,
  overridesJson as OverridesFile,
);
