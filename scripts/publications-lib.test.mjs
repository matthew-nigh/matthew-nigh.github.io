import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  assertExpectedAuthor,
  assertSafeOutput,
  mergeCatalog,
  normalizeTitle,
  paperFromSemanticScholar,
  papersFromDblpRows,
} from './publications-lib.mjs';

const conference = {
  title:
    'Efficient CNN-Based Super Resolution Algorithms for Mmwave Mobile Radar Imaging.',
  year: 2022,
  venue: 'IEEE International Conference on Image Processing (ICIP)',
  authors: [
    'Christos Vasileiou',
    'Josiah W. Smith',
    'Shiva Thiagarajan',
    'Matthew Nigh',
    'Yiorgos Makris',
    'Murat Torlak',
  ],
  doi: '10.1109/ICIP46576.2022.9897190',
  dblpKey: 'conf/icip/VasileiouSTNMT22',
  sources: ['dblp'],
  preprint: false,
};

const preprint = {
  title:
    'Efficient CNN-based Super Resolution Algorithms for mmWave Mobile Radar Imaging',
  year: 2023,
  venue: 'CoRR',
  authors: ['Christos Vasileiou', 'Matthew Nigh'],
  doi: '10.48550/ARXIV.2305.02092',
  dblpKey: 'journals/corr/abs-2305-02092',
  arxivId: '2305.02092',
  sources: ['dblp'],
  preprint: true,
};

test('normalizeTitle ignores case and punctuation', () => {
  assert.equal(
    normalizeTitle('Efficient CNN-based Super Resolution.'),
    'efficient cnn based super resolution',
  );
});

test('merge keeps papers missing from the remote response', () => {
  const existing = [
    {
      id: 'manual:beyond-monte-carlo',
      title: 'Beyond Monte Carlo Methods for Wafer Test',
      year: 2026,
      venue: 'IEEE International Test Conference (ITC)',
      authors: [],
      sources: ['manual'],
    },
  ];
  const merged = mergeCatalog(existing, [conference]);
  assert.equal(merged.length, 2);
  assert.ok(merged.some((paper) => paper.id === 'manual:beyond-monte-carlo'));
});

test('a conference record replaces an earlier arXiv record for the same paper', () => {
  const merged = mergeCatalog([], [preprint, conference]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].year, 2022);
  assert.equal(
    merged[0].venue,
    'IEEE International Conference on Image Processing (ICIP)',
  );
  assert.equal(merged[0].doi, '10.1109/ICIP46576.2022.9897190');
  assert.equal(merged[0].arxivId, '2305.02092');
});

test('merge collapses an arXiv copy into the conference paper', () => {
  const merged = mergeCatalog([], [conference, preprint]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].arxivId, '2305.02092');
  assert.equal(
    merged[0].venue,
    'IEEE International Conference on Image Processing (ICIP)',
  );
  assert.equal(merged[0].authors.length, 6);
  assert.equal(merged[0].doi, '10.1109/ICIP46576.2022.9897190');
});

test('a longer source title replaces a short stub and keeps citation counts', () => {
  const existing = [
    {
      id: 'doi:10.1109/example',
      title: 'WALET',
      year: 2026,
      venue: 'IEEE VLSI Test Symposium (VTS)',
      authors: ['Matthew Nigh'],
      sources: ['manual'],
    },
  ];
  const merged = mergeCatalog(existing, [
    {
      title:
        'WALET: SHAP-Guided Classification of Wafer-Level E-Test Variability',
      year: 2026,
      venue: 'IEEE VLSI Test Symposium (VTS)',
      authors: ['Ching-Yi Chang', 'Matthew Nigh'],
      doi: '10.1109/example',
      citationCount: 4,
      sources: ['semantic-scholar'],
    },
  ]);
  assert.equal(merged.length, 1);
  assert.match(merged[0].title, /^WALET: SHAP-Guided/);
  assert.equal(merged[0].citationCount, 4);
  assert.equal(merged[0].id, 'doi:10.1109/example');
});

test('an empty incoming author list does not wipe DBLP authors', () => {
  const merged = mergeCatalog(
    [conference],
    [
      {
        title: conference.title,
        doi: conference.doi,
        citationCount: 30,
        authors: [],
        sources: ['semantic-scholar'],
      },
    ],
  );
  assert.equal(merged[0].authors[3], 'Matthew Nigh');
  assert.equal(merged[0].citationCount, 30);
});

test('DBLP rows become ordered author lists and expanded venues', () => {
  const papers = papersFromDblpRows([
    {
      pub: { value: 'https://dblp.org/rec/conf/itc/NighCM24' },
      title: {
        value:
          'Generation and Quality Evaluation of Synthetic Process Control Monitoring Data.',
      },
      year: { value: '2024' },
      doi: { value: 'https://doi.org/10.1109/ITC51657.2024.00042' },
      venue: { value: 'ITC' },
      authorName: { value: 'John M. Carulli' },
      ordinal: { value: '2' },
    },
    {
      pub: { value: 'https://dblp.org/rec/conf/itc/NighCM24' },
      title: {
        value:
          'Generation and Quality Evaluation of Synthetic Process Control Monitoring Data.',
      },
      year: { value: '2024' },
      doi: { value: 'https://doi.org/10.1109/ITC51657.2024.00042' },
      venue: { value: 'ITC' },
      authorName: { value: 'Matthew Nigh' },
      ordinal: { value: '1' },
    },
  ]);
  assert.equal(papers.length, 1);
  assert.deepEqual(papers[0].authors, ['Matthew Nigh', 'John M. Carulli']);
  assert.equal(papers[0].venue, 'IEEE International Test Conference (ITC)');
  assert.equal(papers[0].preprint, false);
});

test('Semantic Scholar records keep citation counts and DOIs', () => {
  const paper = paperFromSemanticScholar({
    paperId: 'abc',
    title: 'STAMP: Semiconductor Tool-chain Attestation',
    year: 2026,
    venue: 'Proceedings of the 63rd ACM/IEEE Design Automation Conference',
    citationCount: 0,
    externalIds: { DOI: '10.1145/3770743.3804428' },
    authors: [{ name: 'Matthew Nigh' }],
    url: 'https://www.semanticscholar.org/paper/abc',
  });
  assert.equal(paper.citationCount, 0);
  assert.equal(paper.doi, '10.1145/3770743.3804428');
  assert.equal(paper.url, 'https://doi.org/10.1145/3770743.3804428');
});

test('author verification rejects a different Matthew Nigh', () => {
  assert.throws(() =>
    assertExpectedAuthor(
      [{ title: 'Unrelated biology paper about cells' }],
      ['Unveiling the Mask', 'Generation and Quality Evaluation'],
      2,
      'DBLP',
    ),
  );
});

test('author verification accepts known titles', () => {
  const matched = assertExpectedAuthor(
    [
      {
        title:
          'Generation and Quality Evaluation of Synthetic Process Control Monitoring Data',
      },
      { title: 'Unveiling the Mask: Trusted Semiconductor Manufacturing' },
    ],
    ['Generation and Quality Evaluation', 'Unveiling the Mask'],
    2,
    'Semantic Scholar',
  );
  assert.equal(matched.length, 2);
});

test('ITC 2026 override keeps the full title and still matches an indexed paper', () => {
  const overrides = JSON.parse(
    fs.readFileSync(
      new URL('../src/data/publication-overrides.json', import.meta.url),
      'utf8',
    ),
  );
  const entry = overrides.entries.find(
    (item) => item.id === 'beyond-monte-carlo-itc-2026',
  );
  const indexed = {
    title:
      'Beyond Monte Carlo: Improved Wafer Acceptance Test (WAT) Limit Setting via Correlation-Aware Synthetic Data Generation',
    year: 2026,
    venue: 'IEEE International Test Conference (ITC)',
  };
  const match = entry.match;
  const titleMatches = indexed.title
    .toLowerCase()
    .includes(match.titleIncludes.toLowerCase());
  assert.equal(entry.fallback.title, indexed.title);
  assert.equal(entry.fallback.doi, '10.1109/ITC64303.2026.00009');
  assert.equal(
    entry.fallback.url,
    'https://doi.org/10.1109/ITC64303.2026.00009',
  );
  assert.equal(entry.omitDoi, undefined);
  assert.equal(entry.url, undefined);
  assert.equal(match.year, 2026);
  assert.equal(titleMatches && indexed.year === match.year, true);
  assert.equal(/todo/i.test(JSON.stringify(entry)), false);
});

test('the updater may only write publications.json', () => {
  assert.doesNotThrow(() =>
    assertSafeOutput('/tmp/src/data/publications.json'),
  );
  assert.throws(() =>
    assertSafeOutput('/tmp/src/data/publication-overrides.json'),
  );
});

// Exercise the actual TypeScript view builder after an abbreviated catalog refresh.
async function loadPublicationView() {
  const { transpileModule, ModuleKind } = (await import('typescript')).default;
  const source = fs.readFileSync(
    new URL('../src/utils/publications.ts', import.meta.url),
    'utf8',
  );
  const { outputText } = transpileModule(source, {
    compilerOptions: { module: ModuleKind.CommonJS, esModuleInterop: true },
  });
  const exports = {};
  const requireJson = (name) =>
    JSON.parse(
      fs.readFileSync(
        new URL(`../src/data/${name.split('/').pop()}`, import.meta.url),
        'utf8',
      ),
    );
  new Function('require', 'exports', outputText)(requireJson, exports);
  return exports;
}

test('display overrides survive catalog merges and omit citation metadata', async () => {
  const { buildPublicationView, publicationView } = await loadPublicationView();
  const overrides = JSON.parse(
    fs.readFileSync(
      new URL('../src/data/publication-overrides.json', import.meta.url),
      'utf8',
    ),
  );
  const beyond = overrides.entries.find(
    (e) => e.id === 'beyond-monte-carlo-itc-2026',
  );
  const stamp = overrides.entries.find((e) => e.id === 'stamp-dac-2026');
  const refreshed = mergeCatalog(
    [],
    [
      {
        title: beyond.fallback.title,
        year: 2026,
        venue: 'International Test Conference',
        authors: ['M. Nigh'],
        doi: '10.example/unverified',
        citationCount: 99,
      },
      {
        title: 'STAMP: Semiconductor Tool-chain Attestation',
        year: 2026,
        authors: ['S. Tellakula', 'J. Carulli'],
        citationCount: 100,
      },
      {
        title: 'New First-Author Paper',
        year: 2027,
        authors: ['Matthew Nigh'],
      },
      {
        title: 'New Coauthored Paper',
        year: 2027,
        authors: ['A. Author', 'Matthew Nigh'],
      },
    ],
  );
  const view = buildPublicationView({ papers: refreshed }, overrides);
  assert.deepEqual(
    view.papers.map(({ slug }) => slug),
    [
      'new-first-author-paper',
      'beyond-monte-carlo-wat-limit-setting',
      'new-coauthored-paper',
      'stamp-tool-chain-attestation',
    ],
  );
  const [, itcPaper, , stampPaper] = view.papers;
  assert.deepEqual(stampPaper.authors, stamp.authors);
  assert.deepEqual(itcPaper.authors, beyond.authors);
  assert.equal(itcPaper.venue, 'IEEE International Test Conference (ITC)');
  assert.equal(itcPaper.doi, beyond.fallback.doi);
  assert.equal(itcPaper.link, beyond.fallback.url);
  const fallback = buildPublicationView({ papers: [] }, overrides).papers[0];
  assert.deepEqual(fallback.authors, beyond.authors);
  assert.equal(fallback.venue, itcPaper.venue);
  assert.equal(fallback.doi, beyond.fallback.doi);
  assert.equal(fallback.link, beyond.fallback.url);
  for (const paper of [...view.papers, ...publicationView.papers]) {
    assert.equal('citationCount' in paper, false);
    assert.equal(paper.badges.includes('Most cited'), false);
    assert.notEqual(paper.title, 'Under review');
  }
});
