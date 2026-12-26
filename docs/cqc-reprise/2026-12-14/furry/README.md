# CQC Versus · Furry

[Collection des 382 tenues](Furry.xlsx) · [Registre du jeu](../registre/CQC-Animations-20261214.xlsx) · [Rythmes des 189 profils](../registre/commandes-furry.csv) · [Vues de repos](../registre/repos-ca3fd0f6.csv)

![Marche, garde, posture basse, attaque, impact et K.-O. de six tenues Furry](apercu.jpg)

## Dans le vestiaire

Dans **Versus**, choisissez un combattant et son épisode, ouvrez le vestiaire et sélectionnez sa tenue **Furry**. Les 382 incarnations en proposent chacune une.

- Meryl de *The Twin Snakes* garde son arme en marchant et tend le bras au moment du tir.
- Le perroquet de The End lève ses ailes pour se protéger et se propulse vers l’avant. Dans *Delta*, The End vise à travers le feuillage, son compagnon perché sur l’épaule.
- Roger McCoy se sert de sa canne pour parer et en frappe l’adversaire. Doc Wilson se baisse sur ses appuis et repousse d’une patte.

Pour comparer ces silhouettes dans la galerie, utilisez les filtres **Épisode** et **Silhouette**. **Collection → Nouveautés** isole les 189 ajouts. **Deux repos originaux** regroupe les 35 tenues de la famille dessinées des deux côtés au repos. Dans une fiche, choisissez une commande, puis **Lire**. On peut ralentir la lecture ou avancer dessin par dessin. Les images WebP de la galerie sont réduites pour la consultation.

## Couverture des animations

| Périmètre | Avant | Ajout | Après |
| --- | ---: | ---: | ---: |
| Furry | 193 | 189 | 382 / 382 |
| Créations du projet | 1 897 | 189 | 2 086 / 2 643 |
| Profils avec toutes leurs apparences animées | 193 | 0 | 193 / 382 |
| Ensemble du vestiaire | 2 694 | 189 | 2 883 / 3 440 |

Les 189 tenues figuraient dans **À animer** au commit `ca3fd0f6`. Le catalogue P50 en répertorie 188. La tenue d’Atelier de l’agent XOF de l’hôpital de 1984 provient du vestiaire complémentaire.

Les planches 1963 à 2151 mesurent 1 536 × 1 024 pixels. Chacune apporte six dessins. Les dix commandes de chaque profil combinent les poses lors de la préparation, du contact et de la reprise. La durée et l’ordre des poses dépendent du profil. Les deux profils d’Eguabon de *Ghost Babel* gardent la même cellule de repos sur la page 133, avec deux planches et deux enchaînements distincts.

Les 192 vues de repos du lot sont conservées. Kaz de *MGSV* et les Skulls Brume et Sniper ont chacun deux vues. Les nouvelles poses utilisent un reflet horizontal pour changer de côté, y compris pour les équipements asymétriques.

La couverture mesure la présence des gestes. Les techniques partagent des dessins et passent d’une pose à l’autre par étapes. Les deux Jonathan et Palitz ont des poses de K.-O. redessinées avec la queue le long des jambes.

## Contrôles et galerie

Suivez la [procédure du registre](../registre/README.md) et indiquez le dossier des captures dans `CQC_REGISTRE_CACHE`. Le classeur utilise la capture du vestiaire dans `pieces.json`.

```sh
D=docs/cqc-reprise/2026-12-14/furry
node --test scripts/test-cqc-cimes-20261214.mjs
node "$D/planches.mjs"
node "$D/duels.mjs"
node "$D/gestes.mjs"
node "$D/transitions.mjs"
python3 -B "$D/collection.py" "$CQC_REGISTRE_CACHE"
CQC_FURRY_SIZE=160 node "$D/galerie.mjs" /tmp/Furry.html "$CQC_REGISTRE_CACHE"
node "$D/galerie-test.mjs" /tmp/Furry.html
```

On peut répartir les duels en trois plages `0 63`, `63 126` et `126 189`, borne de fin exclue. Les 189 duels vérifient 3 780 commandes et 25 098 instants de jeu, dont 6 198 au contact. Les deux joueurs retrouvent leur tenue d’origine puis reprennent celle du duel. Les dix séquences sont testées avec et sans réduction des mouvements.

La sélection et la désélection sont vérifiées dans les deux sens sur 14 formats, soit 5 292 vues et 18 508 placements de poses hors repos.
