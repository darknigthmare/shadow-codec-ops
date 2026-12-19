# VEILBREAK · Suivi de marche du 12 décembre 2026

Le [classeur cumulatif](CQC-Veilbreak-marche-20261212.xlsx) s’ouvre sur **Bilan de marche**. Ses douze liens internes donnent accès aux neuf nouvelles tables, aux deux bilans précédents et à la file des demandes historiques. Les 69 feuilles d’origine et leurs relations sont réinsérées depuis le [classeur précédent](../../tide/tracking/CQC-Veilbreak-mouvements-20261212.xlsx), puis contrôlées octet par octet. Le [reçu de relecture](readback.json) contient les empreintes des sources et les nombres de lignes.

## Lire les résultats

| Feuille | Portée des données |
| --- | --- |
| Marche par tenue | Les 80 tenues et leur état d’admission. Un cycle de service complet comprend huit dessins sur deux PNG. Chaque autre tenue a quatre dessins sur un PNG. Les essais du moteur et de l’arène sont distingués. |
| Planches de marche | Une ligne par planche prévue. Déplier les colonnes groupées pour voir les centres d’appui, les rectangles de découpe et les SHA-256. La part vide est la fraction de pixels transparents. |
| Pas par secteur | Les vingt secteurs, les surfaces, la durée maximale et les crêtes avant mixage. La position dans [l’extrait](../steps/footsteps.mp3) est exprimée en secondes. |
| Coque et appuis | Deux manches par géante, trois phases par manche. Les vitesses sont des médianes de déplacement dans le monde du jeu. Sans relevé isolé, la cellule de dégâts reste vide. |
| Impacts en arène | État relevé avant le choc et points de vie restants après celui-ci. Le bonus applicable vaut zéro pour les coups bas. L’exposition brute du relevé figure dans les colonnes groupées. |
| Chutes des plaques | Numéros des images de départ, de premier contact et de repos. Les colonnes de dérive séparent l’affichage habituel des mouvements réduits. Le nombre de poses de contrôle est commun à chaque machine et ne se cumule pas sur ses lignes. |
| Effets de contact | Les six familles et leurs durées à 60 images par seconde. Chaque dessin est montré deux images. |
| Lisibilité en combat | Mesures du bloc de coque et d’appuis, des libellés, des valeurs et du guide pour six tailles d’écran. |
| Planches et extraits | Dans une copie complète du dépôt, ouvrir **Fichier** pour accéder au média voisin. Avec le classeur seul, utiliser **GitHub** une fois la révision publiée. |

Les planches des tenues, les captures du salon d’essayage et les illustrations d’effets restent dans leurs dossiers respectifs. Le classeur les relie sans les recopier. La relecture vérifie chaque lien local, chaque empreinte et la destination écrite des liens GitHub. Elle ne contacte pas GitHub. L’ouverture des liens peut dépendre des droits sur le dépôt et des préférences du tableur.

Les preuves automatisées décrivent les versions mesurées et les conditions du test. Elles ne jugent ni la qualité artistique ni l’équilibrage entre joueurs. Les 2 154 demandes historiques restent dans le périmètre antérieur. Aucune clôture de costume n’est déduite des nouvelles animations.

## Régénérer

Exécuter depuis la racine du dépôt avec Python 3.10 ou plus récent, openpyxl et Pillow. Conserver les fichiers des suivis antérieurs, dont les fonctions de mise en forme sont réutilisées.

```sh
python3 docs/cqc-reprise/2026-12-12/breakwater/tracking/build.py
python3 docs/cqc-reprise/2026-12-12/breakwater/tracking/build.py --write
```

La première commande effectue la génération et les contrôles en mémoire. La seconde écrit le classeur et son reçu après validation. L’option `--revision` accepte une branche ou un identifiant Git à la place de `main` pour les liens en ligne. L’option séparée `--draft` sert uniquement à une répétition en mémoire pendant les admissions.

La génération finale confronte le [catalogue](../../../../../public/cqc/data/veilbreak-content.json) aux [admissions](../walk/report.json), aux contrôles [de marche](../walk/qa.json), [des ombres](../ground/contacts.json), [des effets](../effects/probe.json), [du salon](../menu/proof.json), [des géantes](../giants/report.json), [de l’arène](../arena/arena.json), [des formats d’écran](../arena/mobile.json), [des pas](../steps/audit.json) et [des sons des plaques](../steps/audio/audit.json). Si l’un des relevés change pendant la relecture, relancer la commande après la fin de sa mise à jour.
