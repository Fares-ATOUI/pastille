# TASKS — Pastille HACCP

Chaque tâche est petite, indépendante autant que possible, et testable. Une tâche n'est terminée que si lint, vérification TypeScript, tests et build passent.

Statuts : ☐ à faire · ◐ en cours · ☑ fait · ⏸ bloqué

## Phase 0 — Nom ☑

- ☑ P0-1 Vérification de disponibilité (INPI classe 42, domaines, stores)
- ☑ P0-2 Choix du nom : Pastille / « Pastille HACCP »
- ☐ P0-3 Réserver pastille-haccp.fr (et une variante .com) — **action fondateur**
- ☐ P0-4 Recherche de similitude + vérification EUIPO et classe 9 — **action fondateur / conseil PI**
- ☐ P0-5 Vérifier et réserver les comptes réseaux sociaux — **action fondateur**

## Phase 1 — Cadrage ☑

- ☑ P1-1 Analyse concurrentielle (PRD §3)
- ☑ P1-2 Personas (PRD §4)
- ☑ P1-3 User stories MVP priorisées avec critères d'acceptation (PRD §5)
- ☑ P1-4 Modèle de données (DATA_MODEL.md)
- ☑ P1-5 Architecture (ARCHITECTURE.md)
- ☑ P1-6 Registre des décisions (DECISIONS.md)
- ☑ P1-7 Décisions : ADR-003, ADR-006, ADR-010 acceptées ; ADR-011 (appareil partagé d'abord)
- ☐ P1-8 Trouver un validateur des règles sanitaires (consultant hygiène / formateur 14 h) — **action fondateur**

## Phase 2 — Identité & design ◐

- ☑ P2-1 Logo : pastille-coche (icône) + logo écrit « pastille. » ; SVG, icône 1024, 512, 180, favicon (dossier brand/)
- ◐ P2-2 Palette et contrastes clairs vérifiés (brand/README.md) ; reste : mode sombre
- ◐ P2-3 Typographie proposée (Bricolage Grotesque + Inter) ; reste : échelle complète
- ☑ P2-4 Design tokens (brand/tokens.css)
- ◐ P2-5 Composants de base dessinés dans les maquettes (bouton, carte de tâche, pavé numérique, pastille de statut, bandeau d'état) ; restent : états vide / chargement / erreur, puis codage en phase 3
- ☑ P2-6 Maquettes : 13 écrans téléphone (Aujourd'hui, relevé, action corrective, mode contrôle, démarrage, réception, photo d'étiquette, DLC secondaire, nettoyage, NC, documents, équipements, équipe) + tableau de bord web
- ◐ P2-7 Prototype cliquable : liens Aujourd'hui → relevé / action corrective / mode contrôle en place ; reste à le rendre interactif
- ☐ P2-8 Test du prototype avec 2 personnes de l'équipe du pilote (chronométré)

## Phase 3 — MVP ◐

### Socle
- ◐ P3-00 Comptes — GitHub, Expo et Supabase faits ; restent **(fondateur)** : Apple Developer, Google Play Console
- ☑ P3-01 Initialiser le monorepo pnpm : apps/mobile (Expo), apps/console (React + Vite), packages/domain, schemas, tokens, i18n ; TS strict, ESLint/Prettier, tests, CI
- ☐ P3-02 Premier build EAS (development) qui démarre sur un iPhone et un Android d'entrée de gamme ; mesure du démarrage à froid
- ☑ P3-03 Design tokens, i18n (i18next, fr), polices (Inter, Bricolage Grotesque), composants de base (pastille, bandeau, retour)
- ☑ P3-04 Staging Supabase (Paris) avec migrations initiale et de durcissement, RLS, tests d'isolation ; analyse de sécurité propre (une alerte acceptée, ADR-014)
- ◐ P3-05 Démo « Café des Pins » sur l'appareil (règles brouillon signalées) ; reste : démo côté serveur
- ☐ P3-06 Référentiel réglementaire : table, chargement, cache local, bandeau « non validé »

### Comptes et équipe
- ☐ P3-10 Connexion gérant (e-mail)
- ☐ P3-11 Création organisation / établissement (US-01)
- ☐ P3-12 Enregistrement et révocation d'appareil
- ☐ P3-13 Membres + PIN + changement d'utilisateur (US-02, US-03)
- ☐ P3-14 Équipements et seuils (US-04)

### Hors ligne
- ☑ P3-20 Base locale SQLite (Drizzle) + file d'envoi transactionnelle, ajout seul garanti par déclencheurs
- ◐ P3-21 Moteur d'envoi testé (ordre, arrêt à la première erreur, reprise) ; restent : transport Supabase (après P3-10/P3-12) et réception incrémentale
- ☐ P3-22 File photos avec reprise
- ☐ P3-23 Indicateur d'état de synchro
- ☐ P3-24 Test « appli tuée pendant l'envoi » (aucune perte, aucun doublon)

### Modules
- ☐ P3-30 Modèles de tâches + occurrences du jour + écran Aujourd'hui (US-12)
- ☑ P3-31 Relevé de température + conformité (US-10) — écran Aujourd'hui, pavé numérique, verdict par règle
- ◐ P3-32 Hors seuil → non-conformité automatique → action corrective (US-11) ; reste : liste des NC (US-31)
- ☐ P3-33 Réceptions (US-20)
- ☐ P3-34 Photo d'étiquette (US-21) — sans lecture auto
- ☐ P3-35 Spike lecture d'étiquettes sur appareil (ADR-007), 50 étiquettes réelles
- ☐ P3-36 Lecture auto intégrée si le spike est concluant
- ☐ P3-37 Plan de nettoyage (US-30)
- ☐ P3-38 Documents (US-32)
- ☐ P3-39 Assistant de démarrage + PMS de base (US-33)
- ☐ P3-40 Mode contrôle à l'écran, en ligne et hors ligne (US-40)
- ☐ P3-41 Export PDF du dossier (US-41)
- ☐ P3-42 Journal d'audit + affichage des corrections (US-42)
- ☐ P3-43 Rappels (US-13) — Should
- ☐ P3-44 Refroidissement / remise en température (US-14) — Should
- ☐ P3-45 Huiles (US-15) — Should
- ☐ P3-46 Recherche traçabilité (US-22) — Should
- ☐ P3-47 DLC secondaires + impression Brother (US-23) — Should

### Pilote
- ☐ P3-50 Validation des règles sanitaires utilisées (statut `validated`)
- ☐ P3-51 Déploiement au restaurant pilote + mesure du temps par relevé
- ☐ P3-52 Rapport de fin de phase 3
