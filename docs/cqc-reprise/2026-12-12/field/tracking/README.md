# CQC · suivi de terrain VEILBREAK

Le classeur cumulatif s’ouvre sur **Bilan de terrain**. Il conserve les 46 feuilles de la livraison précédente avec leurs XML et leurs relations d’origine. Les neuf nouvelles feuilles complètent ce suivi.

| Feuille | Lecture |
|---|---|
| Bilan de terrain | Synthèse des ajouts, liens internes, périmètre et travaux ouverts |
| Garde-robe des agents | Les huit choix de chaque agent, avec dimensions natives, position du pivot et empreinte du fichier de jeu |
| Portraits de combat | Les dix portraits d’agents précédents et les quarante portraits d’adversaires et de boss |
| Décors vivants | Les vingt mouvements de secteur et les mesures de rendu sur ordinateur et tactile simulé |
| Dojo et guide | Enregistrement, lecture, riposte, repère de pratique et contrôles du menu |
| Techniques de base | Les 500 entrées du catalogue avant les modifications par phase |
| Équilibre au 750e310 | Les résultats de chaque agent dans l’échantillon CPU de référence |
| Duels au 750e310 | Les 400 paires, à raison de trois duels par paire |
| Archives de terrain | Les 2 154 demandes historiques de CQC, séparées des collections originales de VEILBREAK |

Déplier les colonnes groupées à droite pour lire les identifiants, les chemins et les empreintes des fichiers. Les chemins d’illustration partent de `public/cqc/`. La taille indiquée est celle du fichier utilisé en jeu. Le cadre de chaque tenue utilise un seuil alpha strictement supérieur à 24. Le pivot est une fraction de la largeur de ce cadre.

## Équilibrage

La [matrice de référence](matrix.json) provient de la version `750e310e93582190db0c1a6689191f3e3da47e08`. Les 1 200 duels correspondent aux mêmes résultats que la passe précédente sur `ada904a`. Le suivi les compte une seule fois. Cette mesure précède les modifications du dojo et du guide. Il reste à évaluer l’équilibre avec des joueurs.

## Reproduction

Utiliser Python 3, openpyxl 3.1.5 et Pillow. Le script lit le [classeur précédent](../../kinetics/tracking/CQC-Veilbreak-suivi-20261212.xlsx) et reprend la présentation de son générateur. Depuis la racine du dépôt, après raccordement des illustrations et actualisation des preuves de navigation, exécuter la commande suivante.

```sh
python3 docs/cqc-reprise/2026-12-12/field/tracking/build.py
```

La commande vérifie les fichiers réels et leur unicité. Elle contrôle les cadres visibles, les pivots, les empreintes des images pour lesquelles un reçu nominatif est disponible, les 100 plans de scène, les données du dojo et les résultats de la matrice. Elle relit les cellules et les liens internes, compare les XML historiques octet par octet et rapproche les 2 154 entrées de la file CQC avant d’écrire `CQC-Veilbreak-terrain-20261212.xlsx` et `readback.json` dans ce dossier.

L’option `--fixture chemin/vers/catalogue-de-test.json` exerce cette structure en mémoire. Les 90 visuels supplémentaires sont alors exclus du bilan et aucune livraison ne peut être produite à partir de ces données.
