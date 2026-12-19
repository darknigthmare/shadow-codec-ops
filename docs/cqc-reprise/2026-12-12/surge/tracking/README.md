# VEILBREAK · Suivi des défenses du 12 décembre 2026

Le [classeur cumulatif](CQC-Veilbreak-defense-20261212.xlsx) s’ouvre sur **Bilan de défense**. Les huit tables de cette passe suivent les 79 feuilles du [suivi de marche](../../breakwater/tracking/CQC-Veilbreak-marche-20261212.xlsx). La relecture compare octet par octet les documents XML et les relations des feuilles historiques, puis vérifie les valeurs, les liens et les filtres des nouvelles tables. Les [résultats de relecture](readback.json) précisent les empreintes des sources.

## Retrouver les preuves

| Feuille | Lecture |
| --- | --- |
| Défense par tenue | Une ligne par tenue. Les contrôles dans le moteur, en arène et dans le salon sont distincts. Les quatre dessins de la même tenue partagent une planche PNG. Les colonnes groupées donnent les chemins, les identifiants et les empreintes. |
| Poses de défense | Les quatre états sont la garde haute, l’accroupissement, la garde basse et le recul. Le pivot est le milieu de l’intervalle entre les extrémités des pieds, en pixels de la découpe. La hauteur est exprimée par rapport au personnage debout. La colonne Effet indique le recouvrement de la silhouette par les effets de garde des familles Dérive et Revenant. |
| Ombres de défense | Centres, rayons et profondeurs en millièmes de la hauteur debout. Les opacités sont en pourcentage. Les [contrôles](../ground/contacts.json) couvrent les deux orientations à deux hauteurs de personnage. |
| Salon de défense | Le [salon d’essayage](../menu/proof.json) est testé avec des commandes tactiles simulées dans huit formats d’écran et trois modes. Les contrôles portent sur le cadrage et les commandes visibles. |
| Plaques en arène | Les deux plaques de chacune des trois géantes sont suivies sur deux manches en mode normal puis avec les mouvements réduits. Le vol indiqué est celui de la simulation, même lorsque le jeu présente la plaque directement au sol. |
| Déviations en vol | Les contacts observés en [mode normal](../arena/arena.json) et en [mode réduit](../arena/collisions.json) sont comptés séparément. Les données décrivent le combattant au contact et la trajectoire de la plaque. La sonde compare l’état des combattants avant et après la mise à jour des débris. |
| Contacts sonores | Les [mesures](../audio/audit.json) portent sur les douze sons synthétisés, indépendamment des collisions réellement observées. Les repères dans [l’extrait](../audio/contacts.mp3) sont en secondes. Les six duels couvrent trois plaques distinctes et leurs six sons de déviation. Un zéro dans la colonne En arène indique un son contrôlé uniquement par la sonde audio. Les autres bruitages conservent leurs contrôles de [plaques](../audio/plates/audit.json) et de [pas](../audio/steps/audit.json). |
| Vues et sons | Le bouton **Fichier** ouvre la pièce de contrôle dans une copie locale du dépôt. Le lien **GitHub** cible la révision indiquée, sous réserve de sa publication et des droits de lecture. Les planches de défense et les [effets de garde](../effects/guard.webp) restent en résolution d’origine. |

Les anciens liens locaux de **Planches et extraits** ont été conservés à l’identique. Ils dépendent du dossier du précédent classeur. Depuis le nouveau classeur, utiliser la catégorie **Archives** de **Vues et sons** pour ouvrir les mêmes fichiers avec les chemins actualisés. Aucune connexion à GitHub n’est effectuée pendant la vérification.

Les contrôles automatiques attestent des résultats mesurés dans les conditions des sondes. L’appréciation de l’animation et l’équilibrage entre joueurs restent distincts. Aucune des 2 154 demandes historiques de costume n’est clôturée par l’ajout de poses.

## Reproduire le classeur

Le script utilise Python 3.10 ou plus récent avec openpyxl et Pillow. Il reprend les styles des anciens suivis et lit les fichiers du dépôt. Exécuter depuis sa racine.

```sh
python3 docs/cqc-reprise/2026-12-12/surge/tracking/build.py
python3 docs/cqc-reprise/2026-12-12/surge/tracking/build.py --revision codex/cqc-atmosphere-20261212 --write
```

La commande sans option effectue tous les contrôles en mémoire. L’option `--write` enregistre le classeur et le reçu après relecture. L’option séparée `--draft` autorise une répétition en mémoire pendant l’admission des planches. Elle ne produit aucun fichier. Les [admissions](../defense/report.json), les [essais en arène](../defense/qa.json), le [catalogue](../../../../../public/cqc/data/veilbreak-content.json) et les tableaux chargés par le moteur doivent concorder pour l’édition finale.
