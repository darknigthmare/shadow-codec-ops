# VEILBREAK · Déviation des plaques

[Écouter les six paires](contacts.mp3) · [Mesures des contacts](audit.json) · [Plaques](plates/audit.json) · [Pas](steps/audit.json)

Un frottement sourd marque le contact libre. Une attaque plus claire, un rebond bref et une harmonique montante accompagnent la garde. Les six plaques gardent chacune les résonances de leur fixation et de leur arrivée au sol. La déviation est sans dégâts et reste distincte du bruit d’un coup en combat. Le MP3 est une comparaison hors jeu. Le mixeur synthétise chaque son à sa première utilisation.

Dans l’extrait, les deux plaques de STILT-04 commencent à 0 et 0,70 s, celles de DRYDOCK GOLIATH à 1,40 et 2,10 s, celles de CUSTODIAN K8 à 2,80 et 3,50 s. Chaque paire commence par le contact libre, puis le son de garde suit 350 ms plus tard.

## Déclenchement et mesure

Le moteur appelle `sound.debrisCue(id, index, guarded)` au contact. L’indice de plaque vaut 0 ou 1. Le booléen `guarded` indique si la garde a dévié le débris. Le compteur `debrisCues` reste distinct du compteur `panelCues` des détachements et arrivées au sol. Le signal est centré et passe par le compresseur, le volume général et le volume des effets. Le bouton muet, la pause et la sortie interrompent les voix par le même circuit que les autres effets.

La sonde Chromium capture les douze tampons produits par le mixeur à 48 kHz, puis rejoue séparément les contacts à volume maximal dans un contexte audio hors ligne. Les mesures portent sur des fenêtres de 350 ms. Le champ `differenceRatio` divise la valeur efficace des différences entre échantillons successifs par celle du signal. Ce rapport, sensible aux hautes fréquences, augmente sur la garde pour les six plaques. La crête maximale est de −8,52 dBFS. Les six écarts de niveau efficace restent inférieurs à 1,5 dB. Ces mesures décrivent le signal et ne remplacent pas une appréciation à l’écoute. La sonde audio couvre l’API du mixeur. La trajectoire et les contacts en jeu sont contrôlés séparément dans le dossier `arena`.

## Relecture

Depuis la racine du dépôt avec Node.js, Playwright, Chromium et FFmpeg installés, exécuter les commandes suivantes.

```sh
audio=docs/cqc-reprise/2026-12-12/surge/audio
CQC_BROWSER_PATH=/usr/bin/chromium node "$audio/test.mjs"
CQC_BROWSER_PATH=/usr/bin/chromium node "$audio/regression.mjs"
```

Ajouter `--write` pour enregistrer les résultats dans ce dossier. Le second script exécute les programmes historiques de contrôle des plaques et des pas dans une arborescence temporaire. Il compare les empreintes des douze plaques et les niveaux des vingt secteurs aux relevés antérieurs. Les fichiers d’origine restent intacts.
