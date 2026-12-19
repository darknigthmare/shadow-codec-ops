# Vestiaire CQC · 12 décembre 2026

## Navigation

Le vestiaire rouvre maintenant la liste sur la tenue équipée. Auparavant le clavier partait systématiquement du premier bouton, même si le personnage portait la vingt-quatrième tenue de la liste. Une rotation de l’écran garde la tenue active à portée. Le défilement se limite à la liste et les deux actions disposent d’au moins 44 px de hauteur.

[Comparaison Chromium](wardrobe.json) dans Core et Versus, avec la feuille de style de `42508a6a` et sans le nouveau gestionnaire de focus pour la référence. Les six tailles sont 1 366 × 720, 320 × 520, 390 × 844, 568 × 272, 844 × 342 et 844 × 390. Les mesures portent sur une liste de 25 options pour `core__snake_pw`.

| Contrôle | Avant | Après |
| --- | ---: | ---: |
| Tenue active visible | 0/12 | 12/12 |
| Deux actions visibles | 4/12 | 12/12 |
| Aperçu visible et dessiné | 12/12 | 12/12 |
| Flèche bas vers la tenue suivante après rotation | 0/2 | 2/2 |

Échap conserve la tenue précédente du premier joueur et l’Original du second dans les deux clients.

## Sources historiques

Les [références d’origine](../../field/archive/sources.json) représentent des tenues déjà admises. La [file des 2 154 demandes de création](../../kinetics/archive/queue.csv) reste inchangée. Aucun transfert entre incarnations, aucune image ajoutée au jeu et aucune modification du contrôle d’admission.

- [Inventaire](paths.json) des 166 empreintes JSON enregistrées par les scripts P40 à P46 à 26 révisions. Neuf arbres Git accessibles localement identifient les noms d’objets de 75 fichiers sans fournir les octets. Parmi les 22 classeurs examinés à la révision `42508a6a`, 19 citent l’identifiant de Campbell MG2 et 6 citent une ou plusieurs empreintes JSON de l’inventaire.
- [Échantillon initial](headers.json) de 26 réponses HTTP HEAD, une par commit. [Contrôle complet](metadata.json) des 166 corps de réponse, soit 441 705 701 octets lus en mémoire depuis les URL publiques GitHub. Les 166 SHA-256 et tailles correspondent aux références des clients. Les identifiants, familles, vues opposées, chemins et rectangles ont été contrôlés pour 15 074 références d’images sur 720 références de pages. Plusieurs options peuvent employer une même page.
- Ces références décrivent 151 couples opérateur et tenue pour 76 identités. Versus en propose 151 et Core en propose 63. Certaines versions ont des métadonnées propres à un moteur. Les comptes des modes se recouvrent.
- [Essai Campbell MG2](campbell.json) pour le costume Rétro du lot P41, avec le [JSON aux octets vérifiés](https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/93a7e70662fb17499648663c4639b44b42642b2c/rootassets/assets/combat-costumes-pass41/roster50__campbell_mg2/retro-msx/metadata-v2.json), son empreinte Git `c90e0234a7990a009d11b6a1e5faf3ff7c1fef33` et quatre PNG récupérés dans les objets Git locaux.

## Validation des aperçus

[Résultats Chromium](previews.json) et [file par empreinte](next.csv). Les 40 empreintes pour lesquelles tous les PNG ont été retrouvés dans Git ont été soumises aux véritables chargeurs. Elles couvrent 34 couples opérateur et tenue, sur 20 identités. Dans les deux moteurs, 34 accès Versus et 22 accès Core ont validé les deux emplacements et dessiné les deux orientations. Les journaux détaillent les pixels visibles et les rectangles natifs de chaque aperçu. Le contrôle utilise 130 PNG distincts déjà présents dans les objets Git.

Le navigateur reçoit les octets vérifiés par interception des URL épinglées. Le cache du jeu peut mutualiser les demandes de pages déjà lues. Cet essai n’atteste ni la disponibilité réseau des PNG en production ni un fonctionnement hors ligne pour les joueurs.

- `PREVIEW_CONFIRMED` identifie les 40 empreintes contrôlées dans tous les clients correspondants.
- `NEEDS_EXTERNAL_PNG` identifie 126 empreintes dont les métadonnées sont validées et dont au moins une page manque dans la copie Git locale. Parmi elles, 55 n’ont qu’une référence de page restante.
- Sur 554 PNG distants distincts du relevé initial, 512 dépendent de ces métadonnées et 42 de métadonnées locales. Les [280 correspondances binaires locales](../../field/archive/matches.csv) appartiennent au premier groupe. Le contrôle des octets reste à faire pour 232 + 42 PNG, soit 274 PNG distincts. Aucune conclusion de suppression ou d’indisponibilité réseau.

## Reproduire

Depuis ce dossier, le contrôle des reçus et la reconstruction du CSV fonctionnent sans accès réseau.

```sh
python3 locate.py --queue
node --test test.mjs
```

Avec Playwright, Chromium, Python 3, Node, Git et curl. Les commandes suivantes régénèrent les preuves. Les commandes comportant `--headers`, `--read` ou `--campbell` consultent le dépôt public aux révisions indiquées. Les JSON sont lus en mémoire. Les PNG utilisés pour les essais doivent exister dans le cache Git local. Le chargement automatique d’objets Git manquants est désactivé.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
python3 locate.py --headers
node metadata.mjs --read
node previews.mjs --read
python3 locate.py --queue
node test.mjs --browser --campbell
node --test test.mjs
```

Le contrôle des 166 JSON utilise trois lectures simultanées au maximum et conserve les résultats partiels en cas de réponse HTTP 403 ou 429. Les contrôles de rendu lisent un seul JSON distant à la fois.
