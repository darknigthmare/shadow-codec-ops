# CQC · Tenues zombies

Le [classeur](CQC-Zombies-20261212.xlsx) distingue les incarnations par leur identifiant complet. **Vestiaire** recense les 381 fiches de Versus. La colonne **Core** indique séparément quelles fiches existent dans son effectif. Les huit créatures déjà infectées gardent leur apparence initiale. « Conservée » désigne une option présente dans le [relevé Field](../../field/archive/catalogue.json) et retrouvée dans le menu ou le vestiaire.

**Planches** permet de retrouver chacune des 333 poses par son nom, son incarnation et sa découpe. Ces 333 fiches correspondent à 332 dessins distincts. Les deux fiches d’Eguabon dans Ghost Babel partagent le même dessin. Le lien local ouvre la planche dans une copie complète du dépôt. Le lien GitHub pointe sur la branche de cette livraison. Les liens **Source P50** renvoient à la planche historique complète. Les noms de la [file historique](../../kinetics/archive/queue.csv) servent de libellés, y compris les quatre noms qui diffèrent de P50. Les noms antérieurs sont conservés dans **Planches**.

**Core** détaille onze transferts de tenues qui existaient déjà dans Versus. Ils ne s’ajoutent pas au décompte des 333. Les cinq fiches à deux vues utilisent des poses fixes droite et gauche. Les six autres fiches de Core et les 333 ajouts utilisent un reflet pour l’orientation opposée. Les [essais en navigateur](../browser/report.json) portent sur les vues de sélection et les combats témoins. Ils ne valident pas une animation dessinée image par image pour chaque costume.

**Suite** reprend les 1 821 demandes de pose des autres familles à partir des 2 154 demandes historiques. Le [CSV](queue.csv) en conserve les 17 colonnes et l’ordre, octet pour octet. Le retrait des 333 demandes zombies ne vaut que pour la pose statique. La file initiale et le classeur Élévation sont conservés.

## Vérification

Depuis la racine du dépôt, avec Python 3, openpyxl et XlsxWriter, lancer la commande suivante.

```sh
python3 docs/cqc-reprise/2026-12-12/undead/tracking/build.py
```

Le contrôle recoupe les identifiants, les empreintes des planches, les coordonnées, le relevé Chromium et les liens du classeur. Il vérifie également chaque ligne du CSV. Ajouter `--write` pour reconstruire les deux fichiers de cette édition.
