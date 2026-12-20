import { describe, expect, it } from 'vitest';
import { recordBase, temperatureReading } from './index';

const id = '0193f1e2-7a00-7abc-8def-0123456789ab';

describe('recordBase', () => {
  const base = {
    id,
    establishmentId: id,
    staffId: id,
    deviceId: id,
    recordedAt: '2026-12-20T11:42:00+01:00',
  };
  it('accepte un enregistrement simple', () => {
    expect(recordBase.safeParse(base).success).toBe(true);
  });
  it('exige une raison pour une correction', () => {
    expect(recordBase.safeParse({ ...base, correctsId: id }).success).toBe(false);
    expect(
      recordBase.safeParse({ ...base, correctsId: id, correctionReason: 'Erreur de saisie' })
        .success,
    ).toBe(true);
  });
});

describe('temperatureReading', () => {
  it('rejette une valeur absurde', () => {
    expect(temperatureReading.safeParse({ equipmentId: id, valueC: 400 }).success).toBe(false);
  });
});
