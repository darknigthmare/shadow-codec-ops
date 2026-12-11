# Suivi cumulatif des châssis

Le lot commencé le 10 décembre conserve le classeur Beauty & Beast gelé et ses vingt feuilles XML exactes. Le nouveau classeur `CQC_SUIVI_CYBORG20_20261210.xlsx` ajoute cinq feuilles et s'ouvre sur « Châssis bilan actuel ». Le champ `cyborg20.frozenAtUTC` du JSON et les inventaires observés indiquent l'heure réelle du nouveau gel.

Vingt familles cyborg sont maintenant couvertes par quarante dessins statiques natifs approuvés : 542 → 562 options standard, 549 → 569 avec Parallaxe, toujours 380/381 profils. Les vingt nouvelles options sont des costumes inventés personnalisés, pas des tenues officielles ou des personnages supplémentaires. Les manquants passent de 2 179 à 2 159.

Les 3 048 cellules de familles restent présentes ; seules les vingt cellules approuvées sont mises à jour, avec leur état précédent conservé. Les 3 369 entrées d'archive, les 17 admissions PW, les huit styles BB et les 97 preuves Original provisoires restent inchangés. Le CSV cumulatif conserve les 6 436 lignes précédentes (6 428 PW et huit BB) puis ajoute les vingt décisions, soit 6 456 lignes de données.

La correction de Jonathan porte seulement sur deux pivots X du même frame Original droit idle/jump. Elle ne modifie aucun PNG ni ne recertifie l'art Original. L'avis indépendant, le supplément cyborg, les bindings, les inventaires frais et les vérifications finales sont liés par leurs SHA dans `reconciliation.json`. Les vingt cellules historiques précédentes sont également conservées dans `cyborg20.baselineCellsPreserved`.

Reproduction : lancer `build_tracking.py` après les preuves finales ; `audit_tracking.py --final` effectue ensuite une lecture indépendante ZIP/XML et openpyxl des vrais fichiers. Le rapport `final-audit.json` contient le verdict et les empreintes. Les fichiers de sources antérieures ne sont jamais réécrits.

Classeur SHA256 : `eebe1de7221fc2dff71d4a51eaf2e5390dd891660d2b99486558b17449381af6`.
JSON SHA256 : `1ae34d74c34cbcf608bd0dfdb326f5cbcf03649d79224652cbd01b207588a6f9`.

Les résolutions natives et les limites de référence sont consignées par vue. Aucune animation nouvelle, définition native 4K ou fidélité graphique absolue 1:1 n'est certifiée. Le reste du backlog demeure ouvert.
