# VEILBREAK · Gestes bas et pas glissé

Les dix agents ont un geste bas distinct pour chaque tenue. Switchback dispose aussi de huit séquences pour « Pas sous la barrière ». Les 88 PNG originaux contiennent chacun trois dessins sur fond transparent, soit 264 poses. Les planches natives mesurent de 2 098 à 2 206 pixels de large et de 713 à 750 pixels de haut.

Le jeu sélectionne la préparation, le mouvement actif et la reprise aux instants définis par le moteur à 60 Hz. Les trois dessins restent lisibles avec la réduction des animations. Le pas glissé suit le déplacement de 48 unités de Switchback et ne produit aucun contact. Le module ne modifie ni les dégâts, ni les zones de collision, ni les déplacements.

## Ancrage et limites

L’échelle se réfère au dessin debout de chaque tenue. Les trois poses gardent les proportions des dessins. L’appui arrière du geste bas reste au même décalage par rapport au pivot pendant toute la séquence. Pendant le pas glissé, le poids se transfère entre les deux pieds. Pour Stillwell en tenue Brèche saline, le pan de manteau descend à hauteur de cheville. La mesure de la pose centrale distingue le tissu de la semelle.

La pointe du pied est mesurée sur les pixels opaques du dessin actif. Les anneaux visibles sur les planches de contrôle indiquent cette mesure. Selon le geste, la pointe se trouve entre 98 et 134 unités devant le pivot et entre 8 et 52 unités au-dessus du sol. L’écart horizontal absolu avec la portée simulée est de 4,58 unités en moyenne et de 16 au maximum. Ces variations suivent les silhouettes d’origine.

Le talon d’appui le plus en retrait est à 104,34 unités du pivot. Avec la marge de 112 unités du moteur, les appuis restent visibles contre le bord de l’arène. Le [contrôle aux deux extrémités](boundary.jpg) confirme une marge de 7,66 unités pour Morrow-6 et de 8,97 pour Breakwater, en tenue Revenant. Sur les poses les plus larges, un pan de cape, un bras écarté ou le pied levé de Morrow-6 peuvent sortir du cadre quand le joueur est adossé au mur. La limite de déplacement reste fixe pour éviter un décalage brusque en changeant de pose.

En l’absence d’une feuille, le jeu conserve le rendu de secours de la tenue. Les quatre gestes au sol de profil bas retrouvent alors la posture accroupie de défense. Une feuille indisponible n’empêche pas les autres gestes de la même tenue de fonctionner.

## Vérification

Depuis la racine du dépôt, exécuter les commandes suivantes avec Chromium dans `/usr/bin/chromium` ou désigné par `CQC_BROWSER_PATH`.

```sh
node docs/cqc-reprise/2026-12-12/riptide/low/admit.mjs
node docs/cqc-reprise/2026-12-12/riptide/low/test.mjs
node docs/cqc-reprise/2026-12-12/riptide/low/boundary.mjs
```

La première commande recalcule les empreintes des PNG et de leurs références, les rectangles de découpe, les ancrages et les points de contact. Elle compare ces mesures à `report.json` et à l’atlas de `battle-low.js`. Les valeurs de `cells` sont la position x et y, la largeur et la hauteur en pixels, l’ancrage horizontal en pixels dans le rectangle, la hauteur relative au dessin debout et le décalage horizontal en proportion de sa hauteur.

La seconde vérifie chaque étape du geste dans une machine virtuelle JavaScript, puis joue les commandes des deux côtés d’une arène locale Chromium. Le contrôle observe les coordonnées de rendu, le sens, le changement de pose aux instants attendus, la hauteur, le pivot, la distance parcourue, la reprise, la réduction des animations et le comportement si un PNG manque. L’option `--write` renouvelle `qa.json` et les onze planches de contrôle. Pendant la production, `--pending` limite les essais en arène aux dessins ou aux géométries modifiés depuis la dernière passe, et `--quick` omet les captures.

La troisième commande place les deux appuis les plus en retrait aux extrémités opposées de l’arène. Elle mesure leur marge réelle dans le canevas. L’option `--write` renouvelle `boundary.json` et la capture correspondante.

## Planches de contrôle

[Latch](vb_latch_low.jpg) · [Breakwater](vb_breakwater_low.jpg) · [Switchback](vb_switchback_low.jpg) · [Pas sous la barrière](vb_switchback_specialDown.jpg) · [Pale Current](vb_pale_current_low.jpg) · [Blind Ledger](vb_blind_ledger_low.jpg) · [Redline](vb_redline_low.jpg) · [Stillwell](vb_stillwell_low.jpg) · [Rookglass](vb_rookglass_low.jpg) · [Lockstep](vb_lockstep_low.jpg) · [Morrow-6](vb_morrow_6_low.jpg)
