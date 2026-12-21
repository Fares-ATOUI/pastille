import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { beforeEach, describe, expect, it } from 'vitest';
import { RuleUnavailableError } from '@pastille/domain';
import {
  addCorrectiveAction,
  getReadingContext,
  getTodayTemperatures,
  migrate,
  pendingOutboxCount,
  pushOutbox,
  recordTemperature,
  schema,
  seedDemo,
  equipment as equipmentTable,
  type LocalDb,
  type SyncedTable,
  type WriteContext,
} from './index';

function openDb() {
  const sqlite = new Database(':memory:');
  migrate({
    exec: (sql) => sqlite.exec(sql),
    scalar: (sql) => Object.values(sqlite.prepare(sql).get() as object)[0],
  });
  return { sqlite, db: drizzle(sqlite, { schema }) as unknown as LocalDb };
}

let counter = 0;
const newId = () => `00000000-0000-7000-8000-${String(++counter).padStart(12, '0')}`;
const now = () => new Date('2026-12-20T10:46:00.000Z');
const day = { startIso: '2026-12-19T23:00:00.000Z', endIso: '2026-12-20T23:00:00.000Z' };

let db: LocalDb;
let sqlite: Database.Database;
let ctx: WriteContext;
let eqIds: Record<string, string>;

beforeEach(() => {
  ({ db, sqlite } = openDb());
  const demo = seedDemo(db, newId);
  ctx = {
    establishmentId: demo.establishmentId,
    staffId: demo.staff[0]!.id,
    deviceId: demo.deviceId,
    env: 'demo',
    now,
    newId,
  };
  eqIds = Object.fromEntries(
    db
      .select()
      .from(equipmentTable)
      .all()
      .map((e) => [e.name, e.id]),
  );
});

describe('migrations', () => {
  it('sont idempotentes', () => {
    const exec = {
      exec: (s: string) => sqlite.exec(s),
      scalar: (s: string) => Object.values(sqlite.prepare(s).get() as object)[0],
    };
    expect(migrate(exec)).toBe(1);
    expect(migrate(exec)).toBe(1);
  });
  it('interdisent la modification et la suppression des relevés', () => {
    recordTemperature(db, ctx, { equipmentId: eqIds['Frigo pizza']!, valueC: 3.5 });
    expect(() => sqlite.exec('UPDATE temperature_reading SET value_c = 1')).toThrow(/ajout seul/);
    expect(() => sqlite.exec('DELETE FROM temperature_reading')).toThrow(/ajout seul/);
  });
});

describe('relevés de température', () => {
  it('un relevé conforme ne crée pas de non-conformité', () => {
    const r = recordTemperature(db, ctx, { equipmentId: eqIds['Frigo pizza']!, valueC: 3.5 });
    expect(r.verdict).toBe('in_range');
    expect(r.nonconformityId).toBeUndefined();
    expect(r.unvalidatedRule).toBe(true);
    expect(pendingOutboxCount(db)).toBe(1);
  });

  it('un relevé hors seuil ouvre une non-conformité, fermée par une action', () => {
    const r = recordTemperature(db, ctx, { equipmentId: eqIds['Vitrine desserts']!, valueC: 7.2 });
    expect(r.verdict).toBe('too_warm');
    expect(r.nonconformityId).toBeDefined();
    let vitrine = getTodayTemperatures(db, ctx.establishmentId, day).find(
      (i) => i.name === 'Vitrine desserts',
    );
    expect(vitrine?.status).toBe('alert');

    addCorrectiveAction(db, ctx, {
      nonconformityId: r.nonconformityId!,
      actionCode: 'moved_products',
    });
    vitrine = getTodayTemperatures(db, ctx.establishmentId, day).find(
      (i) => i.name === 'Vitrine desserts',
    );
    expect(vitrine?.status).toBe('done');
    expect(pendingOutboxCount(db)).toBe(3);
  });

  it("indique « à faire » pour un équipement sans relevé aujourd'hui", () => {
    const items = getTodayTemperatures(db, ctx.establishmentId, day);
    expect(items).toHaveLength(4);
    expect(items.every((i) => i.status === 'todo')).toBe(true);
  });

  it('applique la règle du congélateur', () => {
    expect(
      recordTemperature(db, ctx, { equipmentId: eqIds['Congélateur']!, valueC: -12 }).verdict,
    ).toBe('too_warm');
  });

  it('refuse en production une règle non validée', () => {
    expect(() => getReadingContext(db, eqIds['Frigo pizza']!, 'production')).toThrow(
      RuleUnavailableError,
    );
  });

  it("refuse une action sur une non-conformité d'un autre établissement", () => {
    const r = recordTemperature(db, ctx, { equipmentId: eqIds['Vitrine desserts']!, valueC: 9 });
    expect(() =>
      addCorrectiveAction(
        db,
        { ...ctx, establishmentId: 'autre' },
        { nonconformityId: r.nonconformityId!, actionCode: 'other' },
      ),
    ).toThrow(/introuvable/);
  });
});

describe('synchronisation', () => {
  it("envoie dans l'ordre et vide la file", async () => {
    const r = recordTemperature(db, ctx, { equipmentId: eqIds['Vitrine desserts']!, valueC: 8 });
    addCorrectiveAction(db, ctx, {
      nonconformityId: r.nonconformityId!,
      actionCode: 'products_discarded',
    });
    const received: SyncedTable[] = [];
    const res = await pushOutbox(db, { push: async (t) => void received.push(t) }, { now });
    expect(res).toEqual({ sent: 3 });
    expect(received).toEqual(['temperature_reading', 'nonconformity', 'corrective_action']);
    expect(pendingOutboxCount(db)).toBe(0);
  });

  it("s'arrête à la première erreur et réessaie plus tard sans perte", async () => {
    recordTemperature(db, ctx, { equipmentId: eqIds['Frigo pizza']!, valueC: 3 });
    recordTemperature(db, ctx, { equipmentId: eqIds['Chambre froide']!, valueC: 2 });
    let fail = true;
    const transport = {
      push: async () => {
        if (fail) throw new Error('Hors ligne');
      },
    };
    expect(await pushOutbox(db, transport, { now })).toEqual({ sent: 0, error: 'Hors ligne' });
    expect(pendingOutboxCount(db)).toBe(2);
    fail = false;
    expect(await pushOutbox(db, transport, { now })).toEqual({ sent: 2 });
  });
});
