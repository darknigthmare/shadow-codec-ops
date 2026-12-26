# CQC Versus · Rétro

[Collection Rétro et liste Nouvelle génération](Retro.xlsx) · [Registre du jeu](../registre/CQC-Animations-20261214.xlsx) · [Commandes des 187 profils](../registre/commandes-retro.csv) · [Vues de repos](../registre/repos-d51b1202.csv)

![Six poses de VIRGIL AT-9, Gray Fox, EVA, Skull Face, du perroquet de The End et de Vulcan Raven](apercu.jpg)

## Dans le vestiaire

Dans **Versus**, choisissez le combattant et l’épisode, puis sa tenue **Rétro**. Dans la galerie, utilisez **Collection → Nouveautés** pour isoler les 187 nouvelles planches. Sélectionnez une commande puis **Lire**. On peut ralentir la lecture ou examiner les dessins un à un.

- Gray Fox de *The Twin Snakes* relève sa lame en garde et allonge le bras pour frapper. EVA de *Portable Ops* s’abaisse avant de tendre le bras pour tirer.
- La monture de The Boss se cabre et bondit. Le perroquet de The End s’abrite sous ses ailes avant de donner un coup de bec.
- Les trois Box-Tank gardent les quatre jambes des deux porteurs. Le canon de la version fumigène s’incline pendant l’attaque.

## Pourquoi 23 variantes Nouvelle génération ?

La collection compte les **tenues alternatives** de chaque famille. Une apparence moderne d’origine est classée dans **Origine**. Les 23 variantes Nouvelle génération sont toutes animées. Le deuxième onglet du classeur permet de les retrouver dans le jeu, y compris les six « Next Gen », « Marionnette B » et « Équipement d’infiltration contemporain · OC ».

La feuille **Deux styles** reprend le classement du Versus après chargement du vestiaire. Les 11 profils classés rétro d’origine ont tous une variante moderne. Sur les 371 classés modernes d’origine, 12 disposent d’une autre version moderne. Pour les 359 restants, la tenue d’origine assure déjà ce rôle.

Le catalogue P50 répertorie 14 de ces variantes. Les huit Beauty et Beast de *MGS4* et Venus d’*AC!D 2* en apportent neuf autres. Cette répartition par provenance est indépendante de la répartition par style.

| Variantes disponibles | Profils |
| --- | ---: |
| Rétro seule | 359 |
| Rétro et Nouvelle génération | 14 |
| Nouvelle génération seule | 9 |
| Ensemble des profils | 382 |

Les neuf profils sans variante Rétro distincte sont Black Arts Viper, Black Ninja, Chris Jenner, Jungle Evil, Naked Snake de *MGS3*, Parallaxe, Red Blaster, Roy Campbell jeune et Running Man. Leur présentation d’origine est déjà rétro.

## Couverture des animations

| Périmètre | Avant | Ajout | Après |
| --- | ---: | ---: | ---: |
| Rétro | 186 | 187 | 373 / 373 |
| Créations du projet | 2 086 | 187 | 2 273 / 2 643 |
| Profils avec toutes leurs apparences animées | 193 | 1 | 194 / 382 |
| Ensemble du vestiaire | 2 883 | 187 | 3 070 / 3 440 |

Les 187 tenues figuraient dans **À animer** au commit `d51b1202`. Le catalogue P50 en demande 186. La dernière vient de l’Atelier et équipe l’agent XOF de l’hôpital de 1984. VIRGIL AT-9 dispose maintenant de gestes pour ses neuf apparences.

Les planches 2152 à 2338 mesurent 1 536 × 1 024 pixels. Chacune apporte six dessins qui servent à la marche, à la garde, à la posture basse, à l’attaque, à l’impact et au K.-O. Les dix commandes de chaque profil combinent les poses lors de la préparation, du contact et de la reprise. La durée et l’ordre des poses dépendent du profil.

Les 188 vues de repos sont conservées, y compris les deux orientations de Skulls Brume. Les deux profils d’Eguabon de *Ghost Babel* gardent la même cellule de repos sur la page 140. Leurs gestes et leurs planches diffèrent. Les nouvelles poses utilisent un reflet horizontal pour changer de côté, y compris pour les équipements asymétriques.

La couverture mesure la présence des gestes. Les techniques partagent des dessins et passent d’une pose à l’autre par étapes. Parmi les 373 variantes, 371 utilisent des dessins du corps. Dwarf Gekko et Mk. II sont assemblés par le moteur. La galerie montre leurs dix séquences de présentation dans les deux sens. Les vignettes de la galerie sont réduites pour la consultation.

## Contrôles et galerie

Suivez la [procédure du registre](../registre/README.md) et indiquez le dossier des captures dans `CQC_REGISTRE_CACHE`. Le classeur utilise la capture du vestiaire dans `pieces.json`.

```sh
D=docs/cqc-reprise/2026-12-14/retro
node --test scripts/test-cqc-cimes-20261214.mjs
node "$D/planches.mjs"
node "$D/duels.mjs"
node "$D/gestes.mjs"
node "$D/transitions.mjs"
python3 -B "$D/collection.py" "$CQC_REGISTRE_CACHE"
CQC_RETRO_SIZE=128 node "$D/galerie.mjs" /tmp/Retro.html "$CQC_REGISTRE_CACHE"
node "$D/galerie-test.mjs" /tmp/Retro.html
node "$D/modernes.mjs" "$CQC_REGISTRE_CACHE" /tmp/Deux-Styles.html
node "$D/modernes-test.mjs" /tmp/Deux-Styles.html
```

On peut répartir les duels en trois plages `0 63`, `63 125` et `125 187`, borne de fin exclue. Les 187 duels vérifient 3 740 commandes et 24 830 instants de jeu, dont 6 130 au contact. Les deux joueurs retrouvent leur tenue d’origine puis reprennent celle du duel. Les dix séquences sont testées avec et sans réduction des mouvements.

La sélection et la désélection sont vérifiées dans les deux sens sur 14 formats, soit 5 236 vues et 18 256 placements de poses hors repos.
