import { z } from 'zod';

/** Colonnes communes à tout enregistrement HACCP en ajout seul (DATA_MODEL §3.3). */
export const recordBase = z
  .object({
    id: z.uuid(),
    establishmentId: z.uuid(),
    staffId: z.uuid(),
    deviceId: z.uuid(),
    recordedAt: z.iso.datetime({ offset: true }),
    correctsId: z.uuid().optional(),
    correctionReason: z.string().trim().min(3).max(500).optional(),
    ruleVersionId: z.uuid().optional(),
    comment: z.string().trim().max(1000).optional(),
  })
  .refine((r) => !r.correctsId || !!r.correctionReason, {
    message: 'Une correction doit indiquer sa raison',
    path: ['correctionReason'],
  });

export const temperatureReading = z.object({
  equipmentId: z.uuid(),
  valueC: z.number().min(-60).max(120),
  source: z.enum(['manual', 'sensor']).default('manual'),
});

export const correctiveActionCode = z.enum([
  'moved_products',
  'door_closed_recheck',
  'products_discarded',
  'notified_manager',
  'other',
]);

export type RecordBase = z.infer<typeof recordBase>;
export type TemperatureReadingInput = z.infer<typeof temperatureReading>;
export type CorrectiveActionCode = z.infer<typeof correctiveActionCode>;
