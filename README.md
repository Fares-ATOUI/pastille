# Pastille HACCP

Application HACCP pour la restauration indépendante : relevés de température, réceptions, traçabilité par photo, DLC secondaires, nettoyage, non-conformités et mode contrôle.

- **App mobile** (iOS, Android) : `apps/mobile` — React Native + Expo
- **Console web du gérant** : `apps/console` — React + Vite
- **Règles métier** : `packages/domain` — TypeScript pur, testé
- **Schémas partagés** : `packages/schemas` — Zod
- **Design tokens** : `packages/tokens` — TS (mobile) et CSS (console)
- **Base de données** : `supabase/` — migrations SQL, sécurité par ligne, tests sur Postgres embarqué
- **Marque** : `brand/`
- **Cadrage** : `docs/` (PRD, architecture, modèle de données, décisions, tâches)

## Démarrer

```bash
pnpm install
pnpm check                         # lint, types, tests, builds
pnpm --filter @pastille/mobile start
pnpm --filter @pastille/console dev
```

Conventions et règles permanentes : `CLAUDE.md`.

> **Données de démonstration.** Les seuils et durées affichés viennent de règles non validées. En production, seules les règles sanitaires validées s'appliquent (ADR-009).
