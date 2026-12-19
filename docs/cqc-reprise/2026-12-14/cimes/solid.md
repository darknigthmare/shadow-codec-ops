# Solid Snake à Shadow Moses

Les trois planches complètent les tenues de `core__solid` dans sa version PlayStation de 1998. L’archive fournie `CQC_Versus_Legacy_Pass38_Complet.zip` contient la référence du personnage, `public/cqc/assets/combat-sprites/core__solid/a-right-v1.png`. Le fichier du projet correspond à l’entrée P38 par sa taille de 1 226 820 octets et son CRC32 décimal 3551361070. Son SHA-256 local, `beeb232d8bad76e633cc8d33fed3caf7c8ffbe58db50c61ece3fdbe14e82bcc3`, correspond à l’empreinte du catalogue.

## Dessins de référence des tenues

Chaque pose de repos orientée à droite a été consultée dans son fichier puis isolée à l’écran suivant le rectangle du catalogue. Cette pose donne les couleurs et les proportions de la tenue. La planche P38 fournit la référence de mouvement. Les chemins ci-dessous sont relatifs à `public/cqc/assets/`. Les empreintes abrégées sont les douze premiers caractères du SHA-256 vérifié.

| Planche | Identifiant | Repos du projet | Rectangle droit en pixels | SHA-256 du repos |
| --- | --- | --- | --- | --- |
| 034 | `zombie` | `lot4-20261203/original-b/core__solid--zombie.png` | 48, 14, 612, 990 | `355b5f0be11b` |
| 035 | `official--smoking` | `wardrobe-archive/of-022.png` | 4, 4, 574, 1210 | `dbbb81660997` |
| 036 | `furry` | `lot4-20261203/original-b/core__solid--furry.png` | 66, 3, 577, 1007 | `69f277025fc8` |

La variante zombie avance le dos voûté et tend les deux mains pendant l’attaque. Le smoking reprend la veste noire, les revers satinés et le nœud papillon. Solid ajuste son col en marchant. Le loup garde son museau, ses oreilles, sa queue et ses pattes à chaque changement de posture. Les six dessins de chaque planche sont des créations fondées sur ces tenues du projet.

## Mesures des nouvelles planches

Les PNG `wardrobe-archive/releve-actions-034.png` à `releve-actions-036.png` sont les sorties RGBA intactes de 1 536 × 1 024 pixels. L’ordre de lecture est marche, garde, accroupissement, attaque, recul et K.-O. Les six coordonnées X ci-dessous sont absolues dans la planche. Elles repèrent le milieu des appuis au bas de la silhouette et, pour la chute, la moyenne des abscisses des pixels visibles. Le seuil utilisé est de 10 sur 255 pour le canal alpha.

| Planche | SHA-256 du résultat | Hauteur debout | Centres X proposés | Espace entre rangées |
| --- | --- | ---: | --- | ---: |
| 034 | `6247d8f0470d` | 471 px | 231, 753, 1287, 206, 735, 1266 | 42 px |
| 035 | `de8289d49347` | 492 px | 260, 768, 1282, 231, 777, 1259 | 32 px |
| 036 | `26d7498bd136` | 497 px | 283, 761, 1296, 248, 772, 1277 | 33 px |

La hauteur de référence est la plus grande des deux postures debout. La garde du zombie mesure 471 pixels contre 460 pour sa marche voûtée. Les trois séparations entre recul et chute se situent respectivement entre les colonnes 907 et 994, 903 et 979, 948 et 1045. Une séparation à X = 960 pour la rangée basse évite de couper le pied du zombie ou les rubans du smoking. Les silhouettes restent entières et ne se touchent pas.

Pour la planche 036, les 497 pixels visibles de la marche incluent les oreilles. La tenue de repos réserve 48 pixels en haut de sa cellule et utilise une hauteur corporelle de 958 pixels. Le moteur emploie donc 475 pixels de référence pour la planche d’action, au prorata du corps et des oreilles. Les rectangles conservent le dessin entier.
