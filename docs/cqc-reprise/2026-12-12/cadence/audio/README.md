# VEILBREAK · Sons des manches

[Écouter l’extrait](cadence.mp3) · [Consulter les mesures](audit.json)

Les appels reprennent les trois notes et les timbres de chaque agent dans le thème de victoire. La provocation accentue un bruit de matière ou de mouvement du personnage. En duel local, la victoire se fait entendre du côté du gagnant. Quand l’ordinateur remporte une manche, la phrase se termine dans le grave. Une égalité réunit deux notes au centre du champ stéréo.

| Repère dans l’extrait | Séquence |
| --- | --- |
| 0 s | Entrée de Latch |
| 0,9 s | Provocation de Latch |
| 1,8 s | Victoire locale de Latch |
| 2,7 s | Sortie de Latch |
| 3,6 à 10,8 s | Une provocation toutes les 0,9 s pour Breakwater, Switchback, Pale Current, Blind Ledger, Redline, Stillwell, Rookglass, Lockstep et Morrow-6 |
| 11,7 s | Égalité |
| 12,6 s | Victoire de STILT-04 contrôlé par l’ordinateur |
| 13,5 s | Sortie après cette défaite du joueur |

## Mesures

La sonde Chromium relève **67 formes d’onde distinctes**. Chacun des dix agents et le profil commun des machines possèdent une entrée, une provocation et deux versions de la victoire et de la sortie. Le signal d’égalité est commun à tous. La sonde sollicite les variantes directement, y compris les gestes que les machines ne déclenchent pas en partie. Elle vérifie les échantillons synthétisés, puis les rejoue dans l’axe avec le compresseur du jeu et les deux volumes à 100 %. Sur ces lectures isolées, la crête maximale atteint −6,51 dBFS avant encodage.

Chaque appel occupe une seule voix. Les tampons mono de 24 kHz sont calculés à la demande puis réutilisés. La victoire dure 753 ms. La sortie dure 494 ms et tient dans les 35 dernières images de la manche décisive à 60 Hz. Le son d’entrée dure 601 ms. Si le navigateur impose une action préalable, le jeu peut encore le jouer au premier geste tant qu’il reste plus de 40 images d’introduction. Un appel de début de manche trop tardif reste muet. Les pauses, les changements de page et la mise en sourdine annulent les sons en cours.

Le [test du moteur](routing.mjs) enchaîne une égalité et deux victoires en conservant les transitions de Pass8. Il vérifie qu’un résultat signalé à la fois par le moteur et par l’animation conserve une seule voix, que les deux joueurs locaux gardent leur position stéréo et qu’une défaite face à l’ordinateur donne une réponse différente. Il vérifie aussi le volume, la pause, la fermeture, les appels en double et le déblocage de l’audio.

Les [deux duels de Blind Ledger](duels.json) sous Chromium utilisent le moteur, le contrôleur d’attitudes et Web Audio. Des entrées scriptées pilotent les deux camps, y compris dans le mode ordinateur. Le chronomètre est réglé à cinq secondes. Chaque duel commence par une égalité. L’issue des deux autres manches est déterminée par les points de vie. Le relevé du signal de sortie intervient à 35 images de la fin de la dernière manche.

Le [contrôle dans le client complet](controls.json) oppose Pale Current et Blind Ledger. Il inclut deux provocations simultanées au clavier, le bouton tactile et le bouton 8 d’une manette simulée. La mise en pause coupe les voix. Une provocation en mode muet conserve son dessin. Le contrôle utilise une horloge de rendu pilotée et les événements de la page.

Les mesures précédentes ont été rejouées sur le nouveau mixeur. Les [gestes bas](low/audit.json), les [pas](steps/audit.json), les [détachements et chutes](plates/audit.json) et les [contacts des débris](debris/audit.json) gardent les mêmes niveaux mesurés. Les contrôles se déroulent dans une copie temporaire des scripts pour conserver les reçus précédents.

## Reproduire les contrôles

Depuis la racine du dépôt avec Node.js, Playwright, Chromium et FFmpeg installés, exécuter les commandes suivantes.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
audio=docs/cqc-reprise/2026-12-12/cadence/audio
node --test "$audio/routing.mjs" scripts/test-cqc-veilbreak-audio-20261212.mjs docs/cqc-reprise/2026-12-12/breakwater/steps/test.mjs
node "$audio/test.mjs"
node "$audio/duels.mjs"
node "$audio/controls.mjs"
node "$audio/regression.mjs"
```

L’option `--write` sur les quatre dernières commandes renouvelle les reçus de ce dossier. Le premier script Chromium produit aussi l’extrait d’écoute de 14,4 secondes.
