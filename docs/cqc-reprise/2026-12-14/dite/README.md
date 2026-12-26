# CQC Versus · Dité et châssis cybernétiques

[Comparer les 714 tenues dans Excel](Dite.xlsx) · [Registre du jeu](../registre/CQC-Animations-20261214.xlsx) · [Générer la galerie hors ligne](#galerie-et-contrôles)

![Les six poses de Naked Snake, Blade Wolf, Box-Tank Stun, un agent Diamond Dogs, Major Zero et du perroquet de The End](apercu.jpg)

Les 370 tenues qui ne disposaient que du repos à la [révision Rétro](https://github.com/darknigthmare/shadow-codec-ops/commit/5d1cca1240a902b0c3f9fff166875984790bbde7) gagnent six poses. Les planches 2339 à 2526 couvrent Dité et les planches 2527 à 2708 les châssis cybernétiques. Chacune comporte six dessins transparents, en deux rangées de trois dans un PNG de 1 536 × 1 024 pixels.

| Dans le Versus avec Parallaxe | Avant | Ajout | Après |
| --- | ---: | ---: | ---: |
| Dité | 181 | 188 | 369 / 369 |
| Châssis cybernétiques | 163 | 182 | 345 / 345 |
| Créations du projet | 2 273 | 370 | 2 643 / 2 643 |
| Incarnations avec tous leurs choix animés | 194 | 188 | 382 / 382 |
| Ensemble du vestiaire | 3 070 | 370 | 3 440 / 3 440 |

Le taux de couverture mesure la présence de gestes. Les 3 414 apparences dessinées ont six états du corps, utilisés à différents moments par les techniques et les gestes de présentation. Les 26 autres sont animées par pièces. Les techniques partagent des dessins. Il reste du travail pour donner à chaque geste sa propre animation image par image.

## Dans le vestiaire

La galerie réunit 369 variantes Dité pour 362 incarnations et 345 châssis pour 343 incarnations. Les deux familles couvrent ensemble 381 profils. Sur les 324 profils qui possèdent les deux styles, le comparateur propose 341 paires. Chaque comparaison conserve l’épisode et l’identité du profil.

- Blade Wolf conserve deux variantes Dité. Sa posture basse replie les pattes sous le corps et son attaque projette l’avant-train.
- La Box-Tank Stun garde les jambes de ses deux porteurs. Le canon bascule avec la caisse.
- Major Zero reste dans son fauteuil. Le perroquet de The End lève une aile pour se protéger et se projette vers l’avant.
- Les châssis de Big Boss dans *Ground Zeroes* et Dave Copeland dans *AC!D 2* utilisent des postures d’échauffement sans arme. L’allonge sert au geste offensif et une position au sol sert au K.-O.

Les [381 vues de repos](../registre/repos-5d1cca12.csv) gardent leur découpage, dont 11 vues de gauche propres à leur tenue. Pour les deux versions d’Eguabon, les cellules de repos des pages 137 et 138 sont communes aux deux profils. Les planches d’action et les [enchaînements des dix commandes](../registre/commandes-dite.csv) sont distincts pour chaque incarnation. Les dessins d’action sont retournés horizontalement pour l’autre côté, y compris les équipements asymétriques.

Sur ces 370 choix, 366 répondent à une ligne du catalogue P50. Les deux variantes de l’Atelier de l’agent XOF de l’hôpital, la tenue Dité de collection de Carter et celle de Blade Wolf complètent ce lot.

## Galerie et contrôles

Dans la galerie, filtrer **Collection** sur **Nouveautés** pour les 370 planches. Ouvrir une tenue, choisir une autre variante du même profil quand elle existe et lancer une commande. Le ralenti et le curseur permettent de comparer les poses et leur chronologie. Les vignettes sont réduites pour la consultation hors ligne.

Suivre la [procédure du registre](../registre/README.md) et indiquer le dossier des captures du jeu dans `CQC_REGISTRE_CACHE`. Le classeur utilise la capture du vestiaire dans `pieces.json`.

```sh
D=docs/cqc-reprise/2026-12-14/dite
node --test scripts/test-cqc-cimes-20261214.mjs
node "$D/planches.mjs"
node "$D/duels.mjs"
node "$D/gestes.mjs"
node "$D/transitions.mjs"
python3 -B "$D/collection.py" "$CQC_REGISTRE_CACHE"
CQC_DITE_SIZE=112 node "$D/galerie.mjs" /tmp/Dite.html "$CQC_REGISTRE_CACHE"
node "$D/galerie-test.mjs" /tmp/Dite.html
```

On peut répartir les duels en quatre plages `0 93`, `93 185`, `185 278` et `278 370`, borne de fin exclue. Les 370 duels vérifient 7 400 commandes et 49 132 instants de jeu, dont 12 132 en phase active. Les deux joueurs retrouvent leur tenue d’origine et reprennent celle du duel. Les dix séquences de présentation sont vérifiées avec et sans réduction des mouvements.

La sélection et la désélection sont vérifiées dans les deux sens sur 14 formats, soit 10 360 vues et 36 176 placements de poses hors repos.
