/**
 * Écritures et lectures métier sur la base locale. Toute saisie est écrite d'abord ici,
 * dans une transaction qui l'ajoute aussi à la file d'envoi (ADR-005).
 */
import { and, asc, desc, eq, gte, inArray, isNull, lt } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import {
  effectiveRange,
  evaluateReading,
  resolveRule,
  type ReadingVerdict,
  type RegulatoryRule,
  type RuntimeEnv,
  type TemperatureRange,
} from '@pastille/domain';
import {
  correctiveAction,
  equipment,
  nonconformity,
  outbox,
  regulatoryRule,
  temperatureReading,
  type schema,
} from './schema';

export type LocalDb = BaseSQLiteDatabase<'sync', unknown, typeof schema>;
export type SyncedTable = 'temperature_reading' | 'nonconformity' | 'corrective_action';

export interface WriteContext {
  establishmentId: string;
  staffId: string;
  deviceId: string;
  env: RuntimeEnv;
  now: () => Date;
  newId: () => string;
}

export class NotFoundError extends Error {
  constructor(what: string) {
    super(`${what} introuvable`);
    this.name = 'NotFoundError';
  }
}

function enqueue(tx: LocalDb, table: SyncedTable, recordId: string, at: string) {
  tx.insert(outbox).values({ tableName: table, recordId, createdAt: at }).run();
}

function loadRules(db: LocalDb, key: string): RegulatoryRule<TemperatureRange>[] {
  return db
    .select()
    .from(regulatoryRule)
    .where(eq(regulatoryRule.key, key))
    .all()
    .map((r) => ({
      key: r.key,
      version: r.version,
      value: r.value as TemperatureRange,
      status: r.status,
      sourceTitle: r.sourceTitle,
      ...(r.sourceUrl ? { sourceUrl: r.sourceUrl } : {}),
      id: r.id,
    }));
}

export interface ReadingContext {
  equipmentName: string;
  range: TemperatureRange;
  ruleId: string;
  ruleSource: string;
  unvalidatedRule: boolean;
  clampedToRule: boolean;
}

/** Ce qu'il faut afficher avant la saisie : nom, plage applicable et origine de la règle. */
export function getReadingContext(
  db: LocalDb,
  equipmentId: string,
  env: RuntimeEnv,
): ReadingContext {
  const eqRow = db.select().from(equipment).where(eq(equipment.id, equipmentId)).get();
  if (!eqRow) throw new NotFoundError('Équipement');
  const rules = loadRules(db, eqRow.ruleKey);
  const resolved = resolveRule(rules, eqRow.ruleKey, env);
  const equipmentRange: TemperatureRange = {};
  if (eqRow.minC !== null) equipmentRange.minC = eqRow.minC;
  if (eqRow.maxC !== null) equipmentRange.maxC = eqRow.maxC;
  const { range, clampedToRule } = effectiveRange(resolved.rule.value, equipmentRange);
  return {
    equipmentName: eqRow.name,
    range,
    ruleId: (resolved.rule as RegulatoryRule<TemperatureRange> & { id: string }).id,
    ruleSource: resolved.rule.sourceTitle,
    unvalidatedRule: resolved.unvalidated,
    clampedToRule,
  };
}

export interface RecordTemperatureResult {
  readingId: string;
  verdict: ReadingVerdict;
  nonconformityId?: string;
  unvalidatedRule: boolean;
}

/** Enregistre un relevé ; hors seuil, ouvre une non-conformité dans la même transaction. */
export function recordTemperature(
  db: LocalDb,
  ctx: WriteContext,
  input: { equipmentId: string; valueC: number },
): RecordTemperatureResult {
  const reading = getReadingContext(db, input.equipmentId, ctx.env);
  const verdict = evaluateReading(input.valueC, reading.range);
  const at = ctx.now().toISOString();
  const readingId = ctx.newId();
  const nonconformityId = verdict === 'in_range' ? undefined : ctx.newId();

  db.transaction((tx) => {
    tx.insert(temperatureReading)
      .values({
        id: readingId,
        establishmentId: ctx.establishmentId,
        staffId: ctx.staffId,
        deviceId: ctx.deviceId,
        recordedAt: at,
        ruleId: reading.ruleId,
        equipmentId: input.equipmentId,
        valueC: Math.round(input.valueC * 10) / 10,
        inRange: verdict === 'in_range',
      })
      .run();
    enqueue(tx, 'temperature_reading', readingId, at);

    if (nonconformityId) {
      tx.insert(nonconformity)
        .values({
          id: nonconformityId,
          establishmentId: ctx.establishmentId,
          originTable: 'temperature_reading',
          originId: readingId,
          severity: 'major',
          description: `${reading.equipmentName} : ${input.valueC.toFixed(1).replace('.', ',')} °C, ${verdict === 'too_warm' ? 'au-dessus' : 'en dessous'} du seuil`,
          openedAt: at,
          openedBy: ctx.staffId,
        })
        .run();
      enqueue(tx, 'nonconformity', nonconformityId, at);
    }
  });

  return {
    readingId,
    verdict,
    unvalidatedRule: reading.unvalidatedRule,
    ...(nonconformityId ? { nonconformityId } : {}),
  };
}

export type ActionCode = (typeof correctiveAction.$inferInsert)['actionCode'];

export function addCorrectiveAction(
  db: LocalDb,
  ctx: WriteContext,
  input: { nonconformityId: string; actionCode: ActionCode; description?: string },
): string {
  const nc = db
    .select({ id: nonconformity.id })
    .from(nonconformity)
    .where(
      and(
        eq(nonconformity.id, input.nonconformityId),
        eq(nonconformity.establishmentId, ctx.establishmentId),
      ),
    )
    .get();
  if (!nc) throw new NotFoundError('Non-conformité');

  const id = ctx.newId();
  const at = ctx.now().toISOString();
  db.transaction((tx) => {
    tx.insert(correctiveAction)
      .values({
        id,
        establishmentId: ctx.establishmentId,
        nonconformityId: input.nonconformityId,
        staffId: ctx.staffId,
        actionCode: input.actionCode,
        description: input.description?.trim() || null,
        recordedAt: at,
      })
      .run();
    enqueue(tx, 'corrective_action', id, at);
  });
  return id;
}

export type TodayStatus = 'todo' | 'done' | 'alert';

export interface TodayItem {
  equipmentId: string;
  name: string;
  status: TodayStatus;
  lastValueC?: number;
  lastAt?: string;
  openNonconformityId?: string;
}

/**
 * Vue « Aujourd'hui » des relevés de température : un élément par équipement actif.
 * Hors seuil tant que la non-conformité du dernier relevé n'a reçu aucune action.
 */
export function getTodayTemperatures(
  db: LocalDb,
  establishmentId: string,
  day: { startIso: string; endIso: string },
): TodayItem[] {
  const items = db
    .select()
    .from(equipment)
    .where(and(eq(equipment.establishmentId, establishmentId), eq(equipment.active, true)))
    .orderBy(asc(equipment.name))
    .all()
    .filter((e) => e.kind !== 'fryer');

  const readings = db
    .select()
    .from(temperatureReading)
    .where(
      and(
        eq(temperatureReading.establishmentId, establishmentId),
        gte(temperatureReading.recordedAt, day.startIso),
        lt(temperatureReading.recordedAt, day.endIso),
      ),
    )
    .orderBy(desc(temperatureReading.recordedAt))
    .all();

  const latestByEquipment = new Map<string, (typeof readings)[number]>();
  for (const r of readings)
    if (!latestByEquipment.has(r.equipmentId)) latestByEquipment.set(r.equipmentId, r);

  const outOfRangeIds = [...latestByEquipment.values()].filter((r) => !r.inRange).map((r) => r.id);
  const ncs = outOfRangeIds.length
    ? db.select().from(nonconformity).where(inArray(nonconformity.originId, outOfRangeIds)).all()
    : [];
  const handled = new Set(
    ncs.length
      ? db
          .select({ nc: correctiveAction.nonconformityId })
          .from(correctiveAction)
          .where(
            inArray(
              correctiveAction.nonconformityId,
              ncs.map((n) => n.id),
            ),
          )
          .all()
          .map((a) => a.nc)
      : [],
  );
  const ncByReading = new Map(ncs.map((n) => [n.originId, n.id]));

  return items.map((e) => {
    const last = latestByEquipment.get(e.id);
    if (!last) return { equipmentId: e.id, name: e.name, status: 'todo' as const };
    const ncId = ncByReading.get(last.id);
    const open = !last.inRange && ncId !== undefined && !handled.has(ncId);
    return {
      equipmentId: e.id,
      name: e.name,
      status: open ? ('alert' as const) : ('done' as const),
      lastValueC: last.valueC,
      lastAt: last.recordedAt,
      ...(open && ncId ? { openNonconformityId: ncId } : {}),
    };
  });
}

export function pendingOutboxCount(db: LocalDb): number {
  return db.select({ seq: outbox.seq }).from(outbox).where(isNull(outbox.sentAt)).all().length;
}

export function getNonconformity(db: LocalDb, establishmentId: string, id: string) {
  const nc = db
    .select()
    .from(nonconformity)
    .where(and(eq(nonconformity.id, id), eq(nonconformity.establishmentId, establishmentId)))
    .get();
  if (!nc) throw new NotFoundError('Non-conformité');
  return nc;
}
