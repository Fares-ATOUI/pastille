/**
 * Base locale SQLite de l'appareil (DATA_MODEL.md §5). Même vocabulaire que la base serveur, simplifié.
 * Les enregistrements HACCP sont en ajout seul ; seule la table `outbox` (comptabilité de synchro) évolue.
 */
import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const establishment = sqliteTable('establishment', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  isDemo: integer('is_demo', { mode: 'boolean' }).notNull().default(false),
});

export const regulatoryRule = sqliteTable('regulatory_rule', {
  id: text('id').primaryKey(),
  key: text('key').notNull(),
  version: integer('version').notNull(),
  value: text('value', { mode: 'json' }).notNull(),
  status: text('status', { enum: ['draft', 'validated', 'retired'] }).notNull(),
  sourceTitle: text('source_title').notNull(),
  sourceUrl: text('source_url'),
});

export const staffMember = sqliteTable('staff_member', {
  id: text('id').primaryKey(),
  establishmentId: text('establishment_id').notNull(),
  firstName: text('first_name').notNull(),
  role: text('role', { enum: ['manager', 'cook', 'seasonal', 'other'] }).notNull(),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
});

export const device = sqliteTable('device', {
  id: text('id').primaryKey(),
  establishmentId: text('establishment_id').notNull(),
  label: text('label').notNull(),
});

export const equipment = sqliteTable('equipment', {
  id: text('id').primaryKey(),
  establishmentId: text('establishment_id').notNull(),
  name: text('name').notNull(),
  kind: text('kind', {
    enum: ['fridge', 'cold_room', 'freezer', 'display', 'hot_holding', 'fryer'],
  }).notNull(),
  ruleKey: text('rule_key').notNull(),
  minC: real('min_c'),
  maxC: real('max_c'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
});

export const temperatureReading = sqliteTable('temperature_reading', {
  id: text('id').primaryKey(),
  establishmentId: text('establishment_id').notNull(),
  staffId: text('staff_id').notNull(),
  deviceId: text('device_id').notNull(),
  recordedAt: text('recorded_at').notNull(),
  correctsId: text('corrects_id'),
  correctionReason: text('correction_reason'),
  ruleId: text('rule_id').notNull(),
  equipmentId: text('equipment_id').notNull(),
  valueC: real('value_c').notNull(),
  inRange: integer('in_range', { mode: 'boolean' }).notNull(),
});

export const nonconformity = sqliteTable('nonconformity', {
  id: text('id').primaryKey(),
  establishmentId: text('establishment_id').notNull(),
  originTable: text('origin_table'),
  originId: text('origin_id'),
  severity: text('severity', { enum: ['minor', 'major'] }).notNull(),
  description: text('description').notNull(),
  openedAt: text('opened_at').notNull(),
  openedBy: text('opened_by').notNull(),
});

export const correctiveAction = sqliteTable('corrective_action', {
  id: text('id').primaryKey(),
  establishmentId: text('establishment_id').notNull(),
  nonconformityId: text('nonconformity_id').notNull(),
  staffId: text('staff_id').notNull(),
  actionCode: text('action_code', {
    enum: [
      'moved_products',
      'door_closed_recheck',
      'products_discarded',
      'notified_manager',
      'other',
      'closed',
    ],
  }).notNull(),
  description: text('description'),
  recordedAt: text('recorded_at').notNull(),
});

/** File d'envoi vers le serveur (ADR-005). Une ligne par enregistrement créé sur l'appareil. */
export const outbox = sqliteTable('outbox', {
  seq: integer('seq').primaryKey({ autoIncrement: true }),
  tableName: text('table_name').notNull(),
  recordId: text('record_id').notNull(),
  createdAt: text('created_at').notNull(),
  sentAt: text('sent_at'),
  attempts: integer('attempts').notNull().default(0),
  lastError: text('last_error'),
});

export const schema = {
  establishment,
  regulatoryRule,
  staffMember,
  device,
  equipment,
  temperatureReading,
  nonconformity,
  correctiveAction,
  outbox,
};
