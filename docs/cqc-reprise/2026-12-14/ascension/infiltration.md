# Naked Snake · Tenues d’infiltration

Les planches 051 à 057 complètent les sept poses de repos de `core__snake`. Elles contiennent chacune six dessins orientés vers la droite. La posture et l’orientation du personnage de référence proviennent du fichier `combat-sprites/core__snake/a-right-v1.png` de l’archive fournie `CQC_Versus_Legacy_Pass38_Complet.zip`. Les chemins de cette note partent de `public/cqc/assets/`.

La copie locale de cette planche correspond à l’entrée de l’archive par la taille de 1 415 437 octets et le CRC32 décimal 846179175. Son SHA-256 local est `7133eeefeac5d28aa53b69d5d2dc09e166e5ad60f5ba61b9881e79e7c711f28a`. Les vêtements, les visages et les accessoires reprennent les dessins des tenues déjà présentes dans le projet. Chaque dessin de repos a été consulté séparément dans le rectangle du catalogue de Versus.

## Provenance des tenues

Les quatre nombres représentent le coin supérieur gauche, la largeur et la hauteur en pixels. La dernière colonne reprend les douze premiers caractères du SHA-256 vérifié sur le fichier de la tenue.

| N° | Identifiant | Dessin du projet | Rectangle droit | SHA-256 abrégé |
| --- | --- | --- | --- | --- |
| 051 | `official--naked-tiger-stripe` | `wardrobe-archive/of-047.png` | 745, 4, 355, 817 | `fd2db9476ae9` |
| 052 | `mgs3-officer-raikov-mask` | `lot3-20261203/official/snake-officer-raikov.png` | 50, 3, 604, 1014 | `4e71af03c979` |
| 053 | `mgs3-officer-unmasked` | `lot3-20261203/official/snake-officer-unmasked.png` | 51, 3, 604, 1015 | `d54c0b1d8283` |
| 054 | `mgs3-camo-olive-drab` | `missing-20261203/official-a/snake-olive-drab.png` | 72, 18, 597, 991 | `221a97400044` |
| 055 | `official--prisoner-bandaged` | `wardrobe-archive/of-012.png` | 1011, 4, 574, 1444 | `4ab825e2ae65` |
| 056 | `mgs3-scientist-uniform` | `lot3-20261203/official/snake-scientist.png` | 97, 14, 536, 999 | `973dc0d7993d` |
| 057 | `mgs3-sneaking-suit-post-injury` | `missing-20261203/official-a/snake-sneaking-suit.png` | 105, 7, 536, 1005 | `6dfc10f82be1` |

## Repères visuels

- La tenue 051 associe un pantalon tigré jaune et vert, une genouillère noire et une ceinture à poches. La tenue de prisonnier 055 possède un pantalon tigré plus sombre et des bandages autour des bras et des côtes. Snake soutient son flanc en marchant.
- Sous la casquette d’officier, le visage blond et rasé du masque de Raikov reste distinct de celui de Snake, brun et barbu. Les deux tenues conservent les épaulettes rouges, la visière noire et les bottes hautes. Le premier tient sa visière et le second s’appuie au sol en position accroupie.
- En tenue vert olive, Snake porte une main à son oreillette en marchant. Sous la blouse du scientifique, il ajuste ses lunettes et la blouse accompagne le mouvement du bras. L’insigne sur la blouse reste un motif illustré miniature.
- Dans la tenue d’infiltration après la blessure, le cache-œil droit accompagne les bandes orange sur les bras et les jambes. L’attaque lève un genou et laisse un seul pied au sol.

## Découpe et appuis

Les sept sorties `wardrobe-archive/releve-actions-051.png` à `releve-actions-057.png` conservent les pixels de la génération et mesurent chacune 1 536 × 1 024 en RGBA. Les seuils suivants correspondent à un alpha minimal de 10 sur 255. On mesure la hauteur brute de la plus haute des deux poses debout avant tout réglage d’échelle en jeu. Le centre horizontal des appuis se situe à mi-distance entre les extrémités visibles dans les 29 lignes du bas. Pour le K.-O., la moyenne porte sur toute la silhouette. L’ordre des abscisses en pixels est marche, garde, accroupissement, attaque, recul et K.-O.

| N° | Hauteur brute | Abscisses d’appui mesurées | Lignes libres entre les rangées | SHA-256 abrégé de la planche |
| --- | ---: | --- | ---: | --- |
| 051 | 496 | 268, 763, 1276, 245, 768, 1262 | 17 | `6db1d48fdb58` |
| 052 | 502 | 253, 758, 1270, 186, 747, 1273 | 13 | `1de256083ac1` |
| 053 | 497 | 255, 753, 1275, 249, 718, 1250 | 36 | `1ab2b6d0980a` |
| 054 | 483 | 252, 750, 1261, 226, 756, 1280 | 29 | `2accda1aded2` |
| 055 | 486 | 257, 749, 1269, 260, 741, 1268 | 27 | `36f8e3f31b73` |
| 056 | 487 | 245, 752, 1247, 222, 709, 1253 | 43 | `a1a526a0680e` |
| 057 | 484 | 238, 757, 1311, 74, 745, 1294 | 25 | `20c23435f442` |

Les 42 silhouettes sont distinctes. Les limites de chaque case suivent les espaces transparents. Le bandeau de la chute 056 commence ainsi à X = 966, à gauche de la division théorique à 1 024 pixels. Sur la pose d’attaque 057, le centre du pied porteur à X = 74 est nettement décalé par rapport au centre du torse.

Le catalogue applique ses propres réglages de présentation à partir de ces mesures. Il retient le seuil de 64 sur 255 pour la stature, tient compte de la casquette des deux officiers et utilise X = 207 comme pivot de jeu pour l’attaque 057 afin de contenir l’avancée du torse.
