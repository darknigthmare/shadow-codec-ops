# Les quatre Beast en armure

La tenue `mgs4-nextgen` de chaque incarnation conserve son dessin de repos dans `public/cqc/assets/bb-nextgen-20261210/<uid>/right.png`. Ces quatre dessins ont servi de références de génération après comparaison avec les planches `public/cqc/assets/combat-sprites/<uid>/a-right-v1.png` de l’archive P38 fournie. Les tailles et CRC32 du tableau portent sur les sources P38.

| N° | Incarnation | Octets P38 | CRC32 décimal | Geste distinctif | Écart horizontal min. | Écart vertical min. |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| 023 | `core__crying_wolf` | 2 122 395 | 1640658078 | Bond en extension, pattes avant projetées | 52 px | 126 px |
| 024 | `core__laughing_octopus` | 2 198 720 | 3077847838 | Fente avec déploiement du tentacule supérieur | 74 px | 39 px |
| 025 | `core__raging_raven` | 1 734 416 | 3867958075 | Piqué avec les ailes dépliées | 69 px | 40 px |
| 026 | `core__screaming_mantis` | 2 320 886 | 4023607390 | Élan suspendu, bras auxiliaires en éventail et marionnettes en mouvement | 37 px | 28 px |

Les fichiers `public/cqc/assets/wardrobe-archive/releve-actions-023.png` à `releve-actions-026.png` sont les sorties PNG RGBA de l’outil de génération, chacune de 1 536 × 1 024 pixels. La première version de la planche 024 présentait un voile blanc translucide. Une seconde génération a rétabli la transparence entre les poses.

Chaque planche se lit de gauche à droite, avec la marche, la garde et l’accroupissement en haut puis l’attaque, la réaction à l’impact et la position au sol en bas. Ces 24 poses sont des interprétations des armures fournies. La garde de Screaming Mantis présente son buste de face et ses avant-bras croisés.

Les écarts sont calculés comme pour les [Beauty](beauty.md), sur les pixels d’alpha supérieur ou égal à 90 sur 255 dans chaque cellule de 512 × 512 pixels. Les deux pixels de bordure de chacune des 24 cellules ont en outre un alpha d’au plus 3 sur 255.
