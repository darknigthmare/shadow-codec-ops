# Olga sur le Tanker • Planches 079 à 082

Les quatre tenues supplémentaires complètent les cinq apparences déjà animées du profil `core__olga_mgs2`. La tenue du Big Shell est le choix `official--uniforme-plant` déjà proposé au vestiaire d’Olga. La variante ne change pas le combattant sélectionné.

## Sources

Les planches d’origine de `public/cqc/assets/combat-sprites-pass16/core__olga_mgs2/` concordent en taille et CRC32 avec les entrées de l’archive P38 fournie. Les empreintes abrégées ci-dessous reprennent les douze premiers caractères du SHA-256 local.

| Fichier | Octets | CRC32 | SHA-256 |
| --- | ---: | ---: | --- |
| `right-v1.png` | 1 345 475 | 413757758 | `4846c12997ba` |
| `left-v1.png` | 1 459 238 | 3632251539 | `de91f8313990` |

Chaque planche adapte le dessin de repos à droite de la tenue indiquée. Les trois créations proviennent des fichiers `core__olga_mgs2--<tenue>.png` et `core__olga_mgs2--<tenue>-left.png` dans `assets/lot4-20261203/original-a/`. Dans chaque paire, les deux fichiers partagent leurs octets et leurs vues occupent deux rectangles distincts. Le dessin du Big Shell provient de `assets/wardrobe-archive/of-013.png`. Les rectangles indiquent x, y, largeur et hauteur, en pixels.

| Planche | Tenue | SHA-256 de la source | Repos à droite | Repos à gauche |
| --- | --- | --- | --- | --- |
| 079 | `zombie` | `f0729d8695aa` | 64, 10, 602, 1002 | 829, 13, 631, 999 |
| 080 | `survive` | `850f931566aa` | 83, 11, 615, 1001 | 812, 13, 627, 999 |
| 081 | `furry` | `f9fc1af6030f` | 66, 2, 621, 1011 | 832, 5, 639, 1007 |
| 082 | `official--uniforme-plant` | `9e64b3adaf76` | 453, 4, 426, 1442 | Reflet |

## Appuis en jeu

Le moteur lit dans l’ordre la marche, la garde, l’accroupissement, l’attaque, le recul à l’impact et le K.-O. Les centres X sont mesurés depuis le bord gauche de la planche. La hauteur retient le maximum entre la marche et la garde au seuil alpha de 64 sur 255. Les six poses sont réfléchies pour les mouvements vers la gauche, ce qui inverse les détails asymétriques des tenues.

| Planche | Hauteur brute | Centres X | SHA-256 de la planche |
| --- | ---: | --- | --- |
| 079 | 470 | 234, 748, 1262, 196, 755, 1251 | `3b98ded833a4` |
| 080 | 443 | 261, 776, 1281, 243, 737, 1234 | `0ea5fa424199` |
| 081 | 476 | 264, 760, 1263, 209, 734, 1256 | `961454b5dc68` |
| 082 | 471 | 254, 750, 1265, 190, 721, 1258 | `0783d1b4ddcb` |

La posture de la variante zombie incline le buste et tend les doigts vers l’avant. La cape de la variante Dité accompagne la course et le coup de coude. Les oreilles du loup portent sa hauteur de repos à 238 et 237 pixels selon l’orientation, contre 230 pour les autres variantes. Cette différence intervient dans le calcul de l’échelle. Le coup de pied de l’uniforme du Big Shell prend appui sur la botte située à X = 190. Les gestes sont des adaptations du projet.

Sur les quatre planches de 1 536 × 1 024 pixels, les rangées sont séparées d’au moins 40 pixels vides au seuil alpha de 10 sur 255. La séparation horizontale la plus étroite fait 29 pixels. Sur la 080, l’attaque finit à X = 478 et le bord de la cape de la pose suivante commence à X = 508. Une découpe à X = 493 conserve cette cape en entier.
