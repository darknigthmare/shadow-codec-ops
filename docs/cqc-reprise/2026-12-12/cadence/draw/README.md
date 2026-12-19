# Égalité en Versus et en équipe

La règle est activée dans VEILBREAK par `veilbreakDraws: true`. Une manche nulle ne rapporte aucun point. Si les deux camps sont à une manche de la victoire, une égalité termine immédiatement la rencontre sans vainqueur. Sinon, deux égalités consécutives arrêtent la rencontre au score acquis. En cas d’avance, le camp en tête gagne. Une manche décisive remet le compteur de nuls consécutifs à zéro.

| Situation | Verdict |
| --- | --- |
| Manche unique, double K.-O. | Match nul |
| Deux manches gagnantes, deux égalités à 0–0 | Match nul |
| Deux manches gagnantes, une égalité à 1–1 | Match nul |
| Une avance de 1–0 puis deux manches nulles | Victoire du premier joueur, 1–0 |
| Défaite ou match nul en campagne | Progression conservée, aucun déblocage |

Le moteur fixe `matchDecided` dès la fin de la manche et attend les 90 images réglementaires avant de publier le résultat. `roundWinner` décrit la dernière manche, `winner` la rencontre complète. La valeur −1 désigne une égalité. Le nombre de manches nulles publié dans `metrics.drawnRounds` permet au portail de distinguer ce verdict des anciens messages. Les autres jeux gardent la reprise des manches nulles. L’entraînement et les chronomètres illimités restent inchangés.

## Contrôles

[Les simulations](draw.json) couvrent 26 suites de manches en duel et en équipe. X représente une égalité, A et B la victoire du camp correspondant. Ces scénarios règlent le chronomètre sur une image et modifient les vies pour créer un écart d’un point. Deux autres rencontres jouent sans action les 99 secondes complètes à chaque manche. Elles se terminent chacune à l’image 12 250. Un contrôle distinct déclenche deux touches simultanées réelles avec des points de vie initiaux réduits. Les tests de campagne exécutent la fonction de résultat du portail avec une interface et un stockage simulés.

[Les deux essais sous Chromium](browser.json) ouvrent le portail, sélectionnent Rookglass et Lockstep, puis lancent un Versus local avec ou sans réserves. Seule la durée du chronomètre de chaque manche est ramenée à une seconde lors de la création du combat. Le test ne modifie ni les vies ni le score. Il vérifie le message du client, le texte du bandeau, les deux scores, le bilan du portail, l’absence d’illustration de victoire et le retour au menu.

```sh
cd docs/cqc-reprise/2026-12-12/cadence/draw
node --test test.mjs
CQC_DRAW_WRITE=1 node --test test.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node browser.mjs --write
```
