# Rétablissement des choix du vestiaire

Après une réouverture, les tenues à la demande d’EVA MGS3 et Johnny MGS4 retombaient toutes deux sur l’Original. Le journal conservait pourtant la sélection et son empreinte. Les [mesures avant correction](before.json) reprennent la bibliothèque du commit `750e310e` dans les deux clients. Les [mesures après correction](after.json) montrent les mêmes tenues Rétro équipées avant et après rechargement, les mêmes empreintes des vues gauche et droite et les bons champs J1 et J2.

La reprise concerne uniquement les opérateurs présents à l’écran de sélection. Le journal doit désigner le bon emplacement, le même identifiant et la même version de métadonnées. Le chargeur habituel revalide les fichiers et les illustrations avant l’équipement. Un autre choix du joueur, une nouvelle sélection, une lecture externe ou un combat en cours priment sur la reprise automatique. Dans les deux clients, invalider l’empreinte de J1 ou changer son choix pendant le chargement laisse J2 équipé. La correction conserve les règles d’admission et la liste des options.

## Inventaire de référence au commit 750e310e

[Contrôle du catalogue](catalogue.json) et [synthèse](summary.json). Les nombres comptent des couples opérateur et tenue hors Original. Les deux modes peuvent offrir le même couple. Le contrôle a énuméré le menu et le vestiaire, puis vérifié la transmission des identifiants au lancement. Les tests de réouverture avec décodage portent sur deux tenues pour chaque mode.

| Mode | Choix | Uniquement à la demande | Entièrement locaux parmi ces derniers | Dépendants de PNG distants |
| --- | ---: | ---: | ---: | ---: |
| Versus avec Parallaxe | 573 | 318 | 152 | 166 |
| Core | 381 | 155 | 92 | 63 |

Le relevé local vérifie 849 PNG et 169 fichiers de métadonnées uniques, soit 1 567 904 349 octets. Les deux options de machines P21 conservent leurs [preuves distinctes](../../scale/p21/). Le catalogue historique utilise des révisions propres aux moteurs. Les options de Versus absentes de Core gardent leur portée d’origine.

## Ce qui peut être récupéré

- Les [dépendances distantes](sources.json) couvrent 554 PNG et 166 fichiers JSON distincts. Aucune requête distante n’a été effectuée. Les [correspondances exactes](matches.csv) retrouvent 280 PNG par taille et SHA-256 parmi les objets Git locaux et les fichiers suivis, dont 89 suivis dans la révision examinée. Les deux fichiers déjà publics sont répertoriés sous une autre identité. Aucun transfert entre identifiants.
- Pour 34 tenues Versus et 22 Core, [tous les PNG distants du lot](batches.csv) sont disponibles localement. Les métadonnées distantes épinglées ne figurent ni dans les objets Git disponibles ni dans les archives examinées. Aucune substitution ou qualification hors ligne de ces lots. Leur accès distant en production n’a pas été testé.
- La [file de 2 154 demandes](../../kinetics/archive/queue.csv) ne recoupe aucune clé jouable de même identifiant et famille. Les 2 150 poses droites recensées occupent [375 pages](poses.csv). Les 171 pages dont les octets ont été retrouvés dans le cache Git et vérifiés couvrent 949 demandes. Ces pages d’archive n’attestent aucune vue gauche. Les réserves demeurent inchangées.

Dans `catalogue.json`, chaque ligne de `keys` contient dans l’ordre le mode, l’identifiant d’opérateur, l’identifiant de tenue, la famille, l’accès par menu, l’accès par vestiaire, la source, le nombre de PNG locaux et distants et l’empreinte des métadonnées. Dans `sources.json`, chaque ligne indique le mode, les deux identifiants, le chemin du dépôt préfixé par le commit, le SHA-256 et la taille.

## Reproduire

Depuis la racine du dépôt, contrôler les preuves ou obtenir un dossier individuel sans accès réseau.

```sh
node --test scripts/test-cqc-archive-field-20261212.mjs scripts/test-native-wardrobe-direct-options-20261210.mjs
python3 docs/cqc-reprise/2026-12-12/field/archive/verify.py --uid core__meryl_mgs1
```

Pour régénérer les mesures avec Chromium, Playwright et Python 3, exécuter les commandes suivantes. Le premier contrôle nécessite le commit historique local. Le contenu du cache Git et la liste des fichiers suivis dépendent de la copie de travail. La recherche des preuves empêche le chargement automatique des objets Git absents.

```sh
cd docs/cqc-reprise/2026-12-12/field/archive
export CQC_BROWSER_PATH=/usr/bin/chromium
node probe.mjs --before
node probe.mjs
node catalogue.mjs
python3 verify.py
```
