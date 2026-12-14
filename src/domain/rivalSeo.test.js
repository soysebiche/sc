import { describe, expect, test } from 'vitest';
import records from '../data/historico_completo_sc.json';
import aliases from '../data/scorer-aliases.json';
import { clubOf, parseMatch } from './matches.js';
import { headToHead } from './rivals.js';
import {
  RIVAL_DESC_MAX,
  RIVAL_DESC_MIN,
  rivalDescription,
  rivalHeading,
  rivalTitle,
} from './rivalSeo';

const all = records.map(parseMatch);
const rivalNames = [...new Set(all.map(match => clubOf(match.opponent)))];

describe('rival partidos e historial SEO copy', () => {
  test('Alianza Atlético title leads with the query people type', () => {
    const title = rivalTitle('Alianza Atlético');
    expect(title).toBe('Sporting Cristal vs Alianza Atlético: partidos e historial');
    expect(title.length).toBeLessThanOrEqual(65);
    expect(rivalHeading('Alianza Atlético')).toBe('Sporting Cristal vs. Alianza Atlético: historial');
  });

  test('Alianza Atlético description leads with all matches in chronological order, plus record and last result', () => {
    const h2h = headToHead(all, 'Alianza Atlético', aliases);
    const description = rivalDescription('Alianza Atlético', h2h);
    expect(description.startsWith('Todos los partidos de Sporting Cristal contra Alianza Atlético en orden cronológico')).toBe(true);
    expect(description).toContain(`${h2h.total.played} PJ`);
    expect(description).toContain(`${h2h.total.V}V`);
    expect(description).toContain(h2h.lastMatch.scoreLabel);
    expect(description.length).toBeGreaterThanOrEqual(RIVAL_DESC_MIN);
    expect(description.length).toBeLessThanOrEqual(RIVAL_DESC_MAX);
  });

  test('every rival page title and description stay in the SERP-length band', () => {
    rivalNames.forEach(name => {
      const title = rivalTitle(name);
      const description = rivalDescription(name, headToHead(all, name, aliases));
      expect(title.startsWith(`Sporting Cristal vs ${name}: partidos e historial`)).toBe(true);
      expect(title.endsWith('| Celeste') || title.endsWith('partidos e historial')).toBe(true);
      if (title.endsWith('| Celeste')) expect(title.length).toBeLessThanOrEqual(65);
      else expect(`${title} | Celeste`.length).toBeGreaterThan(65);
      expect(title.length).toBeLessThanOrEqual(75);
      expect(description.startsWith(`Todos los partidos de Sporting Cristal contra ${name} en orden cronológico`)).toBe(true);
      expect(description).toContain('goles');
      expect(description).toContain('Último');
      expect(description).toContain(name);
      expect(description.length).toBeGreaterThanOrEqual(RIVAL_DESC_MIN);
      expect(description.length).toBeLessThanOrEqual(RIVAL_DESC_MAX);
    });
  });

  test('long club names drop the brand suffix instead of shortening Sporting Cristal', () => {
    expect(rivalTitle('Alianza Lima')).toBe('Sporting Cristal vs Alianza Lima: partidos e historial | Celeste');
    expect(rivalTitle('Universidad César Vallejo')).toBe('Sporting Cristal vs Universidad César Vallejo: partidos e historial');
  });

  test('short rival names still reach the description band', () => {
    ['SIMA', 'AELU'].forEach(name => {
      const description = rivalDescription(name, headToHead(all, name, aliases));
      expect(description.length).toBeGreaterThanOrEqual(RIVAL_DESC_MIN);
      expect(description.length).toBeLessThanOrEqual(RIVAL_DESC_MAX);
    });
  });
});
