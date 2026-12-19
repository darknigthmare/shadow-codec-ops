# Prisme · Entrées en scène et échelle du Versus

[Sélection](selection.jpg) · [Avant et après](statures.jpg) · [Mesures des 3 440 apparences](Mesures.xlsx) · [Comparaison en pause](pause.jpg) · [Écran mobile](pause-mobile.jpg) · [Galerie](galerie.jpg) · [Bilan interactif](Progression.html) · [Classeur](../registre/CQC-Animations-20261214.xlsx)

![Comparaison des silhouettes dans les cadres du Versus](statures.jpg)

## Changer de combattant

Choisir J1 ou J2 puis un nouveau combattant. Chaque côté joue son retrait et son entrée indépendamment. La silhouette peut marquer une hésitation, avancer à couvert, bondir, descendre en vol, freiner ou se révéler par balayage. Le déplacement suit le sens de la rencontre. Les poses et leurs accents suivent la partition de chaque incarnation. Les appareils articulés utilisent les mêmes pièces qu’en duel.

Avec le repos déjà disponible, le changement normal prend environ 2 à 2,8 secondes. Le retrait dure de 650 à 840 ms et l'entrée de 1 450 à 1 950 ms. Pour une autre tenue du même personnage, le relais dure 1,19 seconde. Une nouvelle saisie interrompt le changement précédent. Les commandes du jeu restent disponibles tout le temps.

- Le zoom affiche directement le portrait agrandi. Le mode mouvements réduits et le réglage de mouvement du jeu désactivent la transition.
- Sur petit écran, les cartes visibles s’effacent et réapparaissent dans la grille. Les grands cadres cachés ne lancent aucune transition.
- Les tenues qui disposent uniquement d’un repos gardent ce dessin pendant le déplacement. Une pose trop large ou en cours de décodage cède la place à ce même repos.
- Le rythme des matchs, les collisions et la caméra de combat ne changent pas.

## Comparer les tailles

Les deux dossiers et les vignettes partagent une référence de 220 unités pour 1,82 m. L’échelle suit les tailles documentées du jeu et ses estimations quand une stature manque. La ligne de sol se trouve à 94,4 % de la hauteur. Le cadre se base sur les pixels visibles de la tenue active et l’axe du corps. Les silhouettes les plus larges gardent leur équipement entier. Le plus grand rapport largeur sur hauteur des deux vues d’origine fixe leur limite commune. Les articulations et les postures basses conservent leurs proportions.

Mesures sur Chromium à 1 440 × 900. Le chiffre de gauche provient de la révision 4f15d2ed. Les valeurs sont des hauteurs visibles en pixels du côté J1, au seuil alpha 64.

| Profil | Avant | Après |
| --- | ---: | ---: |
| The Boss · Delta | 149 | 369 |
| Solid Snake · MGS1 | 371 | 370 |
| Chico · Peace Walker | 385 | 252 |
| Blade Wolf | 97 | 243 |
| Mk. II | 503 | 255 |
| Gekko · MGS4 | 472 | 412 |

Sur les 340 profils classés humains et dessinés en sprites, 333 se situent à ±10 % de la hauteur attendue par rapport à Solid, contre 131 auparavant. Les sept exceptions sont Raging Raven, Screaming Mantis, The Fury, Solidus, Vulcan Raven, Big Boss SR et Harab. Leur encombrement impose une réduction pour les garder entiers. Le zoom permet de voir les détails. Les 382 originaux, machines comprises, ont été mesurés dans les deux sens. Aucun bord touché et au plus cinq pixels de différence entre les hauteurs J1 et J2 dans ces conditions.

## Vérifier sa tenue

Le [classeur des statures](Mesures.xlsx) donne les hauteurs et largeurs visibles, la position du sol et le cadre de mesure. Le relevé réunit 3 122 paires installées et 322 paires à la demande chargées depuis les fichiers épinglés du jeu. Les quatre paires communes ont été comparées et comptées une seule fois. La vérification des fichiers en cache ne garantit pas la disponibilité du réseau.

Sur les 6 880 vues mesurées au repos, aucune ne touche le bord. Toutes se situent à huit pixels ou moins de la ligne de sol. Les deux dessins d'une même tenue utilisent la même échelle de corps à un pixel près. Seules trois tenues dépassent huit pixels d'écart de silhouette. Leurs contours diffèrent selon la direction.

| Tenue | Hauteur J1 | Hauteur J2 | Stature de cadrage commune |
| --- | ---: | ---: | ---: |
| Laughing Octopus · Nouvelle génération | 424 | 407 | 387,37 |
| Solidus Snake · Rétro | 376 | 363 | 331,41 |
| Double Tripod · Manteau | 358 | 371 | 315,56 |

Les 42 costumes larges à dessins indépendants conservent le même plafond d'échelle à droite et à gauche. Pour la version mécanique de Dalton, le point de contact est mesuré au pied, au-dessus de l'ombre translucide. Les fiches de cinq machines de Revengeance ont aussi reçu leur propre description. Les valeurs des jauges sont inchangées.

## Retrouver les 120 tenues

Les [20 profils](../registre/README.md) passent chacun de deux apparences avec gestes sur huit à huit sur huit. Les deux incarnations de Rose restent séparées. Les 120 planches de 1 536 × 1 024 apportent 720 dessins de mouvement distincts. Les 120 repos existants sont conservés. Une planche contient six poses utilisées en commun par les gestes et les techniques. La vue gauche est réfléchie. Certaines pièces se masquent pendant le mouvement, notamment la parabole de la planche 529 au sol et une patte sur la 547 en marche.

| Famille | Ajouts | Avec gestes | Au catalogue |
| --- | ---: | ---: | ---: |
| Châssis cybernétique | 20 | 99 | 345 |
| Dité | 19 | 109 | 369 |
| Furry | 20 | 106 | 382 |
| Metal Gear | 20 | 108 | 385 |
| Rétro | 13 | 128 | 373 |
| Tenue de soirée | 7 | 119 | 387 |
| Zombie | 20 | 105 | 374 |
| Officielle ou adaptée | 1 | 169 | 415 |

Dans **Pause → Techniques → Comparer les rythmes**, choisir les deux commandes, activer **Aligner les actions**, puis lancer **Revoir au ralenti**. La commande qui démarre le plus vite attend son adversaire pour que leurs premières images actives coïncident. Le ralenti avance d’un temps de simulation à la fois, au quart de la vitesse normale. Le duel reste en pause.

Les 1 200 commandes de ces tenues ont chacune trois dessins distincts pour le départ, l’action et le retour. Les six tenues d’une même incarnation partagent la chronologie de ses dix commandes. Le [relevé par commande](../registre/commandes-prisme.csv) conserve les durées. Le [bilan](progression.json) dénombre 1 353 apparences avec gestes sur 3 440, dont 1 327 corps et 26 assemblages animés par pièces seules. Cette mesure inclut les réemplois de poses.

## Reproduire les contrôles

Depuis la racine du dépôt, avec Chromium et les dépendances des tests déjà installées, exécuter les contrôles séquentiellement. Le test de stature accepte `--costumes` pour parcourir les variantes installées et `CQC_STATURE_JSON` pour sauvegarder le détail. Le dernier argument facultatif du générateur de galerie, de 1 à 5, produit un volume de 24 tenues.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/rituels/selection.mjs"
for test in selection stature planches versus gestes duels ralenti
do
  node "$D/prisme/$test.mjs" || exit 1
done
sortie=$(mktemp -d)
node "$D/prisme/atelier.mjs" "$sortie/Atelier.html"
node "$D/prisme/atelier-test.mjs" "$sortie/Atelier.html"
node "$D/prisme/galerie.mjs" "$sortie/Galerie"
node "$D/prisme/galerie-test.mjs" "$sortie/Galerie/Galerie.html"
```
