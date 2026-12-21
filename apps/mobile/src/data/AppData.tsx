/**
 * Ouverture de la base locale, migrations, données de démo et contexte de saisie.
 * Tout ce qui est saisi est écrit ici d'abord (hors ligne par défaut).
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as Crypto from 'expo-crypto';
import { uuidv7 } from '@pastille/domain';
import {
  migrate,
  pendingOutboxCount,
  schema,
  seedDemo,
  type DemoIds,
  type LocalDb,
  type WriteContext,
} from '@pastille/local-db';

const newId = () => uuidv7((bytes) => Crypto.getRandomValues(bytes));

interface AppData {
  db: LocalDb;
  demo: DemoIds;
  staffId: string;
  setStaffId: (id: string) => void;
  ctx: WriteContext;
  /** Change après chaque écriture : les écrans s'en servent pour se rafraîchir. */
  revision: number;
  afterWrite: () => void;
  pending: number;
}

const Ctx = createContext<AppData | null>(null);

function openLocalDb(): { db: LocalDb; demo: DemoIds } {
  const sqlite = openDatabaseSync('pastille.db');
  migrate({
    exec: (sql) => sqlite.execSync(sql),
    scalar: (sql) => {
      const row = sqlite.getFirstSync<Record<string, unknown>>(sql);
      return row ? Object.values(row)[0] : undefined;
    },
  });
  // Le pilote Expo est en mode synchrone, comme le type attendu par la base locale.
  const db = drizzle(sqlite, { schema }) as unknown as LocalDb;
  return { db, demo: seedDemo(db, newId) };
}

let opened: { db: LocalDb; demo: DemoIds } | undefined;

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [{ db, demo }] = useState(() => (opened ??= openLocalDb()));
  const [staffId, setStaffId] = useState(() => demo.staff[0]?.id ?? '');
  const [revision, setRevision] = useState(0);
  const afterWrite = useCallback(() => setRevision((r) => r + 1), []);

  const value = useMemo<AppData>(
    () => ({
      db,
      demo,
      staffId,
      setStaffId,
      revision,
      afterWrite,
      pending: pendingOutboxCount(db),
      ctx: {
        establishmentId: demo.establishmentId,
        deviceId: demo.deviceId,
        staffId,
        env: 'demo',
        now: () => new Date(),
        newId,
      },
    }),
    // `revision` force le recalcul du nombre d'éléments en attente après chaque écriture.
    [db, demo, staffId, revision, afterWrite],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const value = useContext(Ctx);
  if (!value) throw new Error('useAppData doit être utilisé sous AppDataProvider');
  return value;
}
