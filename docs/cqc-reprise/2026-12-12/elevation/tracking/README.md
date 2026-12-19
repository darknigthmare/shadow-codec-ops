# VEILBREAK • Élévation, 12 décembre 2026

[Ouvrir le suivi Excel](CQC-Veilbreak-elevation-20261212.xlsx) · [Consulter les contrôles de relecture](readback.json)

Le classeur s’ouvre sur **Bilan Élévation**. Il conserve les 108 feuilles de [Cadence](../../cadence/tracking/CQC-Veilbreak-cadence-20261212.xlsx) et ajoute six feuilles. Les liens du bilan donnent accès aux cinq nouveaux tableaux et à trois relevés antérieurs.

| Tableau | Utilisation |
| --- | --- |
| Sauts par agent | Comparer les hauteurs moyennes sur les huit tenues de chaque agent. |
| Planches de saut | Rechercher une des 40 images par série, agent et numéro. |
| Sauts par tenue | Lire le numéro de planche, la colonne et les six hauteurs du même personnage. |
| Découpes des sauts | Contrôler les dimensions natives et le pivot de chacune des 480 poses. |
| Galerie Élévation | Ouvrir les 40 nouvelles planches ou retrouver les 200 médias antérieurs sous « Archives ». |

Les colonnes groupées à droite contiennent les identifiants, les chemins et les contrôles techniques. La galerie recalcule les liens locaux depuis ce dossier. Le bouton **Fichier** suppose la structure du dépôt. Les liens **GitHub** dépendent de la présence des fichiers sur la révision indiquée et des droits de lecture. Leur destination est contrôlée dans le classeur sans interrogation du service.

## Lire les mouvements

Chaque colonne du [premier registre](../actors/atlas.json) décrit une tenue dans les phases de montée, de sommet et de réception. La même colonne du [second registre](../actors/impulse.json) donne la descente, la flexion et la foulée de sprint. Les planches portent le même nom dans deux dossiers distincts. La flexion sert à l’impulsion du saut et au départ de la ruée. La fin de la ruée réemploie des dessins existants. Un cycle de course complet reste à dessiner.

La hauteur debout de 230 pixels sert de référence aux projections. Le pivot en pixels natifs part du bord gauche de chaque découpe. La marge mesure la distance minimale aux bords de la planche. Le repli indique de combien le moteur remonte la silhouette en vol. La hauteur du saut dans le monde du jeu dépend de la simulation.

## Reproduire le contrôle

Depuis la racine du dépôt, avec Node.js, Python 3, openpyxl et Pillow, exécuter la commande suivante. Sans `--write`, la relecture se déroule en mémoire.

```sh
python3 docs/cqc-reprise/2026-12-12/elevation/tracking/build.py --revision codex/cqc-atmosphere-20261212 --write
```

Le [script](build.py) vérifie les empreintes des planches, les dimensions PNG et l’égalité des deux registres avec ceux du jeu. Il appelle le chargeur avec des dimensions mesurées et teste aussi les fichiers manquants ou de taille incorrecte. Les sélecteurs de mouvement sont sollicités dans les deux sens avec des états simulés, y compris en mouvement réduit. Deux combinaisons de largeur et de pivot par dessin donnent 960 projections contrôlées dans le moteur. Ces calculs ne mesurent pas la fluidité sur appareil.

Avant écriture, le script rouvre le classeur, compare chaque nouvelle ligne, vérifie les liens et contrôle la conservation à l’octet près des 108 feuilles XML historiques et de leurs relations. Les dix demandes de dessins de saut de VEILBREAK sont illustrées. L’inventaire historique des 2 154 demandes de costumes conserve son état.
