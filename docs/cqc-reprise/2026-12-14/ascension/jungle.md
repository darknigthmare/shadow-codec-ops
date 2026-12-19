# Naked Snake dans MGS3

Les sept tenues de ce lot appartiennent à `core__snake`. Elles conservent leurs deux dessins de repos. Les 42 nouveaux dessins d’action utilisent la vue de droite comme référence. La vue de gauche en mouvement emploie un reflet, qui inverse aussi les détails asymétriques comme le cache-œil. Ces adaptations ne certifient pas une reproduction exacte des animations du jeu commercial.

## Références vérifiées

Les six PNG de `public/cqc/assets/combat-sprites/core__snake/` ont été comparés aux fichiers décompressés de l’archive P38 fournie. Les tailles, CRC32 et SHA-256 correspondent dans les deux sens. La planche `a-right-v1.png` donne les proportions du personnage. Les tableaux présentent les douze premiers caractères de chaque SHA-256.

| Planches fournies | Droite | Gauche |
| --- | --- | --- |
| `a-{right,left}-v1.png` | `7133eeefeac5` | `257e1a19bb50` |
| `b-{right,left}-v1.png` | `eaead8874a83` | `f00fdadddf0c` |
| `c-{right,left}-v1.png` | `398abdf88e7b` | `15d078b67cd3` |

Les tenues proviennent du vestiaire déjà présent dans le projet. Pour chaque référence, le moteur a isolé la pose de droite indiquée sous la forme `x,y,largeur,hauteur`. Les coordonnées sont en pixels depuis le coin supérieur gauche. Les chemins du tableau partent de `public/cqc/assets/`.

| N° | Tenue | Source du repos | Rectangle | SHA-256 source |
| --- | --- | --- | --- | --- |
| 044 | Barracuda | `missing-20261203/official-a/snake-barracuda.png` | `161,15,552,856` | `e32cabe162c2` |
| 045 | Châssis cybernétique | `lot4-20261203/original-b/core__snake--cyborg.png` | `38,9,627,993` | `873ff92f1a1d` |
| 046 | Coiffe crocodile | `missing-20261203/official-a/snake-crocodile-cap.png` | `40,7,614,1006` | `02975eed70a2` |
| 047 | Cérémonie | `lot3-20261203/official/snake-us-ceremony.png` | `31,8,547,867` | `5462eebeb486` |
| 048 | Zombie | `lot4-20261203/original-b/core__snake--zombie.png` | `37,5,616,1012` | `1c870ff9b7d5` |
| 049 | GA-KO | `lot4-20261203/official/snake-ga-ko.png` | `261,4,361,1015` | `f86327d19f2b` |
| 050 | Maintenance | `lot3-20261203/official/snake-maintenance.png` | `32,4,544,873` | `0068a172123c` |

## Lecture des gestes

Les fichiers `public/cqc/assets/wardrobe-archive/releve-actions-044.png` à `050.png` sont des PNG RGBA de 1 536 × 1 024 pixels. La première rangée montre la marche, la garde et la position accroupie. La seconde montre l’attaque, le recul après impact et le K.-O. Les animations donnent une attitude distincte à chaque variante.

- **Barracuda** garde les taches vert clair sur la veste et les jambes, jusque dans la fente à paume ouverte.
- **Châssis cybernétique** croise les avant-bras métalliques en garde. Les articulations restent visibles sous les plaques olive.
- **Coiffe crocodile** conserve la tête factice au sol. Pendant le recul, la main retient le museau qui se relève.
- **Cérémonie** prend une marche très droite, puis porte la main aux décorations au moment de l’impact.
- **Zombie** avance le dos courbé et tend les deux mains. La joue décomposée et les déchirures de la tenue restent visibles. Une seconde génération a corrigé le fond semi-opaque du premier essai.
- **GA-KO** conserve les motifs de canards sur la manche et le pantalon pendant le direct et la chute.
- **Maintenance** conserve l’empiècement clair sur les épaules. Snake se ramasse en position basse, les mains près des genoux.

## Mesures des planches

Les mesures retiennent les pixels à partir de 90 sur 255 d’alpha. La hauteur visible de marche inclut la coiffe ou le béret. Le moteur peut donc employer une autre hauteur de référence pour garder la même taille de corps. Les écarts donnent le nombre minimal de colonnes et de lignes libres entre deux silhouettes voisines. Les abscisses proposées pour les appuis sont absolues dans chaque planche et suivent l’ordre des six gestes.

| N° | SHA-256 de la planche | Marche | Écart horizontal | Écart vertical | Appuis X |
| --- | --- | ---: | ---: | ---: | --- |
| 044 | `b0eb636cb3b1` | 471 | 83 | 48 | `245,746,1205,236,752,1283` |
| 045 | `b1884b2436c1` | 484 | 76 | 42 | `246,757,1258,248,751,1291` |
| 046 | `372cf6bc2cbb` | 468 | 117 | 38 | `259,748,1254,265,746,1266` |
| 047 | `c00fdaae58e7` | 495 | 111 | 20 | `250,764,1266,243,752,1286` |
| 048 | `6dbbb335056d` | 493 | 50 | 26 | `243,760,1273,246,778,1286` |
| 049 | `e97def8344ce` | 485 | 81 | 31 | `246,732,1282,242,738,1272` |
| 050 | `3d16260a55d8` | 486 | 94 | 28 | `255,748,1236,241,754,1283` |

Les K.-O. occupent parfois plus de place que la case théorique de 512 pixels. Pour GA-KO, la botte commence à l’abscisse 990. Le détourage suit donc les espaces libres mesurés entre les dessins, ce qui préserve les extrémités.
