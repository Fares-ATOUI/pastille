/** Refroidissement rapide : évaluation d'un cycle selon une règle validée (rules.ts). */

export interface CoolingRule {
  /** Température de départ attendue (°C) : le cycle doit commencer à cette température ou au-dessus. */
  fromC: number;
  /** Température à atteindre (°C) : la fin du cycle doit être à cette température ou en dessous. */
  toC: number;
  /** Durée maximale en minutes pour passer de `fromC` à `toC`. */
  maxMinutes: number;
}

export interface CoolingPoint {
  at: Date;
  tempC: number;
}

export type CoolingIssue =
  'started_below_from' | 'not_cold_enough' | 'too_slow' | 'end_before_start';

export interface CoolingVerdict {
  compliant: boolean;
  durationMinutes: number;
  issues: CoolingIssue[];
}

export function evaluateCooling(
  start: CoolingPoint,
  end: CoolingPoint,
  rule: CoolingRule,
): CoolingVerdict {
  const durationMinutes = (end.at.getTime() - start.at.getTime()) / 60_000;
  const issues: CoolingIssue[] = [];

  if (durationMinutes < 0) issues.push('end_before_start');
  if (start.tempC < rule.fromC) issues.push('started_below_from');
  if (end.tempC > rule.toC) issues.push('not_cold_enough');
  if (durationMinutes > rule.maxMinutes) issues.push('too_slow');

  return { compliant: issues.length === 0, durationMinutes: Math.max(0, durationMinutes), issues };
}
