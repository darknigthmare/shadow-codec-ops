# Crête · Psycho Mantis

Ces quatre créations reprennent les costumes de `core__mantis` déjà disponibles. Elles ajoutent chacune six gestes au repos existant. La planche de base `a-right-v1.png` permet de comparer la silhouette, les mains et le pas. Les poses sont extrapolées pour le jeu du projet.

## Vérification du matériel fourni

Longueur et CRC32 des six PNG de `public/cqc/assets/combat-sprites/core__mantis/` vérifiés dans l’index de l’archive P38 fournie.

| Fichier | Octets | CRC32 |
| --- | ---: | --- |
| `a-left-v1.png` | 1248817 | `91913d18` |
| `a-right-v1.png` | 1047374 | `b3ad1cf2` |
| `b-left-v1.png` | 1281054 | `c12729f8` |
| `b-right-v1.png` | 1291852 | `0de447a3` |
| `c-left-v1.png` | 1139727 | `706c137a` |
| `c-right-v1.png` | 1085528 | `ad1ec579` |

## Références des tenues

Le dossier `public/cqc/assets/lot4-20261203/original-b` donne le repos dans les deux orientations. Pour chaque suffixe, les fichiers `core__mantis--suffixe.png` et `core__mantis--suffixe-left.png` ont la même empreinte et des zones de dessin distinctes. Les coordonnées donnent la position du coin supérieur gauche puis les dimensions en pixels. Les empreintes sont abrégées aux douze premiers caractères.

| Planche | Suffixe | Droite | Gauche | SHA-256 du repos |
| --- | --- | --- | --- | --- |
| 083 | `metalgear` | 134, 6, 554, 1006 | 845, 7, 563, 1004 | `c56020a576f7` |
| 084 | `survive` | 160, 1, 567, 1017 | 812, 3, 572, 1015 | `be5ab24316bb` |
| 085 | `zombie` | 42, 5, 690, 1011 | 800, 5, 695, 1012 | `eb33c3c889f7` |
| 086 | `furry` | 79, 8, 630, 1009 | 825, 9, 632, 1009 | `ab88b4e89b10` |

## Mesures des gestes

Les planches transparentes `releve-actions-083.png` à `releve-actions-086.png` sont dans `public/cqc/assets/wardrobe-archive/`. La hauteur brute retient la plus haute silhouette entre la marche et la garde à partir d’une opacité de 64 sur 255. Les axes sont exprimés en pixels depuis la gauche de la planche, dans l’ordre marche, garde, posture basse, attaque, impact, K.-O. Les nouveaux dessins sont réfléchis vers la gauche.

| Planche | Variante | Hauteur brute | Axes horizontaux | SHA-256 des gestes |
| --- | --- | ---: | --- | --- |
| 083 | Châssis psychique | 452 | 256, 737, 1252, 188, 763, 1270 | `c6793bcb7409` |
| 084 | Dité | 477 | 245, 739, 1261, 214, 742, 1266 | `5958204fec26` |
| 085 | Zombie | 475 | 244, 743, 1246, 185, 754, 1280 | `b2c8cc72c67f` |
| 086 | Totem rat | 456 | 265, 751, 1254, 188, 751, 1264 | `aa6fc4d84f66` |

L’attaque projette les deux paumes de Mantis vers l’avant. Le châssis ouvre ses pinces tandis que la variante Dité s’appuie sur une jambe pliée pour compenser le sac. Sur la tenue zombie, les bras retombent après l’impact. Le totem rat garde sa queue derrière lui pendant la poussée. Sa hauteur de référence de 450 pixels tient compte des oreilles qui portent le repos à 233 pixels dans le test Core.

La première planche Dité avait un voile gris sur le fond transparent. La seconde a remplacé cet essai. Au seuil d’opacité de 10 sur 255, les quatre planches retenues présentent au minimum 47 lignes libres entre les rangées et 96 colonnes libres entre les gestes d’une même rangée.
