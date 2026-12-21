/**
 * DONNÉES DE DÉMONSTRATION — établissement fictif « Café des Pins ».
 * Les règles sont au statut `draft` avec une source explicite « valeur de démonstration » :
 * elles ne s'appliquent jamais en production (ADR-009).
 */
import { eq } from 'drizzle-orm';
import { device, equipment, establishment, regulatoryRule, staffMember } from './schema';
import type { LocalDb } from './repository';

export interface DemoIds {
  establishmentId: string;
  deviceId: string;
  staff: { id: string; firstName: string }[];
}

const DEMO_SOURCE = 'Valeur de démonstration — non validée, ne pas utiliser en production';

export function seedDemo(db: LocalDb, newId: () => string): DemoIds {
  const existing = db.select().from(establishment).where(eq(establishment.isDemo, true)).get();
  if (existing) {
    const dev = db.select().from(device).where(eq(device.establishmentId, existing.id)).get();
    const staff = db
      .select({ id: staffMember.id, firstName: staffMember.firstName })
      .from(staffMember)
      .where(eq(staffMember.establishmentId, existing.id))
      .all();
    if (!dev) throw new Error('Démo incomplète : appareil manquant');
    return { establishmentId: existing.id, deviceId: dev.id, staff };
  }

  const establishmentId = newId();
  const deviceId = newId();
  const staff = [
    { id: newId(), firstName: 'Karim', role: 'cook' as const },
    { id: newId(), firstName: 'Inès', role: 'seasonal' as const },
    { id: newId(), firstName: 'Fares', role: 'manager' as const },
  ];

  db.transaction((tx) => {
    tx.insert(establishment)
      .values({ id: establishmentId, name: 'Café des Pins', isDemo: true })
      .run();
    tx.insert(regulatoryRule)
      .values([
        {
          id: newId(),
          key: 'demo.storage.chilled',
          version: 1,
          value: { minC: 0, maxC: 4 },
          status: 'draft',
          sourceTitle: DEMO_SOURCE,
        },
        {
          id: newId(),
          key: 'demo.storage.frozen',
          version: 1,
          value: { maxC: -18 },
          status: 'draft',
          sourceTitle: DEMO_SOURCE,
        },
      ])
      .run();
    tx.insert(device).values({ id: deviceId, establishmentId, label: 'Cet appareil' }).run();
    tx.insert(staffMember)
      .values(staff.map((s) => ({ ...s, establishmentId })))
      .run();
    tx.insert(equipment)
      .values([
        {
          id: newId(),
          establishmentId,
          name: 'Chambre froide',
          kind: 'cold_room',
          ruleKey: 'demo.storage.chilled',
        },
        {
          id: newId(),
          establishmentId,
          name: 'Frigo pizza',
          kind: 'fridge',
          ruleKey: 'demo.storage.chilled',
        },
        {
          id: newId(),
          establishmentId,
          name: 'Vitrine desserts',
          kind: 'display',
          ruleKey: 'demo.storage.chilled',
        },
        {
          id: newId(),
          establishmentId,
          name: 'Congélateur',
          kind: 'freezer',
          ruleKey: 'demo.storage.frozen',
        },
      ])
      .run();
  });

  return {
    establishmentId,
    deviceId,
    staff: staff.map(({ id, firstName }) => ({ id, firstName })),
  };
}
