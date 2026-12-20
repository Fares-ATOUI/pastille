# PRD — Pastille HACCP

Version 0.1 · 20 décembre 2026 · Statut : **à valider (fin de phase 1)**

## 1. Résumé

Pastille est une application HACCP mobile (iPhone, Android) avec une console web pour le gérant. Elle remplace les fiches papier du Plan de Maîtrise Sanitaire (PMS) : relevés de température, réceptions, traçabilité par photo, DLC secondaires, nettoyage, non-conformités, et un **mode contrôle** qui présente en un clic le dossier attendu par l'inspecteur.

- **Nom de marque :** Pastille. **Nom sur les stores :** « Pastille HACCP ».
- **Site pilote :** le restaurant du fondateur (brunch, pizza, coffee, Côte d'Azur, activité saisonnière).
- **Cible MVP :** établissements indépendants de 1 à 15 personnes.

## 2. Problème

Tout établissement qui détient, prépare ou distribue des denrées doit tenir un PMS et des enregistrements qui prouvent son application. Sur le terrain, les fiches papier sont remplies en fin de service, de mémoire, ou pas du tout. Les solutions numériques existantes posent trois problèmes récurrents : engagements longs, frais de mise en service, et interfaces lentes à l'usage quotidien.

## 3. Analyse concurrentielle

Relevés de décembre 2026, à revérifier avant toute communication publique (les prix changent souvent et varient selon les sources).

| Solution | Positionnement | Prix public constaté | Engagement / frais | Points forts | Points faibles | Angle pour Pastille |
|---|---|---|---|---|---|---|
| **Hygie** | Mobile d'abord, créé en 2018 avec des consultants hygiène | Logiciel dès 29 € HT/mois ; logiciel + matériel dès 49 € HT/mois | 24 à 36 mois ; installation sur devis (150 € en Île-de-France) | Très bien noté sur l'App Store (4,8, plus de 500 notes) ; hors ligne ; aucun matériel obligatoire | Engagement long ; plats témoins non listés | Sans engagement, prix affiché, pause saisonnière |
| **traqfood** (Mérieux NutriSciences) | Référence du marché, 23 modules, iOS/Android/Web | Starter 19,99 € HT/mois en annuel, 24,99 € au mois | Essai 30 jours | Notoriété, caution d'un leader de la sécurité alimentaire, mode déconnecté, alertes SMS/e-mail | Profondeur fonctionnelle = complexité ; avis sur le classement des étiquettes | Simplicité et vitesse au quotidien |
| **Octopus HACCP** | Accompagnement par chef de projet, packs avec tablette, imprimante, capteurs | Dès 47–55 € HT/mois | 448 € HT de mise en service | Accompagnement humain, matériel clé en main | Coût d'entrée élevé | Zéro frais de mise en service, autonomie en 10 minutes |
| **Hygiea** | Concurrent le plus proche : PMS automatique, scan d'étiquettes, export « jour de contrôle » | 49 € HT/mois/établissement (page consultée) ; d'autres sources citent 19 € et 39 € | 12 mois + 99 € HT de mise en route | Positionnement quasi identique au nôtre | Engagement + frais | Il faut se différencier sur autre chose que le PMS auto et le scan |
| **Wek HACCP** | Petit budget | Dès 20 € HT/mois | Sans engagement | Prix | Interface et profondeur | Qualité d'usage à prix comparable |
| **ePackPro** | Tout compris, matériel + sondes + service | Dès 119 € HT/mois | Sur devis | Service complet, grandes cuisines | Prix | Hors cible |
| **Pack Hygiène Restaurant** | Logiciel seul | 29,99 €/mois | Sans mise en service ni engagement | Discours transparent sur les prix | — | Même promesse tarifaire : la vitesse et le mode contrôle doivent faire la différence |

### Conclusions

1. **Le marché est encombré entre 19 et 49 € par mois.** Le PMS automatique, le scan d'étiquettes et l'export de contrôle existent déjà chez Hygiea et Hygie. Ce ne sont plus des différenciateurs à eux seuls.
2. **Les angles encore ouverts** :
   - zéro engagement **et** zéro frais de mise en service **et** mode contrôle inclus dès la première offre ;
   - **pause saisonnière** de l'abonnement (aucun concurrent relevé ne la propose explicitement) ;
   - **vitesse mesurée** : objectif chiffré et public de temps par relevé ;
   - **interface multilingue pour les équipes** (cuisines où le français n'est pas la langue de tous) ;
   - **fondateur restaurateur et développeur** : crédibilité terrain pour la communication.
3. **Risque principal :** se battre sur le prix contre traqfood (19,99 €) et Wek (20 €). Pastille doit gagner sur l'usage et la souplesse, pas seulement sur le prix.

## 4. Personas

| Persona | Contexte | Besoin principal | Frustration actuelle |
|---|---|---|---|
| **Gérant-exploitant** (le fondateur au pilote) | Responsable légal du PMS, souvent en salle et en cuisine | Être prêt pour un contrôle sans y penser ; voir ce qui n'a pas été fait | Fiches papier incomplètes, tout reconstituer la veille d'un contrôle |
| **Cuisinier / commis** | Mains occupées ou mouillées, rush, téléphone partagé ou personnel | Faire le relevé en quelques secondes et retourner au poste | Feuilles perdues, stylo introuvable, saisie en fin de journée |
| **Saisonnier** | Arrive en avril, repart en octobre, parfois non francophone | Comprendre les tâches sans formation longue | On lui explique tout à l'oral, il oublie |
| **Responsable qualité multi-sites** (V2) | Pilote 3 à 20 établissements | Voir les écarts de tous les sites | Relances par téléphone, consolidation manuelle |
| **Inspecteur DDPP** (utilisateur indirect) | Visite inopinée, temps limité | Trouver vite le PMS, les enregistrements, les actions correctives | Classeurs désordonnés, enregistrements non datés ou non signés |

## 5. Périmètre MVP et priorisation (MoSCoW)

Légende : **M** = Must (indispensable au pilote), **S** = Should (avant la bêta), **C** = Could, **W** = Won't (pas dans le MVP).

### 5.1 Compte, établissement, équipe

| ID | User story | Priorité | Critères d'acceptation |
|---|---|---|---|
| US-01 | En tant que gérant, je crée mon compte et mon établissement en moins de 10 minutes. | M | Création compte + établissement + 1 équipement + 1 membre en < 10 min lors d'un test chronométré avec un utilisateur novice. Aucune étape ne demande d'information non indispensable. |
| US-02 | En tant que gérant, j'ajoute des membres d'équipe avec un code PIN, sans qu'ils aient besoin d'e-mail. | M | Un membre = prénom + rôle + PIN à 4 chiffres. Le PIN n'est jamais stocké en clair. 5 PIN erronés → verrouillage 60 s. |
| US-03 | En tant que cuisinier, je change d'utilisateur sur un appareil partagé en 2 secondes. | M | Sélection du prénom + PIN ; déconnexion automatique après une durée d'inactivité paramétrable. Fonctionne hors ligne. |
| US-04 | En tant que gérant, je déclare mes équipements (frigos, chambres froides, congélateurs, vitrines, bains-marie) avec leurs seuils. | M | Les seuils proposés viennent du référentiel réglementaire (voir DATA_MODEL.md §4), avec leur source affichée. Le gérant peut les rendre plus stricts, jamais plus permissifs sans avertissement explicite. |

### 5.2 Relevés quotidiens

| ID | User story | Priorité | Critères d'acceptation |
|---|---|---|---|
| US-10 | En tant que cuisinier, je fais un relevé de température d'enceinte en 3 tapotements maximum. | M | Depuis l'écran « Aujourd'hui » : tapoter la tâche → saisir la valeur (gros pavé numérique) → valider. Temps médian < 8 s au test terrain. |
| US-11 | Si la valeur est hors seuil, l'appli m'impose une action corrective. | M | Hors seuil → écran d'action corrective (choix rapides + texte libre optionnel) ; une non-conformité est créée automatiquement. Impossible de clore sans action ou sans « signaler au responsable ». |
| US-12 | En tant que gérant, je vois ce qui n'a pas été fait aujourd'hui. | M | Écran « Aujourd'hui » groupé par moment (ouverture, service, fermeture) avec progression ; tâches en retard en ambre, écarts en rouge, jamais signalés par la seule couleur. |
| US-13 | Je reçois un rappel quand un relevé n'a pas été fait. | S | Notification locale à l'heure prévue + rappel si non fait après un délai paramétrable. |
| US-14 | Je suis un refroidissement rapide ou une remise en température avec un minuteur. | S | Démarrage avec température initiale ; minuteur ; relevé final ; écart à la règle → NC. Les limites temps/température viennent du référentiel. |
| US-15 | Je contrôle l'huile de friture. | S | Saisie résultat (bandelette/testeur) + changement d'huile ; seuil issu du référentiel. |

### 5.3 Réception et traçabilité

| ID | User story | Priorité | Critères d'acceptation |
|---|---|---|---|
| US-20 | À la livraison, j'enregistre une réception en moins d'une minute. | M | Fournisseur (liste mémorisée), photo du bon, température des produits frais, état des emballages, conforme / non conforme. Non conforme → NC + action (refus, réserve). |
| US-21 | Je photographie l'étiquette d'origine d'un produit pour la traçabilité. | M | Photo stockée hors ligne puis synchronisée. Champs produit, lot, DLC/DDM, fournisseur : préremplis par la lecture automatique quand elle fonctionne, toujours modifiables. Une photo sans lecture reste une preuve valable. |
| US-22 | Je retrouve un produit par nom, lot ou fournisseur en cas d'alerte. | S | Recherche sur la période de conservation ; résultat en < 2 s sur 10 000 étiquettes. |
| US-23 | J'imprime ou j'écris une étiquette de DLC secondaire pour un produit ouvert ou préparé. | S | Calcul selon une règle paramétrable sourcée ; impression Bluetooth (Brother en premier) ou affichage pour recopie manuelle. Liste « à consommer aujourd'hui ». |

### 5.4 Nettoyage, documents, non-conformités

| ID | User story | Priorité | Critères d'acceptation |
|---|---|---|---|
| US-30 | Je valide les tâches du plan de nettoyage. | M | Tâches par zone et fréquence ; validation en 1 tapotement + identité de l'utilisateur connecté. |
| US-31 | Je consulte et traite toutes les non-conformités ouvertes. | M | Liste filtrable ; chaque NC a une action corrective, un auteur, une date de clôture. |
| US-32 | Je range les documents du PMS (attestation formation 14 h, contrat nuisibles, fiches techniques…). | M | Import photo/PDF ; type de document ; date d'expiration optionnelle avec rappel. |
| US-33 | L'assistant de démarrage me génère un PMS de base et un plan de nettoyage. | M | À partir du type d'activité, des équipements et de l'effectif, génère un document éditable basé sur des modèles sourcés (GBPH). Mention claire : à relire et valider par l'exploitant. |

### 5.5 Mode contrôle

| ID | User story | Priorité | Critères d'acceptation |
|---|---|---|---|
| US-40 | Pendant un contrôle, j'ouvre le mode contrôle et je montre le dossier à l'inspecteur. | M | Un bouton visible depuis l'accueil. Affiche : PMS, documents, enregistrements de la période choisie, NC et actions. Hors ligne : affiche les données en cache, en indiquant la date de dernière synchronisation. |
| US-41 | J'exporte le dossier en PDF et je l'envoie par e-mail. | M | PDF complet généré en < 30 s pour 3 mois de données ; chaque enregistrement porte date, heure, auteur ; les corrections apparaissent avec l'enregistrement d'origine. Nécessite une connexion. |
| US-42 | L'inspecteur peut faire confiance aux données. | M | Enregistrements non modifiables (correction = nouvel enregistrement lié) ; horodatage serveur à la réception + heure saisie sur l'appareil ; journal d'audit consultable. |

### 5.6 Abonnement (avant lancement, pas pour le pilote)

| ID | User story | Priorité | Critères d'acceptation |
|---|---|---|---|
| US-50 | Je m'abonne, change d'offre ou résilie seul. | S (phase 5) | Paiement en ligne ; aucune perte de données à la résiliation ; export complet disponible. |
| US-51 | Je mets mon abonnement en pause hors saison. | S (phase 5) | Pause de 1 à 6 mois ; données consultables en lecture seule pendant la pause. |

### 5.7 Hors MVP (Won't, pour l'instant)

Capteurs connectés, allergènes et fiches recettes, plan nuisibles détaillé, formation embarquée, multi-sites, plats témoins, multilingue complet (l'architecture i18n est prévue dès le MVP, la traduction vient en V2), assistant PMS enrichi par IA.

## 6. Exigences non fonctionnelles

- **Hors ligne :** saisie de tous les relevés, tâches du jour et documents déjà ouverts sans réseau. Aucune perte de saisie, même si l'appli est tuée pendant la synchronisation.
- **Performance :** démarrage à froid < 3 s sur un Android d'entrée de gamme de 3 ans ; relevé simple médian < 8 s.
- **Accessibilité :** contrastes WCAG AA minimum (AAA pour les statuts), cibles tactiles ≥ 56 px, aucune information portée par la seule couleur.
- **Données :** hébergement dans l'UE, RGPD (registre des traitements, DPA avec les sous-traitants, droit à l'export et à l'effacement — hors enregistrements dont la conservation est requise).
- **Conservation :** durées paramétrables par type d'enregistrement, valeurs par défaut issues du référentiel réglementaire (à valider).
- **Sécurité :** isolation stricte entre établissements ; PIN hachés ; aucune clé ni secret dans le code ; sauvegardes quotidiennes testées.

## 7. Indicateurs de succès

| Indicateur | Cible pilote | Cible bêta (10 établissements) |
|---|---|---|
| Temps médian d'un relevé simple | < 8 s | < 8 s |
| Taux de tâches quotidiennes réalisées | > 90 % | > 85 % |
| Délai d'installation (compte → premier relevé) | < 10 min | < 10 min sans aide |
| Établissements actifs après 30 jours | — | ≥ 7 sur 10 |
| Génération du dossier de contrôle | < 30 s | < 30 s |

## 8. Questions ouvertes

1. Durées de conservation exactes par type d'enregistrement : les valeurs relevées (voir DATA_MODEL.md §4) viennent d'une fiche professionnelle rédigée avec la DGAL, sans texte réglementaire cité. À faire valider par un consultant hygiène.
2. Les limites de refroidissement, de remise en température et de stockage par catégorie de denrées doivent être reprises du GBPH Restaurateur (version novembre 2015) et des arrêtés applicables, puis validées.
3. ~~Appareil partagé ou téléphones ?~~ Tranché par ADR-011 : appareil partagé d'abord, téléphones personnels compatibles.
4. Prix définitifs : à fixer après la bêta, en tenant compte du coût réel de la lecture d'étiquettes et de la génération PDF.

## Sources

- [Hygie : avis, prix, frais et alternatives (TechFood)](https://www.tech-food.fr/logiciel/hygie)
- [Hygie sur l'App Store](https://apps.apple.com/fr/app/hygie-haccp/id1488273943)
- [Hygiea](https://hygiea.fr/)
- [Comparatif logiciels HACCP (Hackceleration)](https://hackceleration.com/fr/labs/meilleur/logiciel-haccp)
- [Comparatif logiciels HACCP (La Fabrique du Net)](https://www.lafabriquedunet.fr/logiciels/gestion/logiciel-haccp)
- [Octopus HACCP — offres](https://octopus-haccp.com/?p=15412)
- [traqfood](https://traqfood.com/)
- [Pack Hygiène Restaurant — prix](https://pack-hygiene-restaurant.fr/guide-haccp/pack-hygiene-restauration)
- [Wek HACCP sur l'App Store](https://apps.apple.com/ro/app/wektoo/id1540282071?l=ro)
- [Sécurité des aliments : qui contrôle quoi ? (agriculture.gouv.fr)](https://agriculture.gouv.fr/securite-des-aliments-qui-controle-quoi)
- [GBPH Restaurateur, version novembre 2015 (agriculture.gouv.fr)](https://agriculture.gouv.fr/sites/default/files/gph_20165905_0001_p000.pdf)
- [Règles de traçabilité, délais de conservation (L'Hôtellerie Restauration)](https://www.lhotellerie-restauration.fr/actualite/hygiene-en-fiche-pratique-respecter-les-regles-de-tracabilite-57549)
- [Règles d'hygiène dans la restauration (service-public.fr)](https://entreprendre.service-public.gouv.fr/vosdroits/F32189)
