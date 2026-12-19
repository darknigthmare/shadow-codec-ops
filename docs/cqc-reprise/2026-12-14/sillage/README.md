# Sillage · Sélection du Versus

[Démo de huit secondes](selection.mp4) · [Téléphone](mobile.jpg) · [Paysage](paysage.jpg) · [Registre Excel](../registre/CQC-Animations-20261214.xlsx) · [Bilan interactif à télécharger](Progression.html)

## Entrées et retraits

Choisissez J1 ou J2 puis changez de combattant. Chaque côté conserve sa propre animation. Les deux portraits peuvent ainsi se croiser dans le temps, même si les deux joueurs choisissent le même combattant avec des tenues différentes.

Les 382 profils combinent leurs gestes de sélection et de retrait avec onze trajectoires. Les noms proches ne suffisent plus à décider du mouvement. Sniper Wolf avance à couvert, Blade Wolf bondit et le soldat de Werewolf pose un pas lourd. Psycho Mantis flotte tandis que le soldat de Praying Mantis garde une posture basse. Le réglage de mouvement du jeu, le zoom et la préférence système pour les mouvements réduits restent prioritaires.

- Avec les images disponibles, l’entrée commence à 30 % du retrait précédent. La durée du changement mesurée sur les paires témoins va de 1,98 à 2,18 secondes. Le changement de tenue prend environ 0,97 seconde.
- Un nouveau choix pendant la transition l’interrompt. Le portrait suivant apparaît en 410 ms avec les gestes du nouveau combattant. Si le décodage tarde, le cadre conserve la dernière image visible.
- Sur téléphone, les portraits des deux joueurs accompagnent le choix des tenues. Quand le téléphone est en paysage, ils se placent à gauche de la grille. Le bouton du joueur actif et le cadre correspondant partagent la même couleur.
- Les apparences sans planche de gestes gardent leur pose de repos pendant le déplacement. Le jeu conserve les durées, collisions et gestes du combat.

## Mesures et limites

En fenêtre basse, les deux dessins d’une même tenue utilisent maintenant le même espace au-dessus de la tête ou du châssis. Cette correction s’applique à Solidus et Golab en rétro, à Vulcan Raven en Metal Gear et à Screaming Mantis en smoking.

Les 374 vues de contrôle couvrent 17 apparences dans deux sens et onze résolutions. L’écart maximal de hauteur du corps entre J1 et J2 passe de 9,81 px à 0. La silhouette peut encore différer par ses contours, notamment la courbure d’un appendice ou les bords d’un chapeau.

Sur les 340 morphologies humaines mesurées à 1 440 × 900, 333 restent à ±10 % de la référence après prise en compte de leur stature. Les sept autres gardent la réduction nécessaire pour montrer le personnage en entier. Les [mesures de Prisme](../prisme/Mesures.xlsx) donnent le détail des hypothèses et des estimations.

## Deux profils de MGS2

![Les six tenues de chaque personnage dans le moteur du jeu](tenues.jpg)

Navy SEAL et Scott Dolph passent chacun de 2 à 8 apparences avec gestes sur 8. Les douze planches réunissent **72 nouvelles poses**. Les deux retouches des versions Metal Gear de Cécile et Strangelove sont comptées séparément. Le [registre](../registre/README.md) distingue les poses réemployées, les commandes et les animations par pièces.

| Couverture des gestes | Avant | Après | À faire |
| --- | ---: | ---: | ---: |
| Origines | 382 | 382 / 382 | 0 |
| Créations | 802 | 814 / 2 643 | 1 829 |
| Tenues officielles | 169 | 169 / 415 | 246 |
| Ensemble | 1 353 | 1 365 / 3 440 | 2 075 |
| Profils avec gestes dans toutes leurs tenues | 105 | 107 / 382 | 275 |

## Reproduire les contrôles

Depuis la racine du dépôt avec Chromium et les dépendances du projet, exécuter les scripts suivants. La sélection normale contient 381 combattants. Le parcours exhaustif ouvre aussi le mode Parallaxe pour inclure le profil original.

```sh
d=docs/cqc-reprise/2026-12-14
node "$d/sillage/parcours.mjs"
node "$d/sillage/rapide.mjs"
node "$d/sillage/cadrage.mjs"
node "$d/prisme/stature.mjs"
node "$d/prisme/selection.mjs"
node "$d/rituels/selection.mjs"
node "$d/sillage/planches.mjs"
node "$d/sillage/gestes.mjs"
node "$d/sillage/versus.mjs"
node "$d/sillage/duels.mjs"
node "$d/sillage/galerie.mjs" ./Galerie-Sillage
```

La dernière commande crée un nouveau dossier. Ouvrir `Galerie.html` en gardant les fichiers du sous-dossier `planches` à côté.
