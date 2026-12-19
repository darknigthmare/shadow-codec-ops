# VEILBREAK · Les machines de Nacre

[Suivi Excel](tracking/CQC-Veilbreak-suivi-20261212.xlsx) · [Dossier de Latch](story/intro-1440.jpg) · [Goliath sur mobile](qa/goliath-mobile.jpg) · [Extrait des quatre actes](music/ligne-de-flottaison.mp3) · [Épilogue de Latch](music/ending/ressac.mp3)

## En jeu

Ouvrir CQC puis VEILBREAK. Dans le dossier d’un agent, lire les trois scènes d’ouverture et les répliques de ses rencontres. Le lecteur garde la page en cours. Fermer le dossier ne lance aucun affrontement. Les trois scènes de fin s’ouvrent après les 40 victoires de campagne de cet agent. Une image momentanément indisponible laisse le texte accessible.

Le bouton Musique de l’arène active **Ligne de flottaison** indépendamment des bruitages. La préférence est mémorisée, désactivée par défaut. Les vingt secteurs utilisent quatre arrangements et les trois phases des boss modulent l’intensité. Dans les scènes de fin, **Ressac** se joue sur demande. Chaque agent répond au thème par trois notes propres.

Dans le dojo, choisir un adversaire puis placer la cible en mode CPU pour voir ses déplacements. Une cible immobile garde sa position quand le joueur avance. Le cadrage reste fixe, avec une référence humaine de 1,78 m. Le sol, la hauteur, le point d’appui et les collisions utilisent les dimensions du combat existant.

| Secteur | Machine | Hauteur | Dessins séparés | Contrôle |
|---|---|---:|---:|---|
| 02 | [STILT-04](qa/02-boss.jpg) | 6,2 m | 14 | [Deux bras, deux jambes et contrepoids](stilt/poses.jpg) |
| 15 | [Drydock Goliath](qa/15-boss.jpg) | 12 m | 7 | [Appuis diagonaux, grue et câble](qa/goliath.jpg) |
| 20 | [Custodian K8](qa/20-boss.jpg) | 8 m | 7 | [Deux genoux, bras et poignet](qa/custodian.jpg) |

Les [28 dessins](rigs.json) sont réutilisés pour les pièces semblables. Les angles suivent les pivots de chaque dessin. Le déplacement propre à la machine détermine ses pas. Les images des pièces ne sont demandées que pour les participants au combat. En cas d’échec, la machine concernée conserve sa silhouette entière déjà chargée.

Les [quatre appareils de transport](transit/README.md), les [quatre machines industrielles](industrial/probe.json) et les [huit petites machines](small/README.md) conservent leur corps principal sur l’illustration d’origine. Des éléments mobiles sont animés sur cette base. Les conseils de combat présentent désormais chaque boss en deux lignes.

## Vérification

- Le [bilan](qa/checks.json) distingue les suites Node des tests Vitest. Les tests de données rapprochent les 60 illustrations de leurs inventaires [A](story-A.json), [B](story-B.json) et [C](story-C.json), leurs empreintes et les textes d’origine.
- [Les 40 rencontres](qa/frames.json) sont lancées depuis le portail compilé, avec les tenues alternatives, le décor, les dimensions du joueur et la vérification des modules actifs. Il s’agit d’essais d’entraînement. Les [1 200 simulations de combats](../scale/qa/matrix.json) appartiennent à la passe précédente.
- Les appareils mobiles sont simulés dans Chromium. Le [lecteur](story/story-report.json) a été contrôlé sur six formats. Le test du déblocage de l’épilogue simule le résultat du dernier combat. Les [tests du portique](stilt/browser.json) couvrent 2 857 poses et 45 712 liaisons.
- Pour rejouer les contrôles, exécuter `npm run cqc:check`, `npm run cqc:archives:check` et `npm run cqc:originals:check`. Avec Playwright et Chromium, exécuter `npm run cqc:originals:browser`, `npm run cqc:frames:browser` et `npm run cqc:versus:browser`. La variable `CQC_TEST_DIST=1` cible le build pour les parcours qui la prennent en charge.
- La compilation locale utilise Vite après préparation du dossier public. Les fichiers d’illustration statiques sont liés physiquement sur ce volume limité. Le manifeste a été vérifié en source et en sortie.

## Portée et suite

Les nouvelles scènes et pièces sont des dessins originaux adaptés aux références de VEILBREAK. Les scènes mesurent 1 672 × 941 px. Les dimensions des pièces varient. Ni l’UHD native ni une identité visuelle absolue ne sont certifiées.

Les [archives de costumes](archive/README.md) confirment qu’un châssis demandé pour Fenrir était déjà couvert par sa tenue d’origine. Aucune option jouable supplémentaire n’est comptée. Le suivi conserve 2 154 demandes historiques ouvertes et les réserves sur les sources et les orientations.

Restent notamment les articulations complètes des seize autres machines, les dégâts localisés, les cycles propres aux techniques, trente neutralisations cinématiques, les effets dessinés image par image, trois concepts d’objets et les essais d’équilibrage avec des joueurs.
