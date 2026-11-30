import { describe, expect, test } from 'vitest';
import records from '../data/historico_completo_sc.json';
import aliases from '../data/scorer-aliases.json';
import { scorerProfiles } from './goals.js';
import { parseMatch } from './matches.js';
import { buildPublicCatalog } from './publicRoutes.js';
import {
  PLAYER_DESC_MAX,
  PLAYER_DESC_MIN,
  PLAYER_TITLE_MAX,
  playerDescription,
  playerGoalSpan,
  playerHeading,
  playerTitle,
} from './playerSeo';

const matches = records.map(parseMatch);
const profiles = scorerProfiles(matches, aliases);
const catalog = buildPublicCatalog(matches, aliases);

function profileOf(name) {
  const profile = profiles.get(name);
  if (!profile) throw new Error(`Missing profile for ${name}`);
  return profile;
}

describe('player page SEO copy', () => {
  test('Waldir Sáenz uses the archive total and the only year he scored', () => {
    const profile = profileOf('Waldir Sáenz');
    const title = playerTitle('Waldir Sáenz', profile);
    const description = playerDescription('Waldir Sáenz', profile);
    expect(profile.total).toBe(7);
    expect(profile.matches).toBe(4);
    expect(playerGoalSpan(profile)).toBe('2000');
    expect(title).toBe('Waldir Sáenz en Sporting Cristal: goles y partidos | Celeste');
    expect(title.length).toBeLessThanOrEqual(PLAYER_TITLE_MAX);
    expect(description).toBe('Waldir Sáenz anotó 7 goles con Sporting Cristal (2000). Partidos en los que marcó, rivales, torneos y fechas en el archivo histórico Celeste.');
    expect(description).not.toMatch(/partidos del archivo/);
    expect(playerHeading('Waldir Sáenz')).toBe('Waldir Sáenz en Sporting Cristal');
  });

  test('Hernán Barcos keeps a single season in the description', () => {
    const profile = profileOf('Hernán Barcos');
    const description = playerDescription('Hernán Barcos', profile);
    expect(playerGoalSpan(profile)).toBe('2026');
    expect(playerTitle('Hernán Barcos', profile)).toBe('Hernán Barcos en Sporting Cristal: goles y partidos | Celeste');
    expect(description).toContain(`anotó ${profile.total} goles con Sporting Cristal (2026).`);
    expect(description.length).toBeGreaterThanOrEqual(PLAYER_DESC_MIN);
    expect(description.length).toBeLessThanOrEqual(PLAYER_DESC_MAX);
  });

  test('a short single-season name keeps the year in the title', () => {
    const profile = profileOf('Y. Mejía');
    const title = playerTitle('Y. Mejía', profile);
    const description = playerDescription('Y. Mejía', profile);
    expect(playerGoalSpan(profile)).toBe('2018');
    expect(title).toBe('Y. Mejía en Sporting Cristal: goles y partidos (2018) | Celeste');
    expect(title.length).toBeLessThanOrEqual(PLAYER_TITLE_MAX);
    expect(description).toContain(`anotó ${profile.total} goles con Sporting Cristal (2018).`);
    expect(description.length).toBeGreaterThanOrEqual(PLAYER_DESC_MIN);
    expect(description.length).toBeLessThanOrEqual(PLAYER_DESC_MAX);
  });

  test('a multi-year scorer uses an en dash and drops years from a long title', () => {
    const profile = profileOf('Jorge Soto');
    const span = playerGoalSpan(profile);
    expect(span).toBe('1993–2007');
    expect(playerTitle('Jorge Soto', profile)).toBe('Jorge Soto en Sporting Cristal: goles y partidos | Celeste');
    const description = playerDescription('Jorge Soto', profile);
    expect(description).toContain(`anotó ${profile.total} goles con Sporting Cristal (1993–2007).`);
    expect(description.length).toBeGreaterThanOrEqual(PLAYER_DESC_MIN);
    expect(description.length).toBeLessThanOrEqual(PLAYER_DESC_MAX);
  });

  test('one goal stays singular', () => {
    const player = catalog.players.find(item => profiles.get(item.name)?.total === 1);
    const profile = profileOf(player.name);
    expect(playerDescription(player.name, profile)).toContain('anotó 1 gol ');
    expect(playerDescription(player.name, profile)).not.toContain('1 goles');
  });

  test('long names shorten the club only after the year span no longer fits', () => {
    const profile = profileOf('Carlos Gonzáles Pajuelo');
    const title = playerTitle('Carlos Gonzáles Pajuelo', profile);
    expect(title).toBe('Carlos Gonzáles Pajuelo en Cristal: goles y partidos | Celeste');
    expect(title.length).toBeLessThanOrEqual(PLAYER_TITLE_MAX);
    expect(playerDescription('Carlos Gonzáles Pajuelo', profile)).toContain(playerGoalSpan(profile));
  });

  test('every goleador stays in the SERP length band with real totals', () => {
    expect(catalog.players.length).toBeGreaterThan(300);
    catalog.players.forEach(player => {
      const profile = profileOf(player.name);
      const title = playerTitle(player.name, profile);
      const description = playerDescription(player.name, profile);
      const span = playerGoalSpan(profile);
      expect(title.length).toBeLessThanOrEqual(PLAYER_TITLE_MAX);
      expect(title.endsWith('| Celeste')).toBe(true);
      expect(title).toContain(player.name);
      expect(title).toContain('goles y partidos');
      expect(description.length).toBeGreaterThanOrEqual(PLAYER_DESC_MIN);
      expect(description.length).toBeLessThanOrEqual(PLAYER_DESC_MAX);
      expect(description).toContain(player.name);
      expect(description).toContain(String(profile.total));
      expect(description).toContain(span);
      expect(description).not.toContain('partidos del archivo');
      expect(playerHeading(player.name)).toBe(`${player.name} en Sporting Cristal`);
    });
  });
});
