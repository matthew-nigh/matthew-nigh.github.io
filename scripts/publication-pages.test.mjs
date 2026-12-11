import { strict as assert } from 'node:assert';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { build, createServer } from 'vite';

const itcDoi = '10.1109/ITC64303.2026.00009';
const itcDoiUrl = `https://doi.org/${itcDoi}`;

test('publication paths and abstract lookup use the same catalog data as the homepage', async (t) => {
  const vite = await createServer({
    configFile: false,
    server: { hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => vite.close());

  const [publicationModule, abstractModule] = await Promise.all([
    vite.ssrLoadModule('/src/utils/publications.ts'),
    vite.ssrLoadModule('/src/utils/publication-abstracts.ts'),
  ]);
  const { publicationView, publicationPath, buildPublicationView } =
    publicationModule;
  const { getPublicationAbstract } = abstractModule;

  const beyondMonteCarlo = publicationView.papers.find((paper) =>
    paper.title.startsWith('Beyond Monte Carlo:'),
  );
  assert.equal(
    publicationPath(beyondMonteCarlo.slug),
    'publications/beyond-monte-carlo-wat-limit-setting/',
  );
  assert.equal(beyondMonteCarlo.link, itcDoiUrl);
  assert.equal(beyondMonteCarlo.doi, itcDoi);
  const abstract = getPublicationAbstract(beyondMonteCarlo.doi);
  assert.match(abstract.abstract, /^We contrast two approaches/);
  assert.equal(
    abstract,
    getPublicationAbstract(beyondMonteCarlo.doi.toLowerCase()),
  );
  assert.equal(getPublicationAbstract('10.0000/unknown'), undefined);
  assert.equal(getPublicationAbstract(), undefined);

  const view = buildPublicationView(
    {
      papers: [
        {
          id: 'one',
          title: 'Résumé: A New Method!',
          url: 'https://example.org/paper',
        },
        { id: 'two', title: 'Resume – A New Method' },
        { id: 'three', title: 'Unveiling the Mask' },
      ],
    },
    {},
  );
  const slugs = Object.fromEntries(
    view.papers.map(({ id, slug }) => [id, slug]),
  );
  assert.deepEqual(slugs, {
    one: 'resume-a-new-method',
    two: 'resume-a-new-method-2',
    three: 'unveiling-the-mask-2',
  });
  assert.equal(
    view.papers.find(({ id }) => id === 'one').link,
    'https://example.org/paper',
  );
});

test('prerendered cards and publication pages have crawlable links and a shared theme script', async (t) => {
  const outDir = await mkdtemp(join(tmpdir(), 'publication-pages-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  await build({ build: { outDir }, logLevel: 'error' });

  const home = await readFile(join(outDir, 'index.html'), 'utf8');
  const publications = home.slice(home.indexOf('id="publications"'));
  assert.match(
    publications,
    /<h3[^>]*><a [^>]*href="\/publications\/beyond-monte-carlo-wat-limit-setting\/"[^>]*>Beyond Monte Carlo:/,
  );
  assert.match(
    publications,
    /<a [^>]*href="\/publications\/beyond-monte-carlo-wat-limit-setting\/"[^>]*>Details<\/a><a [^>]*href="https:\/\/doi\.org\/10\.1109\/ITC64303\.2026\.00009"[^>]*>Full Publication<\/a>/,
  );

  let openAnchor = false;
  for (const [tag] of publications.matchAll(/<\/?a(?=[\s>])[^>]*>/g)) {
    const opening = !tag.startsWith('</');
    assert.notEqual(openAnchor, opening, `Unexpected anchor tag: ${tag}`);
    openAnchor = opening;
  }
  assert.equal(openAnchor, false);

  const themeScript = /<script id="site-theme">([\s\S]+?)<\/script>/;
  const homeTheme = home.split('</head>')[0].match(themeScript)?.[1].trim();
  assert.ok(homeTheme?.includes('gitprofile-theme'));

  const papers = await readdir(join(outDir, 'publications'));
  assert.equal(
    [...publications.matchAll(/>Full Publication<\/a>/g)].length,
    papers.length,
  );
  for (const slug of papers) {
    const html = await readFile(
      join(outDir, 'publications', slug, 'index.html'),
      'utf8',
    );
    assert.equal(
      html.split('</head>')[0].match(themeScript)?.[1].trim(),
      homeTheme,
      slug,
    );
    assert.match(html, /<button[^>]*data-theme-toggle/, slug);
    assert.match(
      html,
      /<nav[^>]*>[\s\S]*?<a [^>]*href="[^"]+"[^>]*>Full Publication<\/a>[\s\S]*?<\/nav>/,
      slug,
    );
    if (slug === 'beyond-monte-carlo-wat-limit-setting') {
      assert.ok(html.includes(`href="${itcDoiUrl}">Full Publication</a>`));
      assert.ok(html.includes(`href="${itcDoiUrl}">${itcDoi}</a>`));
    }
  }
});
