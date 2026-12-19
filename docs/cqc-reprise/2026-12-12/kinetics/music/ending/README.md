# Ressac · dénouement de VEILBREAK

[Écouter la version de Latch](ressac.mp3) · [Contrôles Chromium](probe.json)

Une fois la campagne d’un agent terminée, ouvrir **Lire le dénouement** puis **Écouter le thème**. Le lecteur passe d’une scène à la suivante sans interrompre le morceau. Le bouton **Couper le thème**, la fin du récit, la fermeture de la fenêtre, le passage en combat ou la mise en arrière-plan arrêtent la lecture. Chaque nouvelle écoute repart du début. La lecture reste facultative, sans boucle automatique.

Les 24 mesures à trois temps durent environ une minute à 76 pulsations par minute. La mélodie de départ descend du la au fa puis au ré, en réponse au motif ascendant du combat. Les cordes tiennent les accords sous le piano. Aux mesures 8 et 23, une réponse de trois notes varie selon l’agent. La fin passe du ré mineur au ré majeur.

Le volume général et celui de la musique sont lus dans les réglages CQC. L’écoute dans un épilogue laisse intacte la préférence de musique des combats. Les instruments sont synthétisés dans le navigateur à la demande. Le MP3 joint sert à l’écoute de contrôle.

## Vérification

Depuis la racine du dépôt, avec Node, Playwright, Chromium et FFmpeg incluant libmp3lame.

```sh
node --test scripts/test-cqc-veilbreak-story-music-20261212.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/kinetics/music/ending/probe.mjs
```

Le test Node vérifie les dix réponses musicales, l’arrêt naturel, les changements de volume et les interruptions. La sonde ouvre le lecteur réel dans deux profils Chromium temporaires avec campagne terminée, pour Latch au clavier et Morrow-6 au tactile simulé. Elle contrôle l’absence du bouton dans le prologue, la lecture à la demande, le changement de page, la coupure puis l’arrêt en quittant le récit. Le rendu stéréo à 48 kHz mesure la version de Latch avec les deux volumes à 100 %.
