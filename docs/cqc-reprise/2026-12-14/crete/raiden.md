# Raiden • MGS2

Les cinq tenues déjà sélectionnables du profil `core__raiden_mgs2` reçoivent chacune leur propre série de six poses. Le déguisement BDU de Shell 1 et les deux options Ninja des missions VR gardent leurs entrées distinctes. Le loup blanc et le bipède reprennent les créations du vestiaire. Le bipède reste un costume dessiné du combattant.

## Références

Les longueurs et les CRC32 des six fichiers du répertoire `public/cqc/assets/combat-sprites/core__raiden_mgs2/` concordent avec les entrées de l’archive P38 fournie.

| Fichier | Octets | CRC32 décimal |
| --- | ---: | ---: |
| a-right-v1.png | 1 192 174 | 1670030028 |
| a-left-v1.png | 1 305 103 | 2836128123 |
| b-right-v1.png | 1 216 776 | 814109301 |
| b-left-v1.png | 1 258 201 | 3765478512 |
| c-right-v1.png | 1 362 507 | 3221302953 |
| c-left-v1.png | 1 391 281 | 2941974636 |

Les poses de repos ci-dessous proviennent du répertoire `public/cqc/assets/wardrobe-archive/`. Chaque rectangle est exprimé en pixels depuis le coin supérieur gauche dans l’ordre X, Y, largeur et hauteur. Les douze premiers caractères du SHA-256 repèrent la version vérifiée. Les planches 075 et 076 reposent sur deux cellules différentes d’un même PNG.

| Planche | Tenue | Fichier de repos | Rectangle | SHA-256 abrégé |
| --- | --- | --- | --- | --- |
| 074 | Déguisement BDU de Shell 1 | of-019.png | 443, 4, 498, 1243 | `3bfd6a96971b` |
| 075 | Loup blanc | oc-020.png | 732, 4, 724, 724 | `f4626f6a82de` |
| 076 | Bipède | oc-020.png | 4, 732, 724, 724 | `f4626f6a82de` |
| 077 | Ninja, adaptation | complement-008.png | 4, 4, 493, 919 | `390ba26219f1` |
| 078 | Ninja, archives | restauration-004.png | 4, 4, 776, 1208 | `d2b09365b63f` |

## Appuis et lecture des gestes

Les cinq PNG transparents de 1 536 × 1 024 pixels rassemblent trente silhouettes. La première rangée montre la marche, la garde et l’accroupissement. La seconde porte l’attaque, la réaction et le K.-O. Les centres X sont absolus, dans cet ordre. La hauteur en pixels correspond à la plus haute des deux premières silhouettes, au seuil d’opacité 64 sur 255. Les marges indiquent les intervalles libres minimaux entre les figures d’une rangée et entre les rangées, au seuil 10 sur 255.

| Planche | Hauteur | Centres X | Marges X et Y | SHA-256 abrégé |
| --- | ---: | --- | ---: | --- |
| 074 | 468 | 264, 741, 1256, 158, 742, 1262 | 120 et 54 | `0d191cf28395` |
| 075 | 466 | 249, 774, 1286, 209, 765, 1275 | 78 et 59 | `0e9ce9ac33db` |
| 076 | 439 | 244, 778, 1292, 246, 776, 1275 | 61 et 100 | `90142b2a07de` |
| 077 | 449 | 250, 754, 1288, 140, 750, 1283 | 138 et 60 | `c9bd75f99e06` |
| 078 | 461 | 251, 755, 1278, 219, 748, 1278 | 110 et 61 | `4dc5b28268fa` |

Les deux coups de pied des planches 074 et 077 prennent appui sur la jambe arrière. Le loup bondit les griffes en avant. Le bipède déplie les pattes pendant la charge et s’effondre en repliant son châssis. Sur la variante 078, la lame est visible à la marche, en position basse et pendant l’élan. La garde, la réaction et la chute ont les mains libres. Les poses sont des adaptations dessinées des tenues de référence. Les vues vers la gauche sont réfléchies.
