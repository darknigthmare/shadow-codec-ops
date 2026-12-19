# VEILBREAK · Protections détachables des petites machines

Chaque machine perd une protection différente. Le moteur isole les pixels de la pièce dans le PNG d’origine. Lorsque la protection bouge, le fond de son logement laisse apparaître les renforts dessinés sur le canevas.

| Machine | Pièce | Fixation |
|---|---|---|
| Tripod Tug | Trappe latérale | Angle supérieur gauche |
| Ceiling Crawler | Capot ventilé | Bord droit du capot |
| Hover Lens | Carénage ventral | Épaulement proche de la coque |
| Tracked Shield | Grille arrière | Haut de la grille |
| Countermine Beetle | Plaque de ventilation | Angle supérieur droit |
| Harpoon Drone | Trappe du châssis | Bord supérieur du flanc |
| Fixed Sentry | Flanc de la coque | Charnière solidaire du carter mobile |
| Courier Scanner | Panneau du coffre | Fixation droite du coffre |

Au-delà de 16 % de dégâts, le jeu de la charnière augmente avec l’usure. Au K.O., le panneau pivote sur sa dernière fixation, puis chute en tournant autour de son centre. Le point le plus bas du contour détermine le contact avec le sol. La pièce rebondit une fois avant de se poser sur une arête. Le calcul du sol tient compte de la hauteur de vol de Hover Lens.

En mode de mouvement réduit, la protection usée reste entrouverte et le K.O. présente directement la position finale. Le rendu dépend de l’état fourni à chaque image. Une nouvelle manche rétablit la protection sans devoir effacer de débris persistants.

Le détachement reste visuel. Il ne modifie ni les collisions, ni les appuis, ni la santé. Le trajet est calculé dans le repère du personnage. Le panneau ne dispose pas d’une simulation de collision avec les autres pièces ou le décor.

## Contrôle

La [planche Chromium](contact.jpg) compare l’état initial, le jeu en charge, la rupture, la chute, le rebond et la position finale. Les [mesures](contact.json) couvrent les 27 images du K.O. dans chaque orientation, soit 432 rendus à double échelle avec le registre du jeu. Aucun franchissement de la ligne du sol ou des bords du canevas, aucun écart entre le registre et le rendu direct, aucun décalage après remise à zéro, au repos ou en mouvement réduit.

Le test Node vérifie la découpe unique, les charnières, les appuis d’origine, les transitions et la position finale de chaque contour. Pour relancer les mesures sans réécrire les preuves, exécuter les deux premières commandes depuis la racine du dépôt. La troisième actualise la planche et le relevé.

```sh
node --test docs/cqc-reprise/2026-12-12/tide/small/test.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/tide/small/test.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/tide/small/test.mjs --update
```
