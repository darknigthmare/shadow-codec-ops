# CQC · Les onze profils à mi-parcours ont maintenant toutes leurs poses

[Registre Excel](../registre/CQC-Animations-20261214.xlsx) · [Bilan interactif](Progression.html) · [Données](progression.json) · [Planches de combat](../../../../public/cqc/assets/wardrobe-archive/)

Les onze profils incomplets les plus avancés à la [révision de départ](https://github.com/darknigthmare/shadow-codec-ops/commit/2c1d20224744869d415baed48bbffb53a034b3b6) avaient chacun la moitié de leurs tenues animées. Leurs **98 tenues sur 98** disposent désormais de dessins en combat. Le registre passe de 14 à 25 profils complets sur 382.

![Les 49 tenues ajoutées, regroupées par incarnation dans les décors du jeu](tenues.jpg)

## Les gestes de chaque incarnation

Les poses de contact sont des interprétations pour le duel 2D. Les variantes inventées gardent les couleurs et la silhouette du dessin de repos. Les tenues mécaniques utilisent leurs propres appuis. Les gestes sont adaptés à l’époque de chaque profil.

| Profil | Avant | Après | Planches | Intention |
| --- | ---: | ---: | --- | --- |
| Black Arts Viper, Ghost Babel | 4/8 | 8/8 | 099–102 | Garde prudente, placement au ras du sol et repli. |
| Mistral, Revengeance | 4/8 | 8/8 | 103–106 | Rotation du buste et garde souple. La configuration à deux bras garde sa silhouette. |
| Ocelot, MGS3 | 4/8 | 8/8 | 107–110 | Le jeune major se découvre dans un défi au pied levé. |
| Ocelot, MGSV | 4/8 | 8/8 | 111–114 | L’instructeur adopte une garde plus sobre et un geste direct. |
| The End, MGS3 | 4/8 | 8/8 | 115–118 | Pas voûté, observation immobile, camouflage et récupération en position basse. |
| Volgin, MGS3 | 4/8 | 8/8 | 119–122 | Appui lourd et impulsion électrique. Le châssis se ramasse sur ses deux jambes. |
| Kaz Miller, Peace Walker | 5/10 | 10/10 | 123–127 | L’instructeur MSF de 1974 marche sans canne et utilise ses deux mains. |
| Liquid, MGS1 | 5/10 | 10/10 | 128–132 | Le duel sur REX donne le geste à mains nues et le mouvement du manteau. |
| Meryl, MGS4 | 5/10 | 10/10 | 133–137 | Signal de commandement de Rat Patrol et entrée à l’épaule. La mariée conserve son bouquet. |
| Teliko, AC!D | 5/10 | 10/10 | 138–142 | La carte engagée détermine le geste jusqu’à la fin de l’action, même si la main a changé. |
| The Boss, MGS3 | 5/10 | 10/10 | 143–147 | Garde ouverte et amorce de saisie de la formatrice. Le poncho suit le mouvement du corps. |

L’IA des duels automatiques attend désormais le bonus d’immobilité uniquement lorsque le moteur l’accorde à la commande envisagée. Le test met Ocelot MGSV et The End à la même distance. Il vérifie la décision avant et après le seuil de 36 images et l’absence de délai inutile sur la commande basse d’Ocelot.

## Ce que mesure le registre

Sur les 3 440 choix du Versus, **879 sont animés**. Le jeu en représente 853 par des poses corporelles et 26 par des assemblages animés. Les 2 561 autres disposent d’un dessin de repos. Le suivi des poses couvre les états nécessaires au combat. Une animation dessinée image par image pour chaque technique demanderait des dessins intermédiaires supplémentaires.

Le lot comprend 42 créations et 7 tenues officielles ou adaptées. Les [69 cellules de repos](../registre/repos-2c1d2022.csv) restent inchangées. Vingt tenues ont deux vues de repos originales, les 29 autres utilisent une vue et son reflet. Chaque planche transparente de 1 536 × 1 024 pixels contient **six dessins**, dans l’ordre marche, garde, accroupissement, attaque, impact et chute. Les actions de gauche utilisent le reflet de celles de droite. Le jeu ne charge la planche qu’au moment de préparer la tenue.

Les [coordonnées du catalogue](../../../../public/cqc/src/cqc-releve-actions.js) contiennent les rectangles et les points d’appui. La sélection exige l’incarnation, la tenue, les empreintes des fichiers et les rectangles de repos attendus. Une référence incomplète ou décalée conserve la pose de repos. Les deux modes vérifient chacun 172 mauvaises associations de tenues du même profil.

## Reproduire les contrôles

Depuis la racine du dépôt avec les dépendances du projet, Playwright et Chromium installés, lancer les commandes suivantes.

```sh
D=docs/cqc-reprise/2026-12-14
node --test scripts/test-cqc-cimes-20261214.mjs
node "$D/front/planches.mjs"
node "$D/front/core.mjs"
CQC_FRONT_SHEET=/tmp/tenues.jpg node "$D/front/versus.mjs"
node "$D/relief/ia.mjs"
```

| Contrôle | Résultat |
| --- | --- |
| Découpes | 294 cellules, 3 pixels de marge minimale au seuil alpha de 64 sur 255, aucun chevauchement |
| Versus | 98 premières images, 98 aperçus et 980 commandes dans les deux sens |
| Core | 588 poses d’action, 1 182 commandes, 3 546 phases et 11 duels en miroir |
| Alignement dans Core | 1 pixel d’écart maximal sur les appuis et la hauteur de référence |
| Duels automatiques | 61 séquences distinctes, 61 profils ayant activé leur signature, aucune commande refusée dans le scénario de test |

Sur la planche 104, quelques pixels des marges conservent une faible opacité sous le seuil de contrôle. La planche a été vérifiée sur le décor d’Abkhazie. Les [instructions de reproduction du registre](../registre/README.md#reproduction) couvrent le classeur et le bilan interactif.
