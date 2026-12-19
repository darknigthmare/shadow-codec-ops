# Cap · Cinq vestiaires complets dans le Versus et Core

[Comparer les 33 tenues](tenues.jpg) · [Explorer les résultats](Progression.html) · [Télécharger le classeur](../registre/CQC-Animations-20261214.xlsx) · [Consulter les mesures](progression.json)

Les cinq incarnations les plus proches de terminer leur vestiaire atteignent **55 tenues sur 55 avec gestes**. Les 33 tenues qui n’avaient qu’un repos disposent maintenant d’un pas, d’une garde, d’une flexion, d’une attaque, d’un impact et d’une chute. Dans le Versus, ces dessins servent aussi aux gestes de présentation, aux provocations et aux résultats.

| Incarnation | Avant | Après | Planches | À observer en jeu |
| --- | ---: | ---: | --- | --- |
| Johnny / Akiba · MGS4 | 4/10 | 10/10 | 203 à 208 | Johnny cherche son équilibre, s’engage puis retrouve sa garde. |
| Raiden · MGS4 | 4/10 | 10/10 | 209 à 214 | Ses appuis bas précèdent un redressement. La tenue de l’épilogue garde son illustration à l’hôpital dans le vestiaire. En combat, Raiden reste debout entre les gestes. |
| Snake · AC!D | 4/10 | 10/10 | 215 à 220 | Dans Core, changer la main pendant le geste conserve la pose de la carte déjà jouée. Les six cartes sont prises en compte. |
| Solidus Snake · MGS2 | 4/10 | 10/10 | 221 à 226 | La cape suit le pas. La tenue du dernier duel conserve sa silhouette sans tentacules. |
| Quiet · MGSV | 6/15 | 15/15 | 227 à 235 | Une posture basse précède une reprise d’appui rapide. Le déplacement de Core utilise le pas. |

![Les 33 tenues dans les décors du jeu](tenues.jpg)

## Portée des dessins

Les 33 planches transparentes de 1 536 × 1 024 pixels contiennent **198 dessins d’action**, orientés vers la droite et réfléchis à gauche. Chaque pose a son propre rectangle et son propre point d’appui. Les 46 vues de repos du vestiaire ont gardé leurs sources et leurs cadrages. Une image distincte de 1 024 × 1 536 pixels fournit le repos debout de Raiden en combat. Elle ne compte ni comme tenue ni comme pose d’action supplémentaire.

Les gestes composent ces poses selon les temps du jeu. Le taux de 100 % mesure la présence des gestes sur toutes les tenues d’un profil. L’animation image par image et la fidélité visuelle aux œuvres d’origine restent des critères distincts. Le pantalon d’hôpital de Raiden reprend la couleur du drap de l’illustration. Pour Quiet, les tenues rouge, or et argent sont couvrantes, la veste d’hiver est fermée et le module frontal de la variante mécanique est raccourci.

## Avancement depuis Élan

Par rapport à [c4d54c62](https://github.com/darknigthmare/shadow-codec-ops/commit/c4d54c62b626b7d6e5f88cca44b07f91df8d2e59), 17 créations et 16 tenues classées officielles ou adaptées gagnent des gestes. Le total passe de 934 à **967 sur 3 440**. Il comprend 941 tenues avec poses du corps et 26 apparences animées par pièces. Les 39 profils complets regroupent 441 apparences. Le [registre](../registre/README.md) détaille les 2 473 choix qui restent au repos et les 28 prochains profils à égalité à 37,5 %.

## Vérifications depuis la racine du dépôt

Installer les dépendances du projet et indiquer le chemin de Chromium dans `CQC_BROWSER_PATH` si nécessaire. Définir `CQC_CAP_SHEET` avec un chemin de fichier JPEG pour recréer la comparaison dans le Versus.

```sh
node --test scripts/test-cqc-cimes-20261214.mjs
node docs/cqc-reprise/2026-12-14/cap/planches.mjs
node docs/cqc-reprise/2026-12-14/cap/core.mjs
node docs/cqc-reprise/2026-12-14/cap/versus.mjs
npm run cqc:check
```

| Contrôle | Mesures sous Chromium 156 ou Node |
| --- | --- |
| Découpes | 198 rectangles vérifiés, au moins 5 px de marge au seuil de visibilité |
| Versus | 66 premiers affichages et 66 portraits, 660 commandes, 660 transitions, 174 cas avec un seul instant actif |
| Core | 66 repos, 396 dessins d’action affichés, 840 commandes et 2 520 phases, cinq duels entre deux tenues du même profil |
| Alignement Core | Écart maximal de 1 px pour la stature entre le repos et la pose haute, et de 1 px pour les appuis |
| Chargement | Dans chaque moteur, 69 fichiers vérifiés et 192 essais de changement de tenue sur le même profil |
| Distribution | 4 969 fichiers conservés, 34 PNG ajoutés, 5 003 fichiers au total et 499 références externes inchangées |
