# CQC • Les dix temps du match

[Classeur](../registre/CQC-Animations-20261214.xlsx) · [Définitions et reproduction du relevé](../registre/README.md) · [Chiffres du bilan](progression.json) · [Origine des ressources](sources.md)

## Où voir les changements

Dans le Versus, sélectionner un combattant puis choisir sa tenue. Observer sa réaction en entrant dans la sélection puis en la quittant. Commencer le combat pour voir son introduction. Pour la provocation, relâcher la garde et appuyer sur **1** ou **2** selon le côté. Les six autres séquences couvrent la victoire de manche, la défaite au temps, le nul, le K.-O., le résultat du vainqueur et la conclusion du finisher. La réduction des mouvements limite volontairement ces gestes.

Trois familles atteignent 100 % de raccordement aux dix séquences depuis [935082f3](https://github.com/darknigthmare/shadow-codec-ops/commit/935082f369b76e7ac04828d1543a58122a1c179c). Les chiffres comprennent Parallaxe, accessible avec `?original=parallaxe` sur la page Versus. Les chiffres de la ligne « Total » incluent toutes les familles du vestiaire.

| Choix avec séquences | Avant | Gain | Actuel | Couverture | Sans séquence |
| --- | ---: | ---: | ---: | ---: | ---: |
| Origine | 378 | 4 | 382 / 382 | 100 % | 0 |
| Nouvelle génération | 13 | 10 | 23 / 23 | 100 % | 0 |
| Autre création | 4 | 1 | 5 / 5 | 100 % | 0 |
| Tenue de soirée | 106 | 0 | 106 / 387 | 27,39 % | 281 |
| Rétro | 97 | 0 | 97 / 373 | 26,01 % | 276 |
| Officielle ou adaptée | 69 | 0 | 69 / 412 | 16,75 % | 343 |
| Châssis cybernétique | 33 | 0 | 33 / 345 | 9,57 % | 312 |
| Dité | 20 | 0 | 20 / 369 | 5,42 % | 349 |
| Zombie | 11 | 0 | 11 / 374 | 2,94 % | 363 |
| Metal Gear | 11 | 0 | 11 / 385 | 2,86 % | 374 |
| Furry | 5 | 0 | 5 / 382 | 1,31 % | 377 |
| **Total** | **747** | **15** | **762 / 3 437** | **22,17 %** | **2 675** |

Les 736 corps animés disposent chacun des six états de combat. Les 26 autres apparences animées n’utilisent que les pièces articulées. Les 2 675 tenues restantes ont un dessin de repos. Les 311 créations animées sur 2 643 incluent les deux familles de variantes terminées. La mesure porte sur les apparences déjà équipables. Les variantes et personnages d’autres époques conservent leur propre identité.

## Quinze apparences gagnent des séquences

- Les [quatre Beauty](beauty.md) et les [quatre Beast](beast.md) de MGS4 en Nouvelle génération reçoivent les planches 019 à 026. Parallaxe reçoit la 027, Venus en équipement d’infiltration la 028, le Scout Diamond Dogs en Quart de pluie la 029 et le soldat XOF de l’hôpital de 1984 la 030. Chacune contient six dessins en transparence. Les mouvements orientés à gauche sont des reflets. Les neuf paires de repos déjà dessinées séparément restent indépendantes. Les autres repos conservent leur reflet.
- Raptor et Raiden R-00 exploitent les planches de leur incarnation déjà utilisées en combat. Les pièces de Fenrir répondent aux changements de posture selon la phase de la séquence. Ces ajouts conservent les positions, les collisions et les règles du duel.
- Le jeu charge les dessins d’action avec le combattant demandé. L’aperçu du vestiaire peut charger le repos seul. Le moteur conserve les références signées et construit les gestes supplémentaires au rendu.

## Raccordements sur les planches existantes

Les six tenues Next Gen de Black Arts Viper, Black Ninja, Jungle Evil, Naked Snake, Red Blaster et Running Man récupèrent 24 dessins d’impact et de chute dans les deux orientations. [Exemples de rectangles et d’appuis](p17.md). La garde gauche de D-Dog récupère le geste de patte levée. Ces sept apparences avaient déjà des séquences. Le total passe de 717 à 736 corps avec les six états, en comptant également les douze nouvelles planches.

Les cinq apparences d’origine de Skowronski, FOX Plus, FOX Trooper, Old Snake MPO Plus et Zero Cipher utilisaient le repos pour leur commande utilitaire. Les quatre armures de Raiden concernées sont White, Commando, Inferno et Cyborg Ninja. Les neuf commandes gardent leurs durées et utilisent chacune une pose déjà dessinée dans le bon sens. Les dix commandes du Versus sollicitent désormais un dessin hors repos pour 736 corps sur 736. Les techniques peuvent partager une pose. Chaque séquence peut aussi réutiliser des dessins de combat.

Dans Core, une commande de recharge pouvait interrompre le rendu quand la tenue n’avait pas de table de commandes. Les 81 tenues concernées sur 21 combattants passent le contrôle de transmission au moteur de dessin. Quatre anciennes tenues ont en plus fait l’objet d’un contrôle de leurs pixels.

## Limites visuelles

Les 72 nouvelles illustrations et les 25 dessins retrouvés portent le registre à 27 272 dessins distincts. Chaque nouvelle planche mesure 1 536 × 1 024 pixels. Les six cellules d’action sont des poses clés, avec des variations possibles de silhouette ou d’accessoires. La garde de Screaming Mantis présente le buste de face. Le dessin de repos existant de Crying Wolf tourné vers la gauche conserve un débord d’environ quatre pixels sous la ligne de référence au rendu Core. Le relevé ne mesure ni la fidélité exacte à un modèle extérieur ni la fluidité entre les poses.

## Contrôles

Depuis la racine, avec les dépendances du projet, Chromium et openpyxl, exécuter les commandes ci-dessous. Dans le bilan hors ligne, choisir **Personnages**, puis **Plus proches de 100 %**. Cliquer sur un nombre de tenues restantes pour isoler les seuls manques de cette incarnation. **Retour à la liste** conserve le filtre, la recherche et la page.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
D=docs/cqc-reprise/2026-12-14
npm run cqc:systems:check
CQC_SOMMET_SHEET=/tmp/tenues.jpg node "$D/sommet/versus.mjs"
node "$D/sommet/core.mjs"
node "$D/sommet/origine.mjs"
node "$D/sommet/reserves.mjs"
python "$D/relief/progression.py" /tmp/avancement.html
node "$D/relief/progression.mjs" /tmp/avancement.html
```

Le [contrôle Versus](versus.mjs) parcourt les douze apparences dans les deux sens, compare les 84 poses avec repos et vérifie 240 commandes. Le [contrôle Core](core.mjs) suit les cinq tenues disponibles dans ce mode, dont les quatre armures et Venus, sur 130 commandes avec 12 utilisations de cartes. Le [contrôle des quatre bases](origine.mjs) vérifie 80 séquences dans les deux sens puis en mouvement réduit. Le [contrôle des neuf commandes](reserves.mjs) suit 1 284 images du moteur et vérifie 18 fichiers. Les autres contrôles sont détaillés dans le [guide des séquences](../README.md).

## Galerie à consulter hors ligne

Après avoir produit le bilan avec les commandes ci-dessus, lancer la commande suivante avec un nouveau nom de fichier ZIP. Extraire tout le dossier, puis ouvrir **Galerie.html**. Les touches gauche et droite changent la pose. Le bouton **Inverser la direction** montre la version réfléchie. Le lien **Voir l’avancement** ouvre le bilan du même relevé.

```sh
python "$D/sommet/galerie.py" /tmp/avancement.html /tmp/Planches-CQC.zip
```
