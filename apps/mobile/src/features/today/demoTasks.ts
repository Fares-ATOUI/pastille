import { evaluateReading, type ReadingVerdict, type TemperatureRange } from '@pastille/domain';

/**
 * DONNÉES DE DÉMONSTRATION (établissement fictif « Café des Pins »).
 * Les plages de température sont des valeurs de démo, pas des règles validées :
 * l'écran affiche le bandeau « valeur non validée » (ADR-009).
 */
export type TaskState = 'done' | 'todo' | 'alert';

export interface DemoTask {
  id: string;
  moment: 'opening' | 'service' | 'closing';
  title: string;
  detail: string;
  state: TaskState;
}

interface DemoReading {
  equipment: string;
  valueC: number;
  range: TemperatureRange;
  at: string;
  by: string;
}

const readings: DemoReading[] = [
  {
    equipment: 'Chambre froide',
    valueC: 2.8,
    range: { minC: 0, maxC: 4 },
    at: '08:04',
    by: 'Karim',
  },
  {
    equipment: 'Vitrine desserts',
    valueC: 7.2,
    range: { minC: 0, maxC: 4 },
    at: '11:46',
    by: 'Karim',
  },
];

function stateFromVerdict(v: ReadingVerdict): TaskState {
  return v === 'in_range' ? 'done' : 'alert';
}

export const demoTasks: DemoTask[] = [
  ...readings.map((r, i) => {
    const verdict = evaluateReading(r.valueC, r.range);
    return {
      id: `reading-${i}`,
      moment: i === 0 ? ('opening' as const) : ('service' as const),
      title: `${r.equipment} · ${r.valueC.toLocaleString('fr-FR')} °C`,
      detail: verdict === 'in_range' ? `${r.at}, ${r.by}` : 'Hors seuil · action à faire',
      state: stateFromVerdict(verdict),
    };
  }),
  {
    id: 'frigo-pizza',
    moment: 'service',
    title: 'Frigo pizza',
    detail: 'Température · à faire avant 12:00',
    state: 'todo',
  },
  {
    id: 'plan-travail',
    moment: 'closing',
    title: 'Plan de travail pâte',
    detail: 'Nettoyage · après le service',
    state: 'todo',
  },
];
