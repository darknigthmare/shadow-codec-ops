# CQC · Tenues en attente

Le [contrôle](audit.json) recoupe les [2 154 demandes historiques](../../kinetics/archive/queue.csv) avec les fiches P50, le [registre des options](../../field/archive/catalogue.json) et les empreintes du manifeste. La clé de comparaison associe l’identifiant exact du personnage à la famille de tenue. Elle distingue les différentes incarnations.

Sur 350 identifiants, les archives documentent 2 150 poses droites à partir de 375 fichiers distincts. Pour chaque pose, l’empreinte, la découpe et le pivot concordent avec la file historique. Ces 375 empreintes n’apparaissent ni dans les fichiers locaux du manifeste, ni dans ses références externes. Le registre ne recense aucune des 2 154 paires en attente dans les options jouables. Le contrôle porte sur les métadonnées. Il ne valide pas les pixels, le cadrage de gauche ni les transformations possibles d’un fichier source.

Quatre demandes n’ont pas de référence de pose droite dans ce relevé. Il s’agit des variantes cybernétiques de Tatyana (MGS3), EVA et The Fear (Delta) et de la variante mécanique de The End (Delta).

## Trois demandes de tenue de soirée

| Incarnation | Entrées officielles de la même incarnation | État du registre |
| --- | --- | --- |
| Naked Snake · Delta | Smoking noir et smoking blanc, deux découpes droites distinctes du même fichier, à examiner | Rétro uniquement parmi les tenues alternatives recensées |
| Solid Snake · The Twin Snakes | Smoking bonus sans dessin référencé | Rétro uniquement parmi les tenues alternatives recensées |
| Soldat MSF · Peace Walker | Smoking avec une pose droite à examiner | Aucune tenue alternative recensée pour cet identifiant |

La version de soirée inventée possède dans chaque cas sa propre référence de pose droite. Les sept entrées restent distinctes. Aucun smoking d’une autre époque n’a été attribué à ces personnages. Aucune clôture ne découle de cet inventaire.

La commande `python3 docs/cqc-reprise/2026-12-12/elevation/archive/audit.py` reproduit le rapprochement local sans charger d’illustration distante.
