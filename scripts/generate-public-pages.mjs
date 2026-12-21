import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import aliases from '../src/data/scorer-aliases.json' with { type: 'json' };
import birthdayData from '../src/data/scorer-birthdays.json' with { type: 'json' };
import { scorerProfiles } from '../src/domain/goals.js';
import { formatMatchDate, parseMatch, sortMatchesNewest, summarizeMatches } from '../src/domain/matches.js';
import { headToHead, sortRivals } from '../src/domain/rivals.js';
import { matchSportsEvent, sportsEventIssues } from '../src/domain/matchEvent.js';
import {
  h2hContext,
  matchDescription,
  matchHeading,
  matchLinkLabel,
  matchTitle,
  relatedEntries,
  sortEntriesChronologically,
  venuePhrase,
} from '../src/domain/matchSeo.js';
import { playerDescription, playerHeading, playerTitle } from '../src/domain/playerSeo.js';
import { rivalDescription, rivalHeading, rivalTitle } from '../src/domain/rivalSeo.js';
import { birthdayFor, linkedGoalsNoteHtml } from '../src/domain/players.js';
import {
  COMPARE_PATH,
  OG_IMAGE_PATH,
  PUBLIC_NAV,
  RESULT_WORD,
  SITE_URL,
  absoluteUrl,
  buildCatalogLookups,
  buildPublicCatalog,
  compareSpaSearch,
  countryPathByName,
  matchKey,
  rivalPathByName,
  seasonPathByYear,
} from '../src/domain/publicRoutes.js';
import {
  RANDOM_MATCH_PATH,
  compactRandomIndex,
  decadesForRandom,
  randomMatchShareIntent,
} from '../src/domain/randomMatch.js';
import { archiveCompareContext, compareSeasons } from '../src/domain/seasons.js';
import { OG_HEIGHT, OG_WIDTH } from './og-png.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = path.join(ROOT, 'dist');
const HTML_LANG = 'es-PE';
export const SITEMAP_URL_LIMIT = 50000;

const STATIC_SITEMAP_PATHS = [
  '/privacidad.html',
  '/case-study-sebiche-impact.html',
];

export const escapeHtml = value => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

const formatCount = value => Number(value).toLocaleString('es-PE');
const longDate = date => formatMatchDate(date, { day: 'numeric', month: 'long', year: 'numeric' });

function replaceOrInsert(html, pattern, tag) {
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

function replaceJsonLd(html, schema) {
  const script = schema
    ? `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`
    : '';
  if (/<script type="application\/ld\+json">[\s\S]*?<\/script>/.test(html)) {
    return html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, script);
  }
  return script ? html.replace('</head>', `    ${script}\n  </head>`) : html;
}

export function applyHead(template, {
  title,
  description,
  pathname,
  index = true,
  schema = null,
  spa = null,
  prev = null,
  next = null,
}) {
  const url = absoluteUrl(pathname);
  const image = absoluteUrl(OG_IMAGE_PATH);
  let html = template.replace(/<html lang="[^"]*">/, `<html lang="${HTML_LANG}">`);
  html = replaceOrInsert(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = replaceOrInsert(html, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeHtml(description)}" />`);
  html = replaceOrInsert(html, /<meta name="robots" content="[^"]*"\s*\/?>/, `<meta name="robots" content="${index ? 'index,follow,max-image-preview:large' : 'noindex,nofollow'}" />`);
  html = replaceOrInsert(html, /<link rel="canonical" href="[^"]*"\s*\/?>/, index ? `<link rel="canonical" href="${escapeHtml(url)}" />` : '');
  html = replaceOrInsert(html, /<meta property="og:type" content="[^"]*"\s*\/?>/, '<meta property="og:type" content="website" />');
  html = replaceOrInsert(html, /<meta property="og:locale" content="[^"]*"\s*\/?>/, '<meta property="og:locale" content="es_PE" />');
  html = replaceOrInsert(html, /<meta property="og:site_name" content="[^"]*"\s*\/?>/, '<meta property="og:site_name" content="Sebiche Celeste" />');
  html = replaceOrInsert(html, /<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeHtml(title)}" />`);
  html = replaceOrInsert(html, /<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeHtml(description)}" />`);
  html = replaceOrInsert(html, /<meta property="og:url" content="[^"]*"\s*\/?>/, index ? `<meta property="og:url" content="${escapeHtml(url)}" />` : '');
  html = replaceOrInsert(html, /<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${escapeHtml(image)}" />`);
  html = replaceOrInsert(html, /<meta property="og:image:width" content="[^"]*"\s*\/?>/, `<meta property="og:image:width" content="${OG_WIDTH}" />`);
  html = replaceOrInsert(html, /<meta property="og:image:height" content="[^"]*"\s*\/?>/, `<meta property="og:image:height" content="${OG_HEIGHT}" />`);
  html = replaceOrInsert(html, /<meta name="twitter:card" content="[^"]*"\s*\/?>/, '<meta name="twitter:card" content="summary_large_image" />');
  html = replaceOrInsert(html, /<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
  html = replaceOrInsert(html, /<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeHtml(description)}" />`);
  html = replaceOrInsert(html, /<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${escapeHtml(image)}" />`);
  html = replaceOrInsert(html, /<meta name="sc-spa" content="[^"]*"\s*\/?>/, spa ? `<meta name="sc-spa" content="${escapeHtml(spa)}" />` : '');
  if (prev) html = replaceOrInsert(html, /<link rel="prev" href="[^"]*"\s*\/?>/, `<link rel="prev" href="${escapeHtml(absoluteUrl(prev))}" />`);
  if (next) html = replaceOrInsert(html, /<link rel="next" href="[^"]*"\s*\/?>/, `<link rel="next" href="${escapeHtml(absoluteUrl(next))}" />`);
  return replaceJsonLd(html, schema);
}

export function injectRoot(html, inner) {
  const next = html.replace(/<div id="root">\s*<\/div>/, `<div id="root">${inner}</div>`);
  if (next === html) throw new Error('Cannot prerender: missing empty <div id="root"> in built index.html');
  return next;
}

export function crumbsHtml(items) {
  const list = items.map((item, index) => {
    const last = index === items.length - 1;
    const label = escapeHtml(item.name);
    const body = last || !item.path ? label : `<a href="${escapeHtml(item.path)}">${label}</a>`;
    return `<li>${body}</li>`;
  }).join('');
  return `<nav class="seo-crumbs" aria-label="Migas de pan"><ol>${list}</ol></nav>`;
}

export function breadcrumbList(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path || '/'),
    })),
  };
}

export function spaArchiveLink(spa) {
  if (!spa) return '';
  return `<p class="seo-spa-link"><a href="${escapeHtml(spa)}" rel="nofollow">Abrir en el archivo interactivo</a></p>`;
}

export function publicNavHtml() {
  const links = [
    ...PUBLIC_NAV.map(item => `<a href="${escapeHtml(item.path)}">${escapeHtml(item.label)}</a>`),
    `<a href="${RANDOM_MATCH_PATH}#auto=1">Partido al azar</a>`,
  ].join('');
  return `<nav class="seo-nav" aria-label="Archivo público">${links}</nav>`;
}

function siteChrome({ heading, intro, crumbs, extra, spa }) {
  return `<div class="app-shell seo-page">
    <header class="app-header"><div class="app-header__inner"><div class="app-header__layout">
      <a href="/" class="brand-lockup"><img src="/sebiche-celeste-logo.webp" alt="Sebiche Celeste" width="512" height="233" class="brand-logo" /></a>
      ${publicNavHtml()}
    </div></div></header>
    <main id="main-content" class="w-full max-w-7xl mx-auto px-4 py-6 flex-1">
      ${crumbsHtml(crumbs)}
      <h1 class="section-title">${escapeHtml(heading)}</h1>
      <p class="section-subtitle">${escapeHtml(intro)}</p>
      ${spaArchiveLink(spa)}
      ${extra}
    </main>
    <script src="/azar-boot.js" defer></script>
  </div>`;
}

export function groupedMatchList(entries) {
  const sorted = [...entries].sort((a, b) => (a.match.date < b.match.date ? 1 : a.match.date > b.match.date ? -1 : 0));
  const years = [];
  const byYear = new Map();
  sorted.forEach(entry => {
    const year = entry.match.year;
    if (!byYear.has(year)) {
      byYear.set(year, []);
      years.push(year);
    }
    byYear.get(year).push(entry);
  });
  return years.map(year => {
    const heading = year == null ? 'Sin año' : `<a href="${seasonPathByYear(year)}">${year}</a>`;
    const items = byYear.get(year).map(entry => {
      const match = entry.match;
      return `<li><a href="${escapeHtml(entry.path)}">${escapeHtml(formatMatchDate(match.date))} · ${escapeHtml(match.home)} vs. ${escapeHtml(match.away)} · ${escapeHtml(match.scoreLabel)}</a> · ${escapeHtml(match.tournament)}</li>`;
    }).join('');
    return `<section class="archive-section"><h2 class="collection-title">${heading}</h2><ul class="seo-list">${items}</ul></section>`;
  }).join('');
}

function statsLine(matches) {
  const stats = summarizeMatches(matches);
  return `${formatCount(stats.total)} partidos · ${formatCount(stats.victories)} victorias · ${formatCount(stats.draws)} empates · ${formatCount(stats.defeats)} derrotas · goles ${formatCount(stats.goalsFor)}-${formatCount(stats.goalsAgainst)}`;
}

function signedNumber(value) {
  if (value == null) return '—';
  return value > 0 ? `+${value}` : String(value);
}

function compareCellDisplay(row, value) {
  if (row.id === 'goalDiff' || row.id === 'biggestWin' || row.id === 'biggestLoss') return signedNumber(value);
  if (row.id === 'winPercentage') return `${value}%`;
  if (value == null) return '—';
  return String(value);
}

export function seasonCompareTableHtml(compared) {
  const rows = compared.rows.map(row => {
    const leftClass = row.winner === 'left' ? ' class="compare-better"' : '';
    const rightClass = row.winner === 'right' ? ' class="compare-better"' : '';
    return `<tr><th scope="row">${escapeHtml(row.label)}</th><td${leftClass}>${escapeHtml(compareCellDisplay(row, row.left))}</td><td${rightClass}>${escapeHtml(compareCellDisplay(row, row.right))}</td></tr>`;
  }).join('');
  return `<div class="data-table-shell"><table class="compare-table"><thead><tr><th scope="col">Métrica</th><th scope="col">${escapeHtml(compared.left.label)}</th><th scope="col">${escapeHtml(compared.right.label)}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function coverageListHtml(season) {
  if (!season.coverage.notes.length) return '';
  return `<ul class="compare-notes">${season.coverage.notes.map(note => `<li>${escapeHtml(note)}</li>`).join('')}</ul>`;
}

function scorerListHtml(scorers) {
  if (!scorers.length) return '<p>No hay goles de Sporting Cristal registrados en esta selección. Los autogoles cuentan en el marcador, no aquí.</p>';
  return `<ol class="compare-scorers">${scorers.map(row => `<li>${escapeHtml(row.name)} · ${row.goals}${row.lowerBound ? '*' : ''}</li>`).join('')}</ol>`;
}

function honoursHtml(honours) {
  if (!honours.titles.length && !honours.runnersUp.length) {
    return '<p>Sin títulos registrados en Palmarés para este año.</p>';
  }
  const titles = honours.titles.length ? `<p><strong>Campeón:</strong> ${escapeHtml(honours.titles.map(item => item.name).join(' · '))}</p>` : '';
  const runners = honours.runnersUp.length ? `<p><strong>Subcampeón:</strong> ${escapeHtml(honours.runnersUp.map(item => item.name).join(' · '))}</p>` : '';
  return `${titles}${runners}`;
}

function splitHtml(label, split) {
  const points = split.V * 3 + split.E;
  return `<p><strong>${label}:</strong> ${split.played} PJ · ${split.V}V ${split.E}E ${split.P}P · ${points} pts · ${split.goalsFor}-${split.goalsAgainst}</p>`;
}

function matchHref(match, lookups, label) {
  const path = lookups.matchPathByKey.get(matchKey(match));
  const text = escapeHtml(label);
  return path ? `<a href="${escapeHtml(path)}">${text}</a>` : text;
}

function recordCells(row) {
  if (!row?.played) return '<td>0</td><td>0</td><td>0</td><td>0</td><td>0-0</td><td>—</td>';
  return `<td>${formatCount(row.played)}</td><td>${formatCount(row.V)}</td><td>${formatCount(row.E)}</td><td>${formatCount(row.P)}</td><td>${formatCount(row.goalsFor)}-${formatCount(row.goalsAgainst)}</td><td>${row.winRate}%</td>`;
}

function rivalIndexHtml(catalog) {
  const rows = sortRivals(catalog.rivals.map(rival => {
    const stats = summarizeMatches(rival.matches.map(entry => entry.match));
    return { name: rival.name, path: rival.path, played: stats.total, ...stats };
  }), 'played');
  const body = rows.map(rival => `<tr>
      <td><a href="${escapeHtml(rival.path)}">${escapeHtml(rival.name)}</a></td>
      <td>${formatCount(rival.played)}</td>
      <td>${formatCount(rival.victories)}</td>
      <td>${formatCount(rival.draws)}</td>
      <td>${formatCount(rival.defeats)}</td>
      <td>${formatCount(rival.goalsFor)}-${formatCount(rival.goalsAgainst)}</td>
    </tr>`).join('');
  return `<div class="data-table-shell"><table>
      <thead><tr><th scope="col">Rival</th><th scope="col">PJ</th><th scope="col">V</th><th scope="col">E</th><th scope="col">P</th><th scope="col">Goles</th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>`;
}

export function rivalArticleHtml(rival, h2h, lookups) {
  const first = h2h.firstMatch;
  const last = h2h.lastMatch;
  const biggestWin = h2h.biggestWins[0];
  const biggestLoss = h2h.biggestLosses[0];
  const lineage = h2h.names.filter(name => name !== rival.name);
  const playerPaths = lookups.playerPathByName;
  const facts = [
    factRow('Partidos', formatCount(h2h.total.played)),
    factRow('Balance', `${h2h.total.V}V ${h2h.total.E}E ${h2h.total.P}P`),
    factRow('Goles', `${formatCount(h2h.total.goalsFor)}-${formatCount(h2h.total.goalsAgainst)}`),
    factRow('Local', h2h.home.played ? recordLinePlain(h2h.home) : 'Sin partidos'),
    factRow('Visita', h2h.away.played ? recordLinePlain(h2h.away) : 'Sin partidos'),
    h2h.neutral.played ? factRow('Neutral', recordLinePlain(h2h.neutral)) : '',
    first ? factRow('Primer cruce', `${matchHref(first, lookups, longDate(first.date))} · ${escapeHtml(first.home)} ${escapeHtml(first.scoreLabel)} ${escapeHtml(first.away)}`) : '',
    last ? factRow('Último cruce', `${matchHref(last, lookups, longDate(last.date))} · ${escapeHtml(last.home)} ${escapeHtml(last.scoreLabel)} ${escapeHtml(last.away)}`) : '',
    h2h.streaks.winning.record ? factRow('Más victorias seguidas', `${h2h.streaks.winning.record.length} (${longDate(h2h.streaks.winning.record.start)} – ${longDate(h2h.streaks.winning.record.end)})`) : '',
    h2h.streaks.unbeaten.record ? factRow('Mayor invicto', `${h2h.streaks.unbeaten.record.length} (${longDate(h2h.streaks.unbeaten.record.start)} – ${longDate(h2h.streaks.unbeaten.record.end)})`) : '',
    h2h.streaks.winless.record ? factRow('Más partidos sin ganar', `${h2h.streaks.winless.record.length} (${longDate(h2h.streaks.winless.record.start)} – ${longDate(h2h.streaks.winless.record.end)})`) : '',
    biggestWin ? factRow('Mayor victoria', matchHref(biggestWin, lookups, `${longDate(biggestWin.date)} · ${biggestWin.home} ${biggestWin.scoreLabel} ${biggestWin.away}`)) : '',
    biggestLoss ? factRow('Peor derrota', matchHref(biggestLoss, lookups, `${longDate(biggestLoss.date)} · ${biggestLoss.home} ${biggestLoss.scoreLabel} ${biggestLoss.away}`)) : '',
  ].join('');

  const venueNote = h2h.neutral.played
    ? ''
    : '<p>El archivo no distingue sedes neutrales: local y visita salen de quién figura como equipo local.</p>';
  const venueRows = [
    `<tr><th scope="row">Local</th>${recordCells(h2h.home)}</tr>`,
    `<tr><th scope="row">Visita</th>${recordCells(h2h.away)}</tr>`,
    h2h.neutral.played ? `<tr><th scope="row">Neutral</th>${recordCells(h2h.neutral)}</tr>` : '',
  ].join('');

  const competitionRows = h2h.byCompetition.map(row => `<tr>
      <td title="${escapeHtml(row.variants.join(' · '))}">${escapeHtml(row.family)}</td>
      ${recordCells(row)}
    </tr>`).join('');

  const scorerItems = h2h.topScorers.map((scorer, index) => {
    const href = playerPaths?.get(scorer.name);
    const name = href ? `<a href="${escapeHtml(href)}">${escapeHtml(scorer.name)}</a>` : escapeHtml(scorer.name);
    return `<li>${index + 1}. ${name} · ${formatCount(scorer.goals)} ${scorer.goals === 1 ? 'gol' : 'goles'}${scorer.lowerBound ? '*' : ''}</li>`;
  }).join('');

  const tieItems = h2h.ties.map(tie => {
    const advanced = tie.advanced ? `Clasificó ${escapeHtml(tie.advanced)}` : 'El archivo no registra quién avanzó';
    return `<li>${escapeHtml(tie.label)} · Ida ${matchHref(tie.ida, lookups, `${formatMatchDate(tie.ida.date)} ${tie.ida.scoreLabel}`)} · Vuelta ${matchHref(tie.vuelta, lookups, `${formatMatchDate(tie.vuelta.date)} ${tie.vuelta.scoreLabel}`)} · Global ${escapeHtml(tie.scoreLabel)} · ${advanced}</li>`;
  }).join('');

  return `<article class="archive-section seo-rival">
      ${lineage.length ? `<p>Incluye partidos publicados como ${escapeHtml(lineage.join(', '))}.</p>` : ''}
      <dl class="seo-facts">${facts}</dl>
      <section class="archive-section">
        <h2 class="collection-title">Local y visita</h2>
        ${venueNote}
        <div class="data-table-shell"><table>
          <thead><tr><th scope="col"></th><th scope="col">PJ</th><th scope="col">V</th><th scope="col">E</th><th scope="col">P</th><th scope="col">Goles</th><th scope="col">%V</th></tr></thead>
          <tbody>${venueRows}</tbody>
        </table></div>
      </section>
      ${h2h.byCompetition.length ? `<section class="archive-section"><h2 class="collection-title">Por competición</h2>
        <div class="data-table-shell"><table>
          <thead><tr><th scope="col">Competición</th><th scope="col">PJ</th><th scope="col">V</th><th scope="col">E</th><th scope="col">P</th><th scope="col">Goles</th><th scope="col">%V</th></tr></thead>
          <tbody>${competitionRows}</tbody>
        </table></div></section>` : ''}
      ${h2h.ties.length ? `<section class="archive-section"><h2 class="collection-title">Eliminatorias ida y vuelta</h2>
        <p>Solo se agrupan llaves que el archivo marca como ida y vuelta de la misma serie.</p>
        <ul class="seo-list">${tieItems}</ul></section>` : ''}
      <section class="archive-section"><h2 class="collection-title">Goleadores celestes</h2>
        ${scorerItems ? `<ol class="seo-list">${scorerItems}</ol>` : '<p>Sin goleadores registrados.</p>'}
        <p>Los autogoles cuentan para Sporting Cristal en el marcador, pero no en esta lista.</p>
      </section>
      ${groupedMatchList(rival.matches)}
    </article>`;
}

function recordLinePlain(row) {
  return `${row.V}V ${row.E}E ${row.P}P · ${row.goalsFor}-${row.goalsAgainst}`;
}

function seasonJumpNav(catalog) {
  const links = catalog.seasons.map(season => `<a href="${escapeHtml(season.path)}">${season.year}</a>`).join(' · ');
  return `<nav class="seo-season-index" aria-label="Temporadas">${links}</nav>`;
}

function itemListSchema(entries, name) {
  const sorted = [...entries].sort((a, b) => (a.match.date < b.match.date ? 1 : a.match.date > b.match.date ? -1 : 0));
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: sorted.length,
    itemListElement: sorted.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(entry.path),
      name: `${entry.match.home} ${entry.match.scoreLabel} ${entry.match.away}`,
    })),
  };
}

function factRow(term, value) {
  if (!value) return '';
  return `<div><dt>${term}</dt><dd>${value}</dd></div>`;
}

function relatedNav(entries, label, heading) {
  if (!entries.length) return '';
  const items = entries.map(item => (
    `<li><a href="${escapeHtml(item.path)}">${escapeHtml(matchLinkLabel(item))}</a> · ${escapeHtml(item.match.tournament)}</li>`
  )).join('');
  return `<nav class="seo-related" aria-label="${escapeHtml(label)}"><h2 class="collection-title">${escapeHtml(heading)}</h2><ul class="seo-list">${items}</ul></nav>`;
}

function matchShareHtml(entry) {
  const url = absoluteUrl(entry.path);
  const intent = randomMatchShareIntent(entry.match, url);
  return `<nav class="match-share" aria-label="Compartir este partido">
      <button type="button" class="btn btn-ghost" data-copy-match data-copy-url="${escapeHtml(url)}">Copiar enlace</button>
      <a class="btn btn-ghost share-x" href="${escapeHtml(intent)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">𝕏</span> Compartir en X</a>
      <a class="btn btn-primary" href="${RANDOM_MATCH_PATH}#auto=1">Otro</a>
    </nav>`;
}

function matchArticleHtml(entry, { h2h, chrono, rivalHref, countryHref, relatedTournament, playerPaths }) {
  const match = entry.match;
  const pagerLink = (rel, item, label) => (item
    ? `<a href="${escapeHtml(item.path)}" rel="${rel}">${label}: ${escapeHtml(matchLinkLabel(item))}</a>`
    : '');
  const facts = [
    factRow('Fecha', `<time datetime="${escapeHtml(match.date)}">${escapeHtml(longDate(match.date))}</time>`),
    factRow('Marcador', escapeHtml(match.scoreLabel)),
    factRow('Resultado', escapeHtml(RESULT_WORD[match.resultCode] || 'Resultado')),
    factRow('Competición', escapeHtml(match.tournament)),
    factRow('Condición', escapeHtml(venuePhrase(match))),
    match.country && countryHref ? factRow('País', `<a href="${escapeHtml(countryHref)}">${escapeHtml(match.country)}</a>`) : '',
    match.goalsNote ? factRow('Goles de Sporting Cristal', linkedGoalsNoteHtml(match.goalsNote, match.date, aliases, playerPaths, escapeHtml) || escapeHtml(match.goalsNote)) : '',
  ].join('');

  return `<article class="archive-section seo-match">
      <p>${escapeHtml(matchDescription(match, h2h))}</p>
      <dl class="seo-facts">${facts}</dl>
      <p>${escapeHtml(h2h.h2hSentence)}
        <a href="${escapeHtml(rivalHref)}">Historial vs. ${escapeHtml(match.opponent)}</a>
        ${match.year != null ? ` · <a href="${seasonPathByYear(match.year)}">Temporada ${match.year}</a>` : ''}</p>
      <nav class="seo-pager" aria-label="Partidos contiguos">
        ${pagerLink('prev', chrono.prev, 'Anterior') || '<span>Primer partido del archivo</span>'}
        ${pagerLink('next', chrono.next, 'Siguiente') || '<span>Último partido del archivo</span>'}
      </nav>
      <nav class="seo-pager" aria-label="Mismo rival">
        ${h2h.prevRival ? `<a href="${escapeHtml(h2h.prevRival.path)}">Anterior vs. ${escapeHtml(match.opponent)}: ${escapeHtml(matchLinkLabel(h2h.prevRival))}</a>` : '<span>Primer cruce vs. este rival</span>'}
        ${h2h.nextRival ? `<a href="${escapeHtml(h2h.nextRival.path)}">Siguiente vs. ${escapeHtml(match.opponent)}: ${escapeHtml(matchLinkLabel(h2h.nextRival))}</a>` : '<span>Último cruce vs. este rival</span>'}
      </nav>
      ${relatedNav(relatedTournament, 'Mismo torneo', `Más partidos de ${match.tournament}`)}
      ${matchShareHtml(entry)}
    </article>`;
}

function assertUniqueMatchMeta(pages) {
  const titles = new Set();
  const headings = new Set();
  const canonicals = new Set();
  pages.filter(page => page.path.startsWith('/partidos/')).forEach(page => {
    const title = page.html.match(/<title>([^<]*)<\/title>/)?.[1];
    const heading = page.html.match(/<h1 class="section-title">([\s\S]*?)<\/h1>/)?.[1];
    const canonical = page.html.match(/rel="canonical" href="([^"]*)"/)?.[1];
    const expectedCanonical = absoluteUrl(page.path);
    if (!title || titles.has(title)) throw new Error(`Duplicate or missing match title (${page.path}): ${title}`);
    if (!heading || headings.has(heading)) throw new Error(`Duplicate or missing match H1 (${page.path}): ${heading}`);
    if (canonical !== expectedCanonical) throw new Error(`Match canonical for ${page.path} was ${canonical}`);
    if (canonicals.has(canonical)) throw new Error(`Duplicate match canonical ${canonical}`);
    titles.add(title);
    headings.add(heading);
    canonicals.add(canonical);
  });
}

function jsonLdGraph(nodes) {
  return { '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) };
}

function pageJsonLdGraph(html) {
  const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  if (!raw) return [];
  const parsed = JSON.parse(raw.replaceAll('\\u003c', '<'));
  return parsed['@graph'] || (Array.isArray(parsed) ? parsed : [parsed]);
}

function assertValidMatchEvents(pages) {
  pages.filter(page => page.path.startsWith('/partidos/') && page.path !== '/partidos' && !page.path.startsWith('/partidos/azar')).forEach(page => {
    const graph = pageJsonLdGraph(page.html);
    const events = graph.filter(node => node['@type'] === 'SportsEvent' || node['@type'] === 'Event');
    if (events.length !== 1) throw new Error(`${page.path} has ${events.length} Event nodes`);
    const issues = sportsEventIssues(events[0]);
    if (issues.length) throw new Error(`${page.path} SportsEvent: ${issues.join(', ')}`);
    if (!graph.some(node => node['@type'] === 'BreadcrumbList')) {
      throw new Error(`${page.path} is missing BreadcrumbList`);
    }
  });
}

function playerCountList(rows, labelKey, hrefFor) {
  if (!rows.length) return '';
  const items = rows.map(row => {
    const label = escapeHtml(String(row[labelKey]));
    const href = hrefFor?.(row);
    const body = href ? `<a href="${escapeHtml(href)}">${label}</a>` : label;
    return `<li>${body} · ${formatCount(row.goals)} ${row.goals === 1 ? 'gol' : 'goles'}</li>`;
  }).join('');
  return `<ul class="seo-list">${items}</ul>`;
}

function playerMatchList(profile, matchPathByKey) {
  const items = profile.rows.map(match => {
    const path = matchPathByKey.get(matchKey(match));
    const label = `${longDate(match.date)} · ${match.home} vs. ${match.away} · ${match.scoreLabel}`;
    const body = path ? `<a href="${escapeHtml(path)}">${escapeHtml(label)}</a>` : escapeHtml(label);
    const minutes = match.minutes ? ` (${match.minutes.map(minute => `${minute}'`).join(', ')})` : '';
    return `<li>${body} · ${match.goals} ${match.goals === 1 ? 'gol' : 'goles'}${minutes} · ${escapeHtml(match.tournament)}</li>`;
  }).join('');
  return `<section class="archive-section"><h2 class="collection-title">Partidos con gol</h2><ul class="seo-list">${items}</ul></section>`;
}

export function playerPerson(player, profile, birthday) {
  const person = {
    '@type': 'Person',
    name: player.name,
    url: absoluteUrl(player.path),
    affiliation: { '@id': `${SITE_URL}/#sporting-cristal`, '@type': 'SportsTeam', name: 'Sporting Cristal' },
  };
  if (profile) {
    person.description = playerDescription(player.name, profile);
  }
  person.memberOf = { '@id': `${SITE_URL}/#sporting-cristal`, '@type': 'SportsTeam', name: 'Sporting Cristal' };
  if (birthday?.birthDate) person.birthDate = birthday.birthDate;
  return person;
}

function playerArticleHtml(player, profile, birthday, lookups) {
  const first = profile.rows[profile.rows.length - 1];
  const last = profile.rows[0];
  const firstPath = lookups.matchPathByKey.get(matchKey(first));
  const lastPath = lookups.matchPathByKey.get(matchKey(last));
  const goalLink = (entry, path) => {
    const dateLabel = longDate(entry.date);
    const detail = `vs. ${entry.opponent} (${entry.home} ${entry.scoreLabel} ${entry.away})`;
    const date = path ? `<a href="${escapeHtml(path)}">${escapeHtml(dateLabel)}</a>` : escapeHtml(dateLabel);
    return `${date} · ${escapeHtml(detail)}`;
  };
  const facts = [
    factRow('Goles', `${formatCount(profile.total)}${profile.lowerBound ? '*' : ''}`),
    factRow('Partidos con gol', formatCount(profile.matches)),
    birthday ? factRow('Cumpleaños', `<time datetime="${escapeHtml(birthday.birthDate)}">${escapeHtml(longDate(birthday.birthDate))}</time>`) : '',
    factRow('Primer gol', goalLink(first, firstPath)),
    factRow('Último gol', goalLink(last, lastPath)),
    profile.rivals[0] ? factRow('Rival con más goles', `${escapeHtml(profile.rivals[0].rival)} (${formatCount(profile.rivals[0].goals)})`) : '',
  ].join('');
  const seasons = [...profile.yearSeries].reverse().filter(row => row.goals > 0);
  return `<article class="archive-section seo-player">
      <dl class="seo-facts">${facts}</dl>
      ${profile.lowerBound ? '<p>Total mínimo: antes de 1990 faltan goleadores en el archivo.</p>' : ''}
      <section class="archive-section"><h2 class="collection-title">Goles por competición</h2>${playerCountList(profile.tournaments, 'tournament')}</section>
      <section class="archive-section"><h2 class="collection-title">Goles por temporada</h2>${playerCountList(seasons, 'year', row => seasonPathByYear(row.year))}</section>
      <section class="archive-section"><h2 class="collection-title">Rivales a los que más les marcó</h2>${playerCountList(profile.rivals.slice(0, 10), 'rival', row => lookups.rivalPathByName.get(row.rival))}</section>
      ${playerMatchList(profile, lookups.matchPathByKey)}
    </article>`;
}

export { matchSportsEvent } from '../src/domain/matchEvent.js';

async function writeHtml(pathname, html) {
  const target = pathname === '/'
    ? path.join(DIST, 'index.html')
    : path.join(DIST, pathname.replace(/^\//, ''), 'index.html');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, html, 'utf8');
  return target;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const SITEMAP_GROUP_ORDER = ['pages', 'players', 'rivals', 'countries', 'seasons', 'matches'];
// Dates the player (#65, 30 nov 2026) and rival (#66, 14 dic 2026) page templates changed.
// Per-URL lastmod used the last match/goal date, so older pages kept lastmod years in the past
// even after their titles and descriptions were rewritten. Never report a lastmod earlier than
// the template change, so Google sees those pages as updated and recrawls them.
const PLAYER_TEMPLATE_UPDATED = '2026-11-30';
const RIVAL_TEMPLATE_UPDATED = '2026-12-14';

export function latestSitemapDate(...values) {
  return values.filter(value => DATE_ONLY.test(value ?? '')).sort().at(-1) ?? '';
}

export function sitemapLastmod(value, fallback) {
  return DATE_ONLY.test(value) ? value : fallback;
}

function latestLastmod(entries, fallback) {
  return entries.reduce((max, entry) => {
    const value = sitemapLastmod(entry.lastmod, fallback);
    return value > max ? value : max;
  }, fallback);
}

function chunkEntries(entries, limit) {
  const chunks = [];
  for (let index = 0; index < entries.length; index += limit) {
    chunks.push(entries.slice(index, index + limit));
  }
  return chunks.length ? chunks : [[]];
}

export function buildSitemapDocuments(entries, lastmod, options = {}) {
  const loc = pathname => escapeHtml(absoluteUrl(pathname));
  const urlLimit = options.urlLimit ?? SITEMAP_URL_LIMIT;
  const urlXml = entry => {
    const changefreq = entry.changefreq ? `\n    <changefreq>${entry.changefreq}</changefreq>` : '';
    const priority = entry.priority ? `\n    <priority>${entry.priority}</priority>` : '';
    const modified = sitemapLastmod(entry.lastmod, lastmod);
    return `  <url>\n    <loc>${loc(entry.path)}</loc>\n    <lastmod>${modified}</lastmod>${changefreq}${priority}\n  </url>`;
  };
  const wrapUrlset = urls => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(urlXml).join('\n')}\n</urlset>\n`;

  const groups = [];
  if (options.splitByGroup) {
    const buckets = new Map();
    entries.forEach(entry => {
      const name = entry.group || 'pages';
      if (!buckets.has(name)) buckets.set(name, []);
      buckets.get(name).push(entry);
    });
    const names = [
      ...SITEMAP_GROUP_ORDER.filter(name => buckets.has(name)),
      ...[...buckets.keys()].filter(name => !SITEMAP_GROUP_ORDER.includes(name)).sort(),
    ];
    names.forEach(name => groups.push({ name, entries: buckets.get(name) }));
  } else {
    groups.push({ name: '', entries });
  }

  const files = [];
  groups.forEach(group => {
    const chunks = chunkEntries(group.entries, urlLimit);
    const many = chunks.length > 1;
    chunks.forEach((chunk, index) => {
      let filename = 'sitemap.xml';
      if (group.name && many) filename = `sitemap-${group.name}-${index + 1}.xml`;
      else if (group.name) filename = `sitemap-${group.name}.xml`;
      else if (many) filename = `sitemap-${index + 1}.xml`;
      files.push({
        filename,
        xml: wrapUrlset(chunk),
        lastmod: latestLastmod(chunk, lastmod),
      });
    });
  });

  if (files.length === 1 && files[0].filename === 'sitemap.xml') return files;

  const indexXml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.map(file => `  <sitemap>\n    <loc>${loc(`/${file.filename}`)}</loc>\n    <lastmod>${file.lastmod}</lastmod>\n  </sitemap>`).join('\n')}\n</sitemapindex>\n`;
  return [{ filename: 'sitemap.xml', xml: indexXml }, ...files];
}

function assertContains(label, html, snippets) {
  for (const snippet of snippets) {
    if (!html.includes(snippet)) throw new Error(`${label} is missing ${JSON.stringify(snippet)}`);
  }
}

export async function generatePublicPages({ distDir = DIST, dataDir = path.join(ROOT, 'src', 'data') } = {}) {
  const [viteHtml, records, metadata, palmares, aliases] = await Promise.all([
    readFile(path.join(distDir, 'index.html'), 'utf8'),
    readFile(path.join(dataDir, 'historico_completo_sc.json'), 'utf8').then(JSON.parse),
    readFile(path.join(dataDir, 'archive-metadata.json'), 'utf8').then(JSON.parse),
    readFile(path.join(dataDir, 'palmares.json'), 'utf8').then(JSON.parse),
    readFile(path.join(dataDir, 'scorer-aliases.json'), 'utf8').then(JSON.parse),
  ]);

  const matches = records.map(parseMatch);
  const catalog = buildPublicCatalog(matches, aliases);
  const lookups = buildCatalogLookups(catalog);
  const compareCtx = archiveCompareContext(matches, palmares);
  const defaultCompared = compareCtx.defaults.a && compareCtx.defaults.b
    ? compareSeasons(
      matches,
      aliases,
      palmares,
      { year: compareCtx.defaults.a },
      { year: compareCtx.defaults.b },
      { latestYear: compareCtx.latestYear, latestMatchDate: compareCtx.latestMatchDate },
    )
    : null;
  // Legacy URL kept for already-shared links: serve the brand-kit home OG there too.
  const ogPng = await readFile(path.join(ROOT, 'public', 'og', 'home.png'));
  await writeFile(path.join(distDir, 'og-image.png'), ogPng);

  const crumbsHome = [{ name: 'Inicio', path: '/' }];
  const pageCount = {
    home: 1,
    indexes: 5,
    matches: catalog.matches.length,
    players: catalog.players.length,
    rivals: catalog.rivals.length,
    countries: catalog.countries.length,
    seasons: catalog.seasons.length,
    notFound: 1,
  };
  const profiles = scorerProfiles(matches, aliases);

  const homeTitle = 'Sebiche Celeste | Archivo histórico de Sporting Cristal';
  const homeDescription = `Archivo histórico de Sporting Cristal: ${formatCount(metadata.recordCount)} partidos, rivales, países y temporadas desde ${longDate(metadata.firstMatchDate)}.`;
  const recent = sortMatchesNewest(catalog.matches.map(entry => entry.match)).slice(0, 12);
  const recentById = new Map(catalog.matches.map(entry => [entry.id, entry]));
  const recentLinks = recent.map(match => {
    const entry = catalog.matches.find(item => item.match === match) || [...recentById.values()].find(item => item.match.date === match.date && item.match.home === match.home && item.match.away === match.away);
    return `<li><a href="${escapeHtml(entry.path)}">${escapeHtml(formatMatchDate(match.date))} · ${escapeHtml(match.home)} vs. ${escapeHtml(match.away)} · ${escapeHtml(match.scoreLabel)}</a></li>`;
  }).join('');
  const homeInner = siteChrome({
    heading: 'Archivo histórico de Sporting Cristal',
    intro: homeDescription,
    crumbs: crumbsHome,
      extra: `<p>${escapeHtml(statsLine(matches))}</p>
      <p><a href="/partidos">Partidos</a> · <a href="/jugadores">Jugadores</a> · <a href="/rivales">Rivales</a> · <a href="/paises">Países</a> · <a href="/temporadas">Temporadas</a> · <a href="${COMPARE_PATH}">Comparar temporadas</a> · <a href="${RANDOM_MATCH_PATH}">Partido al azar</a></p>
      <section class="archive-section"><h2 class="collection-title">Últimos partidos</h2><ul class="seo-list">${recentLinks}</ul></section>`,
  });
  const homeHtml = injectRoot(applyHead(viteHtml, {
    title: homeTitle,
    description: homeDescription,
    pathname: '/',
    schema: jsonLdGraph([
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Sebiche Celeste',
        url: `${SITE_URL}/`,
        inLanguage: HTML_LANG,
        description: homeDescription,
        about: { '@id': `${SITE_URL}/#sporting-cristal` },
      },
      {
        '@type': 'SportsTeam',
        '@id': `${SITE_URL}/#sporting-cristal`,
        name: 'Sporting Cristal',
        sport: 'Soccer',
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/logo512.png`,
      },
      breadcrumbList(crumbsHome),
    ]),
  }), homeInner);

  const notFoundInner = siteChrome({
    heading: 'Página no encontrada',
    intro: 'Esta URL no existe en el archivo de Sporting Cristal.',
    crumbs: crumbsHome,
    extra: '<p><a href="/">Volver al inicio</a> · <a href="/partidos">Partidos</a> · <a href="/jugadores">Jugadores</a> · <a href="/rivales">Rivales</a></p>',
  });
  const notFoundHtml = injectRoot(applyHead(viteHtml, {
    title: 'Página no encontrada | Sebiche Celeste',
    description: 'Esta URL no existe en el archivo histórico de Sporting Cristal.',
    pathname: '/404',
    index: false,
    schema: null,
  }), notFoundInner);

  const partidosCrumbs = [...crumbsHome, { name: 'Partidos', path: '/partidos' }];
  const partidosTitle = 'Partidos de Sporting Cristal | Sebiche Celeste';
  const partidosDescription = `Consulta los ${formatCount(catalog.matches.length)} partidos oficiales de Sporting Cristal en el archivo, con resultado, fecha y competición.`;
  const partidosHtml = injectRoot(applyHead(viteHtml, {
    title: partidosTitle,
    description: partidosDescription,
    pathname: '/partidos',
    spa: catalog.indexes.partidos.spa,
    schema: jsonLdGraph([breadcrumbList(partidosCrumbs)]),
  }), siteChrome({
    heading: 'Partidos de Sporting Cristal',
    intro: partidosDescription,
    crumbs: partidosCrumbs,
    spa: catalog.indexes.partidos.spa,
    extra: `${seasonJumpNav(catalog)}${groupedMatchList(catalog.matches)}`,
  }));

  const rivalesCrumbs = [...crumbsHome, { name: 'Rivales', path: '/rivales' }];
  const rivalesTitle = 'Rivales de Sporting Cristal | Sebiche Celeste';
  const rivalesDescription = `Historial de Sporting Cristal frente a ${formatCount(catalog.rivals.length)} rivales del archivo.`;
  const rivalesIndexHtml = injectRoot(applyHead(viteHtml, {
    title: rivalesTitle,
    description: rivalesDescription,
    pathname: '/rivales',
    spa: catalog.indexes.rivales.spa,
    schema: jsonLdGraph([breadcrumbList(rivalesCrumbs)]),
  }), siteChrome({
    heading: 'Rivales de Sporting Cristal',
    intro: rivalesDescription,
    crumbs: rivalesCrumbs,
    spa: catalog.indexes.rivales.spa,
    extra: rivalIndexHtml(catalog),
  }));

  const jugadoresCrumbs = [...crumbsHome, { name: 'Jugadores', path: '/jugadores' }];
  const jugadoresTitle = 'Goleadores de Sporting Cristal | Sebiche Celeste';
  const jugadoresDescription = `${formatCount(catalog.players.length)} goleadores de Sporting Cristal en el archivo, ordenados por goles. Sin autogoles.`;
  const jugadoresIndexHtml = injectRoot(applyHead(viteHtml, {
    title: jugadoresTitle,
    description: jugadoresDescription,
    pathname: '/jugadores',
    spa: catalog.indexes.jugadores.spa,
    schema: jsonLdGraph([breadcrumbList(jugadoresCrumbs)]),
  }), siteChrome({
    heading: 'Goleadores de Sporting Cristal',
    intro: jugadoresDescription,
    crumbs: jugadoresCrumbs,
    spa: catalog.indexes.jugadores.spa,
    extra: `<ul class="seo-list">${catalog.players.map(player => `<li><a href="${escapeHtml(player.path)}">${escapeHtml(player.name)}</a> · ${formatCount(player.goals)} ${player.goals === 1 ? 'gol' : 'goles'}${player.lowerBound ? '*' : ''} · ${formatCount(player.matches)} partidos con gol</li>`).join('')}</ul>`,
  }));

  const paisesCrumbs = [...crumbsHome, { name: 'Países', path: '/paises' }];
  const paisesTitle = 'Países enfrentados por Sporting Cristal | Sebiche Celeste';
  const paisesDescription = `Historial internacional y doméstico de Sporting Cristal por país: ${catalog.countries.map(item => item.name).join(', ')}.`;
  const paisesIndexHtml = injectRoot(applyHead(viteHtml, {
    title: paisesTitle,
    description: paisesDescription,
    pathname: '/paises',
    spa: catalog.indexes.paises.spa,
    schema: jsonLdGraph([breadcrumbList(paisesCrumbs)]),
  }), siteChrome({
    heading: 'Países enfrentados por Sporting Cristal',
    intro: paisesDescription,
    crumbs: paisesCrumbs,
    spa: catalog.indexes.paises.spa,
    extra: `<ul class="seo-list">${catalog.countries.map(country => `<li><a href="${escapeHtml(country.path)}">${escapeHtml(country.name)}</a> · ${formatCount(country.matches.length)} partidos</li>`).join('')}</ul>`,
  }));

  const temporadasCrumbs = [...crumbsHome, { name: 'Temporadas', path: '/temporadas' }];
  const temporadasTitle = 'Temporadas de Sporting Cristal | Sebiche Celeste';
  const temporadasDescription = `Temporadas del archivo de Sporting Cristal, de ${catalog.seasons.at(-1)?.year} a ${catalog.seasons[0]?.year}.`;
  const temporadasIndexHtml = injectRoot(applyHead(viteHtml, {
    title: temporadasTitle,
    description: temporadasDescription,
    pathname: '/temporadas',
    spa: catalog.indexes.temporadas.spa,
    schema: jsonLdGraph([breadcrumbList(temporadasCrumbs)]),
  }), siteChrome({
    heading: 'Temporadas de Sporting Cristal',
    intro: temporadasDescription,
    crumbs: temporadasCrumbs,
    spa: catalog.indexes.temporadas.spa,
    extra: `<p><a href="${COMPARE_PATH}">Comparar temporadas</a></p><ul class="seo-list">${catalog.seasons.map(season => `<li><a href="${escapeHtml(season.path)}">Temporada ${season.year}</a> · ${formatCount(season.matches.length)} partidos${season.matches.length < 15 ? ' · archivo incompleto' : ''}</li>`).join('')}</ul>`,
  }));

  const compareCrumbs = [...temporadasCrumbs, { name: 'Comparar', path: COMPARE_PATH }];
  const compareTitle = 'Comparar temporadas de Sporting Cristal | Sebiche Celeste';
  const compareDescription = defaultCompared
    ? `Compara temporadas de Sporting Cristal. Ejemplo del archivo: ${defaultCompared.left.label} (${defaultCompared.left.summary.played} partidos, ${defaultCompared.left.summary.points} pts) frente a ${defaultCompared.right.label} (${defaultCompared.right.summary.played} partidos, ${defaultCompared.right.summary.points} pts).`
    : 'Compara temporadas de Sporting Cristal con partidos, puntos, goles, rachas y Palmarés del archivo.';
  const palmaresGapLine = compareCtx.palmaresGaps.length
    ? `<p>Palmarés registra honores en años sin partidos en el archivo: ${escapeHtml(compareCtx.palmaresGaps.map(row => `${row.year} (${row.kind === 'title' ? 'título' : 'subcampeón'}: ${row.competition})`).join(' · '))}.</p>`
    : '';
  const compareColumns = defaultCompared ? `<div class="compare-heads">
      ${[defaultCompared.left, defaultCompared.right].map(season => `<section class="archive-section">
        <h2 class="collection-title">${escapeHtml(season.label)}</h2>
        <p><a href="${escapeHtml(season.path)}">Ver temporada ${season.year}</a></p>
        <p>${season.summary.played} partidos · ${season.summary.V}V ${season.summary.E}E ${season.summary.P}P · ${season.summary.points} pts · goles ${season.summary.goalsFor}-${season.summary.goalsAgainst}</p>
        ${splitHtml('Local', season.home)}${splitHtml('Visita', season.away)}
        <h3 class="collection-title">Goleadores</h3>
        ${scorerListHtml(season.scorers)}
        <h3 class="collection-title">Palmarés</h3>
        ${honoursHtml(season.honours)}
        ${coverageListHtml(season)}
      </section>`).join('')}
    </div>
    <section class="archive-section">
      <h2 class="collection-title">Lado a lado</h2>
      ${seasonCompareTableHtml(defaultCompared)}
    </section>` : '';
  const compareHtml = injectRoot(applyHead(viteHtml, {
    title: compareTitle,
    description: compareDescription,
    pathname: COMPARE_PATH,
    spa: catalog.indexes.comparar.spa,
    schema: jsonLdGraph([breadcrumbList(compareCrumbs)]),
  }), siteChrome({
    heading: 'Comparar temporadas de Sporting Cristal',
    intro: compareDescription,
    crumbs: compareCrumbs,
    spa: catalog.indexes.comparar.spa,
    extra: `<p>Los puntos se calculan con 3 por victoria y 1 por empate para comparar. El archivo no registra el sistema de puntaje de cada época.</p>
      <p>Años sin partidos entre ${compareCtx.years.at(-1)} y ${compareCtx.years[0]}: ${escapeHtml(compareCtx.missingYears.join(', '))}.</p>
      ${palmaresGapLine}
      ${compareColumns}
      <p><a href="${escapeHtml(compareSpaSearch({ a: compareCtx.defaults.a, b: compareCtx.defaults.b }))}" rel="nofollow">Elegir otras temporadas en el archivo interactivo</a></p>`,
  }));

  const pages = [
    { path: '/', html: homeHtml },
    { path: '/partidos', html: partidosHtml },
    { path: '/jugadores', html: jugadoresIndexHtml },
    { path: '/rivales', html: rivalesIndexHtml },
    { path: '/paises', html: paisesIndexHtml },
    { path: '/temporadas', html: temporadasIndexHtml },
    { path: COMPARE_PATH, html: compareHtml },
  ];

  const chronological = sortEntriesChronologically(catalog.matches);
  const chronoIndex = new Map(chronological.map((item, index) => [item.id, index]));
  const rivalByName = new Map();
  catalog.rivals.forEach(rival => {
    rivalByName.set(rival.name, rival);
    (rival.names || []).forEach(name => rivalByName.set(name, rival));
  });
  const byTournament = new Map();
  catalog.matches.forEach(entry => {
    const key = entry.match.tournament || '';
    if (!byTournament.has(key)) byTournament.set(key, []);
    byTournament.get(key).push(entry);
  });

  catalog.matches.forEach(entry => {
    const match = entry.match;
    const heading = matchHeading(match);
    const rival = rivalByName.get(match.opponent);
    const h2h = h2hContext(entry, rival?.matches || [entry]);
    const position = chronoIndex.get(entry.id);
    const chrono = {
      prev: chronological[position - 1] || null,
      next: chronological[position + 1] || null,
    };
    const relatedTournament = relatedEntries(entry, byTournament.get(match.tournament) || []);
    const description = matchDescription(match, h2h);
    const crumbs = [
      ...partidosCrumbs,
      ...(match.year != null ? [{ name: `Temporada ${match.year}`, path: seasonPathByYear(match.year) }] : []),
      { name: `${match.home} vs. ${match.away}`, path: entry.path },
    ];
    const rivalHref = rivalPathByName(catalog, match.opponent);
    const countryHref = match.country ? countryPathByName(catalog, match.country) : null;
    pages.push({
      path: entry.path,
      html: injectRoot(applyHead(viteHtml, {
        title: matchTitle(match),
        description,
        pathname: entry.path,
        spa: entry.spa,
        prev: chrono.prev?.path,
        next: chrono.next?.path,
        schema: jsonLdGraph([matchSportsEvent(entry, description), breadcrumbList(crumbs)]),
      }), siteChrome({
        heading,
        intro: description,
        crumbs,
        spa: entry.spa,
        extra: matchArticleHtml(entry, { h2h, chrono, rivalHref, countryHref, relatedTournament, playerPaths: lookups.playerPathByName }),
      })),
    });
  });

  catalog.players.forEach(player => {
    const profile = profiles.get(player.name);
    if (!profile) throw new Error(`Missing scorer profile for ${player.name}`);
    const birthday = birthdayFor(player.name, birthdayData);
    const heading = playerHeading(player.name);
    const description = playerDescription(player.name, profile);
    const crumbs = [...jugadoresCrumbs, { name: player.name, path: player.path }];
    pages.push({
      path: player.path,
      html: injectRoot(applyHead(viteHtml, {
        title: playerTitle(player.name, profile),
        description,
        pathname: player.path,
        spa: player.spa,
        schema: jsonLdGraph([playerPerson(player, profile, birthday), breadcrumbList(crumbs), itemListSchema(
          profile.rows.map(match => ({ match, path: lookups.matchPathByKey.get(matchKey(match)) })).filter(entry => entry.path),
          `Partidos con gol de ${player.name}`,
        )]),
      }), siteChrome({
        heading,
        intro: description,
        crumbs,
        spa: player.spa,
        extra: playerArticleHtml(player, profile, birthday, lookups),
      })),
    });
  });

  catalog.rivals.forEach(rival => {
    const heading = rivalHeading(rival.name);
    const h2h = headToHead(rival.matches.map(item => item.match), rival.name, aliases);
    const description = rivalDescription(rival.name, h2h);
    const intro = `Historial de Sporting Cristal vs. ${rival.name}: ${statsLine(rival.matches.map(item => item.match))}.`;
    const crumbs = [...rivalesCrumbs, { name: rival.name, path: rival.path }];
    pages.push({
      path: rival.path,
      html: injectRoot(applyHead(viteHtml, {
        title: rivalTitle(rival.name),
        description,
        pathname: rival.path,
        spa: rival.spa,
        schema: jsonLdGraph([breadcrumbList(crumbs), itemListSchema(rival.matches, heading)]),
      }), siteChrome({
        heading,
        intro,
        crumbs,
        spa: rival.spa,
        extra: rivalArticleHtml(rival, h2h, lookups),
      })),
    });
  });

  catalog.countries.forEach(country => {
    const heading = `Sporting Cristal vs. ${country.name}`;
    const description = `Partidos de Sporting Cristal contra equipos de ${country.name}: ${statsLine(country.matches.map(item => item.match))}.`;
    const crumbs = [...paisesCrumbs, { name: country.name, path: country.path }];
    pages.push({
      path: country.path,
      html: injectRoot(applyHead(viteHtml, {
        title: `${heading} | Sebiche Celeste`,
        description,
        pathname: country.path,
        spa: country.spa,
        schema: jsonLdGraph([breadcrumbList(crumbs), itemListSchema(country.matches, heading)]),
      }), siteChrome({
        heading,
        intro: description,
        crumbs,
        spa: country.spa,
        extra: groupedMatchList(country.matches),
      })),
    });
  });

  catalog.seasons.forEach(season => {
    const heading = `Temporada ${season.year} de Sporting Cristal`;
    const description = `Partidos de Sporting Cristal en la temporada ${season.year}: ${statsLine(season.matches.map(item => item.match))}.`;
    const crumbs = [...temporadasCrumbs, { name: String(season.year), path: season.path }];
    pages.push({
      path: season.path,
      html: injectRoot(applyHead(viteHtml, {
        title: `${heading} | Sebiche Celeste`,
        description,
        pathname: season.path,
        spa: season.spa,
        schema: jsonLdGraph([breadcrumbList(crumbs), itemListSchema(season.matches, heading)]),
      }), siteChrome({
        heading,
        intro: description,
        crumbs,
        spa: season.spa,
        extra: `<p><a href="${COMPARE_PATH}">Comparar temporadas</a> · <a href="${escapeHtml(compareSpaSearch({ a: season.year }))}" rel="nofollow">Comparar ${season.year} en el archivo interactivo</a></p>${groupedMatchList(season.matches)}`,
      })),
    });
  });

  const azarDecades = decadesForRandom(matches).map(decade => `<option value="${decade}">${decade}s</option>`).join('');
  const azarInner = siteChrome({
    heading: 'Partido al azar',
    intro: 'Un cruce cualquiera del archivo histórico de Sporting Cristal. Cada partido con ficha pesa igual. Esta página no se indexa.',
    crumbs: [...crumbsHome, { name: 'Partidos', path: '/partidos' }, { name: 'Al azar', path: RANDOM_MATCH_PATH }],
    extra: `<p><a href="/partidos">Ver el archivo de partidos</a></p>
      <form class="random-match random-match--page" data-azar-form>
        <fieldset class="random-match__filters">
          <legend class="sr-only">Filtros opcionales</legend>
          <label class="random-match__check"><input type="checkbox" name="wins" /> Solo victorias</label>
          <label class="random-match__check"><input type="checkbox" name="clasico" /> Solo clásicos (Alianza o Universitario)</label>
          <label class="random-match__decade"><span>Década</span>
            <select name="decade"><option value="">Todas</option>${azarDecades}</select>
          </label>
        </fieldset>
        <p class="random-match__status" data-azar-status role="status">Con JavaScript se abre una ficha al azar. Sin él, usa el archivo.</p>
        <button type="submit" class="btn btn-primary">Partido al azar</button>
      </form>
      <noscript><p>Sin JavaScript puedes recorrer el <a href="/partidos">archivo de partidos</a>.</p></noscript>`,
  });
  const azarHtml = injectRoot(applyHead(viteHtml, {
    title: 'Partido al azar | Sebiche Celeste',
    description: 'Descubre un partido al azar del archivo histórico de Sporting Cristal. Esta página no se indexa.',
    pathname: RANDOM_MATCH_PATH,
    index: false,
    schema: null,
  }), azarInner);

  await writeFile(path.join(distDir, 'azar-index.json'), JSON.stringify(compactRandomIndex(catalog.matches)), 'utf8');
  await writeHtml(RANDOM_MATCH_PATH, azarHtml);
  await writeFile(path.join(distDir, '404.html'), notFoundHtml, 'utf8');
  const concurrency = 32;
  for (let index = 0; index < pages.length; index += concurrency) {
    await Promise.all(pages.slice(index, index + concurrency).map(page => writeHtml(page.path, page.html)));
  }

  const latestEntryDate = (entries, fallback) => {
    const dates = entries.map(entry => sitemapLastmod(entry.match.date, '')).filter(Boolean);
    return dates.sort().at(-1) || fallback;
  };
  const sitemapEntries = [
    { path: '/', group: 'pages', lastmod: metadata.lastUpdated, changefreq: 'weekly', priority: '1.0' },
    { path: '/partidos', group: 'pages', lastmod: metadata.lastUpdated, changefreq: 'weekly', priority: '0.9' },
    { path: '/jugadores', group: 'pages', lastmod: metadata.lastUpdated, changefreq: 'weekly', priority: '0.8' },
    { path: '/rivales', group: 'pages', lastmod: metadata.lastUpdated, changefreq: 'weekly', priority: '0.8' },
    { path: '/paises', group: 'pages', lastmod: metadata.lastUpdated, changefreq: 'weekly', priority: '0.8' },
    { path: '/temporadas', group: 'pages', lastmod: metadata.lastUpdated, changefreq: 'weekly', priority: '0.8' },
    { path: COMPARE_PATH, group: 'pages', lastmod: metadata.lastUpdated, changefreq: 'weekly', priority: '0.7' },
    ...STATIC_SITEMAP_PATHS.map(staticPath => ({ path: staticPath, group: 'pages', lastmod: metadata.lastUpdated, changefreq: 'yearly', priority: '0.3' })),
    ...catalog.players.map(player => {
      const profile = profiles.get(player.name);
      const lastGoal = profile?.last?.date;
      return { path: player.path, group: 'players', lastmod: latestSitemapDate(sitemapLastmod(lastGoal, metadata.lastUpdated), PLAYER_TEMPLATE_UPDATED), changefreq: 'monthly', priority: '0.6' };
    }),
    ...catalog.rivals.map(rival => ({ path: rival.path, group: 'rivals', lastmod: latestSitemapDate(latestEntryDate(rival.matches, metadata.lastUpdated), RIVAL_TEMPLATE_UPDATED), changefreq: 'monthly', priority: '0.6' })),
    ...catalog.countries.map(country => ({ path: country.path, group: 'countries', lastmod: latestEntryDate(country.matches, metadata.lastUpdated), changefreq: 'monthly', priority: '0.5' })),
    ...catalog.seasons.map(season => ({ path: season.path, group: 'seasons', lastmod: latestEntryDate(season.matches, metadata.lastUpdated), changefreq: 'monthly', priority: '0.6' })),
    ...catalog.matches.map(entry => ({ path: entry.path, group: 'matches', lastmod: entry.match.date, changefreq: 'yearly', priority: '0.5' })),
  ];
  const sitemapFiles = buildSitemapDocuments(sitemapEntries, metadata.lastUpdated, { splitByGroup: true });
  await Promise.all(sitemapFiles.map(file => writeFile(path.join(distDir, file.filename), file.xml, 'utf8')));

  const robots = `# https://www.robotstxt.org/robotstxt.html
User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;
  await writeFile(path.join(distDir, 'robots.txt'), robots, 'utf8');

  const sampleMatch = catalog.matches[0];
  const samplePlayer = catalog.players.find(player => player.name === 'Jorge Soto') || catalog.players[0];
  const sampleRival = catalog.rivals.find(rival => rival.name === 'Alianza Lima') || catalog.rivals[0];
  const sampleCountry = catalog.countries.find(country => country.name === 'Argentina') || catalog.countries[0];
  const sampleSeason = catalog.seasons[0];
  const matchHtml = pages.find(page => page.path === sampleMatch.path).html;
  const playerHtml = pages.find(page => page.path === samplePlayer.path).html;
  const rivalHtml = pages.find(page => page.path === sampleRival.path).html;

  assertContains('home', homeHtml, [
    homeTitle,
    `rel="canonical" href="${SITE_URL}/"`,
    '<h1 class="section-title">Archivo histórico de Sporting Cristal</h1>',
    'href="/partidos"',
    'href="/jugadores"',
    'href="/rivales"',
    'href="/temporadas"',
    `href="${COMPARE_PATH}"`,
    'href="/partidos/azar"',
    '"@type":"WebSite"',
    '"@type":"SportsTeam"',
    '"name":"Sporting Cristal"',
    'lang="es-PE"',
    'twitter:card" content="summary_large_image"',
    `og:image" content="${SITE_URL}${OG_IMAGE_PATH}"`,
  ]);
  assertContains('match', matchHtml, [
    '<h1 class="section-title">',
    sampleMatch.match.scoreLabel,
    sampleMatch.match.tournament,
    longDate(sampleMatch.match.date),
    `rel="canonical" href="${absoluteUrl(sampleMatch.path)}"`,
    '"@type":"SportsEvent"',
    '"homeTeam"',
    '"awayTeam"',
    '"startDate"',
    '"eventStatus"',
    '"organizer"',
    '"@type":"Place"',
    '"addressCountry"',
    rivalPathByName(catalog, sampleMatch.match.opponent),
    seasonPathByYear(sampleMatch.match.year),
    `Temporada ${sampleMatch.match.year}`,
    'Partidos contiguos',
    'Mismo rival',
    'Mismo torneo',
    'rel="nofollow"',
    'Copiar enlace',
    'Compartir en X',
    `${RANDOM_MATCH_PATH}#auto=1`,
  ]);
  const sitemapLocs = new Set(sitemapEntries.map(entry => absoluteUrl(entry.path)));
  pages.forEach(page => {
    const canonical = page.html.match(/rel="canonical" href="([^"]*)"/)?.[1];
    const expected = absoluteUrl(page.path);
    if (canonical !== expected) throw new Error(`Canonical for ${page.path} was ${canonical}`);
    if (!sitemapLocs.has(canonical)) throw new Error(`Canonical ${canonical} is missing from the sitemap`);
  });
  const sampleProfile = profiles.get(samplePlayer.name);
  assertContains('player', playerHtml, [
    samplePlayer.name,
    playerTitle(samplePlayer.name, sampleProfile),
    playerDescription(samplePlayer.name, sampleProfile),
    `<h1 class="section-title">${escapeHtml(playerHeading(samplePlayer.name))}</h1>`,
    `rel="canonical" href="${absoluteUrl(samplePlayer.path)}"`,
    '"@type":"Person"',
    '"memberOf"',
    '"affiliation"',
    '"@type":"BreadcrumbList"',
    '"@type":"ItemList"',
    'href="/partidos/',
    'Goles por competición',
    'Goles por temporada',
    '1971-10-27',
    'rel="nofollow"',
  ]);
  ['waldir-saenz', 'hernan-barcos', 'y-mejia'].forEach(slug => {
    const player = catalog.players.find(item => item.slug === slug);
    if (!player) throw new Error(`Missing /jugadores/${slug}`);
    const profile = profiles.get(player.name);
    const title = playerTitle(player.name, profile);
    const description = playerDescription(player.name, profile);
    const firstYear = profile.first.date.slice(0, 4);
    const lastYear = profile.last.date.slice(0, 4);
    const span = firstYear === lastYear ? firstYear : `${firstYear}\u2013${lastYear}`;
    if (!description.includes(span) || !description.includes(String(profile.total))) {
      throw new Error(`${slug} description lost archive numbers: ${description}`);
    }
    if (title.length > 65 || description.length < 140 || description.length > 155) {
      throw new Error(`${slug} SERP length title=${title.length} description=${description.length}`);
    }
    const html = pages.find(page => page.path === player.path).html;
    if (html.includes('Goleador de Sporting Cristal') || html.includes('partidos del archivo')) {
      throw new Error(`${slug} kept the old player title or description`);
    }
    assertContains(slug, html, [
      `<title>${escapeHtml(title)}</title>`,
      `<h1 class="section-title">${escapeHtml(playerHeading(player.name))}</h1>`,
      `name="description" content="${escapeHtml(description)}"`,
      `og:title" content="${escapeHtml(title)}"`,
      `og:description" content="${escapeHtml(description)}"`,
      `twitter:title" content="${escapeHtml(title)}"`,
      `twitter:description" content="${escapeHtml(description)}"`,
      `rel="canonical" href="${absoluteUrl(player.path)}"`,
      'name="robots" content="index,follow,max-image-preview:large"',
      '"@type":"Person"',
      '"memberOf"',
      '"affiliation"',
      '"@type":"BreadcrumbList"',
      '"@type":"ItemList"',
    ]);
  });
  assertContains('rival', rivalHtml, [
    sampleRival.name,
    rivalTitle(sampleRival.name),
    'historial',
    `rel="canonical" href="${absoluteUrl(sampleRival.path)}"`,
    '"@type":"BreadcrumbList"',
    '"@type":"ItemList"',
    sampleRival.matches[0].path,
    'Local y visita',
    'Por competición',
    'Goleadores celestes',
    'Mayor victoria',
  ]);
  const listingEventPages = ['/partidos', '/rivales', '/paises', '/temporadas', sampleRival.path, sampleCountry.path, sampleSeason.path];
  listingEventPages.forEach(pathname => {
    const page = pages.find(item => item.path === pathname);
    const events = pageJsonLdGraph(page.html).filter(node => node['@type'] === 'SportsEvent' || node['@type'] === 'Event');
    if (events.length) throw new Error(`${pathname} must not ship Event markup`);
  });
  const atletico = catalog.rivals.find(rival => rival.name === 'Alianza Atlético');
  if (!atletico) throw new Error('Missing Alianza Atlético rival page');
  const atleticoHtml = pages.find(page => page.path === atletico.path).html;
  const atleticoTitle = rivalTitle(atletico.name);
  const atleticoH2h = headToHead(atletico.matches.map(item => item.match), atletico.name, aliases);
  const atleticoDescription = rivalDescription(atletico.name, atleticoH2h);
  assertContains('alianza-atletico', atleticoHtml, [
    `<title>${escapeHtml(atleticoTitle)}</title>`,
    `og:title" content="${escapeHtml(atleticoTitle)}"`,
    `twitter:title" content="${escapeHtml(atleticoTitle)}"`,
    `og:description" content="${escapeHtml(atleticoDescription)}"`,
    `twitter:description" content="${escapeHtml(atleticoDescription)}"`,
    'historial',
    `${atleticoH2h.total.V}V`,
    atleticoH2h.lastMatch.scoreLabel,
  ]);
  assertUniqueMatchMeta(pages);
  assertValidMatchEvents(pages);
  assertContains('404', notFoundHtml, ['Página no encontrada', 'noindex,nofollow']);
  if (defaultCompared) {
    assertContains('comparar', compareHtml, [
      'Comparar temporadas de Sporting Cristal',
      `rel="canonical" href="${absoluteUrl(COMPARE_PATH)}"`,
      defaultCompared.left.label,
      defaultCompared.right.label,
      'compare-table',
      '3 por victoria',
      '1991',
    ]);
  }
  assertContains('azar', azarHtml, [
    'Partido al azar',
    'noindex,nofollow',
    'href="/partidos"',
    'data-azar-form',
    'src="/azar-boot.js"',
  ]);
  if (azarHtml.includes('rel="canonical"')) throw new Error('Random match page must not expose a canonical URL');
  if (sitemapLocs.has(absoluteUrl(RANDOM_MATCH_PATH))) throw new Error('Random match page must stay out of the sitemap');

  const generatedPages = pages.length;
  process.stdout.write(
    `Generated ${generatedPages} public HTML pages (${pageCount.matches} matches, ${pageCount.players} players, ${pageCount.rivals} rivals, ${pageCount.countries} countries, ${pageCount.seasons} seasons) and ${sitemapEntries.length} sitemap URLs.\n`,
  );

  return {
    generatedPages,
    sitemapUrls: sitemapEntries.length,
    pageCount,
    sampleMatch,
    samplePlayer,
    sampleRival,
    sampleCountry,
    sampleSeason,
    sitemapFiles: sitemapFiles.map(file => file.filename),
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  generatePublicPages().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
