# DATA_MODEL — Pastille HACCP

Version 0.1 · 20 décembre 2026 · Statut : **à valider**

PostgreSQL. Noms de tables et de colonnes en anglais, `snake_case`. Identifiants `uuid` générés **côté client** (v7, triables dans le temps) pour permettre la saisie hors ligne et une synchronisation idempotente.

## 1. Principes

1. **Multi-tenant strict.** Toute donnée métier porte `establishment_id`. L'isolation est garantie par la base (Row Level Security), pas seulement par l'application.
2. **Enregistrements en ajout seul.** Un enregistrement HACCP (relevé, réception, étiquette, nettoyage, NC…) n'est jamais modifié ni supprimé. Une correction crée un nouvel enregistrement qui pointe vers l'original (`corrects_id`). Seuls des champs de traitement (statut d'OCR, d'upload) évoluent, et chaque évolution est tracée.
3. **Double horodatage.** `recorded_at` = heure sur l'appareil au moment de la saisie ; `received_at` = heure du serveur à la réception. Un écart anormal est signalé (horloge de l'appareil fausse).
4. **Signature.** Chaque enregistrement porte `staff_id` (qui) et `device_id` (sur quel appareil).
5. **Aucune valeur réglementaire en dur.** Seuils, durées et règles de calcul viennent de la table `regulatory_rule`, sourcée et versionnée. Un enregistrement mémorise la version de règle appliquée (`rule_version_id`).
6. **Conservation.** Chaque type d'enregistrement a une durée de conservation issue du référentiel ; une purge planifiée ne supprime qu'au-delà de cette durée, et laisse une trace.

## 2. Vue d'ensemble

```
organization 1─n establishment 1─n equipment
                     │ 1─n staff_member (PIN)
                     │ 1─n device
                     │ 1─n task_template 1─n task_occurrence
                     │ 1─n [enregistrements HACCP, en ajout seul]
                     │       temperature_reading, reception (+ reception_line),
                     │       label_capture, prepared_label, cleaning_check,
                     │       cooling_cycle, oil_check
                     │ 1─n nonconformity 1─n corrective_action
                     │ 1─n document, pms_version
                     └ 1─1 subscription
regulatory_rule (référentiel global, versionné)
audit_log (global, ajout seul)
```

## 3. Tables

### 3.1 Comptes et structure

**organization** — entité qui paie (une société, un groupe)
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | |
| name | text | |
| is_demo | boolean | organisation de démonstration, jamais mélangée aux données réelles |
| created_at | timestamptz | |

**establishment** — un lieu de production / service
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | |
| organization_id | uuid FK | |
| name | text | |
| activity_type | text | `restaurant`, `cafe`, `bakery`, `snack`, `food_truck`, `caterer`… (sert à l'assistant PMS) |
| address, postal_code, city | text | |
| timezone | text | `Europe/Paris` par défaut |
| seasonal | boolean | |
| created_at | timestamptz | |

**app_user** — compte avec e-mail (gérant, responsable qualité). Lié à l'authentification.
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | = id du compte d'authentification |
| email | text unique | |
| display_name | text | |

**membership** — droits d'un compte sur une organisation ou un établissement
| Colonne | Type | Notes |
|---|---|---|
| user_id | uuid FK | |
| organization_id | uuid FK | |
| establishment_id | uuid FK null | null = tous les établissements de l'organisation |
| role | text | `owner`, `manager`, `quality` |

**staff_member** — membre d'équipe qui saisit, sans e-mail obligatoire
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | |
| establishment_id | uuid FK | |
| first_name | text | |
| role | text | `manager`, `cook`, `seasonal`, `other` |
| pin_hash | text | hachage lent (argon2id) ; jamais le PIN en clair |
| locale | text | langue de l'interface (`fr` au MVP) |
| active | boolean | désactivé plutôt que supprimé (les enregistrements restent signés) |
| linked_user_id | uuid FK null | si le membre a aussi un compte e-mail |

**device** — appareil enregistré sur un établissement (téléphone, tablette de cuisine)
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | |
| establishment_id | uuid FK | |
| label | text | « Tablette cuisine », « iPhone de Karim » |
| platform | text | `ios`, `android`, `web` |
| registered_by | uuid FK app_user | |
| last_seen_at | timestamptz | |
| revoked_at | timestamptz null | |

**equipment** — enceinte ou appareil contrôlé
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | |
| establishment_id | uuid FK | |
| name | text | « Frigo pizza », « Chambre froide positive » |
| kind | text | `fridge`, `cold_room`, `freezer`, `display`, `hot_holding`, `fryer` |
| rule_key | text | règle du référentiel qui donne le seuil par défaut |
| min_c, max_c | numeric(4,1) null | seuils effectifs ; plus stricts que la règle ou égaux |
| active | boolean | |

### 3.2 Planification

**task_template** — tâche récurrente
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | |
| establishment_id | uuid FK | |
| kind | text | `temperature`, `cleaning`, `oil_check`, `reception_reminder`… |
| target_id | uuid null | équipement ou zone concernée |
| title | text | |
| schedule | jsonb | moments (`opening`, `service`, `closing`), jours, fréquence (`daily`, `weekly`, `monthly`) |
| active | boolean | |

**task_occurrence** — instance du jour, générée à partir des modèles
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | déterministe : hash(template_id, date, moment) pour être identique hors ligne et en ligne |
| establishment_id | uuid FK | |
| template_id | uuid FK | |
| due_date | date | |
| moment | text | |
| done_record_id | uuid null | enregistrement qui l'a réalisée |

### 3.3 Enregistrements HACCP (ajout seul)

Colonnes communes à toutes ces tables :

| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | généré sur l'appareil |
| establishment_id | uuid FK | |
| staff_id | uuid FK | auteur |
| device_id | uuid FK | |
| recorded_at | timestamptz | heure de l'appareil |
| received_at | timestamptz | heure serveur, posée par la base |
| corrects_id | uuid null | si c'est une correction |
| correction_reason | text null | obligatoire si `corrects_id` |
| rule_version_id | uuid null | version de règle appliquée |
| comment | text null | |

**temperature_reading**
| Colonne | Type | Notes |
|---|---|---|
| equipment_id | uuid FK | |
| value_c | numeric(4,1) | |
| in_range | boolean | calculé au moment de la saisie, avec la règle appliquée |
| source | text | `manual` au MVP ; `sensor` plus tard |

**reception** + **reception_line**
| Colonne (reception) | Type | Notes |
|---|---|---|
| supplier_id | uuid FK | |
| delivery_note_photo | text | chemin de stockage |
| vehicle_temp_c | numeric null | |
| packaging_ok | boolean | |
| accepted | text | `accepted`, `accepted_with_reserve`, `refused` |

| Colonne (reception_line) | Type | Notes |
|---|---|---|
| reception_id | uuid FK | |
| product_name | text | |
| category | text | sert à choisir la règle de température |
| temp_c | numeric null | |
| dlc | date null | |
| in_range | boolean null | |

**supplier** (référentiel modifiable, pas en ajout seul) : id, establishment_id, name, phone, active.

**label_capture** — photo d'étiquette d'origine (traçabilité)
| Colonne | Type | Notes |
|---|---|---|
| photo_path | text | |
| product_name | text null | |
| lot | text null | |
| use_by | date null | DLC |
| best_before | date null | DDM |
| supplier_id | uuid null | |
| reception_id | uuid null | |
| ocr_status | text | `pending`, `done`, `failed`, `skipped` (champ de traitement, évolutif et tracé) |
| ocr_raw | jsonb null | sortie brute pour audit |
| fields_source | jsonb | pour chaque champ : `ocr` ou `manual` |

**prepared_label** — DLC secondaire
| Colonne | Type | Notes |
|---|---|---|
| product_name | text | |
| opened_or_made_at | timestamptz | |
| secondary_use_by | timestamptz | calculée par la règle |
| rule_key | text | |
| source_label_id | uuid null | étiquette d'origine |
| printed | boolean | |

**cleaning_check**
| Colonne | Type | Notes |
|---|---|---|
| task_template_id | uuid FK | |
| zone | text | |
| product_used | text null | |
| done | boolean | `false` = tâche déclarée non faite, avec commentaire |

**cooling_cycle** — refroidissement rapide ou remise en température
| Colonne | Type | Notes |
|---|---|---|
| kind | text | `cooling`, `reheating` |
| product_name | text | |
| start_at, start_temp_c | timestamptz, numeric | |
| end_at, end_temp_c | timestamptz null, numeric null | posé par un **second enregistrement** lié (`cycle_end`), pour rester en ajout seul |
| compliant | boolean null | |

**oil_check**
| Colonne | Type | Notes |
|---|---|---|
| equipment_id | uuid FK | |
| result | text | valeur ou classe lue sur la bandelette / le testeur |
| changed | boolean | |

### 3.4 Non-conformités

**nonconformity**
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | |
| establishment_id | uuid FK | |
| origin_table, origin_id | text, uuid | enregistrement qui l'a déclenchée (ou saisie manuelle) |
| severity | text | `minor`, `major` |
| description | text | |
| opened_at, opened_by | timestamptz, uuid | |
| closed_at, closed_by | timestamptz null, uuid null | posés par un enregistrement de clôture |

**corrective_action** (ajout seul) : nonconformity_id, action_code (liste), description, staff_id, recorded_at, received_at.

### 3.5 Documents et PMS

**document** : id, establishment_id, kind (`training_certificate`, `pest_control_contract`, `pest_control_visit`, `cleaning_product_sheet`, `lab_analysis`, `other`), title, file_path, valid_until (null), uploaded_by, uploaded_at, archived_at.

**pms_version** : id, establishment_id, version (int), content (jsonb structuré par sections), generated_from (`wizard`, `manual`), rule_set_version, validated_by, validated_at. Une nouvelle version n'écrase jamais la précédente.

### 3.6 Abonnement (phase 5)

**subscription** : organization_id, plan, status (`trialing`, `active`, `paused`, `canceled`), current_period_end, pause_until, provider_customer_id. Les identifiants du prestataire de paiement ne sont jamais exposés au client mobile.

### 3.7 Journal d'audit

**audit_log** (ajout seul, global) : id, at, actor_type (`user`, `staff`, `system`), actor_id, establishment_id, action, table_name, record_id, details (jsonb). Alimenté par des triggers sur les tables sensibles (paramètres, équipements, seuils, membres, champs de traitement).

## 4. Référentiel réglementaire

**regulatory_rule**
| Colonne | Type | Notes |
|---|---|---|
| id | uuid PK | une ligne par version |
| key | text | ex. `storage.chilled.max_c.category_x` |
| version | int | |
| value | jsonb | valeur, unité, conditions |
| source_title | text | ex. « GBPH Restaurateur, éd. nov. 2015, p. … » |
| source_url | text | |
| status | text | `draft`, `validated`, `retired` |
| validated_by | text null | nom et qualité du validateur (consultant hygiène) |
| validated_at | date null | |
| effective_from | date | |

Règle d'or : **l'application n'utilise que des règles au statut `validated`.** En développement, les règles `draft` sont utilisables uniquement avec les données de démonstration, et l'interface affiche un bandeau « valeur non validée ».

### Règles à sourcer et valider avant le pilote

| Clé | Ce qu'il faut | Piste de source | Statut |
|---|---|---|---|
| `storage.*` | Températures maximales de conservation par catégorie de denrées (réfrigérées, congelées, maintien au chaud) | GBPH Restaurateur 2015 ; arrêté du 21 décembre 2009 | draft — à extraire |
| `cooling.*` | Durée et températures cibles du refroidissement rapide (une règle couramment citée : de +63 °C à +10 °C en moins de 2 h) | GBPH Restaurateur 2015 ; arrêté du 21 décembre 2009 | draft — à vérifier dans le texte |
| `reheating.*` | Remise en température (durée, température à cœur) | idem | draft |
| `oil.*` | Seuil de composés polaires / changement d'huile | GBPH ; textes sur les huiles de friture | draft |
| `secondary_dlc.*` | Règles de calcul des DLC secondaires | GBPH ; pratiques de l'établissement, validées | draft |
| `retention.fresh_cut` | Conservation bons et étiquettes des produits frais à découper/servir : 2 à 8 semaines | Fiche L'Hôtellerie Restauration rédigée avec la DGAL (pas de texte cité) | draft — à confirmer |
| `retention.dry_frozen` | Produits secs ou congelés : 5 ans après la DDM (6 mois après la DDM si durée > 5 ans) | idem | draft — à confirmer |
| `retention.other_fresh` | Autres produits frais : 6 mois après la DLC | idem | draft — à confirmer |

## 5. Hors ligne et synchronisation

- Base locale : SQLite sur l'appareil (expo-sqlite + Drizzle), même schéma simplifié.
- **File d'envoi** : chaque enregistrement créé localement est mis en file avec son `id` ; l'envoi est une insertion idempotente (même `id` = déjà reçu, pas de doublon).
- Pas de conflit d'écriture sur les enregistrements (ajout seul). Les seuls conflits possibles concernent les référentiels modifiables (équipements, fournisseurs, tâches) : règle « dernier écrit gagne » avec trace dans `audit_log`.
- Photos : stockées en local, envoyées en arrière-plan, puis rattachées par chemin. Une photo non encore envoyée est affichée depuis le stockage local.
- Données en cache pour le mode contrôle hors ligne : PMS courant, documents, enregistrements des 90 derniers jours (paramétrable).

## 6. Données de démonstration

Un établissement fictif « Démo — Café des Pins » avec 6 équipements, 3 membres, 60 jours d'enregistrements réalistes (dont quelques écarts et leurs actions correctives). Généré par un script de seed, dans une organisation marquée `is_demo = true`, jamais mélangée aux données réelles.
