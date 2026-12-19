# Tanker · Solid Snake dans MGS2

Les quatre tenues appartiennent à `core__snake_mgs2`. Les poses de repos du projet ont servi de références individuelles. Les deux planches du personnage dans l’archive P38 fournie ont été comparées visuellement et contrôlées par taille et CRC32. Les chemins de cette note sont relatifs à `public/cqc/`.

| Planche P38 dans `assets/combat-sprites-pass16/core__snake_mgs2/` | Octets | CRC32 hexadécimal | SHA-256 |
| --- | ---: | --- | --- |
| `right-v1.png` | 1 285 615 | `b198c8d4` | `4a8acf972c8b3a9dfbbf3521700b031ffd2f678c0c807922a892dff43ffebc92` |
| `left-v1.png` | 1 233 323 | `89a0520e` | `c4d9fb1a72f080e398ca6879d1f2f53294eceb851cc90d2105c448c2a47f985a` |

## Dessins de référence

- Les lunettes, le poncho et le smoking partagent l’atlas `assets/wardrobe-archive/of-051.png` dont le SHA-256 vaut `8bb6f34e4dd73ec62bf6c2bcb13dacea48b414434d1cc9cc7a57fc7c1f552ee5`. Les rectangles distinguent les trois costumes.
- Le rétro utilise `assets/lot4-20261203/original-a/core__snake_mgs2--retro.png` dont le SHA-256 vaut `4d0954f4de26969dacfb5308462a9eff1fe854cb9143ec3877887fc6afce7059`. Cette source contient aussi le repos orienté vers la gauche au rectangle `[915,12,396,997]`.

| N° | Identifiant | Repos vers la droite [x, y, largeur, hauteur] | Geste d’attaque |
| --- | --- | --- | --- |
| 037 | `official--lunettes-bonus` | `[4,698,260,689]` | Direct du poing en fente |
| 038 | `official--poncho-intro` | `[794,4,322,690]` | Coup de pied vers l’avant sous le poncho |
| 039 | `retro` | `[225,12,395,997]` | Coup de pied latéral |
| 040 | `official--smoking-substance` | `[1120,4,232,690]` | Paume ouverte, veste en mouvement |

## Mesures des nouveaux dessins

Les quatre fichiers `assets/wardrobe-archive/releve-actions-037.png` à `releve-actions-040.png` reprennent directement les créations RGBA de 1 536 × 1 024 pixels. Chaque planche réinterprète la tenue dans six poses vers la droite. L’archive atteste les sources du personnage, sans garantir une correspondance exacte de ces nouveaux gestes avec les animations du jeu d’origine.

La hauteur mesure la silhouette en marche au seuil d’alpha de 90 sur 255. Les abscisses d’appui sont des repères visuels en pixels depuis le bord gauche de la planche entière. Pour les coups de pied, le repère suit la botte restée au sol. Les deux autres attaques prennent le milieu des appuis.

| N° | Hauteur | Marche | Garde | Accroupi | Attaque | Impact | KO |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 037 | 468 | 247 | 749 | 1 267 | 223 | 741 | 1 266 |
| 038 | 467 | 275 | 760 | 1 270 | 175 | 722 | 1 264 |
| 039 | 459 | 251 | 750 | 1 276 | 163 | 755 | 1 267 |
| 040 | 457 | 265 | 746 | 1 274 | 229 | 753 | 1 267 |

Pour contrôler la séparation des silhouettes, la rangée supérieure est divisée à 512 et 1 024 px, la rangée inférieure à 512 et 970 px. Les bottes au sol des planches 037 et 038 commencent respectivement à 1 014 et 1 006 px au seuil d’alpha de 10 sur 255. Cette seconde découpe garde les deux bottes entières. À ce seuil, les 24 dessins disposent d’au moins 56 px libres entre voisins d’une même rangée et 41 px entre rangées.
