# Tenues CQC retrouvées dans les archives

Le [bilan](summary.json) reprend les 2 159 demandes de tenues encore ouvertes le 10 décembre dans [le suivi des châssis](../../../2026-12-10/cyborg20/tracking/reconciliation.json). Les quatre [admissions](admissions.json) concernent quatre demandes distinctes du même combattant, de la même époque et de la même famille. Il reste [2 155 demandes](queue.csv), dont 2 150 avec une pose droite enregistrée.

## Résultats dans le jeu

[Le relevé du vestiaire](inventory-runtime.json) compare les entrées directement chargées et celles à la demande dans Versus. Chaque couple identifiant du combattant et identifiant de tenue compte une fois, hors tenue d’origine. Les entrées cyborg de Meryl MGS1 et de Solid figurent dans les deux registres. Le rapprochement préserve toutes les options antérieures et l’ordre des combattants.

| Sélection | Combattants | Avant | Après |
| --- | ---: | ---: | ---: |
| Standard | 380 | 562 | 566 |
| Avec Parallaxe | 381 | 569 | 573 |

- **P48 · The End et Volgin, Dépouille.** Les PNG et les métadonnées proviennent du [lot P48 du 9 novembre](https://github.com/darknigthmare/shadow-codec-ops/commit/37ac8168a63b807f43d68e62ef6a2800157d0fa1). Chaque pose droite correspond à la même empreinte SHA-256, au même rectangle et au même pivot dans P50. Les deux vues ont chacune une source native distincte. [Deux combats](zombies-runtime.json) en Versus vérifient les choix dans le vestiaire, les profils d’origine et les deux positions de joueur sur ordinateur et mobile. [Le contrôle en entraînement](actions-runtime.json) exerce les commandes du moteur avec rendu des images. L’autorisation historique se limite au Versus.
- **P21 · Mk. II et Dwarf Gekko MGS4, Rétro.** Les deux poses P50 sont des rendus de machines assemblées. Le contrôle relie chaque entrée à son identifiant MGS4, sa famille, ses pièces, ses deux vues et ses empreintes de contrat V1 et V2. Les PNG utilisés par les deux versions sont identiques. Le refus de l’[ancien contrat](machines-initial.json) est conservé. Le [nouveau contrôle](machines-final.json) mesure zéro écart entre les données du graphe et le contrat dans les deux vues, en Core et en Versus. Les [tests P21](../p21/) complètent cette mesure.

## Reste à traiter

La [file de contrôle](queue.csv) associe chaque demande à sa source P50, son rectangle et son pivot quand ils existent. Les empreintes des poses répertoriées proviennent du catalogue. Les vérifications locales des octets se limitent aux quatre admissions. Les réserves, les doublons potentiels avec des costumes officiels et les identifiants partageant une région de dessin sont détaillés dans [reservations.json](reservations.json).

| Action | Demandes | Vérification suivante |
| --- | ---: | --- |
| CHECK_RIGHT | 2 106 | Examiner la pose droite et ses ancrages. |
| CHECK_OPPOSITE | 24 | Retrouver la vue gauche et valider les deux côtés. |
| CHECK_IDENTITY | 14 | Sept régions partagées entre deux identifiants de Ghost Babel nécessitent une vérification d’identité. |
| CHECK_OFFICIAL | 3 | Comparer les variantes de gala et les tenues officielles de la même époque. |
| CHECK_ORIGINAL | 1 | Vérifier si le Fenrir d’origine couvre la demande de version cyborg. |
| HOLD_ART | 2 | Conserver en réserve les deux tenues de Fatman présentant des découpes ou poses incomplètes. |
| HOLD_GUARD | 5 | Préserver les cinq réserves historiques encore ouvertes. |

Les onze réserves historiques P50 et les six paires dessinées P48 hors sélection initiale sont conservées avec leur contexte, même si d’autres dessins couvrent aujourd’hui certaines demandes. Les 97 présomptions de style d’origine restent provisoires. Ces contrôles ne certifient ni la résolution UHD, ni une fidélité absolue, ni la publication.

## Reproduire les contrôles

Depuis la racine du dépôt, utiliser Node.js 22 ou supérieur, Playwright et Python 3 sans bibliothèque tierce. Définir `CQC_BROWSER_PATH` si le navigateur est installé séparément. Chaque sonde lance son propre serveur local et bloque les requêtes externes. Le fichier `machines-initial.json` conserve le relevé réalisé avant correction.

```sh
node --test scripts/test-cqc-p48-zombies-20261212.mjs
cd docs/cqc-reprise/2026-12-12/scale/archive
node probe-machines.mjs > machines-final.json
node probe-zombies.mjs > zombies-runtime.json
node probe-actions.mjs > actions-runtime.json
node probe-inventory.mjs > inventory-runtime.json
python3 reconcile.py
```

Le test Node compare le module installé à la compilation de la source originale. La commande facultative `node restore-p48.mjs` régénère uniquement le nouveau module. Elle filtre les tableaux historiques sur les deux identifiants autorisés, emploie les métadonnées décompressées sans changer leur contenu et raccorde la présentation des effets au mécanisme P46 existant. Les conditions de validation des actions restent celles du module d’origine.

Les fichiers `source-P48_*` reprennent les justificatifs du [dossier historique](https://github.com/darknigthmare/shadow-codec-ops/tree/c7e053d23055b65456700aba4abd68070d2c6077/docs/cqc-reprise/pass48/zombie-chassis). Les quatre PNG et les deux archives gzip sont vérifiés avec les empreintes des [fichiers validés](source-P48_RUNTIME5_GIT_VALIDATION_PUBLIC_V1.json).
