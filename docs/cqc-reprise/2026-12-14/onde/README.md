# Onde · Le rythme des techniques

[Comparer les 106 tenues](tenues.jpg) · [Pause sur ordinateur](pause.jpg) · [Pause sur mobile](pause-mobile.jpg) · [Explorer le vestiaire](Progression.html) · [Télécharger le registre Excel](../registre/CQC-Animations-20261214.xlsx)

## Trouver la première image active

Dans un combat Versus, ouvrir **Pause → Techniques** ou appuyer sur **F1**. Choisir **Voir les trois poses** pour examiner les dessins de la tenue en jeu, ou **Voir le rythme** quand la commande ne dispose pas de trois poses distinctes. Les deux colonnes se règlent indépendamment.

Le repère s’ouvre sur la première image active. Toucher **Départ**, **Action** ou **Retour** pour aller à la première image de la phase. Les flèches du curseur avancent ou reculent d’une image. Les touches **Début** et **Fin** atteignent les deux extrémités. Au clavier, on peut aussi choisir une phase avec **Tab** et la valider avec **Entrée** ou **Espace**. Le chronomètre du combat reste suspendu.

Les 382 profils ont chacun dix commandes. Pour 1 328 des 3 820 commandes, la phase active ne dure qu’une image. Le moteur incrémente le compteur avant le rendu. Une action qui démarre à l’image 7 et dure une image présente donc le départ de 1 à 6, l’action à 7 et le retour à partir de 8. La phase active d’une parade indique sa fenêtre de défense.

![Venus et Gray Fox dans le menu Techniques](pause.jpg)

## Les tenues qui passent du repos au combat

Les [quatorze incarnations](../registre/README.md#avancement-des-animations) avaient déjà entre 29,41 % et 36,36 % de leurs tenues animées. Les 75 créations et 31 tenues officielles ou adaptées de cette série terminent leur vestiaire pour les six poses et les dix gestes du Versus. Elles reprennent exactement les 138 vues de repos de la [révision précédente](../registre/repos-e21c711c.csv), dont 32 vues de gauche distinctes.

| Profil | Nouvelles tenues | Avec gestes | À observer |
| --- | ---: | ---: | --- |
| Venus · AC!D 2 | 7 | 11/11 | Les cartes et la posture basse de la commande utilitaire. |
| Amanda · Peace Walker | 6 | 9/9 | En convalescence, le même côté reste bandé pendant le pas. |
| Crying Beauty · MGS4 | 6 | 9/9 | La flexion sur l’approche basse. |
| Mei Ling · MGS1 | 6 | 9/9 | Les variantes Dité et Station portable restent deux choix séparés. |
| Naked Snake · Portable Ops | 6 | 9/9 | La garde sur la parade arrière. |
| Naomi Hunter · MGS4 | 6 | 9/9 | Les appuis du quadrupède et le retour en garde. |
| Raging Raven · MGS4 | 6 | 9/9 | Les changements d’envergure entre garde et attaque. |
| Screaming Mantis · MGS4 | 6 | 9/9 | La suspension des bras et la posture de contrôle. |
| Solid Snake · Ghost Babel | 6 | 9/9 | La position basse dans Core, distincte du Snake de Portable Ops. |
| The Fear · MGS3 | 6 | 9/9 | Le repli à ras du sol. |
| Cunningham · Portable Ops | 7 | 10/10 | Le changement de silhouette de la plateforme. |
| Gray Fox · MGS1 | 7 | 10/10 | La parade, notamment avec la visière ouverte. |
| Sunny · MGS4 | 7 | 10/10 | Ses cinq spéciales utilisent la marche, la garde et la flexion. |
| Venom Snake · The Phantom Pain | 24 | 34/34 | Le geste arrière est une frappe. Les quatre séries de six tenues se comparent sur quatre décors. |

La tenue d’infiltration de Venom au bras doré utilise un geste d’entraînement à main ouverte. La pose d’attaque est partagée entre plusieurs commandes. Par exemple, la fiche de la coupe de Gray Fox peut montrer le coup de pied de la tenue sélectionnée. L’atelier montre les poses effectivement utilisées dans le jeu.

Sur la tenue Dité de Naomi, les 25 dernières lignes du rectangle de repos appartiennent au fond translucide. Les semelles se terminent à la ligne 487. En recalant le point d’appui et la hauteur sur ces 480 pixels de silhouette, on évite un saut d’environ dix pixels au premier pas. Sur l’attaque du quadrupède de Naomi, trois des quatre appuis restent visibles.

Chaque planche de 1 536 × 1 024 pixels comporte un pas, une garde, une flexion, une attaque, un impact et une chute. Les 636 dessins sont réfléchis pour l’autre direction en mouvement. Les 530 techniques spéciales de ces tenues combinent les dessins en trois phases. Les durées et l’ordre varient selon le profil. Ces poses clés ne couvrent pas encore tous les dessins intermédiaires. Le contrôle automatique vérifie le choix des fichiers, le cadrage et les durées. La fidélité artistique s’apprécie sur la planche et en mouvement.

## Comparer deux tenues hors ligne

À la racine du dépôt avec Chromium et les dépendances du projet, lancer les deux commandes suivantes. La variable `CQC_BROWSER_PATH` permet de choisir le navigateur. Ouvrir ensuite le HTML dans un navigateur. Les images et les décors y sont intégrés.

```sh
node docs/cqc-reprise/2026-12-14/onde/atelier.mjs /tmp/CQC-Onde-Atelier.html
node docs/cqc-reprise/2026-12-14/onde/atelier-test.mjs /tmp/CQC-Onde-Atelier.html
```

**Gestes** propose sélection, retrait, entrée, provocation, victoire, défaite, égalité, K.-O., résultat et geste final. **Techniques** oppose les deux commandes sur la même échelle de temps. Cliquer sur le nom d’une technique pour voir sa première image active. Une fois son mouvement terminé, le combattant reprend sa pose de repos. **Inverser** échange les deux côtés. Le décor suit la tenue de J1. Le comparateur isole les poses et leur chronologie, sans simuler les collisions.

## Reproduire les contrôles du jeu

```sh
node --test scripts/test-cqc-cimes-20261214.mjs
dir=docs/cqc-reprise/2026-12-14
node "$dir/onde/planches.mjs"
node "$dir/onde/core.mjs"
CQC_ONDE_SHEET=/tmp/tenues.jpg node "$dir/onde/versus.mjs"
node "$dir/onde/gestes.mjs"
node "$dir/onde/rythme.mjs"
CQC_ONDE_QA=/tmp node "$dir/delta/pause.mjs"
```

Le contrôle du rythme ouvre un combat, maintient la pause et parcourt les fiches par paires. Le contrôle des gestes démarre 106 duels sur écran mobile. Chaque tenue joue une fois à gauche et une fois à droite. Core reprend 81 tenues de dix profils. Les quatre autres profils sont jouables dans Versus.

| Contrôle sur Chromium 156 | Résultat |
| --- | --- |
| Planches natives | 636 découpes vérifiées. La marge visible minimale est de deux pixels. |
| Versus | 212 aperçus et 212 premiers affichages. Les 2 120 déclenchements et les 2 120 transitions utilisent les dessins attendus. |
| Présentation et fin de manche | 2 120 gestes contrôlés à vitesse normale et 2 120 avec mouvements réduits. |
| Core | 1 988 commandes et 5 964 phases vérifiées. Les écarts de stature et d’appui restent inférieurs ou égaux à un pixel. |
| Pause | Les limites des trois phases ont été vérifiées sur 21 592 positions du curseur. |
