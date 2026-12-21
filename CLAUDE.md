# CLAUDE.md — Pastille HACCP

Conventions et contraintes permanentes du projet. À lire avant toute tâche.

## Projet

Application HACCP mobile (iOS, Android) en React Native + Expo, et console web gérant en React, pour la restauration indépendante française. Marque : Pastille. Documents de référence dans `docs/` : PRD.md, ARCHITECTURE.md, DATA_MODEL.md, TASKS.md, DECISIONS.md.

## Règles de travail

- Travailler tâche par tâche (docs/TASKS.md). Mettre à jour docs/TASKS.md à chaque tâche terminée.
- Définir les critères d'acceptation avant d'implémenter une fonctionnalité.
- Aucune dépendance majeure ni fonctionnalité hors périmètre sans accord du fondateur.
- Toute décision structurante → nouvelle ADR dans docs/DECISIONS.md.
- Signaler explicitement ce qui est simulé, incomplet ou non testé.
- Simplicité et fiabilité avant sophistication.
- Fin de phase : rapport (fait, tests, risques, décisions à valider).

## Règles sanitaires

- **Aucune valeur réglementaire en dur** (seuils, durées, règles de DLC, conservation). Toujours via `regulatory_rule`.
- En production, seules les règles au statut `validated` sont utilisées.
- Toute affirmation réglementaire incertaine est signalée avec la source à vérifier.

## Données

- Enregistrements HACCP en **ajout seul** : jamais d'UPDATE ni de DELETE ; une correction = nouvel enregistrement avec `corrects_id` et `correction_reason`.
- Identifiants uuid v7 générés sur l'appareil ; insertions idempotentes.
- Toute table métier porte `establishment_id` et est protégée par RLS ; un test d'isolation accompagne chaque nouvelle table.
- Données de démonstration uniquement dans une organisation `is_demo = true`.

## Code

- TypeScript `strict` partout, pas de `any` sans commentaire justifiant.
- App mobile : React Native + Expo (Expo Router), composants fonctionnels, FlashList pour toute liste, Reanimated pour les animations.
- Console web : React + Vite.
- Logique métier pure dans `packages/domain/` (sans React, sans base, sans réseau), testée unitairement.
- Les écrans lisent la base locale SQLite (Drizzle) ; Zustand seulement pour l'état d'écran.
- Aucune chaîne visible en dur : tout passe par i18next (`fr` au MVP).
- Chaque écran gère quatre états : chargement, erreur, vide, hors ligne.
- Cibles tactiles ≥ 56 px ; aucune information portée par la seule couleur.
- Nommage : composants `PascalCase.tsx`, fichiers TS `camelCase.ts`, tables et colonnes SQL `snake_case` en anglais, textes d'interface en français.

## Sécurité

- Jamais de secret, identifiant ou clé API dans le code ou l'historique Git. Variables d'environnement ; `.env.example` sans valeurs.
- PIN hachés (argon2id), jamais journalisés.
- Buckets de stockage privés, URL signées courtes.

## Commandes

```
pnpm lint        # ESLint + Prettier, tout le monorepo
pnpm typecheck   # tsc --noEmit, tout le monorepo
pnpm test        # Vitest (domain, schemas, local-db sur SQLite) + tests SQL (supabase, PGlite)
pnpm build       # build de la console + paquet JS Android (Hermes) de l'app
pnpm check       # les quatre à la suite
```

Après chaque tâche : `lint`, `typecheck`, `test`, `build`. Une fonctionnalité dont un test échoue n'est pas terminée.

## Expo

- Lire `apps/mobile/AGENTS.md` avant de toucher à une API Expo : la documentation versionnée prime sur les souvenirs.
- Ajouter une dépendance mobile avec `npx expo install` (versions compatibles avec le SDK).
- Ne jamais créer ni modifier `ios/` et `android/` à la main (génération continue).

## Base de données

- Projet Supabase de staging : `pastille-staging` (réf. `qmsrnvypzpylkpkovnju`, région eu-west-3 Paris). Chaque migration du dépôt y est appliquée telle quelle, puis l'analyse de sécurité Supabase est relancée.
- Base locale de l'appareil : `packages/local-db` (migrations numérotées par `PRAGMA user_version`, jamais modifiées une fois publiées).

- Une migration = un fichier daté dans `supabase/migrations/`, jamais modifié une fois poussé en production.
- Chaque migration est testée par `supabase/tests/migrations.test.mjs` (ajout seul, RLS, audit).
