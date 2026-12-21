# DECISIONS — Pastille HACCP

Registre des décisions structurantes (format ADR). Une décision acceptée n'est jamais réécrite : on ajoute une nouvelle ADR qui la remplace.

Statuts : **proposée** · **acceptée** · **remplacée**

---

## ADR-001 — Nom de marque : Pastille

- **Statut :** acceptée (20/12/2026, par Fares)
- **Contexte :** Cocotte présente une marque identique enregistrée en classe 42 et une appli gastronomique homonyme ; Hop! appartient à Air France ; Toqué et Toqali sont trop proches de marques de la restauration (dont TOQLA, Sodexo, classes 9 et 43).
- **Décision :** marque « Pastille », nom sur les stores « Pastille HACCP ».
- **Conséquences :** recherche de similitude par un conseil en propriété industrielle et vérification EUIPO + classe 9 avant dépôt ; domaine pastille-haccp.fr libre (à réserver), pastille.fr en vente chez un revendeur ; réseaux sociaux à vérifier.

## ADR-002 — Application mobile hybride Vue 3 + Capacitor

- **Statut :** remplacée par ADR-012 (20/12/2026)
- **Contexte :** le fondateur maîtrise Vue 3 / TypeScript ; il faut iOS, Android et une console web avec une seule personne.
- **Décision :** une base de code Vue 3 + TypeScript, empaquetée avec Capacitor pour les stores ; console web servie depuis le même code.
- **Conséquences :** accès natif via plugins (caméra, Bluetooth, notifications) ; performances à surveiller sur Android d'entrée de gamme.

## ADR-003 — Back-end : Supabase en région UE

- **Statut :** acceptée (20/12/2026 — délégation du fondateur)
- **Options :**
  1. **Supabase (recommandé)** : Postgres + RLS + Auth + Storage + Edge Functions ; le plus rapide pour un développeur seul.
  2. API Node (NestJS/Fastify) + Postgres managé UE : plus de contrôle, beaucoup plus de travail d'infrastructure.
- **Recommandation :** option 1, avec migrations SQL versionnées et logique critique en fonctions Postgres testées, pour garder une porte de sortie.
- **À vérifier :** région UE et DPA RGPD.

## ADR-004 — Isolation multi-établissements par Row Level Security

- **Statut :** acceptée
- **Décision :** chaque table métier porte `establishment_id` ; les politiques RLS sont la barrière principale ; tests automatisés d'isolation.

## ADR-005 — Enregistrements HACCP en ajout seul + synchronisation par file d'envoi

- **Statut :** acceptée
- **Contexte :** l'inspecteur doit pouvoir faire confiance aux données ; la saisie doit marcher hors ligne.
- **Décision :** aucun enregistrement HACCP n'est modifié ou supprimé ; une correction est un nouvel enregistrement lié. Identifiants générés sur l'appareil ; envoi idempotent ; double horodatage appareil/serveur.
- **Conséquences :** pas de conflit d'écriture sur les enregistrements ; un peu plus de complexité pour afficher « la valeur corrigée ».

## ADR-006 — Identité d'équipe : appareil enregistré + PIN

- **Statut :** acceptée
- **Contexte :** les cuisiniers n'ont pas tous d'e-mail ; les appareils sont souvent partagés ; il faut signer chaque relevé.
- **Décision :** le gérant enregistre l'appareil (session longue, révocable, limitée à l'établissement) ; les membres s'identifient par prénom + PIN vérifié localement (hachage argon2id synchronisé), avec verrouillage après 5 erreurs.
- **Conséquences :** le PIN identifie mais ne protège pas seul ; la révocation d'appareil est la mesure de sécurité.

## ADR-007 — Lecture d'étiquettes : sur l'appareil d'abord

- **Statut :** proposée — **à confirmer par un prototype**
- **Décision :** reconnaissance de texte sur l'appareil (hors ligne, gratuite) + extraction par règles ; modèle de vision distant uniquement en secours, si réseau.
- **Critère de validation :** sur 50 étiquettes réelles du pilote, lot et date correctement extraits dans au moins 70 % des cas sans service distant. Sinon, réévaluer.

## ADR-008 — Dossier de contrôle : PDF serveur + consultation hors ligne

- **Statut :** acceptée
- **Décision :** PDF complet généré côté serveur ; hors ligne, consultation à l'écran du cache (90 jours) avec la date de dernière synchronisation.

## ADR-009 — Référentiel réglementaire sourcé et versionné

- **Statut :** acceptée
- **Décision :** aucun seuil, durée ou règle de calcul sanitaire en dur dans le code ; table `regulatory_rule` avec source, version, statut ; seules les règles « validées » sont utilisées en production.
- **Conséquence :** il faut un validateur (consultant hygiène ou formateur) avant le pilote.

## ADR-010 — Composants Ionic pour la navigation, UI métier maison

- **Statut :** remplacée par ADR-012 (20/12/2026)
- **Décision :** Ionic Vue pour la navigation, les gestes, les comportements natifs ; composants visibles construits sur les design tokens de Pastille (phase 2).
- **Alternative :** Capacitor seul + librairie de composants légère. Moins de comportements natifs gratuits.

## ADR-011 — Appareil partagé d'abord, téléphones personnels compatibles

- **Statut :** acceptée (20/12/2026)
- **Contexte :** en cuisine, une tablette fixe évite de sortir son téléphone avec des mains sales ; mais les petites équipes utilisent souvent leur téléphone.
- **Décision :** l'interface est conçue d'abord pour un **appareil partagé** (tablette ou téléphone posé en cuisine, changement d'utilisateur par PIN). Le même parcours fonctionne sur un téléphone personnel : l'utilisateur reste simplement connecté. Au pilote : une tablette en cuisine + le téléphone du gérant.
- **Conséquences :** les maquettes de la phase 2 ciblent d'abord le format téléphone (le plus contraint), puis s'adaptent à la tablette ; le changement d'utilisateur est un parcours de premier plan.

## ADR-012 — React Native (Expo) pour l'app mobile, React pour la console web

- **Statut :** acceptée (20/12/2026, demande du fondateur : la technologie la plus performante sur mobile, indépendamment de ses compétences ; le code est écrit et maintenu par Claude)
- **Contexte :** l'appli vit en cuisine, sur des téléphones et tablettes parfois anciens ; elle doit démarrer vite, défiler sans saccade, utiliser la caméra, le Bluetooth et le stockage local de façon fiable.
- **Options étudiées :**
  1. **Natif (Swift + Kotlin)** : performances maximales, mais deux applis complètes à écrire et maintenir, plus une console web à part.
  2. **Flutter** : très performant (moteur de rendu propre), un seul code mobile ; mais console web Flutter faible pour un back-office (accessibilité, rendu) et langage Dart séparé du TypeScript du back-end.
  3. **React Native + Expo (recommandé)** : interface rendue en composants natifs, nouvelle architecture obligatoire depuis Expo SDK 55, moteur Hermes ; modules natifs en Swift/Kotlin quand il le faut (Expo Modules) ; builds iOS dans le cloud (EAS Build, pas besoin de Mac) ; tout le projet en TypeScript.
  4. Vue 3 + Capacitor (ADR-002) : rendu dans une vue web, le moins performant des quatre sur Android d'entrée de gamme.
- **Décision :** option 3. App mobile en **React Native + Expo** (SDK stable en cours au démarrage, SDK 58 en décembre 2026). Console web en **React + Vite**. Monorepo TypeScript partageant la logique métier et les schémas.
- **Conséquences :**
  - Listes performantes (FlashList), animations sur le thread natif (Reanimated), base locale **SQLite** (expo-sqlite + Drizzle) au lieu d'IndexedDB.
  - Impression Brother et lecture d'étiquettes : modules natifs (Expo Modules) si les bibliothèques existantes ne suffisent pas.
  - Comptes à ouvrir par le fondateur : Apple Developer, Google Play Console, Expo (EAS), GitHub, Supabase.
  - ADR-002 et ADR-010 sont remplacées ; ADR-005 (ajout seul + file d'envoi) et ADR-006 (appareil + PIN) restent valables.

## ADR-013 — Base locale : migrations SQL écrites à la main, logique dans un paquet testable

- **Statut :** acceptée (21/12/2026)
- **Décision :** la base SQLite de l'appareil est décrite par un schéma Drizzle et créée par des migrations SQL numérotées (`PRAGMA user_version`) dans `packages/local-db`, sans outil de génération. Les écritures métier (relevé, non-conformité, action, file d'envoi) vivent dans ce paquet et sont testées sous Node avec better-sqlite3 ; l'app branche le pilote expo-sqlite.
- **Pourquoi :** pas d'étape de génération ni de chargement de fichiers .sql dans le bundle mobile ; la logique hors ligne critique est testée sans téléphone.
- **Conséquence :** le schéma Drizzle et le SQL des migrations doivent rester alignés (vérifié par les tests).

## ADR-014 — Fonction RLS `can_access_establishment` appelable par les utilisateurs connectés

- **Statut :** acceptée (21/12/2026)
- **Contexte :** l'analyse de sécurité Supabase signale cette fonction SECURITY DEFINER comme appelable via l'API par un utilisateur connecté.
- **Décision :** on l'accepte : les politiques RLS en ont besoin, elle ne renvoie qu'un booléen sur les droits de l'appelant lui-même. Elle reste fermée aux visiteurs anonymes.
