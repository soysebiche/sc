import assert from 'node:assert/strict';
import test from 'node:test';
import { applyHead, breadcrumbList, buildSitemapDocuments, escapeHtml, injectRoot, matchSportsEvent, playerPerson, publicNavHtml, rivalArticleHtml, seasonCompareTableHtml, spaArchiveLink, SITEMAP_URL_LIMIT, sitemapLastmod } from './generate-public-pages.mjs';

const shell = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>Old</title>
    <meta name="description" content="old" />
    <link rel="canonical" href="https://celeste.sebiche.com/" />
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;

test('escapes HTML in titles and attributes', () => {
  assert.equal(escapeHtml('A & B <C> "D"'), 'A &amp; B &lt;C&gt; &quot;D&quot;');
});

test('applyHead sets Spanish Peru language, unique canonical and social tags', () => {
  const html = applyHead(shell, {
    title: 'Sporting Cristal vs. Alianza Lima | Sebiche Celeste',
    description: 'Historial celeste.',
    pathname: '/rivales/alianza-lima/',
    spa: '/?view=rivales&rival=Alianza Lima',
    prev: '/partidos/1956-08-05-alianza-lima',
    next: '/partidos/1956-08-18-ciclista-lima',
    schema: { '@type': 'BreadcrumbList' },
  });
  assert.match(html, /lang="es-PE"/);
  assert.match(html, /rel="canonical" href="https:\/\/celeste.sebiche.com\/rivales\/alianza-lima"/);
  assert.doesNotMatch(html, /rel="canonical" href="[^"]+\/"/);
  assert.match(html, /rel="prev" href="https:\/\/celeste.sebiche.com\/partidos\/1956-08-05-alianza-lima"/);
  assert.match(html, /rel="next" href="https:\/\/celeste.sebiche.com\/partidos\/1956-08-18-ciclista-lima"/);
  assert.match(html, /twitter:card" content="summary_large_image"/);
  assert.match(html, /og:image" content="https:\/\/celeste.sebiche.com\/og\/home.png"/);
  assert.match(html, /name="sc-spa" content="\/\?view=rivales&amp;rival=Alianza Lima"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
});

test('injectRoot fills the SPA mount and refuses a missing root', () => {
  const html = injectRoot(shell, '<h1>Archivo</h1>');
  assert.match(html, /<div id="root"><h1>Archivo<\/h1><\/div>/);
  assert.throws(() => injectRoot('<html></html>', '<h1>x</h1>'), /missing empty/);
});

test('SportsEvent fills Google required fields without inventing a stadium', () => {
  const event = matchSportsEvent({
    path: '/partidos/1956-08-05-alianza-lima',
    match: {
      home: 'Alianza Lima',
      away: 'Sporting Cristal',
      date: '1956-08-05',
      tournament: 'Liga',
      country: 'Perú',
      isHome: false,
      opponent: 'Alianza Lima',
      scoreLabel: '2-1',
    },
  }, 'Derrota 2-1 de Sporting Cristal ante Alianza Lima.');
  assert.equal(event['@type'], 'SportsEvent');
  assert.equal(event.startDate, '1956-08-05');
  assert.equal(event.eventStatus, 'https://schema.org/EventScheduled');
  assert.equal(event.location['@type'], 'Place');
  assert.equal(event.location.address['@type'], 'PostalAddress');
  assert.equal(event.location.address.addressCountry, 'PE');
  assert.match(event.location.name, /Lima|Perú/);
  assert.equal(event.organizer['@type'], 'SportsOrganization');
  assert.equal(event.superEvent['@type'], 'SportsOrganization');
  assert.equal(event.homeTeam.name, 'Alianza Lima');
  assert.equal(event.awayTeam.name, 'Sporting Cristal');
  assert.equal(event.competitor.length, 2);
  assert.match(event.name, /2-1/);
  assert.match(event.description, /2-1/);
  assert.equal(event.score, undefined);
});

test('SportsEvent is omitted when required Event fields cannot be filled', () => {
  assert.equal(matchSportsEvent({
    path: '/partidos/tbd',
    match: {
      home: 'Sporting Cristal',
      away: 'Alianza Lima',
      date: 'TBD',
      tournament: 'Liga',
      country: 'Perú',
    },
  }), null);
  assert.equal(matchSportsEvent({
    path: '/partidos/1956-08-05-alianza-lima',
    match: {
      home: 'Sporting Cristal',
      away: 'Alianza Lima',
      date: '1956-08-05',
      tournament: 'Liga',
    },
  }), null);
});

test('splits a sitemap index above 50k URLs', () => {
  const entries = Array.from({ length: SITEMAP_URL_LIMIT + 2 }, (_, index) => ({ path: `/p/${index}` }));
  const files = buildSitemapDocuments(entries, '2026-10-23');
  assert.equal(files[0].filename, 'sitemap.xml');
  assert.match(files[0].xml, /<sitemapindex /);
  assert.equal(files.length, 3);
  assert.match(files[1].xml, /<urlset /);
  assert.equal((files[1].xml.match(/<url>/g) || []).length, SITEMAP_URL_LIMIT);
  assert.equal((files[2].xml.match(/<url>/g) || []).length, 2);
});

test('keeps per-URL lastmod and splits a sitemap index by group', () => {
  assert.equal(sitemapLastmod('1956-08-05', '2026-11-07'), '1956-08-05');
  assert.equal(sitemapLastmod('nope', '2026-11-07'), '2026-11-07');
  const files = buildSitemapDocuments([
    { path: '/', group: 'pages', lastmod: '2026-11-07' },
    { path: '/partidos/1956-08-05-alianza-lima', group: 'matches', lastmod: '1956-08-05' },
    { path: '/partidos/2026-11-07-adt', group: 'matches', lastmod: '2026-11-07' },
  ], '2026-11-07', { splitByGroup: true });
  assert.equal(files[0].filename, 'sitemap.xml');
  assert.match(files[0].xml, /<sitemapindex /);
  assert.equal(files[1].filename, 'sitemap-pages.xml');
  assert.equal(files[2].filename, 'sitemap-matches.xml');
  assert.match(files[2].xml, /<lastmod>1956-08-05<\/lastmod>/);
  assert.match(files[2].xml, /<lastmod>2026-11-07<\/lastmod>/);
  assert.match(files[0].xml, /sitemap-matches\.xml/);
});

test('breadcrumb JSON-LD keeps absolute items', () => {
  const crumbs = breadcrumbList([
    { name: 'Inicio', path: '/' },
    { name: 'Partidos', path: '/partidos' },
  ]);
  assert.equal(crumbs.itemListElement[0].item, 'https://celeste.sebiche.com/');
  assert.equal(crumbs.itemListElement[1].item, 'https://celeste.sebiche.com/partidos');
});

test('rival article lists balance, venue split, ties and scorers', () => {
  const match = {
    date: '2026-09-27',
    home: 'A.D.T.',
    away: 'Sporting Cristal',
    scoreLabel: '0-1',
    tournament: 'Copa de la Liga',
    scGoals: 1,
    opponentGoals: 0,
    resultCode: 'V',
    isHome: false,
    opponent: 'A.D.T.',
    year: 2026,
  };
  const html = rivalArticleHtml(
    { name: 'A.D.T.', matches: [{ match, path: '/partidos/2026-09-27-a-d-t' }] },
    {
      names: ['A.D.T.'],
      total: { played: 1, V: 1, E: 0, P: 0, goalsFor: 1, goalsAgainst: 0 },
      home: { played: 0, V: 0, E: 0, P: 0, goalsFor: 0, goalsAgainst: 0, winRate: 0 },
      away: { played: 1, V: 1, E: 0, P: 0, goalsFor: 1, goalsAgainst: 0, winRate: 100 },
      neutral: { played: 0 },
      firstMatch: match,
      lastMatch: match,
      streaks: {
        winning: { record: { length: 1, start: '2026-09-27', end: '2026-09-27' } },
        unbeaten: { record: { length: 1, start: '2026-09-27', end: '2026-09-27' } },
        winless: { record: null },
      },
      biggestWins: [match],
      biggestLosses: [],
      byCompetition: [{ family: 'Copa de la Liga', variants: ['Copa de la Liga'], played: 1, V: 1, E: 0, P: 0, goalsFor: 1, goalsAgainst: 0, winRate: 100 }],
      ties: [{ label: 'Semifinal', ida: match, vuelta: match, scoreLabel: '6-0', advanced: 'Sporting Cristal' }],
      topScorers: [{ name: 'Martín Cauteruccio', goals: 3 }],
    },
    {
      matchPathByKey: new Map([['2026-09-27|A.D.T.|Sporting Cristal|Copa de la Liga', '/partidos/2026-09-27-a-d-t']]),
      playerPathByName: new Map(),
    },
  );
  assert.match(html, /Local y visita/);
  assert.match(html, /Por competición/);
  assert.match(html, /Goleadores celestes/);
  assert.match(html, /Martín Cauteruccio/);
  assert.match(html, /Global 6-0/);
  assert.match(html, /href="\/partidos\/2026-09-27-a-d-t"/);
});

test('Person JSON-LD keeps birthday optional and does not invent fields', () => {
  const withBirth = playerPerson(
    { name: 'Jorge Soto', path: '/jugadores/jorge-soto' },
    { total: 160 },
    { birthDate: '1971-10-27' },
  );
  assert.equal(withBirth['@type'], 'Person');
  assert.equal(withBirth.birthDate, '1971-10-27');
  assert.equal(withBirth.memberOf['@type'], 'SportsTeam');
  assert.equal(withBirth.memberOf.name, 'Sporting Cristal');
  assert.equal(withBirth.affiliation.name, 'Sporting Cristal');
  assert.match(withBirth.description, /160 goles/);
  assert.doesNotMatch(withBirth.description, /\(\d{4}/);
  const without = playerPerson({ name: 'X', path: '/jugadores/x' }, { total: 1 }, null);
  assert.equal(without.birthDate, undefined);
  assert.equal(without.memberOf.name, 'Sporting Cristal');
});

test('public nav and SPA archive links stay on canonical paths', () => {
  assert.match(publicNavHtml(), /href="\/rivales"/);
  assert.match(publicNavHtml(), /href="\/temporadas"/);
  assert.match(publicNavHtml(), /href="\/jugadores"/);
  assert.match(publicNavHtml(), /href="\/partidos\/azar#auto=1"/);
  assert.match(spaArchiveLink('/?view=rivales&rival=Alianza+Lima'), /rel="nofollow"/);
  assert.equal(spaArchiveLink(''), '');
});

test('season compare table marks the better value without inventing stats', () => {
  const html = seasonCompareTableHtml({
    left: { label: '2023' },
    right: { label: '2024' },
    rows: [
      { id: 'points', label: 'Puntos (3 por victoria)', left: 80, right: 70, winner: 'left' },
      { id: 'P', label: 'Derrotas', left: 4, right: 8, winner: 'left' },
    ],
  });
  assert.match(html, /<th scope="col">2023<\/th>/);
  assert.match(html, /class="compare-better">80</);
  assert.match(html, /class="compare-better">4</);
  assert.doesNotMatch(html, /class="compare-better">70</);
});
