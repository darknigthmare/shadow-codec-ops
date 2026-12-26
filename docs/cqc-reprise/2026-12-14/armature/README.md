# CQC Versus · Armature

[Collection des châssis](Armature.xlsx) · [Registre du jeu](../registre/CQC-Animations-20261214.xlsx) · [Commandes des 190 profils](../registre/commandes-armature.csv) · [Vues de repos](../registre/repos-3a2e1aca.csv)

![Six châssis en marche, en garde, en posture basse, en attaque, à l’impact et au K.-O.](apercu.jpg)

## Dans le vestiaire

Dans **Versus**, choisissez un combattant et son épisode, ouvrez le vestiaire, puis choisissez **Metal Gear**. Les châssis sont des créations du projet. Les incarnations restent séparées.

* **Roger McCoy** prend appui sur sa canne articulée et la tend pour frapper.
* **The End · Delta** porte un capteur télescopique sous le feuillage. Le perroquet de *MGS3* a son propre châssis, dont les plaques se déploient en ailes.
* **Le cheval de The Boss** se cabre et charge sur quatre pattes. **The Pain · Delta** porte une batterie de tubes et une protection en nid d’abeille.

Dans la galerie hors ligne, choisissez **Collection → Nouveautés** pour isoler les 190 châssis de ce lot. Le filtre **Silhouette** sert à comparer les formes au repos. Ouvrez une fiche, choisissez une commande, puis appuyez sur **Lire**. Le curseur et le **Ralenti × ¼** permettent d’examiner les phases de contact très brèves. Les images WebP de la galerie sont réduites pour la consultation.

## Couverture

| Périmètre | Avant | Ajout | Après |
| --- | ---: | ---: | ---: |
| Variantes Metal Gear | 195 | 190 | 385 / 385 |
| Apparences d’Old Snake | 48 | 1 | 49 / 49 |
| Profils avec toutes leurs apparences animées | 192 | 1 | 193 / 382 |
| Ensemble du vestiaire | 2 313 | 190 | 2 503 / 3 440 |

Les 190 variantes figuraient dans **À animer** au commit `3a2e1aca`. Le catalogue P50 en répertorie 189. La variante XOF de l’hôpital de 1984 provient du vestiaire complémentaire. Les 385 châssis concernent 382 profils.

Chaque nouvelle planche PNG de 1 536 × 1 024 pixels contient six dessins. La première rangée présente la marche, la garde et la posture basse. La seconde présente la frappe, le recul après impact et le K.-O. Les dix commandes de chaque profil combinent ces poses pendant la préparation, le contact et la reprise. Le rythme de chaque commande, sa durée et les dégâts restent ceux du combattant.

Les 194 vues de repos sont conservées. Big Boss de *Peace Walker*, Kazuhira Miller de *MGSV* et les Skulls Brume et Sniper ont chacun deux vues. Les deux profils d’Eguabon de *Ghost Babel* gardent la même cellule de repos sur la page 134, avec deux planches d’action distinctes. Les poses d’action utilisent le reflet horizontal pour changer de côté, y compris pour les équipements asymétriques.

La couverture mesure la présence des états, des commandes et des séquences. Plusieurs techniques partagent des dessins et les articulations passent d’une pose à l’autre par étapes. Les châssis sont des costumes de combattants. Ils ne disposent pas du système de pièces destructibles des boss géants.

## Reproduire les contrôles

Depuis la racine du dépôt, constituez le [cache du registre](../registre/README.md) et indiquez son chemin dans `CQC_REGISTRE_CACHE`. Le classeur utilise la capture du vestiaire dans `pieces.json`.

```sh
D=docs/cqc-reprise/2026-12-14/armature
node --test scripts/test-cqc-cimes-20261214.mjs
node "$D/planches.mjs"
node "$D/duels.mjs"
node "$D/gestes.mjs"
node "$D/transitions.mjs"
python3 -B "$D/collection.py" "$CQC_REGISTRE_CACHE"
node "$D/galerie.mjs" /tmp/Armature.html "$CQC_REGISTRE_CACHE"
node "$D/galerie-test.mjs" /tmp/Armature.html
```

On peut répartir les duels en trois plages `0 64`, `64 127` et `127 190`, borne de fin exclue. Les 190 duels vérifient 3 800 commandes et 25 230 instants de jeu, dont 6 230 au contact. Les deux joueurs retrouvent leur tenue d’origine puis reprennent celle du duel. Le contrôle des dix séquences s’exécute avec et sans réduction des mouvements.

La sélection est vérifiée dans les deux sens sur 14 formats, soit 5 320 vues et 18 592 placements de poses hors repos. Le cadrage tient compte de l’asymétrie au repos pour The End de *Delta*, Jonathan de *Portable Ops*, Solid Snake de *Mobile*, Otacon de *Twin Snakes*, le mercenaire de Zanzibar et Michiko Takiyama. Ces corrections sont limitées à l’aperçu de la tenue concernée.
