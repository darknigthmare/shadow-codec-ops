# CQC Versus · Soirée

[Les 387 tenues](Soiree.xlsx) · [Registre du jeu](../registre/CQC-Animations-20261214.xlsx) · [Rythmes des 188 profils](../registre/commandes-soiree.csv) · [Vues de repos](../registre/repos-78cfc137.csv)

![Marche, garde, posture basse, attaque, recul et K.-O. de six tenues de soirée](apercu.jpg)

## Dans le vestiaire

Dans **Versus**, choisissez un combattant et son épisode, ouvrez le vestiaire et sélectionnez une **Tenue de soirée**. Les 382 profils en proposent au moins une. Cinq incarnations en proposent deux, dont Kaz de *MGSV*, Reeve et Virgil dans ce lot. On peut passer directement de l’une à l’autre sans changer de personnage.

- **Roger McCoy** pare avec sa canne et frappe de la pointe.
- **Venus** porte le costume rouge de la version mobile et épaule son fusil. Son incarnation de *Portable Ops* conserve une veste rouge sur un pantalon noir.
- **Rescue Box** charge en basculant vers l’avant. Le cheval de The Boss se cabre. Le perroquet de The End lève les ailes pour se protéger.

La galerie hors ligne propose **Collection → Nouveautés** pour isoler les 191 ajouts. Le filtre **Silhouette** permet de comparer les formes au repos. Dans une fiche, choisissez une commande, puis **Lire**. Pour examiner un contact bref, ralentissez la lecture ou avancez dessin par dessin. Pour comparer deux costumes, utilisez **Même incarnation**. Les images WebP de la galerie sont réduites pour la consultation.

## Couverture des animations

| Périmètre | Avant | Ajout | Après |
| --- | ---: | ---: | ---: |
| Tenues de soirée | 196 | 191 | 387 / 387 |
| Créations du projet | 1 706 | 191 | 1 897 / 2 643 |
| Profils avec toutes leurs apparences animées | 193 | 0 | 193 / 382 |
| Ensemble du vestiaire | 2 503 | 191 | 2 694 / 3 440 |

Les 191 tenues figuraient dans **À animer** au commit `78cfc137`. Le catalogue P50 en répertorie 187. Les trois tenues de Collection et la tenue d’Atelier de l’agent XOF de l’hôpital de 1984 proviennent du vestiaire complémentaire.

Chaque planche de 1 536 × 1 024 pixels contient six dessins. Les dix commandes de chaque profil combinent ces poses pendant la préparation, le contact et la reprise. La durée et les dégâts restent ceux du combattant. L’ensemble de la famille représente 5 202 dessins comptés par tenue, repos et poses des lots précédents compris.

Les 193 vues de repos du lot sont conservées. Les Skulls Brume et Sniper ont chacun deux vues. Les deux profils d’Eguabon de *Ghost Babel* gardent la même cellule de repos sur la page 136 et ont des planches d’action distinctes. Les nouvelles poses utilisent un reflet horizontal pour changer de côté, y compris pour les équipements asymétriques.

La couverture mesure la présence des gestes. Plusieurs techniques partagent des dessins et passent d’une pose à l’autre par étapes. Sur les planches 1870, 1872 et 1895, le fusil disparaît au recul et réapparaît au sol au K.-O. Ce défaut concerne Johnny de *Delta*, Jonathan de *Portable Ops* et le soldat de l’unité Ocelot.

## Contrôles et galerie

Suivez la [procédure du registre](../registre/README.md) et indiquez le dossier des captures dans `CQC_REGISTRE_CACHE`. Le classeur utilise la capture du vestiaire dans `pieces.json`.

```sh
D=docs/cqc-reprise/2026-12-14/soiree
node --test scripts/test-cqc-cimes-20261214.mjs
node "$D/planches.mjs"
node "$D/duels.mjs"
node "$D/gestes.mjs"
node "$D/transitions.mjs"
python3 -B "$D/collection.py" "$CQC_REGISTRE_CACHE"
node "$D/galerie.mjs" /tmp/Soiree.html "$CQC_REGISTRE_CACHE"
node "$D/galerie-test.mjs" /tmp/Soiree.html
```

On peut répartir les duels en trois plages `0 64`, `64 128` et `128 191`, borne de fin exclue. Les 191 duels vérifient 3 820 commandes et 25 360 instants de jeu, dont 6 260 au contact. Les deux joueurs retrouvent leur tenue d’origine puis reprennent celle du duel. Pour Kaz, Reeve et Virgil, le contrôle passe aussi par la seconde tenue. Les dix séquences sont testées avec et sans réduction des mouvements.

La sélection est vérifiée dans les deux sens sur 14 formats, soit 5 348 vues et 18 676 placements de poses hors repos.
