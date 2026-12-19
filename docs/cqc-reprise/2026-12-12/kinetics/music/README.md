# Ligne de flottaison

[Écouter les quatre arrangements](ligne-de-flottaison.mp3) · [Mesures et contrôles dans Chromium](probe.json)

Le bouton **Musique** se trouve à côté de **Son** dans l’arène. Le premier lancement reste silencieux pour la musique. Le choix est conservé sur cet appareil dans `cqc.veilbreak.music.v1`. À la réouverture, une interaction dans l’arène débloque la lecture. Les curseurs général et musique du profil CQC règlent le niveau. Les effets ont leur propre commande.

Le thème original part de la montée ré–fa–la. Chaque acte couvre cinq secteurs et partage le même motif, avec sa propre basse, son timbre et ses appuis rythmiques. La deuxième phrase change l’harmonie. La reprise double la mélodie à l’octave.

| Acte | Arrangement | Pulsations/min | Caractère | Début de l’extrait |
|---|---|---:|---|---|
| I | Marée basse | 98 | Cuivres doux sur une basse syncopée | 0 s |
| II | Four de céramique | 112 | Cordes pincées et contretemps | 9,8 s |
| III | Chambre froide | 88 | Attaques cristallines, battement espacé | 18,4 s |
| IV | Dernier relais | 124 | Anche synthétique et basse en croches | 29,3 s |

L’extrait reprend quatre mesures par acte. Les mesures font entendre successivement le combat courant, les frappes métalliques de phase 1, le contrechant plus dense de phase 2 et les doubles à l’octave avec roulements de phase 3. En jeu, la phase du boss actif commande ces variations. Le morceau garde son tempo et sa position.

## Vérification

Depuis la racine du dépôt, avec Node, Playwright, Chromium et FFmpeg incluant libmp3lame.

```sh
node --test scripts/test-cqc-veilbreak-music-20261212.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/kinetics/music/probe.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node scripts/test-cqc-veilbreak-compact-20261212.mjs
```

- Le rendu stéréo à 48 kHz mesure 32 mesures par acte avec les deux volumes à 100 %. Pour ce rendu hors ligne seulement, la sonde programme la partition entière avant le premier échantillon et vide le compteur de voix à chaque pas. Elle extrait les quatre premières mesures de chaque acte et applique un fondu de 220 ms aux coupes. Le MP3 sert uniquement à l’écoute de contrôle.
- En combat, Web Audio synthétise les instruments sur l’appareil. Aucun fichier musical externe n’est chargé. Le programme limite les voix à 22, prépare les 160 prochaines millisecondes et cesse de programmer pendant une pause. Le test Node vérifie le plafond avec les arrangements de phase 3 et simule un blocage prolongé du fil principal.
- La sonde contrôle deux combats d’entraînement réels sur Chromium, au clavier et au tactile simulé. Elle vérifie les boutons, le premier niveau du boss, la pause et la reprise, la conservation de la préférence, la coupure des effets, le rechargement et la sortie. Les autres phases sont exercées par la partition et le test Node. Ces contrôles ne mesurent ni la latence des haut-parleurs ni les performances sur un téléphone physique.
- Cette musique couvre les combats. Le dénouement a son propre thème, [Ressac](ending/README.md). Les cinq secteurs d’un même acte partagent un arrangement.
