/** Seuils de température et évaluation d'un relevé. Les bornes viennent toujours d'une règle (rules.ts). */

export interface TemperatureRange {
  /** Borne basse incluse, en °C. Absente = pas de minimum. */
  minC?: number;
  /** Borne haute incluse, en °C. Absente = pas de maximum. */
  maxC?: number;
}

export type ReadingVerdict = 'in_range' | 'too_cold' | 'too_warm';

/** Arrondit au dixième de degré, comme la saisie (évite 4.000000001 > 4). */
export function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

export function evaluateReading(valueC: number, range: TemperatureRange): ReadingVerdict {
  if (!Number.isFinite(valueC)) throw new RangeError('Température invalide');
  const v = roundTenth(valueC);
  if (range.minC !== undefined && v < range.minC) return 'too_cold';
  if (range.maxC !== undefined && v > range.maxC) return 'too_warm';
  return 'in_range';
}

export interface EffectiveRange {
  range: TemperatureRange;
  /**
   * Vrai si le seuil réglé sur l'équipement était plus large que la règle :
   * il est alors ramené à la règle (un seuil ne peut être que plus strict).
   */
  clampedToRule: boolean;
}

/**
 * Combine la règle et le réglage de l'équipement. Le réglage peut resserrer la plage, jamais l'élargir.
 */
export function effectiveRange(
  rule: TemperatureRange,
  equipment: TemperatureRange,
): EffectiveRange {
  let clampedToRule = false;

  let minC = equipment.minC ?? rule.minC;
  if (rule.minC !== undefined && minC !== undefined && minC < rule.minC) {
    minC = rule.minC;
    clampedToRule = true;
  }

  let maxC = equipment.maxC ?? rule.maxC;
  if (rule.maxC !== undefined && maxC !== undefined && maxC > rule.maxC) {
    maxC = rule.maxC;
    clampedToRule = true;
  }

  if (minC !== undefined && maxC !== undefined && minC > maxC) {
    throw new RangeError('Plage de température vide');
  }

  const range: TemperatureRange = {};
  if (minC !== undefined) range.minC = minC;
  if (maxC !== undefined) range.maxC = maxC;
  return { range, clampedToRule };
}
