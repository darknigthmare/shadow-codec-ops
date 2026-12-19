# Suivi des victoires et du mouvement

Le script ajoute neuf feuilles au [classeur de terrain](../../field/tracking/CQC-Veilbreak-terrain-20261212.xlsx). Le classeur cumule 64 feuilles. La relecture compare les 55 feuilles antérieures et leurs relations à l’octet près, puis rouvre les nouvelles cellules et les liens internes. Les archives restent séparées des ajouts originaux de VEILBREAK.

Depuis la racine du dépôt, avec Python 3, openpyxl et Pillow, lancer les contrôles avec les reçus locaux.

```sh
python3 docs/cqc-reprise/2026-12-12/encore/tracking/build.py
```

L’option `--draft` permet d’exercer la structure en mémoire pendant la préparation des illustrations ou des relevés. Seule l’option `--write` écrit le classeur et le reçu `readback.json` après relecture complète.

```sh
python3 docs/cqc-reprise/2026-12-12/encore/tracking/build.py --write
```

## Périmètre des nouvelles feuilles

- **Bilan des victoires** rassemble les volumes, les travaux ouverts du catalogue et les liens de lecture.
- **Tableaux de victoire** rapproche chaque geste de son illustration, du reçu d’admission et du catalogue. La mention « Fichier et aperçu » demande en plus un relevé de chargement dans Chromium.
- **Mesures sonores** distingue les réponses humaine et mécanique. Chaque ligne donne trois niveaux efficaces puis le niveau global et la crête du rendu stéréo à volume maximal. Les temps de l’[extrait MP3](../audio/signatures.mp3) servent de repères d’écoute. Les mesures portent sur le signal avant encodage.
- **Poses du geste léger** suit les trois temps sur la tenue de service. Le centre des appuis et leur écart viennent des silhouettes. Le contrôle en arène est précisé pour les personnes effectivement testées.
- **Suivi des mécanismes** distingue les pièces découpées au rendu, les appuis et les dimensions mesurées dans le jeu. Les résultats décrivent les poses échantillonnées.
- **Historique du dojo** sépare les vérifications des commandes et les tailles d’écran simulées.
- **Vestiaire CQC** compare les fenêtres des deux clients avant et après correction sur une liste de 25 options.
- **Références des archives** distingue contrôle d’en-tête, lecture complète du JSON et aperçus dessinés par le jeu avec des images de la copie Git locale. Plusieurs références peuvent viser la même incarnation. La colonne « PNG hors Git » compte les fichiers absents de la copie locale à la date du relevé. Les 2 154 demandes historiques restent ouvertes.
- **PNG des archives** présente une ligne par empreinte unique. Les colonnes « Objet Git », « URL » et « Combat » distinguent les trois contrôles. Un fichier partagé entre plusieurs clients ou tenues apparaît une seule fois.

Les colonnes techniques sont repliées à droite des tableaux. Les nombres de contrôles, de fichiers, d’options et de gestes désignent des unités différentes.

## Annexe des PNG historiques

La relecture s’appuie sur les reçus locaux et ne relance aucun téléchargement. Les 554 fichiers PNG distincts se répartissent en deux groupes.

| Contrôle | PNG distincts | Preuve |
| --- | ---: | --- |
| Octets retrouvés dans les objets Git locaux | 280 | [Correspondances historiques](../../field/archive/matches.csv) |
| Octets vérifiés sur les URL GitHub épinglées | 274 | [Relevé de contrôle à distance](../archive/png/checks.json) |

Les 274 réponses à distance représentent 509 508 687 octets. Les empreintes SHA-256, tailles, types MIME, autorisations CORS et décodages ont été contrôlés lors du relevé. Les dimensions ont aussi été comparées aux index des clients. Parmi ces fichiers, 232 dépendent de métadonnées distantes et 42 de métadonnées locales. Les 51 fichiers traités en priorité correspondent aux références auxquelles il manquait une seule page dans Git.

L’ensemble des 274 URL concerne 132 couples de personnage et de tenue sur 71 identités. Ces couples totalisent 132 associations avec Versus et 41 avec Core. Les deux clients partagent certaines tenues. Le relevé à distance ne rend pas les 274 fichiers disponibles hors ligne. Pour les 280 objets Git, « Non testée » signifie que cette passe n’a pas relu l’URL distante.

Le [contrôle de combat](../archive/png/fight.json) vérifie deux choix existants dans les deux moteurs, `core__venom / cyborg` et `core__snake / mgs3-camo-swamp`. Trois fichiers PNG ont servi à ces essais. Le client a reçu les octets déjà vérifiés en mémoire. Les autres URL ont été contrôlées indépendamment de ce parcours de jeu. Aucun fichier image supplémentaire n’a été intégré au dépôt par cet audit.
