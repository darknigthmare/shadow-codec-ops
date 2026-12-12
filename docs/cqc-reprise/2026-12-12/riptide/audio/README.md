# VEILBREAK · Gestes bas

[Écouter les onze gestes](gestures.mp3) · [Mesures du dojo](audit.json)

Dix amorces de coups bas portent chacune le timbre de leur agent. Le pas glissé de Switchback possède un souffle plus long et une seconde inflexion qui accompagne le déplacement. Dans l’extrait, chaque geste commence toutes les 400 ms dans l’ordre du catalogue. Le pas glissé vient après le coup bas de Switchback, à 1,20 s.

Le moteur appelle déjà le mixeur à chaque pas de simulation. L’événement `start` accepté déclenche le son. L’événement d’activation ultérieur du même mouvement ne superpose pas le son de mouvement générique. Les bruits de garde et de contact restent indépendants. Les autres combattants conservent leurs effets habituels. Le compteur `lowCues` mesure les lectures effectivement lancées.

Les deux joueurs ont des clés de répétition distinctes pour le même geste. Le délai de répétition court à partir de la lecture effective, même lorsque le calcul initial du son prend plus de temps que ce délai. Les préférences sonores, le panoramique, le volume général et le volume des effets sont ceux du combat. La mise en pause et la sortie interrompent les voix. Une entrée tardive après la fermeture de la page ne peut plus redémarrer les effets.

## Contrôles

Le dojo Chromium reçoit les commandes au clavier. Chaque geste est déclenché à distance de l’autre agent afin d’isoler son amorce. La sonde observe une seule source à la pose de préparation et vérifie que le geste entier ne rejoue pas le balayage ou le déplacement générique. Les dix essais utilisent une tenue par agent, avec ou sans mouvements réduits. Les onze tampons mono à 48 kHz ont des empreintes distinctes. Dans un duel local supplémentaire, les deux Switchback ont commencé leur coup bas à la même image. Les deux sources ont joué le même tampon sans se neutraliser.

La sonde rejoue les sons capturés au centre avec le compresseur du jeu et les deux volumes à 100 %. Elle mesure la crête et la valeur efficace sur 400 ms par son. La crête maximale observée est de −12,78 dBFS. Les tampons durent de 144 à 286 ms avant les petites variations de vitesse de lecture. Les résultats décrivent ces essais automatisés et ne remplacent pas une appréciation à l’écoute.

Depuis la racine du dépôt, avec Node.js, Playwright, Chromium et FFmpeg installés, exécuter les commandes suivantes.

```sh
audio=docs/cqc-reprise/2026-12-12/riptide/audio
CQC_BROWSER_PATH=/usr/bin/chromium node "$audio/test.mjs"
CQC_BROWSER_PATH=/usr/bin/chromium node "$audio/regression.mjs"
node --test "$audio/routing.mjs" scripts/test-cqc-veilbreak-audio-20261212.mjs docs/cqc-reprise/2026-12-12/breakwater/steps/test.mjs
```

L’option `--write` sur les deux premières commandes renouvelle les reçus de ce dossier. Le second script exécute les anciennes sondes dans une arborescence temporaire et compare les résultats à ceux de la passe précédente. Les contrôles des [déviations](debris/audit.json), des [plaques](plates/audit.json) et des [pas](steps/audit.json) gardent les mêmes niveaux mesurés. Les archives restent intactes.
