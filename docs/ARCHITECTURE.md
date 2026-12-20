# ARCHITECTURE — Pastille HACCP

Version 0.1 · 20 décembre 2026 · Statut : **à valider** (les choix marqués « proposé » attendent une décision, voir DECISIONS.md)

## 1. Vue d'ensemble

```
┌──────────────────────────────┐      ┌──────────────────────────────┐
│ App mobile (iOS / Android)   │      │ Console web gérant (navigateur)│
│ React Native + Expo, TS      │      │ React + Vite, TS               │
│ Modules natifs : caméra,     │      │ partage domain/ et schémas     │
│ Bluetooth, notifications     │      └──────────────┬───────────────┘
│ Base locale SQLite (Drizzle) │                     │
│ File de synchronisation      │                     │
└──────────────┬───────────────┘                     │
               │ HTTPS (JWT)                          │
               ▼                                      ▼
┌──────────────────────────────────────────────────────────────────┐
│ Back-end (proposé : Supabase, région UE)                          │
│  • Auth (comptes e-mail des gérants + sessions appareil)          │
│  • PostgreSQL + Row Level Security (isolation par établissement)  │
│  • Storage (photos, documents) — buckets privés, URL signées      │
│  • Edge Functions : vérif. PIN, génération PDF, lecture étiquette │
│  • Tâches planifiées : occurrences du jour, rappels, purge        │
└──────────────────────────────────────────────────────────────────┘
               │
               ▼
  Services externes (phase 5) : paiement (Stripe), e-mail transactionnel,
  suivi d'erreurs (Sentry, données personnelles masquées)
```

Un seul dépôt (monorepo pnpm). L'app mobile et la console web sont deux applications qui partagent la logique métier, les schémas et les types.

## 2. Front-end

| Sujet | Choix | Statut |
|---|---|---|
| App mobile | React Native + Expo (nouvelle architecture, Hermes), TypeScript strict | accepté (ADR-012) |
| Navigation mobile | Expo Router (piles et onglets natifs) | accepté |
| Listes et animations | FlashList ; Reanimated (thread natif) | accepté |
| État | Zustand pour l'état d'écran ; la base locale est la source de vérité, lue par requêtes réactives | proposé |
| Base locale | SQLite (expo-sqlite) + Drizzle ORM, migrations versionnées | accepté |
| Natif | expo-camera, expo-notifications, expo-secure-store ; impression Brother et lecture d'étiquettes via modules natifs (Expo Modules) si besoin | accepté |
| Console web | React + Vite + TanStack Router/Query | proposé |
| i18n | i18next, français seul au MVP ; aucune chaîne en dur | accepté |
| Validation | Schémas Zod partagés (formulaires, base locale, API) | accepté |
| Tests | Vitest (domaine, console), Jest + React Native Testing Library (mobile), Maestro (parcours sur appareil) | proposé |
| Builds | EAS Build (iOS et Android dans le cloud), EAS Update pour les correctifs JavaScript | accepté |

### Structure du dépôt (proposée)

```
apps/
  mobile/          # Expo : app/ (routes), features/, ui/, data/local, data/sync
  console/         # React + Vite : tableau de bord gérant
packages/
  domain/          # règles métier pures (conformité, DLC, statuts), sans React ni réseau
  schemas/         # Zod + types partagés
  tokens/          # design tokens (TS pour React Native, CSS pour la console)
  i18n/            # traductions
supabase/          # migrations SQL, politiques RLS, edge functions, seed démo
```

Règle : `packages/domain` ne dépend ni de React, ni de la base, ni du réseau. Toute la logique de conformité y est testée unitairement.

## 3. Back-end

### Option recommandée : Supabase (région UE)

- **Pourquoi :** Postgres standard, Row Level Security native pour l'isolation, Auth et Storage inclus, peu d'infrastructure à maintenir pour un développeur seul. Le schéma reste du SQL portable : sortir de Supabase plus tard reste possible.
- **Risques :** logique métier côté serveur répartie entre SQL et Edge Functions (Deno) ; dépendance à un fournisseur. Atténuation : migrations SQL versionnées dans le dépôt, logique critique dans des fonctions Postgres testées.
- **À vérifier avant de s'engager :** région d'hébergement UE disponible et contrat de sous-traitance RGPD (DPA).

### Alternative : API Node (NestJS ou Fastify) + PostgreSQL managé UE

- Plus de contrôle et de code TypeScript partagé, mais il faut construire et maintenir l'authentification, le stockage, les tâches planifiées et la sécurité soi-même. Plus lent pour arriver au pilote.

## 4. Hors ligne et synchronisation

1. Toute saisie écrit d'abord dans SQLite, dans une transaction qui ajoute aussi l'entrée dans la file d'envoi (`outbox`).
2. Un service de synchronisation vide la file dès que le réseau revient (et au retour de l'appli au premier plan) : insertion idempotente par `id`.
3. Réception : récupération incrémentale des référentiels et des enregistrements récents de l'établissement (curseur `received_at`).
4. Photos : file séparée, envoi en arrière-plan, reprise après interruption.
5. Indicateur permanent : « Synchronisé », « 3 en attente », « Hors ligne depuis 14:02 ».
6. Test obligatoire : tuer l'appli pendant un envoi ne perd ni ne duplique aucun enregistrement.

## 5. Identité et appareils partagés

- Le **gérant** se connecte avec son e-mail (lien magique ou mot de passe).
- Il **enregistre un appareil** sur l'établissement : l'appareil reçoit une session longue limitée à cet établissement, révocable.
- Sur cet appareil, les **membres d'équipe** choisissent leur prénom et saisissent leur PIN. La vérification est faite localement (hachage synchronisé) pour fonctionner hors ligne, puis l'enregistrement porte `staff_id` et `device_id`. Le serveur vérifie que le membre appartient bien à l'établissement de l'appareil.
- Limite assumée : un PIN à 4 chiffres identifie, il ne sécurise pas. La sécurité repose sur l'appareil enregistré et révocable.

## 6. Lecture des étiquettes

- **Étape 1 (proposée) :** reconnaissance de texte **sur l'appareil** (ML Kit sur Android, Vision sur iOS, via un module natif Expo), fonctionne hors ligne et sans coût par photo, puis extraction du lot et des dates par des règles (expressions régulières, formats de date français).
- **Étape 2 :** si l'extraction échoue et que le réseau est disponible, envoi optionnel à un modèle de vision via une Edge Function. Coût par photo mesuré pendant le pilote.
- Dans tous les cas, la photo reste la preuve ; les champs lus sont des suggestions modifiables et marqués comme tels.
- À valider par un prototype rapide (« spike ») sur 50 vraies étiquettes du site pilote.

## 7. Génération du dossier de contrôle

- **PDF complet :** généré côté serveur (Edge Function) à partir des données de la période, stocké temporairement, envoyé par lien signé ou par e-mail. Nécessite une connexion.
- **Hors ligne :** consultation à l'écran des données en cache (PMS, documents, 90 jours d'enregistrements), avec la date de dernière synchronisation affichée.
- À trancher pendant la phase 3 : générer aussi un PDF simplifié sur l'appareil, hors ligne (librairie côté client). Non prévu au MVP.

## 8. Sécurité et RGPD

- RLS sur toutes les tables métier ; tests automatisés qui vérifient qu'un établissement ne voit jamais les données d'un autre.
- Buckets de stockage privés ; URL signées à durée courte.
- Aucun secret dans le dépôt : variables d'environnement, `.env.example` sans valeurs.
- Journal d'audit sur les changements de paramètres, seuils, membres.
- Données personnelles minimales (prénom pour l'équipe). Export complet et suppression de compte prévus.

## 9. Environnements

| Environnement | Usage | Données |
|---|---|---|
| local | développement | seed de démonstration |
| staging | tests, bêta interne | démonstration + comptes de test |
| production | pilote puis clients | réelles uniquement |

CI (GitHub Actions) à chaque push : lint, vérification TypeScript, tests, build de la console. Builds mobiles par EAS Build (profils development, preview, production).
