// Prerendered player-page titles and descriptions. Years and totals come from
// the scorer profile (goal dates already on the profile); nothing is inferred
// beyond that archive.

export const PLAYER_TITLE_MAX = 65;
export const PLAYER_DESC_MIN = 140;
export const PLAYER_DESC_MAX = 155;

const EN_DASH = '\u2013';

const DESCRIPTION_TAILS = Object.freeze([
  'Partidos en los que marcó, rivales, torneos y fechas en el archivo histórico Celeste.',
  'Partidos en los que marcó, rivales, torneos y fechas en el archivo histórico de Sporting Cristal.',
  'Partidos en los que marcó, rivales y fechas en el archivo histórico Celeste.',
  'Rivales, torneos y fechas en el archivo histórico Celeste.',
  'Partidos, rivales y fechas del archivo histórico Celeste.',
  'Fechas, rivales y torneos en el archivo Celeste.',
]);

function yearFromDate(date) {
  const match = /^(\d{4})/.exec(String(date || ''));
  if (!match) return null;
  const year = Number(match[1]);
  return year >= 1800 ? year : null;
}

export function playerGoalSpan(profile) {
  let first = yearFromDate(profile?.first?.date);
  let last = yearFromDate(profile?.last?.date);
  if (first == null || last == null) {
    const years = (profile?.yearSeries || [])
      .map(row => row.year)
      .filter(year => Number.isInteger(year));
    if (first == null && years.length) first = Math.min(...years);
    if (last == null && years.length) last = Math.max(...years);
  }
  if (first == null && last == null) return '';
  if (first == null || last == null || first === last) return String(first ?? last);
  return `${Math.min(first, last)}${EN_DASH}${Math.max(first, last)}`;
}

export function playerHeading(name) {
  return `${name} en Sporting Cristal`;
}

function titled(name, club, span) {
  const years = span ? ` (${span})` : '';
  return `${name} en ${club}: goles y partidos${years} | Celeste`;
}

export function playerTitle(name, profile) {
  const span = playerGoalSpan(profile);
  const candidates = [
    titled(name, 'Sporting Cristal', span),
    titled(name, 'Sporting Cristal', ''),
    titled(name, 'Cristal', span),
    titled(name, 'Cristal', ''),
  ];
  return candidates.find(title => title.length <= PLAYER_TITLE_MAX) || candidates[candidates.length - 1];
}

function countLabel(count, singular, plural) {
  const n = Number(count);
  const value = Number.isFinite(n) ? n : 0;
  return `${value} ${value === 1 ? singular : plural}`;
}

function descriptionCandidates(name, profile) {
  const span = playerGoalSpan(profile);
  const years = span ? ` (${span})` : '';
  const goals = countLabel(profile?.total, 'gol', 'goles');
  const played = countLabel(profile?.matches, 'partido', 'partidos');
  const rival = profile?.rivals?.[0];
  const heads = [
    `${name} anotó ${goals} con Sporting Cristal${years}.`,
    profile?.matches ? `${name} anotó ${goals} con Sporting Cristal en ${played}${years}.` : null,
    rival ? `${name} anotó ${goals} con Sporting Cristal${years}, ${countLabel(rival.goals, 'gol', 'goles')} ante ${rival.rival}.` : null,
    `${name} anotó ${goals} con Cristal${years}.`,
    profile?.matches ? `${name} anotó ${goals} con Cristal en ${played}${years}.` : null,
    `${name} anotó ${goals}${years}.`,
  ].filter(Boolean);
  const sentences = [];
  heads.forEach(head => {
    DESCRIPTION_TAILS.forEach(tail => {
      sentences.push(`${head} ${tail}`);
    });
  });
  return sentences;
}

export function playerDescription(name, profile = {}) {
  const candidates = descriptionCandidates(name, profile);
  return candidates.find(text => text.length >= PLAYER_DESC_MIN && text.length <= PLAYER_DESC_MAX) || candidates[0];
}
