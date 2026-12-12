# Les vingt secteurs de VEILBREAK

Les détails sont dessinés en coordonnées locales dès que leur plan apparaît. Les plans plus proches les occultent ensuite. Les poissons passent derrière les montants des hublots et la fumée du train derrière le signal. Le contrepoids de l’ascenseur monte de 140 pixels au maximum. Sa lueur reste sur la masse suspendue. Le support de combat reste à y = 568.

| Secteur | Mouvement ajouté |
| --- | --- |
| 01 · Douanes | Oiseaux et balisage des trois barrières |
| 02 · Portique | Petit palan suspendu à deux câbles, feux latéraux |
| 03 · Récupération | Fumées des deux cheminées, oiseaux, écume |
| 04 · Ferry | Échappement, sillage et ruissellement depuis le toit |
| 05 · Câble | Banc de poissons et colonnes de bulles derrière les baies |
| 06 · Atelier | Deux chariots optiques inspectent les fauteuils |
| 07 · Dessalement | Filets d’eau et écume aux trois déversoirs |
| 08 · Faisceau | Échappement et vapeur sous la locomotive |
| 09 · Fonderie | Feux des fours et envol de braises |
| 10 · Soufflerie | Turbine à dix pales courbes dans la veine d’air |
| 11 · Ascenseur | Course verticale du contrepoids et de ses voyants |
| 12 · Archive | Écrans des deux postes et feuille qui tombe |
| 13 · Soute froide | Trois ventilateurs sous grille et cristaux de givre |
| 14 · Station sol | Point orbital derrière les antennes et balises |
| 15 · Forme sèche | Deux foyers d’étincelles le long des passerelles |
| 16 · Radio | Ruban au vent sur le mât et voyants de la baie |
| 17 · Pont | Ressac sur les rochers, traînée du cargo |
| 18 · Liaisons | Activité des deux baies de relais et de l’écran |
| 19 · Évacuation | Avion de transport en montée et balisage séquentiel |
| 20 · Barge | Remorqueur de port et son sillage |

## Contrôles

Depuis la racine du dépôt, Playwright et Chromium installés, exécuter les commandes suivantes.

```sh
node --test docs/cqc-reprise/2026-12-12/field/scenery/test.mjs scripts/test-cqc-veilbreak-atmosphere-20261212.mjs scripts/test-cqc-veilbreak-scale-20261212.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/field/scenery/probe.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/field/scenery/battle.mjs
```

Le contrôle Chromium charge les cent PNG réels et les modules de décor. Les vingt vues de bureau et les vingt vues tactiles sont rendues en 1280 × 720, sans combattants ni interface. La planche [sectors.webp](sectors.webp) montre une miniature par secteur, dans l’ordre du tableau.

Le relevé [probe.json](probe.json) compare deux instants du nouveau dessin en gardant la météo et le déplacement horizontal des plans identiques. Il vérifie également la répétition exacte d’une image, l’arrêt du mouvement via le profil et l’absence de modifications du sol à partir de y = 540. Le chargement partiel conserve l’illustration composite de secours.

Le relevé [battle.json](battle.json) contrôle chaque secteur dans la page de combat en entraînement. Il vérifie la présence des deux combattants et des cinq plans, le passage par les trois plans animables et l’arrêt en pause. Dans l’ascenseur, il active aussi le réglage de mouvement réduit du navigateur pendant le combat et contrôle sa désactivation.
