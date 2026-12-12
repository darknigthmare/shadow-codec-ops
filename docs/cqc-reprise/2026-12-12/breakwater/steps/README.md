# VEILBREAK · Sons de pas

[Écouter les vingt secteurs](footsteps.mp3) · [Mesures Chromium](audit.json) · [Contrôle des plaques](audio/audit.json)

L’extrait dure 14 secondes. Chaque tranche de 700 ms fait entendre le pied proche puis le pied éloigné, avec un agent différent dans l’ordre du catalogue. La feuille **Pas par secteur** précise l’agent et le repère temporel. Les exemples sont en mono, sans panoramique. Le jeu synthétise ses sons directement avec Web Audio et ne charge jamais le MP3.

## Déclenchement

Après chaque mise à jour de la marche, `sound.steps(state, stage.id)` lit l’appui calculé à partir du déplacement réel. Le même appui ne peut pas se rejouer pendant une seconde lecture de l’image. La marche arrière suit les mêmes règles. Les deux camps restent indépendants, y compris si deux agents identiques posent le pied ensemble.

Les dix agents ont chacun une charge, une résonance de semelle, un délai entre talon et pointe et un détail de mouvement. Les vingt secteurs utilisent le béton, l’acier, le caillebotis, la céramique, le linoléum, le caoutchouc ou un sol mouillé. Les réflexions courtes et la couleur du matériau varient selon le lieu. Le jeu réutilise les deux sons par agent pour le secteur actif, avec une légère variation de vitesse à chaque appui.

La lecture passe par le réglage des effets sonores et le volume général. Elle laisse trois voix au combat. Une garde de sept images de simulation par agent et de 90 ms par camp limite les répétitions en cas de brusque changement de direction. La pause, les écrans masqués, les déplacements sans appui et les changements de manche ne doivent produire aucune rafale de rattrapage. La réduction des animations préserve les indications sonores.

## Reproduire les contrôles

Depuis la racine du dépôt, avec Node.js, Playwright et Chromium installés localement, exécuter les commandes suivantes.

```sh
steps=docs/cqc-reprise/2026-12-12/breakwater/steps
node --test scripts/test-cqc-veilbreak-audio-20261212.mjs "$steps/test.mjs"
CQC_BROWSER_PATH=/usr/bin/chromium node "$steps/browser.mjs"
CQC_BROWSER_PATH=/usr/bin/chromium node "$steps/audio/test.mjs"
```

Ajouter `--write` aux commandes Chromium pour renouveler les mesures de ce dossier. Le premier script requiert alors FFmpeg pour écrire l’extrait MP3. Le second compare les douze sons des plaques à [leur relevé antérieur](../../tide/audio/audit.json) et ne modifie aucune archive.

Les 400 combinaisons donnent 400 empreintes distinctes. Les crêtes et les niveaux efficaces des pas sont relevés à 24 kHz avant mixage, sur des fenêtres de 350 ms. La crête maximale observée est de −7,4 dBFS. Les mesures du dojo couvrent un affichage de 1 366 × 768 au clavier et de 844 × 390 en tactile avec mouvements réduits. Ces essais Chromium utilisent des entrées simulées. Les durées de calcul et les numéros d’image des essais interactifs dépendent de la machine.
