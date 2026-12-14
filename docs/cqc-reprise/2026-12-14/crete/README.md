# Crête · Six incarnations supplémentaires ont toutes leurs tenues animées

[Registre et classeur](../registre/README.md) · [Données du bilan](progression.json) · [Positions des tenues au repos](../registre/repos-738f070a.csv) · [Planches transparentes](../../../../public/cqc/assets/wardrobe-archive/)

Les six profils incomplets les plus avancés au [départ du lot](https://github.com/darknigthmare/shadow-codec-ops/commit/738f070a003c4711198ab40b27c03ad05ba7f922) réunissent 57 apparences. Les 25 qui ne disposaient que du repos ont reçu six dessins chacune. Les 11 tenues locales conservent chacune leurs deux vues de repos. Les 14 autres gardent leur vue des archives et son reflet.

| Profil | Avant | Après | Planches |
| --- | ---: | ---: | --- |
| [Raiden, MGS2](raiden.md) | 7/12 | 12/12 | 074 à 078 |
| [Olga, Tanker](olga.md) | 5/9 | 9/9 | 079 à 082 |
| [Psycho Mantis](mantis.md) | 5/9 | 9/9 | 083 à 086 |
| Revolver Ocelot, MGS1 | 5/9 | 9/9 | 087 à 090 |
| [Sniper Wolf](wolf.md) | 5/9 | 9/9 | 091 à 094 |
| The Pain | 5/9 | 9/9 | 095 à 098 |

Au total, 14 profils réunissant 191 apparences remplissent les trois critères du registre. Chaque apparence a six poses hors repos, dix commandes qui appellent un dessin hors repos et dix séquences de présentation et de réaction. Les commandes réutilisent des poses. Pour les 25 planches du lot, chaque séquence montre deux à quatre dessins différents. Le moteur lit les gestes de droite en miroir à gauche, ce qui inverse les détails asymétriques comme le bandage de la planche 089. Les costumes mécaniques sont dessinés d’un seul tenant. Les poses sont des adaptations pour ce projet.

## À voir en Versus

Sélectionner The Pain puis changer de tenue entre **Metal Gear** et **Ruche mécanisée**. L’un se ramasse sur ses deux appuis, l’autre abaisse sa coque entre ses quatre pattes. Sur les quatre tenues ajoutées, l’appel de l’essaim commence désormais en position basse avant la garde. Auparavant, la sélection enchaînait deux fois la même garde. Pour vérifier les premières images en combat, choisir les tenues Zombie d’Ocelot et de The Pain et avancer avec chaque joueur. La marche doit apparaître dès le premier pas.

## Références et placement

Les fiches liées dans le tableau détaillent les matériaux de Raiden, Olga, Mantis et Wolf. Pour Ocelot et The Pain, la taille en octets et la somme CRC32 des deux PNG de `combat-sprites-pass18/core__ocelot_mgs1` et des six PNG de `combat-sprites/core__pain` ont été comparées à l’index de l’archive P38 fournie. Les silhouettes reprennent les tenues présentes dans le projet. Le [catalogue](../../../../public/cqc/src/cqc-releve-actions.js) indique pour chaque planche les empreintes et les cadrages retenus.

Les axes sont mesurés en pixels depuis la gauche de la planche, dans l’ordre marche, garde, posture basse, attaque, impact et chute. La hauteur de référence sert à conserver l’échelle du combattant entre ses poses.

| Planche | Tenue | Hauteur | Axes |
| --- | --- | ---: | --- |
| 087 | Ocelot · Dité | 473 | 268, 758, 1267, 231, 781, 1270 |
| 088 | Ocelot · Totem ocelot | 463 | 262, 750, 1278, 228, 764, 1263 |
| 089 | Ocelot · Sans manteau | 470 | 235, 725, 1263, 209, 744, 1277 |
| 090 | Ocelot · Zombie | 448 | 254, 741, 1276, 219, 771, 1260 |
| 095 | The Pain · Expédition Dité | 483 | 255, 756, 1291, 239, 757, 1276 |
| 096 | The Pain · Metal Gear | 435 | 228, 750, 1266, 222, 735, 1261 |
| 097 | The Pain · Ruche mécanisée | 364 | 229, 762, 1270, 232, 746, 1271 |
| 098 | The Pain · Zombie | 473 | 257, 747, 1278, 211, 754, 1263 |

## Vérifications reproductibles

Le contrôle Versus teste 500 commandes, 50 aperçus et 50 premières images. Il rejette les 36 rectangles de repos décalés. Le contrôle Core examine 618 commandes sur 1 854 phases et six duels en miroir. L’écart maximal mesuré pour l’échelle de référence et l’appui au sol est de 1 pixel. Les deux contrôles exercent chacun 80 associations incorrectes du cache. Les [essais des premières images Zombie](../../2026-12-12/undead/browser/combat.mjs) couvrent 333 combats.

Depuis la racine du dépôt, avec les dépendances de test du projet et Chromium installés, les commandes suivantes produisent aussi un aperçu du Versus, le bilan et une galerie hors ligne contenant les 25 PNG du jeu.

```sh
D=docs/cqc-reprise/2026-12-14
node --test scripts/test-cqc-cimes-20261214.mjs
node "$D/crete/planches.mjs"
node "$D/crete/core.mjs"
CQC_CRETE_SHEET=/tmp/tenues.jpg node "$D/crete/versus.mjs"
python "$D/relief/progression.py" /tmp/Progression.html
node "$D/relief/progression.mjs" /tmp/Progression.html
python "$D/sommet/galerie.py" /tmp/Progression.html /tmp/Planches.zip
```
