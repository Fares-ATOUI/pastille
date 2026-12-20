import { evaluateReading } from '@pastille/domain';

/**
 * Squelette de la console gérant. DONNÉES DE DÉMONSTRATION : seuils non validés (ADR-009).
 * Les vraies données viendront de Supabase (tâches P3-04 et suivantes).
 */
const demoReadings = [
  { equipment: 'Chambre froide', valueC: 2.8 },
  { equipment: 'Vitrine desserts', valueC: 7.2 },
  { equipment: 'Frigo pizza', valueC: 3.5 },
];
const demoRange = { minC: 0, maxC: 4 };

export default function App() {
  const alerts = demoReadings.filter((r) => evaluateReading(r.valueC, demoRange) !== 'in_range');

  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: 'var(--pa-space-8)' }}>
      <p style={{ margin: 0, color: 'var(--pa-color-text-muted)' }}>Café des Pins · démo</p>
      <h1 style={{ margin: '4px 0 24px', color: 'var(--pa-color-primary)' }}>Tableau de bord</h1>
      <p
        role="note"
        style={{
          background: 'var(--pa-color-todo-bg)',
          color: 'var(--pa-color-todo-text)',
          padding: 'var(--pa-space-3)',
          borderRadius: 'var(--pa-radius-sm)',
        }}
      >
        Démo : seuils issus de règles non validées.
      </p>
      <section
        style={{
          background: 'var(--pa-color-surface)',
          borderRadius: 'var(--pa-radius-lg)',
          padding: 'var(--pa-space-6)',
          border: alerts.length
            ? '2px solid var(--pa-color-alert)'
            : '1px solid var(--pa-color-border)',
        }}
      >
        <h2 style={{ marginTop: 0 }}>Hors seuil aujourd&apos;hui : {alerts.length}</h2>
        <ul>
          {alerts.map((a) => (
            <li key={a.equipment}>
              {a.equipment} · {a.valueC.toLocaleString('fr-FR')} °C
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
