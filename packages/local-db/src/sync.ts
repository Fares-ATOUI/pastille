/**
 * Envoi de la file locale vers le serveur (ADR-005).
 * Le serveur insère de façon idempotente (même id = déjà reçu) : renvoyer un élément est sans danger.
 * On s'arrête à la première erreur pour garder l'ordre d'envoi (une action n'arrive jamais avant sa NC).
 */
import { asc, eq, isNull, sql } from 'drizzle-orm';
import { correctiveAction, nonconformity, outbox, temperatureReading } from './schema';
import type { LocalDb, SyncedTable } from './repository';

export interface SyncTransport {
  /** Envoie un enregistrement. Doit réussir si le serveur l'a déjà (insertion idempotente). */
  push(table: SyncedTable, record: Record<string, unknown>): Promise<void>;
}

export interface PushResult {
  sent: number;
  /** Message d'erreur si l'envoi s'est arrêté avant la fin. */
  error?: string;
}

function loadRecord(
  db: LocalDb,
  table: SyncedTable,
  id: string,
): Record<string, unknown> | undefined {
  switch (table) {
    case 'temperature_reading':
      return db.select().from(temperatureReading).where(eq(temperatureReading.id, id)).get();
    case 'nonconformity':
      return db.select().from(nonconformity).where(eq(nonconformity.id, id)).get();
    case 'corrective_action':
      return db.select().from(correctiveAction).where(eq(correctiveAction.id, id)).get();
  }
}

export async function pushOutbox(
  db: LocalDb,
  transport: SyncTransport,
  options: { now: () => Date; batchSize?: number },
): Promise<PushResult> {
  const pending = db
    .select()
    .from(outbox)
    .where(isNull(outbox.sentAt))
    .orderBy(asc(outbox.seq))
    .limit(options.batchSize ?? 100)
    .all();

  let sent = 0;
  for (const item of pending) {
    const table = item.tableName as SyncedTable;
    const record = loadRecord(db, table, item.recordId);
    try {
      if (!record) throw new Error(`Enregistrement ${item.recordId} absent de ${table}`);
      await transport.push(table, record);
      db.update(outbox)
        .set({ sentAt: options.now().toISOString(), lastError: null })
        .where(eq(outbox.seq, item.seq))
        .run();
      sent++;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      db.update(outbox)
        .set({ attempts: sql`${outbox.attempts} + 1`, lastError: message })
        .where(eq(outbox.seq, item.seq))
        .run();
      return { sent, error: message };
    }
  }
  return { sent };
}
