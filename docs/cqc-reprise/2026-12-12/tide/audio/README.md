# Bruitages de détachement

Les deux plaques de chacune des trois géantes ont leur propre timbre. Un claquement précède le contact au sol. Le contact associe un choc grave, la résonance de la plaque et un rebond plus discret. Le jeu synthétise chaque son à la première utilisation et garde le résultat en mémoire pour les combats suivants.

Dans l’[extrait de 4,2 secondes](panels.mp3), les sons sont espacés de 350 ms pour faciliter la comparaison. Chaque paire présente le décrochage puis le contact avec le sol. En combat, les événements visuels commandent les déclenchements.

| Machine | Première plaque | Seconde plaque |
| --- | ---: | ---: |
| STILT-04 | 0 s | 0,7 s |
| DRYDOCK GOLIATH | 1,4 s | 2,1 s |
| CUSTODIAN K8 | 2,8 s | 3,5 s |

Le [relevé Chromium](audit.json) donne la durée de chaque tampon, sa signature SHA-256, le niveau efficace sur la fenêtre de 350 ms et la crête au volume maximal après mixage. Ces mesures précèdent l’encodage du MP3. Le jeu utilise le canal des effets sonores avec les réglages de volume du profil. Le test du module couvre le premier geste, les deux plaques simultanées, le silence, la fin naturelle et la sortie. Les tests de mouvement restent distincts.

Depuis la racine du dépôt, exécuter le test avec Playwright et Chromium.

```sh
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/tide/audio/test.mjs
```

Ajouter `--write` pour recréer le reçu et l’extrait avec FFmpeg.
