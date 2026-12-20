# Marque Pastille — fichiers

Version 0.1 · 20 décembre 2026

## Logo retenu

- **Icône d'application** : la pastille-coche (piste 1).
- **Logo écrit** : « pastille » + point vert (piste 3), en Bricolage Grotesque Bold vectorisée (aucune police requise pour l'afficher).

| Fichier | Usage |
|---|---|
| `pastille-app-icon.svg` / `pastille-app-icon-1024.png` | Icône App Store et Google Play (carré plein, sans transparence) |
| `pastille-icon-512.png`, `pastille-icon-180.png` | Google Play (512), icône iOS / raccourci web (180) |
| `pastille-mark.svg` | Pastille-coche seule, fond transparent |
| `favicon.svg`, `pastille-icon-32.png` | Onglet du navigateur |
| `pastille-wordmark.svg` / `.png` | Logo écrit sur fond clair |
| `pastille-wordmark-reverse.svg` | Logo écrit sur fond sauge foncé |
| `tokens.css` | Design tokens (couleurs, typo, espacements, rayons, tailles tactiles) |

## Règles d'usage

- Le point vert du logo écrit est toujours `#22A06B`, sur fond clair comme sur fond foncé.
- Zone de protection autour du logo : au moins la hauteur du point.
- Taille minimale du logo écrit : 80 px de large à l'écran.
- Pas de texte blanc sur le tomate (contraste 2,8:1, insuffisant).
- Les couleurs de statut servent de pastilles ou d'icônes, toujours avec un libellé en encre.

## Contrastes vérifiés (WCAG)

| Paire | Rapport | Verdict |
|---|---|---|
| Encre sur crème | 16,5:1 | AAA |
| Sauge foncé sur crème (et inverse) | 9,1:1 | AAA |
| Gris foncé `#3D3D3D` sur crème | 10,3:1 | AAA |
| Gris texte `#5C5C5C` sur crème | 6,3:1 | AA (pas plus clair) |
| Rouge texte `#B3261E` sur blanc | 6,5:1 | AA |
| Titre d'alerte `#8C1D18` sur rose | 7,8:1 | AAA |
| Texte ambre `#6B4A00` sur fond ambre | 7,2:1 | AAA |
| Encre sur ambre | 8,5:1 | AAA |
| Icône blanche sur vert statut | 3,3:1 | OK pour une icône (≥ 3:1), jamais pour du texte |
| Icône blanche sur rouge statut | 3,9:1 | OK pour une icône, jamais pour du texte |
| Blanc sur tomate | 2,8:1 | Interdit |

## À faire

- Mode sombre : valeurs provisoires dans `tokens.css`, contrastes à recalculer.
- Vérification de lisibilité de l'icône à 29 px et 40 px sur un vrai téléphone.

Police : Bricolage Grotesque (SIL Open Font License), Inter (SIL Open Font License).
