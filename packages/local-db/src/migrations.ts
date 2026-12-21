/**
 * Migrations de la base locale, numérotées par PRAGMA user_version.
 * Une migration publiée n'est jamais modifiée : on en ajoute une nouvelle.
 */

export interface SqlExecutor {
  /** Exécute un ou plusieurs ordres SQL sans résultat. */
  exec(sql: string): void;
  /** Lit une valeur scalaire. */
  scalar(sql: string): unknown;
}

const appendOnly = (table: string) => `
CREATE TRIGGER ${table}_no_update BEFORE UPDATE ON ${table}
BEGIN SELECT RAISE(ABORT, 'Enregistrement HACCP en ajout seul'); END;
CREATE TRIGGER ${table}_no_delete BEFORE DELETE ON ${table}
BEGIN SELECT RAISE(ABORT, 'Enregistrement HACCP en ajout seul'); END;`;

export const migrations: readonly string[] = [
  // 1 — schéma initial
  `
CREATE TABLE establishment (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE regulatory_rule (
  id TEXT PRIMARY KEY NOT NULL,
  key TEXT NOT NULL,
  version INTEGER NOT NULL,
  value TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft','validated','retired')),
  source_title TEXT NOT NULL,
  source_url TEXT,
  UNIQUE (key, version)
);
CREATE TABLE staff_member (
  id TEXT PRIMARY KEY NOT NULL,
  establishment_id TEXT NOT NULL REFERENCES establishment(id),
  first_name TEXT NOT NULL,
  role TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE device (
  id TEXT PRIMARY KEY NOT NULL,
  establishment_id TEXT NOT NULL REFERENCES establishment(id),
  label TEXT NOT NULL
);
CREATE TABLE equipment (
  id TEXT PRIMARY KEY NOT NULL,
  establishment_id TEXT NOT NULL REFERENCES establishment(id),
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  rule_key TEXT NOT NULL,
  min_c REAL,
  max_c REAL,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE temperature_reading (
  id TEXT PRIMARY KEY NOT NULL,
  establishment_id TEXT NOT NULL REFERENCES establishment(id),
  staff_id TEXT NOT NULL REFERENCES staff_member(id),
  device_id TEXT NOT NULL REFERENCES device(id),
  recorded_at TEXT NOT NULL,
  corrects_id TEXT REFERENCES temperature_reading(id),
  correction_reason TEXT,
  rule_id TEXT NOT NULL REFERENCES regulatory_rule(id),
  equipment_id TEXT NOT NULL REFERENCES equipment(id),
  value_c REAL NOT NULL CHECK (value_c BETWEEN -60 AND 120),
  in_range INTEGER NOT NULL,
  CHECK (corrects_id IS NULL OR length(trim(coalesce(correction_reason,''))) >= 3)
);
CREATE INDEX temperature_reading_day ON temperature_reading (establishment_id, recorded_at);
CREATE TABLE nonconformity (
  id TEXT PRIMARY KEY NOT NULL,
  establishment_id TEXT NOT NULL REFERENCES establishment(id),
  origin_table TEXT,
  origin_id TEXT,
  severity TEXT NOT NULL CHECK (severity IN ('minor','major')),
  description TEXT NOT NULL,
  opened_at TEXT NOT NULL,
  opened_by TEXT NOT NULL REFERENCES staff_member(id)
);
CREATE TABLE corrective_action (
  id TEXT PRIMARY KEY NOT NULL,
  establishment_id TEXT NOT NULL REFERENCES establishment(id),
  nonconformity_id TEXT NOT NULL REFERENCES nonconformity(id),
  staff_id TEXT NOT NULL REFERENCES staff_member(id),
  action_code TEXT NOT NULL,
  description TEXT,
  recorded_at TEXT NOT NULL
);
CREATE TABLE outbox (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  sent_at TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  UNIQUE (table_name, record_id)
);
${appendOnly('temperature_reading')}
${appendOnly('nonconformity')}
${appendOnly('corrective_action')}
`,
];

/** Applique les migrations manquantes. Retourne la version atteinte. */
export function migrate(db: SqlExecutor): number {
  const current = Number(db.scalar('PRAGMA user_version') ?? 0);
  db.exec('PRAGMA foreign_keys = ON');
  for (let v = current; v < migrations.length; v++) {
    db.exec('BEGIN');
    try {
      db.exec(migrations[v] as string);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  return migrations.length;
}
