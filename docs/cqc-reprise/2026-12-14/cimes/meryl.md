# Meryl Silverburgh dans MGS1

Les trois tenues appartiennent à `core__meryl_mgs1`, l’incarnation PlayStation de 1998. Le repos provient du [vestiaire du projet](../../../../public/cqc/src/cqc-wardrobe-pages.js). Les 18 dessins d’action sont de nouvelles adaptations de ce personnage et de ces tenues. La fidélité exacte au jeu commercial reste à apprécier visuellement.

## Sources contrôlées

Les six planches de Meryl dans l’archive P38 fournie ont été décompressées puis comparées à celles de `public/cqc/assets/combat-sprites/core__meryl_mgs1/`. La taille, le CRC32 et le SHA-256 correspondent pour les six fichiers. Les tableaux ci-dessous donnent les douze premiers caractères des SHA-256.

| Fichiers | Vers la droite | Vers la gauche |
| --- | --- | --- |
| `a-{right,left}-v1.png` | `eefc2d4fe0ec` | `7fdbd42d181a` |
| `b-{right,left}-v1.png` | `d78d8ec8d1bf` | `11142313b6be` |
| `c-{right,left}-v1.png` | `0eaef65b37a9` | `5c53a1870fdd` |

La référence de mouvement est la planche `a-right-v1.png`. Chaque tenue utilise sa propre pose de repos à droite, isolée par le rendu du jeu. Les trois atlas suivants se trouvent dans `public/cqc/assets/wardrobe-archive/`. Les rectangles sont exprimés en pixels dans l’ordre `x,y,largeur,hauteur` depuis le coin supérieur gauche.

| N° | Identifiant de tenue | Atlas de repos | Rectangle | SHA-256 de l’atlas |
| --- | --- | --- | --- | --- |
| 031 | `official--deguisement-genome` | `of-037.png` | `4,4,442,989` | `2ded72e6f7fb` |
| 032 | `official--sneaking-suit-integral` | `of-033.png` | `484,4,255,998` | `0607a9b4842e` |
| 033 | `official--veste-fin` | `of-023.png` | `529,4,421,1165` | `291bf7d531ed` |

## Planches d’action

Chaque PNG RGBA de 1 536 × 1 024 pixels conserve les six dessins dans leur résolution de création. La première rangée montre la marche, la garde et la position accroupie. La seconde montre l’attaque, le recul après impact et la chute au sol. La vue vers la gauche utilise le reflet de ces dessins.

- **Soldat Genome.** Meryl garde la cagoule, les bretelles et les mitaines. Elle monte les poings devant son masque puis repousse l’adversaire de la paume. L’équipement tenu au repos disparaît pendant les gestes à mains libres.
- **Sneaking Suit bonus.** Le bandeau bleu, les plaques de genou et la pochette de cuisse accompagnent une garde ouverte et un direct.
- **Veste de la fin.** Le col orange reste relevé. Meryl avance le coude, puis porte une main au col lorsqu’elle recule.

Les mesures retiennent les pixels dont l’alpha atteint 90 sur 255. La hauteur correspond à la marche. Les écarts sont les nombres minimaux de colonnes ou de lignes libres entre les rectangles de deux silhouettes voisines. Les abscisses d’appui proposées sont absolues dans la planche, dans l’ordre des six poses.

| Fichier | SHA-256 | Hauteur | Écart horizontal | Écart vertical | Appuis X |
| --- | --- | ---: | ---: | ---: | --- |
| `releve-actions-031.png` | `3a6d808151ed` | 483 | 132 | 39 | `267,764,1271,224,757,1285` |
| `releve-actions-032.png` | `b140471a5b8a` | 487 | 133 | 42 | `256,753,1280,253,742,1288` |
| `releve-actions-033.png` | `1d3480caa4e1` | 471 | 139 | 46 | `262,768,1278,254,755,1287` |

Sur la planche 033, deux pixels de la botte au sol atteignent ce seuil à l’abscisse 1 024, au tout début de la dernière case. L’alpha de la colonne précédente reste inférieur ou égal à 3. Les silhouettes restent séparées.
