/** Formats d'affichage français (fuseau de l'appareil). */
export function formatTemp(valueC: number): string {
  return valueC.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatRange(range: { minC?: number; maxC?: number }): string {
  const signed = (v: number) => (v > 0 ? `+${formatTemp(v)}` : formatTemp(v));
  if (range.minC !== undefined && range.maxC !== undefined)
    return `${signed(range.minC)} à ${signed(range.maxC)} °C`;
  if (range.maxC !== undefined) return `${signed(range.maxC)} °C maxi`;
  if (range.minC !== undefined) return `${signed(range.minC)} °C mini`;
  return '—';
}

/** Début et fin de la journée locale, en ISO UTC (comparables aux horodatages enregistrés). */
export function localDayBounds(now: Date): { startIso: string; endIso: string } {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

/** Lit une saisie « 3,5 » ou « -18 ». Retourne undefined si elle n'est pas un nombre. */
export function parseTemp(input: string): number | undefined {
  if (!/^-?\d{1,3}(,\d)?$/.test(input)) return undefined;
  const value = Number(input.replace(',', '.'));
  return Number.isFinite(value) ? value : undefined;
}
