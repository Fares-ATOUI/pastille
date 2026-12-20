/**
 * Référentiel réglementaire (ADR-009).
 * Aucune valeur sanitaire n'est codée en dur : elles viennent de règles sourcées et versionnées.
 * En production, seules les règles au statut `validated` sont utilisables.
 */

export type RuleStatus = 'draft' | 'validated' | 'retired';
export type RuntimeEnv = 'production' | 'demo' | 'development';

export interface RegulatoryRule<V = unknown> {
  key: string;
  version: number;
  value: V;
  status: RuleStatus;
  sourceTitle: string;
  sourceUrl?: string;
}

export interface ResolvedRule<V> {
  rule: RegulatoryRule<V>;
  /** Vrai si la règle n'est pas validée : l'interface doit afficher le bandeau « valeur non validée ». */
  unvalidated: boolean;
}

export class RuleUnavailableError extends Error {
  readonly key: string;
  readonly env: RuntimeEnv;

  constructor(key: string, env: RuntimeEnv) {
    super(`Aucune règle utilisable pour « ${key} » en environnement ${env}.`);
    this.name = 'RuleUnavailableError';
    this.key = key;
    this.env = env;
  }
}

/**
 * Choisit la règle à appliquer pour une clé : la version validée la plus récente.
 * Hors production, à défaut de règle validée, la dernière version brouillon est acceptée et signalée.
 */
export function resolveRule<V>(
  rules: readonly RegulatoryRule<V>[],
  key: string,
  env: RuntimeEnv,
): ResolvedRule<V> {
  const candidates = rules
    .filter((r) => r.key === key && r.status !== 'retired')
    .sort((a, b) => b.version - a.version);

  const validated = candidates.find((r) => r.status === 'validated');
  if (validated) return { rule: validated, unvalidated: false };

  if (env !== 'production') {
    const draft = candidates.find((r) => r.status === 'draft');
    if (draft) return { rule: draft, unvalidated: true };
  }
  throw new RuleUnavailableError(key, env);
}
