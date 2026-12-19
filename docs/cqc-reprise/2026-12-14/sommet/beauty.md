# Les quatre Beauty sans armure

Les quatre planches de la tenue `mgs4-nextgen` utilisent les dessins de repos du projet dans `public/cqc/assets/bb-nextgen-20261210/<uid>/right.png`. Chaque dessin a été examiné avec la planche de son incarnation dans `combat-sprites/<uid>/a-right-v1.png`. Les tailles et CRC32 ci-dessous correspondent à ces dernières planches dans l’archive P38 fournie.

| N° | Incarnation | Octets P38 | CRC32 décimal | Geste distinctif | Écart horizontal min. | Écart vertical min. |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| 019 | `archive__crying_beauty` | 889 605 | 2424703674 | Paumes ouvertes en avant | 144 px | 38 px |
| 020 | `archive__laughing_beauty` | 1 799 505 | 4258873872 | Coup de pied haut | 128 px | 38 px |
| 021 | `archive__raging_beauty` | 1 209 978 | 1057011194 | Direct en fente | 86 px | 62 px |
| 022 | `archive__screaming_beauty` | 1 805 210 | 3769398368 | Montée du genou | 145 px | 21 px |

Les PNG dans `public/cqc/assets/wardrobe-archive/releve-actions-019.png` à `releve-actions-022.png` conservent les pixels des quatre créations. Chacun mesure 1 536 × 1 024 pixels et comporte six dessins orientés à droite. La rangée supérieure montre la marche, la garde et l’accroupissement. La rangée inférieure montre l’attaque, la réaction à l’impact et la chute au sol.

Pour contrôler les séparations, on répartit chaque planche en six cases de 512 × 512 pixels. Dans chaque case, on relève les bornes des pixels dont l’alpha est supérieur ou égal à 90 sur 255. L’écart horizontal est le plus petit espace entre deux rectangles consécutifs d’une même rangée. L’écart vertical sépare le bas de la première rangée du haut de la seconde. Les 24 silhouettes restent distinctes. Ces mesures caractérisent les dessins et laissent le réglage des points d’appui au jeu.
