import abstractsJson from '../data/publication-abstracts.json';

interface PublicationAbstract {
  shortTitle?: string;
  metaDescription?: string;
  abstract?: string;
  abstractSource?: string;
  abstractSourceUrl?: string;
  summary?: string;
  openAccess?: { label: string; url: string }[];
}

const abstracts: Record<string, PublicationAbstract | undefined> =
  abstractsJson.papers;

export const getPublicationAbstract = (
  doi?: string,
): PublicationAbstract | undefined =>
  doi ? abstracts[doi.trim().toLowerCase()] : undefined;
