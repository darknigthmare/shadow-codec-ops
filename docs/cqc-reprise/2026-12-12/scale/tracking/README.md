# CQC · Échelle, tenues et reprises

Le [classeur cumulatif](CQC_SUIVI_ECHELLE_20261212.xlsx) s’ouvre sur le bilan d’échelle. Les 28 premières feuilles conservent le XML exact du [classeur précédent](../../tracking/CQC_SUIVI_AMBIANCES_20261212.xlsx). Les sept feuilles de détail ajoutées sont aussi fournies en CSV UTF-8 avec séparateur point-virgule.

## VEILBREAK

- [Tailles](tailles.csv) — Le moteur mesure les 20 ennemis et 20 boss à la hauteur de leur fiche. Pour les dix agents sans taille déclarée, 1,78 m est la référence commune. La largeur et la hauteur en unités de jeu sont calculées avant zoom sur les limites d’alpha supérieur à 24 du sprite de base.
- [Tenues](tenues.csv) — Le pivot horizontal mesuré est le milieu des centres des deux semelles rapporté à la largeur visible de la pose orientée vers la droite. Les tenues de service, les dessins propres à chaque variante et les éventuels emplacements sans image sont distingués. Une pose fixe ne prouve aucune animation dédiée.
- [Plans](plans.csv) — Le sélecteur du jeu confirme l’ordre des plans. Le décompte des décors complets retient les séquences utilisables de cinq plans. L’amplitude est le déplacement prévu en unités du canevas.
- [Blasons](blasons.csv) — Seuls les ornements reliés à une fiche du catalogue sont recensés. Les effets de vol du lot précédent restent distincts.

## Catalogue principal

Les [reprises P48 et P21](reprises.csv) sont vérifiées par identifiant et famille dans le [bilan des châssis](../../../2026-12-10/cyborg20/tracking/reconciliation.json) et les [preuves de récupération](../archive/admissions.json). Les deux variantes Zombie de The End et Volgin sont vérifiées en Versus. Les deux costumes Rétro du Mk. II et du Gekko nain sont rendus dans Core et Versus, avec combat confirmé dans Versus. La vérification P21 compare la filiation des pièces et des atlas. Le dessin historique de la machine entière est un rendu du graphe.

Le [bilan par famille](familles.csv) part de 2 159 demandes ouvertes. Les quatre paires rétablies et vérifiées en jeu laissent [2 155 demandes](demandes.csv), dont 2 150 avec une source droite enregistrée. Les cinq réserves historiques et la vérification de la couverture de Fenrir demeurent ouvertes. Les tenues de VEILBREAK restent hors de ce calcul.

## Relecture

Depuis la racine du dépôt, exécuter `python3 docs/cqc-reprise/2026-12-12/scale/tracking/build_tracking.py` avec Python 3.11 ou ultérieur, openpyxl, Pillow et Node.js. Le script lit les sources locales et les reçus de contrôle. Il régénère le classeur et les CSV, puis vérifie leurs cellules et les XML historiques. [readback.json](readback.json) consigne les empreintes, les mesures et les écarts éventuels avec le catalogue du jeu. Ces contrôles ne certifient ni la publication ni une fidélité absolue 1:1 ou UHD.
