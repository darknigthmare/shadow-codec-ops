# Ascension · Variantes de Naked Snake et d’Ocelot

Les planches 058 à 063 suivent Naked Snake en 1964 (`core__snake`) et les planches 064 à 066 suivent Ocelot dans MGS2 (`core__ocelot_mgs2`). Chaque tenue conserve son identifiant et sa pose de repos dans le vestiaire. Les chemins ci-dessous partent de `public/cqc/`.

## Sources des personnages

Les huit fichiers locaux ont la taille et le CRC32 des entrées correspondantes de l’archive P38 fournie. Les vues de droite `a-right-v1.png` et `right-v1.png` ont servi au contrôle visuel des incarnations.

| Fichier P38 | Octets | CRC32 |
| --- | ---: | --- |
| `assets/combat-sprites/core__snake/a-left-v1.png` | 1 513 582 | `a3bced02` |
| `assets/combat-sprites/core__snake/a-right-v1.png` | 1 415 437 | `326fab67` |
| `assets/combat-sprites/core__snake/b-left-v1.png` | 1 478 883 | `8802785d` |
| `assets/combat-sprites/core__snake/b-right-v1.png` | 1 344 293 | `0c897702` |
| `assets/combat-sprites/core__snake/c-left-v1.png` | 1 627 253 | `aaf0fe3d` |
| `assets/combat-sprites/core__snake/c-right-v1.png` | 1 545 665 | `140615e5` |
| `assets/combat-sprites-pass16/core__ocelot_mgs2/left-v1.png` | 1 644 307 | `0d68cf73` |
| `assets/combat-sprites-pass16/core__ocelot_mgs2/right-v1.png` | 1 526 678 | `1dbb39b5` |

## Références du vestiaire

Pour chaque tenue, la référence individuelle reprend la première pose de repos tournée vers la droite. Les neuf empreintes SHA-256 des PNG d’origine correspondent au catalogue. Les rectangles donnent la position du coin supérieur gauche, la largeur et la hauteur en pixels. Les références isolées ont le même canal alpha et les mêmes couleurs opaques que ces rectangles. L’écart de couleur pondéré par l’alpha reste inférieur à un niveau sur 255 aux bords translucides.

| Planche | Identifiant de tenue | Fichier de référence | Rectangle |
| --- | --- | --- | --- |
| 058 | `mgs3-camo-snow` | `assets/lot4-20261203/official/snake-snow.png` | `[241,5,376,1012]` |
| 059 | `mgs3-camo-soviet-woodland` | `assets/missing-20261203/official-a/snake-soviet-woodland.png` | `[51,17,614,992]` |
| 060 | `furry` | `assets/lot4-20261203/original-b/core__snake--furry.png` | `[28,11,582,995]` |
| 061 | `mgs3-tuxedo` | `assets/lot3-20261203/official/snake-tuxedo.png` | `[121,22,542,986]` |
| 062 | `metalgear` | `assets/lot4-20261203/original-b/core__snake--metalgear.png` | `[110,52,680,799]` |
| 063 | `official--halo-equipment` | `assets/wardrobe-archive/of-013.png` | `[883,4,554,1441]` |
| 064 | `survive` | `assets/lot4-20261203/original-a/core__ocelot_mgs2--survive.png` | `[61,7,743,873]` |
| 065 | `furry` | `assets/lot4-20261203/original-a/core__ocelot_mgs2--furry.png` | `[46,6,663,1010]` |
| 066 | `metalgear` | `assets/lot4-20261203/original-a/core__ocelot_mgs2--metalgear.png` | `[52,14,743,844]` |

## Mesures des poses

Les neuf fichiers `assets/wardrobe-archive/releve-actions-058.png` à `releve-actions-066.png` contiennent 54 poses dessinées à partir de ces références. Ces gestes sont des adaptations pour CQC. Le contrôle de l’archive atteste les sources des personnages et ne garantit pas une reproduction exacte de leurs animations d’origine.

La hauteur mesure la silhouette en marche au seuil d’alpha de 90 sur 255. Les abscisses sont des repères visuels en pixels depuis la gauche de la planche entière. Les poses de frappe des planches 059 et 061 prennent comme appui le pied resté au sol. Les poses au sol prennent le milieu horizontal de la silhouette.

| N° | Variante et attaque | Hauteur | Marche | Garde | Accroupi | Attaque | Impact | KO | Coupures du bas |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 058 | Neige, direct du poing | 471 | 245 | 746 | 1265 | 229 | 718 | 1263 | 512 / 970 |
| 059 | Soviet Woodland, coup de pied latéral | 455 | 251 | 748 | 1265 | 202 | 720 | 1257 | 512 / 970 |
| 060 | Ours, frappe de la patte ouverte | 472 | 261 | 751 | 1253 | 237 | 764 | 1263 | 542 / 970 |
| 061 | Smoking, coup de pied frontal | 461 | 252 | 749 | 1270 | 180 | 748 | 1274 | 512 / 1024 |
| 062 | Châssis à pinces, bras tendu | 462 | 263 | 763 | 1255 | 225 | 792 | 1274 | 512 / 1024 |
| 063 | Équipement HALO, direct en fente | 479 | 275 | 752 | 1254 | 241 | 753 | 1261 | 530 / 970 |
| 064 | Dité, direct avec le sac au dos | 472 | 262 | 765 | 1297 | 256 | 779 | 1280 | 512 / 1024 |
| 065 | Félin, patte tendue et queue relevée | 485 | 284 | 765 | 1282 | 257 | 802 | 1269 | 530 / 970 |
| 066 | Châssis à ailettes, charge en avant | 452 | 252 | 770 | 1260 | 221 | 803 | 1289 | 512 / 1024 |

Les PNG RGBA de 1 536 × 1 024 pixels totalisent 18 677 355 octets. Pour le contrôle de séparation, les rangées sont divisées à y = 512 et la rangée supérieure à x = 512 et 1 024. Les deux coupures de la rangée inférieure sont ajustées par planche. Sur la 060, la patte d’attaque se termine à x = 529 et le bandeau de l’impact commence à x = 555. À un seuil d’alpha de 10 sur 255, il reste au minimum 25 pixels libres entre deux dessins voisins de la même rangée et 50 pixels entre rangées.
