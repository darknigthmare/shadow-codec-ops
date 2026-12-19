# Crête · Sniper Wolf

Les planches 091 à 094 concernent les quatre dernières tenues sans gestes de `core__wolf`. Elles conservent chacune les deux vues de repos de la même incarnation. Les six poses par tenue sont des adaptations des références du vestiaire. Le moteur les reflète pour les gestes tournés à gauche.

## Sources de référence

Les six fichiers de base de `public/cqc/assets/combat-sprites/core__wolf/` ont la même taille et le même CRC32 que les entrées correspondantes de l’archive P38 fournie.

| Fichier | Octets | CRC32 |
| --- | ---: | --- |
| `a-left-v1.png` | 1 234 286 | `e74d9495` |
| `a-right-v1.png` | 1 128 670 | `28d90f6e` |
| `b-left-v1.png` | 1 329 830 | `d5767614` |
| `b-right-v1.png` | 1 313 081 | `14d8fa2b` |
| `c-left-v1.png` | 1 384 327 | `61f4cea7` |
| `c-right-v1.png` | 1 338 555 | `05eb75c2` |

Les costumes proviennent de `public/cqc/assets/lot4-20261203/original-b/`. Les fichiers `core__wolf--<tenue>.png` et `core__wolf--<tenue>-left.png` de chaque paire contiennent les mêmes octets. Chaque direction utilise un rectangle différent dans ce fichier, noté dans l’ordre X, Y, largeur et hauteur en pixels. Le tableau donne les douze premiers caractères du SHA-256 commun aux deux vues.

| Planche | Tenue | Repos à droite | Repos à gauche | SHA-256 |
| --- | --- | --- | --- | --- |
| 091 | `metalgear` | `[71, 24, 497, 963]` | `[881, 21, 596, 968]` | `a3d283336f16` |
| 092 | `survive` | `[116, 5, 553, 1013]` | `[799, 7, 620, 1005]` | `5e6091dc06b2` |
| 093 | `zombie` | `[66, 13, 586, 998]` | `[808, 12, 634, 996]` | `210a020baee4` |
| 094 | `furry` | `[83, 14, 572, 992]` | `[840, 20, 590, 977]` | `77d9e48ac5a3` |

Chaque dessin de référence a été isolé depuis la vue de droite. Les quatre extractions ont été comparées pixel par pixel aux rectangles du catalogue. Le canal alpha et les couleurs des pixels opaques sont identiques. Sur les bords translucides, l’écart maximal de couleur pondéré par l’alpha reste inférieur à un niveau sur 255.

## Poses et points d’appui

Les quatre PNG transparents de 1 536 × 1 024 pixels ont été conservés tels quels. Chaque ligne du tableau suit l’ordre de lecture de la planche, d’abord marche, garde et accroupissement, puis attaque, impact et K.-O. Les hauteurs des silhouettes et leurs appuis verticaux sont mesurés au seuil d’opacité de 64 sur 255. Les centres horizontaux sont indiqués en pixels depuis le bord gauche du PNG.

| Planche | Hauteurs brutes | Centres horizontaux | Référence du corps | SHA-256 de la planche |
| --- | --- | --- | ---: | --- |
| 091 | 450, 361, 287, 354, 397, 137 | 273, 750, 1262, 203, 756, 1261 | 430 | `efdfe1b4a7b9` |
| 092 | 468, 445, 311, 432, 435, 120 | 254, 743, 1251, 221, 760, 1262 | 468 | `614b75240d70` |
| 093 | 458, 464, 328, 424, 449, 140 | 240, 744, 1246, 222, 745, 1263 | 464 | `d9967df9b916` |
| 094 | 456, 403, 285, 365, 414, 162 | 244, 741, 1256, 198, 763, 1276 | 428 | `9d2860b0a2a9` |

Le châssis de précision replie les épaules en garde et avance la pince pour l’attaque. La tenue Dité bondit genou en avant. La version en décomposition progresse voûtée et tend la main, tandis que la louve arctique plonge en avant. Dans les bonds, l’axe horizontal suit le bassin pour éviter que le pied arrière ne déplace tout le corps. La hauteur de référence du châssis tient compte des plaques de tête et celle de la louve laisse dépasser les oreilles.

Au seuil d’opacité de 10 sur 255, les silhouettes sont séparées par au moins 32 colonnes et 43 lignes vides sur les quatre planches. Pour la tenue en décomposition, les cheveux de la dernière pose commencent dès X = 1 003. La séparation avec la pose précédente se situe à X = 954 afin de préserver la chevelure.
