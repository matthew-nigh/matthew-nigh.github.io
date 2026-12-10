import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createServer } from 'vite';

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
  assert.equal(
    beyondMonteCarlo.link,
    'https://easychair.org/smart-program/ITC2026/',
  );
  assert.match(beyondMonteCarlo.doi, /^10\.1109\/itc64303\.2026\.00009$/i);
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
        { id: 'one', title: 'Résumé: A New Method!' },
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
});
