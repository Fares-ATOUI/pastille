import { describe, expect, it } from 'vitest';
import {
  computeSecondaryUseBy,
  effectiveRange,
  evaluateCooling,
  evaluateReading,
  isDueToday,
  resolveRule,
  RuleUnavailableError,
  uuidv7,
  UUID_RE,
  type RegulatoryRule,
} from './index';

// Les valeurs ci-dessous sont des données de test, pas des valeurs réglementaires.

describe('resolveRule', () => {
  const rules: RegulatoryRule<{ maxC: number }>[] = [
    {
      key: 'storage.test',
      version: 1,
      value: { maxC: 5 },
      status: 'validated',
      sourceTitle: 'test',
    },
    { key: 'storage.test', version: 2, value: { maxC: 4 }, status: 'draft', sourceTitle: 'test' },
    { key: 'storage.old', version: 1, value: { maxC: 9 }, status: 'retired', sourceTitle: 'test' },
    {
      key: 'storage.draftonly',
      version: 1,
      value: { maxC: 3 },
      status: 'draft',
      sourceTitle: 'test',
    },
  ];

  it('prend la version validée la plus récente, même si un brouillon plus récent existe', () => {
    const r = resolveRule(rules, 'storage.test', 'production');
    expect(r.rule.version).toBe(1);
    expect(r.unvalidated).toBe(false);
  });

  it('refuse un brouillon en production', () => {
    expect(() => resolveRule(rules, 'storage.draftonly', 'production')).toThrow(
      RuleUnavailableError,
    );
  });

  it('accepte un brouillon en démo et le signale', () => {
    const r = resolveRule(rules, 'storage.draftonly', 'demo');
    expect(r.unvalidated).toBe(true);
  });

  it("n'utilise jamais une règle retirée", () => {
    expect(() => resolveRule(rules, 'storage.old', 'development')).toThrow(RuleUnavailableError);
  });
});

describe('evaluateReading', () => {
  const range = { minC: 0, maxC: 4 };
  it('accepte les bornes incluses', () => {
    expect(evaluateReading(4, range)).toBe('in_range');
    expect(evaluateReading(0, range)).toBe('in_range');
  });
  it('arrondit au dixième', () => {
    expect(evaluateReading(4.04, range)).toBe('in_range');
    expect(evaluateReading(4.06, range)).toBe('too_warm');
  });
  it('détecte trop froid et trop chaud', () => {
    expect(evaluateReading(-0.5, range)).toBe('too_cold');
    expect(evaluateReading(7.2, range)).toBe('too_warm');
  });
  it('rejette une valeur non numérique', () => {
    expect(() => evaluateReading(Number.NaN, range)).toThrow(RangeError);
  });
});

describe('effectiveRange', () => {
  it("laisse l'équipement resserrer la plage", () => {
    expect(effectiveRange({ minC: 0, maxC: 4 }, { maxC: 3 })).toEqual({
      range: { minC: 0, maxC: 3 },
      clampedToRule: false,
    });
  });
  it('ramène à la règle un réglage plus large', () => {
    expect(effectiveRange({ minC: 0, maxC: 4 }, { minC: -2, maxC: 6 })).toEqual({
      range: { minC: 0, maxC: 4 },
      clampedToRule: true,
    });
  });
  it('rejette une plage vide', () => {
    expect(() => effectiveRange({ maxC: 4 }, { minC: 5 })).toThrow(RangeError);
  });
});

describe('computeSecondaryUseBy', () => {
  const made = new Date('2026-12-20T08:30:00Z');
  it('ajoute la durée de la règle', () => {
    const r = computeSecondaryUseBy(made, { durationHours: 72 });
    expect(r.useBy.toISOString()).toBe('2026-12-23T08:30:00.000Z');
    expect(r.limitedByPrimary).toBe(false);
  });
  it("ne dépasse jamais la DLC d'origine", () => {
    const primary = new Date('2026-12-21T23:59:00Z');
    const r = computeSecondaryUseBy(made, { durationHours: 72 }, primary);
    expect(r.useBy.toISOString()).toBe(primary.toISOString());
    expect(r.limitedByPrimary).toBe(true);
  });
  it('rejette une durée nulle', () => {
    expect(() => computeSecondaryUseBy(made, { durationHours: 0 })).toThrow(RangeError);
  });
  it('repère ce qui est à consommer aujourd’hui', () => {
    const now = new Date(2026, 11, 20, 10, 0);
    expect(isDueToday(new Date(2026, 11, 20, 18, 0), now)).toBe(true);
    expect(isDueToday(new Date(2026, 11, 21, 0, 1), now)).toBe(false);
  });
});

describe('evaluateCooling', () => {
  const rule = { fromC: 63, toC: 10, maxMinutes: 120 };
  const t0 = new Date('2026-12-20T14:00:00Z');
  it('valide un cycle dans les temps', () => {
    const v = evaluateCooling(
      { at: t0, tempC: 70 },
      { at: new Date('2026-12-20T15:30:00Z'), tempC: 8 },
      rule,
    );
    expect(v).toEqual({ compliant: true, durationMinutes: 90, issues: [] });
  });
  it('signale un cycle trop lent et pas assez froid', () => {
    const v = evaluateCooling(
      { at: t0, tempC: 70 },
      { at: new Date('2026-12-20T16:30:00Z'), tempC: 12 },
      rule,
    );
    expect(v.compliant).toBe(false);
    expect(v.issues).toEqual(['not_cold_enough', 'too_slow']);
  });
});

describe('uuidv7', () => {
  const fill = (b: Uint8Array) => b.fill(0xab);
  it('produit un UUID v7 valide', () => {
    expect(uuidv7(fill, Date.UTC(2026, 11, 20))).toMatch(UUID_RE);
  });
  it('est trié dans le temps', () => {
    const a = uuidv7(fill, 1_000);
    const b = uuidv7(fill, 2_000);
    expect(a < b).toBe(true);
  });
});
