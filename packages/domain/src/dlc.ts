/** DLC secondaire d'un produit ouvert ou préparé. La durée vient d'une règle validée (rules.ts). */

export interface SecondaryDlcRule {
  /** Durée de conservation après ouverture ou préparation, en heures. */
  durationHours: number;
}

export interface SecondaryDlcResult {
  useBy: Date;
  /** Vrai si la DLC d'origine du produit arrive avant la durée de la règle et l'a donc limitée. */
  limitedByPrimary: boolean;
}

const HOUR_MS = 3_600_000;

/**
 * Calcule la date limite après ouverture/préparation.
 * Elle ne dépasse jamais la date limite d'origine du produit, si elle est connue.
 */
export function computeSecondaryUseBy(
  openedOrMadeAt: Date,
  rule: SecondaryDlcRule,
  primaryUseBy?: Date,
): SecondaryDlcResult {
  if (!(rule.durationHours > 0)) throw new RangeError('Durée de règle invalide');
  if (Number.isNaN(openedOrMadeAt.getTime())) throw new RangeError('Date de préparation invalide');

  const byRule = new Date(openedOrMadeAt.getTime() + rule.durationHours * HOUR_MS);
  if (primaryUseBy && primaryUseBy.getTime() < byRule.getTime()) {
    return { useBy: new Date(primaryUseBy.getTime()), limitedByPrimary: true };
  }
  return { useBy: byRule, limitedByPrimary: false };
}

/** Vrai si le produit doit être consommé avant la fin de la journée de `now` (fuseau de l'appareil). */
export function isDueToday(useBy: Date, now: Date): boolean {
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  return useBy.getTime() <= endOfDay.getTime();
}
