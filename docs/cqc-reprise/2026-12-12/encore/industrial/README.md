# Articulations industrielles de VEILBREAK

Les quatre planches montrent les machines à leur échelle de combat face à un agent. Elles se lisent de gauche à droite, puis de haut en bas. La première vue montre le repos. Les deux suivantes montrent les appuis alternés. La dernière montre un autre moment du pas ou, pour Counterweight, la fermeture des pinces et la remontée du chariot.

| Machine | Appuis | Pièces rendues avec la coque |
| --- | ---: | ---: |
| Umbra R1 | 4 | 13 |
| Cinder Pump | 4 | 13 |
| Counterweight | 2 | 12 |
| Spanbreaker | 6 | 19 |

Chaque appui comprend un fourreau, un segment coulissant et une semelle horizontale. Les masques de la coque excluent les pièces mobiles. Sur Counterweight, le chariot et les quatre mâchoires suivent leurs propres axes. Les bagues et les surfaces de métal découvertes pendant la course sont dessinées par le moteur. Les quatre illustrations sources restent intactes. Les poignées, câbles et plaques solidaires d’une pièce se déplacent avec elle.

## Contrôle reproductible

Depuis la racine du dépôt, avec Playwright et Chromium disponibles, exécuter `node docs/cqc-reprise/2026-12-12/encore/industrial/test.mjs`. Ajouter `--write` pour renouveler les planches et le relevé `probe.json`. Le script reconnaît les variables `CQC_PLAYWRIGHT_MODULE` et `CQC_BROWSER_PATH`.

Le test utilise le pilote de déplacement et le cadrage du combat. Il échantillonne les déplacements dans les deux sens et le retour au repos sur seize images. Il relève la dérive au sol en pixels du sprite source. Sur les rendus Canvas, il compare les matrices des pièces au niveau des pivots, mesure leur couverture en alpha et recherche les parties détachées au seuil d’opacité de 100 sur 255. Il contrôle aussi la stabilité du rendu en mouvement réduit et après défaite.

Le contrôle porte sur les poses échantillonnées dans Chromium. Il ne couvre ni les performances sur un téléphone réel ni toutes les transitions de partie. Le rendu conserve la perspective du sprite d’origine. La pose fixe reste disponible en mouvement réduit, après défaite et sur les moteurs dépourvus de `Path2D`.
