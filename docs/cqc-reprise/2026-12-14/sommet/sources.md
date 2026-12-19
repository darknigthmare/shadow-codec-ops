# Origine des images et des rôles

Contrôle du Versus sur la base `935082f3`, avant les ajouts de cette passe. Les chemins ci-dessous partent de `public/cqc/`. Les empreintes abrégées donnent les douze premiers caractères du SHA-256. Une correspondance établit la provenance du fichier utilisé par le projet. La ressemblance avec le jeu commercial reste une question distincte.

## Archives fournies

Les index consultés couvrent `CQC_Versus_Legacy_Pass38_Complet.zip` réuni à partir de 33 parties (4 722 entrées), `CQC_REPRISE_GENERATION_V3.zip` (282), `CQC_Versus_Legacy_v0.53.zip` (452), `CQC_Versus_Legacy_v0.56.zip` (1 322) et le dernier volume de `CQC_Versus_Legacy_v0.56_BACKLOG_SPLIT.zip` (index de 1 637 entrées). Pour ce dernier, le répertoire central est lisible mais les premiers volumes ne figurent pas parmi les fichiers reçus.

Sur les 95 chemins PNG examinés, 64 correspondent à des planches P38. Les 64 SHA-256 ont été recalculés sur les données décompressées des parties fournies et comparés aux PNG du dépôt. Pour les 31 autres, aucune entrée des cinq index ne présente à la fois la taille et le CRC32 du fichier local, même sous un autre nom. Ce contrôle ne permet pas d’exclure une image recompressée ou recadrée. Les effectifs concernent les chemins, y compris les doublons de contenu.

## Les quatre incarnations

**Raiden R-00.** Le module fourni `src/cqc-pass31-raiden-r00.js` (`ab7a0173e3dc`) désigne le corps du prologue sous `core__raiden` et `mgr_r00_standard`. Le Versus emploie une entrée séparée `pass40__raiden_r00`. Le catalogue [P40](../../../../public/cqc/src/cqc-pass40-r00-sprite-catalog.js) mélange deux générations de dessins. Le [contrôle Chromium du sélecteur et du rendu](origine.mjs) a retrouvé les rectangles prévus sur 70 appels couvrant les 32 cellules. Les indices partent de zéro dans chaque sens.

| Origine | Fichier sous `assets/` | Indices actifs | SHA-256 abrégé |
| --- | --- | --- | --- |
| P31 fourni dans P38 | `combat-sprites-pass31/raiden-r00/right-v1.png` | 1, 4, 6, 11, 14 | `739356e91391` |
| P31 fourni dans P38 | `combat-sprites-pass31/raiden-r00/left-v1.png` | 1, 4, 6, 11, 14 | `d9b487d666e8` |
| P40 du dépôt | `combat-sprites-pass40/raiden-r00/right-locomotion-v1.png` | 0, 2, 3, 5 | `56e87cb4de2e` |
| P40 du dépôt | `combat-sprites-pass40/raiden-r00/left-held-katana-complete-v1.png` | 0, 2, 5 | `5846b060faed` |
| P40 du dépôt | `combat-sprites-pass40/raiden-r00/left-walkb-locomotion-v1.png` | 3 | `56e87cb4de2e` |
| P40 du dépôt | `combat-sprites-pass40/raiden-r00/right-supplement-v1.png` | 7, 8, 9, 10, 12, 13, 15 | `be9e095b8790` |
| P40 du dépôt | `combat-sprites-pass40/raiden-r00/left-supplement-v1.png` | 7, 8, 9, 10, 12, 13, 15 | `d011fb783c48` |

Sur 32 cellules, 10 viennent de P31 et 22 de P40. Les deux repos sont P40. Deux chemins de locomotion renvoient au même PNG avec des rectangles distincts.

**Raptor et Fenrir.** Le registre fourni [P19](../../../../public/cqc/src/cqc-pass19-roster-additions-v2.js) (`58e054714994`) décrit `pass19__raptor_mgr` et `pass19__fenrir_mgr` comme bipède et quadrupède. Les deux portent `awaiting-original-reference-and-native-art-review` et `inactive-until-native-renderer-ready`. Le module [P27](../../../../public/cqc/src/cqc-pass27-machine-completion.js) (`497133df3cf7`) les liste dans `missingCandidates`. Les rôles sont donc documentés dans P38. Le dépôt apporte les images suivantes.

- Raptor utilise `assets/combat-sprites-pass39-raptor/pass19__raptor_mgr/` avec `right-v1.png` (`27a6fb173e18`) et `left-v1.png` (`f09832d1c0f0`).
- Fenrir utilise `assets/machines-pass40-fenrir/` avec `left-body-parts-v1.png` (`fa781a20404a`), `right-parts-v1.png` (`b8cd4cc0f155`) et `native-leg-pieces-both-facings-v1.png` (`9831e86a857b`). Le modèle conserve ses propres pièces, indépendamment de Blade Wolf.

**XOF, hôpital de Chypre.** Le pack V3 contient la demande `completion44__xof_trooper_44__alt__hospital_raid` dans `CQC_SPRITES_REPRISE_V3/INVENTAIRE_COSTUMES_V3.json` (ligne 316 du CSV). L’image fournie `references/511d116489bd66259e8cb351c8b0a7c2daaa126a7c663375d06769037359ea8a.jpg` compte 111 784 octets. Son SHA-256 vérifié correspond au nom. Le dossier désigne un concept à casque clair, indique `needs_reference`, `reference_ready: false` et `file: null`. Le personnage jouable [XOF de 1984](../../../../public/cqc/src/cqc-xof-1984.js) est distinct du soldat de Ground Zeroes. Sa pose à casque sombre est une illustration P50 du dépôt, `assets/combat-sprites-xof-1984/right.png` (`325d1f22246b`), avec reflet à gauche.

## Personnages et tenues

Les planches de base fournies établissent l’identité des onze profils suivants. Les fichiers de leurs variantes étaient déjà présents dans le dépôt avant cette passe.

| Profils | Planches P38 sous `assets/` | Variantes du dépôt sous `assets/` |
| --- | --- | --- |
| Beauty et Beast, huit profils | `combat-sprites/<uid>/{a,b,c}-{left,right}-v1.png` (48 fichiers) | `bb-nextgen-20261210/<uid>/{right,left}.png` (16 fichiers) |
| Venus | `combat-sprites/core__venus/` (six fichiers, même convention) | `wardrobe-archive/collection-009.png` (`ad1113df32ad`), rectangle `1094,4,411,1438` |
| Parallaxe | `combat-sprites/oc__parallaxe/` (six fichiers) | `costumes-parallaxe-20261203/nextgen.png` et `nextgen-left.png` |
| Diamond Dogs Scout | `combat-sprites-pass18/completion44__diamond_dogs_scout_44/{right,left}-v1.png` | « Quart de pluie · Passerelle », `oc-alternate-collection`, `wardrobe-archive/collection-001.png` (`3a32648d9b06`), rectangle `4,4,573,1618` |

Les quatre profils sans armure sont `archive__crying_beauty`, `archive__laughing_beauty`, `archive__raging_beauty` et `archive__screaming_beauty`. Les profils en armure sont `core__crying_wolf`, `core__laughing_octopus`, `core__raging_raven` et `core__screaming_mantis`. Chacun possède ses propres fichiers.

## Contrôle après raccordement

Depuis la racine du projet, lancer `TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/sommet/origine.mjs`. Ce contrôle lit les quatre profils du Versus dans Chromium. Il échantillonne les pixels du corps seul pour éviter qu’un effet de scène fasse passer une silhouette immobile pour un geste. Il vérifie également le rendu du match et la stabilité du corps en mode réduit.

Les 80 séquences testées (quatre profils, dix événements et deux sens) passent sous Chromium 156. Le contrôle suit 5 832 instants de jeu et compare 1 188 rendus du corps. Le nombre de rendus distincts observés par séquence varie de 3 à 6 pour R-00, de 3 à 7 pour Raptor, de 9 à 15 pour Fenrir et de 3 à 4 pour XOF. Les poses de XOF utilisent désormais la planche complémentaire `assets/wardrobe-archive/releve-actions-030.png`. Les variations du modèle articulé de Fenrir proviennent de ses pièces mobiles.

## Complément P17 pour Jungle Evil, Red Blaster et le Ninja de MG2

Cette vérification supplémentaire porte sur six PNG distincts des 95 chemins précédents. La taille, le CRC32 et le SHA-256 recalculé sur chaque fichier décompressé de P38 correspondent au dépôt. Les six planches se trouvent dans `assets/combat-costumes-pass17/<uid>/`.

Le catalogue P17 initial omettait les pistes `hit` et `ko` de ces trois tenues `nextgen`. Les deux dessins existent pourtant sur chaque planche. La quatrième rangée montre le recul en deuxième colonne et le personnage au sol en troisième colonne. La tête est orientée vers l’avant du personnage allongé sur le ventre. Les deux sens ont leur propre dessin. Les rectangles ci-dessous réutilisent les pixels fournis sans retouche.

| UID | PNG | Octets | CRC32 décimal | SHA-256 abrégé | Recul | Au sol |
| --- | --- | ---: | ---: | --- | --- | --- |
| `core__jungle_evil` | `right-v1.png` | 1 224 054 | 4035780017 | `8550160fd703` | `385,924,196,285` | `614,1096,362,101` |
| `core__jungle_evil` | `left-v1.png` | 1 249 005 | 2259914137 | `837de3882d28` | `344,930,239,277` | `623,1097,319,89` |
| `core__redblaster_mg2` | `right-v1.png` | 1 195 033 | 2965108652 | `a2293a46db82` | `364,940,232,283` | `604,1114,346,97` |
| `core__redblaster_mg2` | `left-v1.png` | 1 259 641 | 3267957383 | `d9b7d69b10ac` | `367,962,207,273` | `637,1134,361,91` |
| `core__ninja_mg2` | `right-v1.png` | 1 243 583 | 4081935919 | `87b5cccdca14` | `337,942,218,298` | `577,1141,385,88` |
| `core__ninja_mg2` | `left-v1.png` | 1 222 009 | 3531345809 | `ca54056d0ea6` | `354,957,220,268` | `605,1138,369,85` |

Les valeurs suivent l’ordre `x,y,largeur,hauteur` en pixels depuis le coin supérieur gauche. La mesure retient la silhouette connexe à huit voisins au seuil alpha de 10 sur 255, avec quatre pixels de marge tout autour. L’alpha maximal observé en bordure des douze rectangles atteint 2 sur 255. Les résidus isolés dans les marges restent au plus à 17 sur 255.
