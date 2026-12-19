# Suivi CQC du 12 décembre 2026

Le [classeur cumulatif](CQC_SUIVI_AMBIANCES_20261212.xlsx) s’ouvre sur le bilan du lot. Il reprend les 25 feuilles du [suivi des châssis](../../2026-12-10/cyborg20/tracking/CQC_SUIVI_CYBORG20_20261210.xlsx) avec leurs XML à l’identique. Les feuilles « Illustrations VEILBREAK » et « Décors et effets » détaillent les ajouts.

Le [CSV](ajouts-20261212.csv) reprend ces deux feuilles en 72 lignes de données, avec un séparateur point-virgule et un encodage UTF-8. Chaque ligne décrit un élément du suivi. Le stage et ses plans ont des lignes distinctes. Les quatre groupes d’effets de combat décrivent des fonctions de rendu. Les deux variantes diurnes portent le statut « Hors jeu ».

- VEILBREAK reçoit dix portraits et trois effets lumineux de vol. Les dessins des trois objets physiques restent à produire. Les refus historiques sont conservés.
- Les vingt ambiances animent des fonds existants. La séparation de ces décors en plans natifs reste ouverte. Les 26 motifs sonores sont synthétisés pendant le jeu.
- Le Train de fret adapte le décor PSP au combat latéral. Ses six plans jouables comprennent trois plans défilants. La fidélité absolue 1:1 et la définition native UHD ne sont pas certifiées.
- Le lot conserve les 2 159 demandes de dessins de costumes du bilan précédent. Aucun costume n’est ajouté.

## Reproduction

Depuis la racine du dépôt, exécuter `python3 docs/cqc-reprise/2026-12-12/tracking/build_tracking.py` avec Node.js, openpyxl et Pillow. Le script vérifie les sources du lot, reconstruit le classeur et le CSV, puis relit toutes les nouvelles cellules et les fichiers XML antérieurs. Les empreintes et le périmètre des contrôles figurent dans [readback.json](readback.json). La relecture couvre le suivi documentaire. La validation du jeu et de sa publication fait l’objet de contrôles séparés.
