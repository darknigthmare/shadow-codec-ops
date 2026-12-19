# IA des duels automatiques de CQC Versus

Au 14 décembre 2026, **60 incarnations du roster standard et Parallaxe** disposent de nouveaux choix de combat en duel. Un profil dédié désigne ici une entrée par identifiant dans l’adaptateur du CPU. Chaque incarnation compte une fois, quel que soit le nombre de costumes. Les 297 autres entrées conservent les décisions du moteur commun.

| Roster chargé dans Versus | Avant, `7cb8debf` | Après |
| --- | ---: | ---: |
| Standard | 24 / 381 | 84 / 381 |
| Mode original, Parallaxe inclus | 24 / 382 | 85 / 382 |
| Machines parmi ces profils | 24 | 24 |

## Périmètre

Les 60 incarnations du groupe principal ont une feuille de repos dans P38. Lors de cette passe, la longueur et le CRC32 des fichiers de repos ont été comparés au répertoire central de l’archive fournie. Le SHA-256 de chaque fichier local correspond aussi au catalogue de sprites. Parallaxe appartient au mode original du projet. Les choix privilégient les protagonistes, leurs incarnations et leurs rivaux. Aucun classement de fréquentation des personnages n’était disponible.

| Groupe | Incarnations |
| --- | --- |
| Shadow Moses | Solid Snake, Meryl, Ocelot, Gray Fox, Liquid, Psycho Mantis, Vulcan Raven, Sniper Wolf |
| Tanker, Big Shell et Arsenal | Snake, Raiden, Olga, Olga ninja, Ocelot, Vamp, Fatman, Solidus, Fortune |
| Snake Eater | The Boss, Naked Snake, Ocelot, EVA, Volgin, The Pain, The Fear, The End, The Fury |
| Autres opérations | Snake MG1, Snake MG2, Gray Fox MG2, Viper |
| Portable Ops et Peace Walker | Snake Portable Ops, Null, Snake MSF, Kaz |
| AC!D | Snake, Teliko, Leone, Clown, Venus |
| MGSV | Snake Ground Zeroes, Venom Snake, Quiet, Ocelot, Skulls Brume, Armure et Camouflage |
| MGS4 | Old Snake, Meryl, Johnny, Raiden, Vamp, Liquid Ocelot, Laughing Octopus, Screaming Mantis |
| Revengeance | Raiden, Sam, Mistral, Monsoon, Sundowner, Armstrong |
| Mode original | Parallaxe |

## Comportements observables

Chaque profil règle les pauses après récupération, le recul et les préférences à distance ou au contact. Les attitudes d’ouverture de `cqc-gestes.js` orientent les courtes gardes et les positions basses. L’IA estime si les deux coups d’une signature peuvent atteindre la cible après le recul du premier. Seul le moteur valide le contact et autorise la suite.

Meryl de Shadow Moses laisse une ouverture plus longue que la cheffe de Rat Patrol. Raiden de Big Shell privilégie une entrée prudente, celui de MGS4 alterne protection et approche, celui de Revengeance revient vite au contact. Quiet attend sa stabilité lorsque la distance s’y prête. Armstrong réserve son soin aux blessures récupérables. Les trois Skulls privilégient respectivement le retour au contact, la protection et la rupture de distance. Parallaxe observe les déplacements visibles et limite ses leurres à celui qu’autorise sa fiche.

Les nouveaux profils s’appliquent au CPU équilibré en duel. Le niveau de difficulté module les pauses. Les profils explicitement sélectionnés, les équipes, le mode entraînement et les replays suivent leurs chemins existants. L’adaptateur fournit des commandes ordinaires, sans modifier les statistiques, les collisions ou les dégâts.

## Vérification dans Chromium

Depuis la racine du dépôt, avec Chromium et Playwright disponibles, exécuter les deux contrôles suivants.

```sh
TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/relief/ia.mjs
TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/signal/cpu.mjs
```

Le premier contrôle utilise deux pages isolées du Versus pour comparer les duels, puis une troisième pour vérifier le menu standard. Le moteur, le roster et la graine 98 sont identiques. Seul le script CPU est remplacé dans la page de référence par sa version Git `7cb8debff7ba0b1db0579f4241ca83f01f1b2cd3`, après vérification du SHA-256. Si cet objet manque à l’historique local, le script le signale et exécute uniquement les contrôles actuels.

Chaque profil joue en J2 face à Meryl MGS1 immobile, pendant 1 650 ticks au maximum. Le test compte les actions acceptées, leurs instants et les événements de signature du moteur. Il mesure la variété et la possibilité de terminer une signature sur cible fixe. Il ne mesure ni le taux de victoire face à un joueur ni l’équilibre compétitif.

| Sur les mêmes 61 duels | Avant | Après |
| --- | ---: | ---: |
| Séquences distinctes, actions et instants | 54 | 61 |
| Duels avec au moins un impact | 59 | 61 |
| Duels avec au moins une signature confirmée | 3 | 61 |
| Signatures confirmées au total | 6 | 198 |
| Commandes refusées par le moteur | 11 | 0 |
| Actions distinctes par duel, minimum à maximum | 3 à 8 | 4 à 9 |

Des contrôles séparés vérifient les réactions à la garde, aux blessures récupérables, au manque de ressources et aux règles interdisant les projections, les projectiles ou les super techniques.

Le duel lancé par le menu entre Meryl et Solid Snake a donné le même résultat à la relecture, avec 1 414 ticks, 20 actions et 4 signatures du CPU. En local à deux joueurs sans commande, les deux compteurs sont restés à zéro. Le contrôle des 24 machines vérifie séparément les pauses, la variété, la reproductibilité et la relecture du combat Meryl contre Gekko.
