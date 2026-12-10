# Beauty & Beast : présentations Nouvelle génération

Cette passe part du main `3822b82e9dbbc9997bc640332ae14151db5abafc` (PR 33). Elle ajoute une présentation « Nouvelle génération » aux huit UID existants des quatre Beast et des quatre Beauty de MGS4. Les personnages, les costumes précédents et les corps Original animés sont conservés. Ces présentations reprennent l'apparence MGS4 PS3 de 2008 ; elles ne sont pas de nouvelles tenues officielles.

| Beast | Beauty distincte | Vues nouvelles |
| --- | --- | --- |
| Laughing Octopus | Laughing Beauty | Deux par UID |
| Raging Raven | Raging Beauty | Deux par UID |
| Crying Wolf | Crying Beauty | Deux par UID |
| Screaming Mantis | Screaming Beauty | Deux par UID |

Les seize PNG sont des dessins statiques natifs, indépendants dans chaque sens. Les sources générées sont conservées, les fichiers de combat leur sont identiques et aucun agrandissement artificiel n'est employé. Les dimensions natives et les mesures corporelles sont consignées par vue. Cette admission ne certifie ni une identité graphique absolue 1:1, ni une définition native UHD 4K, ni de nouvelles animations. Les huit anciens corps Original gardent leur statut de preuve antérieur.

Les références de jeu et les dessins sont archivés dans `octopus/`, `raven/`, `wolf/` et `mantis/`. Le verdict indépendant se trouve dans [qa/art-review.json](qa/art-review.json). Les essais écartés et les refus restent dans les journaux de génération. Les références PS3 de la phase de transition de Crying Wolf montrent une pilote humaine et ne servent pas de preuve de sa forme mécanique fermée.

Le catalogue standard passe de 534 à 542 options, et celui avec Parallaxe de 541 à 549, sans perdre une ancienne option. Le nombre de profils reste 380 ou 381. Le suivi Excel préserve les feuilles et demandes historiques ; les huit présentations de style sont suivies séparément des demandes de corps Original et des costumes officiels.

Le raccord est partagé par Core et Versus, dont dépendent les autres parcours. Les Beauty restent les UID archive déjà présents dans Versus. Les réserves 2v2 utilisent désormais leur propre choix valide par UID et côté. L'enregistrement, la relecture et la revanche figent ces choix ; les anciens enregistrements et les champs absents ou invalides reviennent à Original. Les détails et limites de chaque mode sont dans [admission/mode-routing.md](admission/mode-routing.md).

La validation comprend les tests globaux, l'intégrité du runtime source et compilé, les parcours de garde-robe et les combats réels sur ordinateur et mobile. Les preuves navigateur sont dans [qa/final-independent-qa.json](qa/final-independent-qa.json), [qa-modes/README.md](qa-modes/README.md) et `compiled/`. La relecture autonome n'a pas de commande dans l'écran Versus testé ; ses fonctions réelles sont couvertes par Node. La petite interface du combat Core en portrait mobile est une limite héritée, consignée dans la QA, qui n'a pas été modifiée dans ce lot.

Le bilan global et les empreintes finales sont dans [recovery/checks.json](recovery/checks.json). Les suites totalisent 725 tests Vitest et 205 tests natifs, soit 930 réussites. Les 48 tests ciblés de la revue sont inclus dans ce total, et ne constituent pas 48 tests supplémentaires.
