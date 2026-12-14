# CQC • Quatre profils ont toutes leurs tenues en mouvement

[Registre des animations](../registre/CQC-Animations-20261214.xlsx) · [Méthode de calcul](../registre/README.md) · [Données du bilan](progression.json)

## Résultats en jeu

Le suivi part de [de58a90d](https://github.com/darknigthmare/shadow-codec-ops/commit/de58a90de0f820facf51db2a7336430f114d200f). Les quatre incarnations ci-dessous ont désormais des gestes pour chaque tenue équipable dans le Versus. Leurs 44 apparences comptent chacune les six états du corps, dix commandes avec un dessin hors repos et dix séquences de présentation ou de match. La feuille **Profils complets** détaille les dessins sollicités.

| Incarnation | Avant | Maintenant | Planches et tenues |
| --- | ---: | ---: | --- |
| [Solid Snake, MGS1](solid.md) | 9/12 | 12/12 | 034 à 036 · Décomposition, smoking et Totem boréal |
| [Meryl, MGS1](meryl.md) | 8/11 | 11/11 | 031 à 033 · Déguisement Genome, Sneaking Suit et veste de la fin |
| [Solid Snake, MGS2](tanker.md) | 8/12 | 12/12 | 037 à 040 · Lunettes, poncho, rétro et smoking de simulation |
| Sundowner | 6/9 | 9/9 | 041 à 043 · Rhinocéros, Metal Gear et zombie |

Les treize tenues sont des choix existants, dont sept classés officiels ou adaptés et six créations du projet. Les deux incarnations de Solid conservent leur propre smoking. L’équipement des autres épisodes reste séparé. Le registre atteint **775/3 437** apparences avec séquences, dont 749 corps et 26 assemblages seuls. Les 2 662 tenues restantes gardent le repos seul. La classe « Tenue de soirée » recense les créations du projet. Les deux smokings ci-dessus relèvent de la classe « Officielle ou adaptée ».

## Dessins, commandes et cadrage

Les treize planches RGBA de 1 536 × 1 024 pixels contiennent 78 nouveaux dessins. La rangée supérieure représente la marche, la garde et la position basse. La seconde montre l’attaque, l’impact et la chute. Les silhouettes ont des rectangles mesurés individuellement. Pour ne pas couper les bottes ou les armures, les séparations suivent les zones transparentes de chaque planche.

Les trois tenues locales gardent leurs deux dessins de repos. Les dix tenues des archives gardent leur repos et son reflet. Les gestes tournés vers la gauche emploient le reflet du dessin de droite. Les mouvements partagent trois ou quatre ensembles de poses par tenue. Les gestes sont des interprétations graphiques utilisant les ressources du projet. Leur raccordement à 100 % ne certifie ni une identité visuelle exacte ni une animation image par image de chaque technique.

- Le moteur contrôle le personnage, la tenue, le fichier, son empreinte et la zone de repos dans l’atlas. Les trois costumes de Snake sur la page `of-051.png` ont chacun leur propre zone. Les planches d’action sont chargées pour le combat. Le portrait peut se charger séparément.
- Dans le Versus, Meryl et Solid de MGS1 reculent sur un pas. Le Snake du Tanker passe en position basse sur sa roulade. Sundowner replie ses plaques en garde. Core choisit les poses selon ses propres commandes.
- La planche 036 utilise une hauteur de référence de 475 pixels qui exclut la pointe des oreilles du loup. La hauteur mesurée en jeu vaut 230 pixels au repos et en marche. L’écart entre le repos et la posture haute ne dépasse pas trois pixels sur les treize tenues.

### Sundowner

Les deux planches de base de l’archive P38 fournie pour `combat-sprites-pass18/core__sundowner` correspondent en taille et CRC32 aux sources du projet. La droite compte 1 666 321 octets (3970651858) et la gauche 1 772 079 octets (3070976892). Les silhouettes de référence du rhinocéros et du bipède proviennent de deux cellules de `wardrobe-archive/oc-021.png`. La tenue zombie utilise `zombie-archive/p01.png`. La seconde génération du bipède sépare sa patte avant de la pose d’impact voisine. Ces trois apparences restent des costumes du personnage et utilisent le moteur de sprites.

| Planche | Hauteur de référence | Centres X absolus de gauche à droite, puis de haut en bas |
| --- | ---: | --- |
| 041 | 443 px | 249, 775, 1275, 226, 772, 1257 |
| 042 | 391 px | 222, 744, 1264, 194, 751, 1258 |
| 043 | 472 px | 242, 759, 1266, 208, 730, 1276 |

## Contrôles reproductibles

Le [test Versus](versus.mjs) vérifie les 26 sélections dans les deux sens, 91 poses avec repos et 260 commandes. Le [test Core](core.mjs) vérifie 182 rendus, 300 commandes sur trois phases, les duels entre deux tenues et les exclusions de cache. Le [test zombie](../../2026-12-12/undead/browser/combat.mjs) lance les 333 combats dans une boucle de paires, chaque profil occupant une fois chaque côté. Dès la première image, Sundowner doit utiliser la cellule accroupie de 043. L’affichage du repos à cet instant déclenche une erreur.

Depuis la racine du dépôt, employer les dépendances du jeu, Chromium, Python et openpyxl. Pour le ZIP, utiliser un nouveau chemin de sortie. Extraire l’ensemble puis ouvrir **Galerie.html**. Les boutons et les flèches gauche et droite permettent de parcourir les poses. Dans **Progression.html**, les quatre boutons des personnages ouvrent la liste des tenues de chacun.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
D=docs/cqc-reprise/2026-12-14
node --test scripts/test-cqc-cimes-20261214.mjs
CQC_CIMES_SHEET=/tmp/cimes.jpg node "$D/cimes/versus.mjs"
node "$D/cimes/core.mjs"
node docs/cqc-reprise/2026-12-12/undead/browser/combat.mjs
python "$D/relief/progression.py" /tmp/cimes.html
node "$D/relief/progression.mjs" /tmp/cimes.html
python "$D/sommet/galerie.py" /tmp/cimes.html /tmp/cimes.zip
```
