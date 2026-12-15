# Rive · Six vestiaires terminés

[Comparer les 30 tenues](tenues.jpg) · [Explorer le bilan](Progression.html) · [Ouvrir le classeur](../registre/CQC-Animations-20261214.xlsx) · [Télécharger les mesures](progression.json)

Big Mama, Chris Jenner, Drebin 893, Ed, Emma et Gene avaient chacun trois apparences avec gestes sur huit. Leurs **48 apparences** ont désormais les six poses de combat et les dix gestes de présentation. Le registre de référence est celui de [Cap](../cap/README.md), à la [révision 9dd7e9b8](https://github.com/darknigthmare/shadow-codec-ops/commit/9dd7e9b8a7ed7b96fef1b1451718f6952bd8a814).

![Les six profils et les trente tenues de Rive dans les décors du jeu](tenues.jpg)

| Incarnation | Planches | Moteurs | À observer |
| --- | --- | --- | --- |
| Big Mama · MGS4 | 236 à 240 | Versus | Une marche posée, une brève protection, puis un retour en mouvement. |
| Chris Jenner · Ghost Babel | 241 à 245 | Versus et Core | Elle interrompt sa progression pour se mettre en garde et repart d’un appui bas. |
| Drebin 893 · MGS4 | 246 à 250 | Versus | Il prend du recul et marque un arrêt avant de reprendre sa garde. |
| Ed · MGS4 | 251 à 255 | Versus et Core | La commande d’observation l’immobilise en garde. Le pas de couverture change son appui. |
| Emma · MGS2 | 256 à 260 | Versus | Emma protège son terminal puis se décale brièvement. |
| Gene · Portable Ops | 261 à 265 | Versus et Core | Il attend la réponse de son adversaire avant de s’engager. La tenue rétro possède ses propres dessins. |

Chaque nouvelle tenue appartient aux créations du projet. Les 30 planches couvrent six Dité, six Furry, six Zombie, six Metal Gear, cinq châssis cybernétiques et une Rétro. Les 30 cellules de repos historiques réparties sur 21 fichiers sont conservées. Les trois profils absents de l’effectif Core restent jouables dans le Versus.

## Ce que mesurent les pourcentages

Dans le Versus, **997 des 3 440 apparences** ont des gestes. Ce total comprend 971 tenues avec poses du corps et 26 animées par pièces. Les 45 profils complets regroupent 489 apparences. Les 2 443 tenues encore limitées au repos comprennent les 110 priorités des 22 profils à 37,5 %. Les filtres du [bilan](Progression.html) permettent de les retrouver par famille.

Une tenue couverte fournit les dessins nécessaires aux gestes. Les durées viennent du moteur. Les 180 nouvelles poses sont une marche, une garde, une flexion, une attaque, une réaction et une chute par tenue. Le dessin fait face à droite et son reflet sert à gauche. Ce décompte ne certifie ni une animation intégrale image par image ni une reproduction exacte des œuvres de référence.

Les planches utilisent des PNG transparents de 1 536 × 1 024 pixels avec une palette de 256 couleurs par fichier. Elles occupent 13 139 614 octets au total. La palette réduit le nombre de nuances. Les premières sorties non indexées des planches 236, 237, 241, 242, 246, 247, 251, 252, 256, 261 et 262 ont été supprimées par le script de conversion initial. Les 30 planches de jeu sont conservées, ainsi que toutes les sources de repos du dépôt.

## Contrôles reproductibles

Depuis la racine du projet, avec les dépendances installées et Chromium disponible, indiquer son chemin dans `CQC_BROWSER_PATH` si nécessaire. La variable facultative `CQC_RIVE_SHEET` indique où enregistrer le JPEG de comparaison du Versus.

```sh
node --test scripts/test-cqc-cimes-20261214.mjs
node docs/cqc-reprise/2026-12-14/rive/planches.mjs
node docs/cqc-reprise/2026-12-14/rive/core.mjs
node docs/cqc-reprise/2026-12-14/rive/versus.mjs
node docs/cqc-reprise/2026-12-14/rive/gestes.mjs
npm run cqc:check
```

| Contrôle | Mesures sous Chromium 156 ou Node |
| --- | --- |
| Découpe | 180 poses, 12 217 529 pixels au seuil alpha de 64, marge minimale de 2 px sur la chute de la planche 236 |
| Versus | 51 fichiers, 60 vues de sélection, 600 commandes, 600 transitions et 160 contrôles de mouvements actifs pendant un seul instant |
| Core | 15 tenues, 360 commandes et 1 080 phases. Écart maximal de 0 px entre repos et pose haute, et de 0 px sur les appuis |
| Chromium tactile simulé en 390 × 844 | 30 duels, 60 premières images, 600 gestes en mode normal et 600 en mode réduit. Les 4 500 dessins vérifiés utilisent le fichier, le cadrage et la direction attendus |
| Chargement des Zombies | 333 duels en rotation, sans première image manquante ni dépassement du cadre |
| Distribution | Les 5 003 fichiers précédents sont conservés. Avec 30 PNG ajoutés, le manifeste en compte 5 033 et conserve ses 499 références externes |

Le contrôle tactile utilise le chargeur de match et les deux combattants sélectionnés. Il observe la première image dans le jeu, puis dessine chaque temps des gestes dans un canevas de contrôle. Les transitions de sélection et les résultats sont donc contrôlés au niveau des sprites.

## Comparer deux tenues hors ligne

Depuis la racine, exécuter `node docs/cqc-reprise/2026-12-14/rive/atelier.mjs /tmp/CQC-Rive-Atelier.html`. Ouvrir le fichier obtenu dans un navigateur récent. Le générateur utilise le moteur du Versus pour placer chaque pose, puis incorpore des aperçus WebP et les temps de simulation au document. Les planches PNG du jeu restent inchangées.

Choisir deux combattants ou deux tenues du même profil. Les dix boutons changent de séquence. **Lecture** lance la boucle au ralenti, les flèches avancent d’une image et le curseur permet de comparer un instant précis. **Inverser** échange les deux côtés et le décor suit le profil choisi pour J1. Le décor est fixe, sans collisions, effets ni sons.
