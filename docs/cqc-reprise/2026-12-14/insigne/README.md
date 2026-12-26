# CQC Versus · Insigne

[Collection des tenues](Insigne.xlsx) · [Registre du jeu](../registre/CQC-Animations-20261214.xlsx) · [Commandes des 29 profils](../registre/commandes-insigne.csv) · [Vues de repos](../registre/repos-7264f42a.csv)

## Dans le vestiaire

Dans **Versus**, choisissez le personnage et l’épisode, puis ouvrez son vestiaire. Essayez **Miller Uniform** sur le soldat MSF de *Peace Walker* ou les tenues **Scientifique**, **Tiger Stripe** et **Équipement HALO** sur le profil de *Delta*. Une incarnation possède ses propres tenues même si une autre porte le même nom.

Dans la galerie hors ligne, sélectionnez **Collection → Nouveautés** pour voir les 202 tenues de ce lot. Choisissez une technique et lancez la lecture. Le ralenti et le curseur permettent de retrouver les frappes qui ne restent actives qu’un seul temps de simulation. Le changement de côté inverse les gestes. Les images WebP de la galerie sont réduites pour la consultation. Les planches PNG du jeu mesurent 1 536 × 1 024 pixels.

## Couverture

| Famille | Avant | Ajouts | Après |
| --- | ---: | ---: | ---: |
| Officielle ou adaptée | 213 | 202 | 415 / 415 |
| Ensemble du vestiaire | 2 111 | 202 | 2 313 / 3 440 |

Les 415 tenues correspondent à 80 profils dans le jeu. Insigne anime les 202 tenues de cette famille qui figuraient dans la feuille **À animer** du registre de Horde. Elles se répartissent sur 29 profils. Le catalogue P50 en recense 187. Les 15 autres figurent dans le vestiaire. Le classement vient du jeu et comprend des adaptations créées pour le projet.

Chaque nouvelle planche réunit six dessins. La première rangée présente la marche, la garde et la posture basse. La seconde présente la frappe, le recul après impact et le K.-O. Les dix commandes de chaque profil combinent ces poses pendant la préparation, le contact et la reprise. Les variantes d’un même profil gardent le rythme de ses coups et leurs dégâts.

Les 223 vues de repos du lot sont conservées. Pour 178 tenues le dessin de référence regarde à droite et pour trois à gauche. Les 17 tenues à double repos de *Peace Walker* et les quatre de *MGS4* gardent leurs vues de chaque côté. Les actions emploient le reflet pour le sens opposé, y compris les équipements asymétriques.

Les 100 % mesurent la présence des six états, des dix commandes et des dix séquences. Plusieurs techniques partagent des poses. Le passage entre deux dessins peut être abrupt. Sur **Miller Uniform**, le pistolet passe de l’étui à la main entre la marche et la garde. Le classement du registre ne mesure pas la fidélité visuelle.

## Reproduire les contrôles

Depuis la racine du dépôt, après avoir constitué le [cache du registre](../registre/README.md), définir `CQC_REGISTRE_CACHE` avec le chemin de ce cache. Le classeur utilise la capture du vestiaire dans `pieces.json`.

```sh
D=docs/cqc-reprise/2026-12-14/insigne
node --test scripts/test-cqc-cimes-20261214.mjs
node "$D/planches.mjs"
node "$D/duels.mjs"
node "$D/gestes.mjs"
node "$D/transitions.mjs"
python3 -B "$D/collection.py" "$CQC_REGISTRE_CACHE"
node "$D/galerie.mjs" /tmp/Insigne.html "$CQC_REGISTRE_CACHE"
node "$D/galerie-test.mjs" /tmp/Insigne.html
```

Les duels se répartissent aussi en trois plages `0 68`, `68 135` et `135 202`, borne de fin exclue. Les deux joueurs reviennent à leur tenue d’origine puis reprennent exactement la tenue du duel. Le contrôle de sélection vérifie les entrées et sorties sur 14 formats.

## Résultats du 26 décembre 2026

| Contrôle | Résultat |
| --- | --- |
| Comparaison avec `7264f42a` | 202 apparences mises à jour, les 322 choix à la demande restent identiques |
| Dessins | 202 fichiers PNG distincts, 1 212 poses, marge minimale de 3 pixels au seuil alpha 64 |
| Combat | 202 duels, 4 040 commandes et 26 834 vérifications dont 6 634 pendant le contact |
| Séquences | 4 040 en vitesse normale et 4 040 avec réduction des mouvements |
| Sélection et retrait | 5 656 vues, 22 568 placements de poses, aucun décalage imposé par le cadre |
| Collection | 4 758 dessins sur 415 tenues, dont 298 en archive, 65 à la demande et 52 locales |

Sur le D-Walker équipé de la baliste Fulton, le cadrage tient compte de la largeur de la posture basse. Le fuselage reste sur son axe quand la machine quitte la sélection.
