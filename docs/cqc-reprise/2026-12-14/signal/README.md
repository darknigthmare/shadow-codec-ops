# CQC · Appuis, tenues et alertes

[Registre des animations](../registre/README.md) · [Sélections et modes](../parcours/README.md) · [Guide du Versus](../README.md)

## Comparer les appuis

En Versus, opposez le D-Walker ou le Walker Gear à l’un des quatre Gekko. Inversez les côtés pour voir les deux perspectives. Le premier plan et l’arrière-plan ont chacun leurs pivots de hanche, de genou et de cheville. Les articulations suivent la distance parcourue par la machine. La position du pied en appui ne dépend donc pas du déplacement de la caméra. Les planches fournies restent intactes.

Les deux marcheurs mesurent 288 unités à l’échelle de référence et les Gekko environ 508, dans les deux orientations. Le contrôle compare les hauteurs en match. Les vignettes de contrôle des raccords sont recadrées individuellement pour faciliter la lecture. Les mesures sans référence physique documentée conservent le cadrage du jeu.

Les 24 machines du lot disposent de rythmes différents face à un joueur. Le Gekko de Shadow Moses marque un temps de repos plus long que celui de Revengeance. Les profils utilisent les commandes disponibles et respectent les priorités des réglages manuels. Le joueur garde la main sur son combattant et la relecture utilise ses entrées enregistrées.

## Choisir une des six tenues

Dans le vestiaire de l’incarnation indiquée, sélectionner le nom affiché ci-dessous. La planche contient dans l’ordre la marche, la garde, la position basse, l’action, l’impact et la chute. Les six poses sont dessinées vers la droite et réfléchies vers la gauche. Le repos et le portrait proviennent de la tenue existante.

| Incarnation | Tenue | Planche de 1 536 × 1 024 pixels |
| --- | --- | --- |
| The Boss | Gala de commandement | [004](../../../../public/cqc/assets/wardrobe-archive/releve-actions-004.png) |
| Naked Snake | Tenue de soirée | [005](../../../../public/cqc/assets/wardrobe-archive/releve-actions-005.png) |
| Fortune | Conductrice blindée | [006](../../../../public/cqc/assets/wardrobe-archive/releve-actions-006.png) |
| Vamp | Expédition Dité | [007](../../../../public/cqc/assets/wardrobe-archive/releve-actions-007.png) |
| Black Arts Viper | Expédition Dité | [008](../../../../public/cqc/assets/wardrobe-archive/releve-actions-008.png) |
| Solid Snake | Carapace segmentée | [009](../../../../public/cqc/assets/wardrobe-archive/releve-actions-009.png) |

Ces dessins interprètent les créations du projet. Plusieurs commandes se partagent une pose. Dans Core, le contre de The Boss utilise sa garde et les deux gestes spéciaux de Viper tiennent compte de la commande réellement jouée. Le super de Viper a une animation basse dans Versus et une pose d’action dans Core.

## Lire les signaux

Le [point d’exclamation rouge](../../../../public/cqc/assets/signals/alert.svg) et le [point d’interrogation métallisé](../../../../public/cqc/assets/signals/question.svg) ont chacun un contour sombre. Le projet partage ces dessins entre CQC et Shadow Ops.

- Dans Versus, utiliser la commande d’observation de Parallaxe. Une tentative sans résultat affiche « ? ». Une observation réussie affiche « ! ». Lors d’une parade ou d’une rupture de garde, le signe apparaît du côté du combattant surpris. Sa durée de 45 images suit la simulation, y compris en pause et en relecture.
- Dans Side Ops, le symbole suit l’état du personnage après chaque déplacement. Les points de suspension restent disponibles. Dans Outer Heaven, Shadow Moses et l’entraînement VR, une alerte rattachée à un personnage déclenche un signal de trois quarts de seconde.
- L’option de mouvement réduit conserve le signe sans le faire grossir. Les deux symboles diffèrent par leur forme et par leur couleur.

## Vérifications

Les contrôles Chromium couvrent 720 raccords et 804 appuis sur les douze vues des six machines, les séquences de décision des 24 adversaires et la relecture d’un duel complet. Les deux moteurs vérifient les 42 poses des tenues dans les deux sens, 120 rendus de commandes en Versus et 134 dans Core. Les appuis contrôlés sont à un pixel près du sol. Les cinq repères capturés dans les quatre missions de Shadow Ops sont centrés et séparés du sprite par cinq pixels.

Exécuter les contrôles depuis la racine du dépôt. Ces scripts de navigateur ouvrent des serveurs locaux temporaires. Le test d’observation utilise les commandes du duel puis termine la manche pour ouvrir la relecture.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium CHROMIUM_PATH=/usr/bin/chromium
D=docs/cqc-reprise/2026-12-14
node --test scripts/test-cqc-signals-20261214.mjs scripts/test-cqc-releve-actions-20261214.mjs
node "$D/atelier/appuis.mjs"
node "$D/rituels/assemblages.mjs"
node "$D/signal/cpu.mjs"
node "$D/signal/planches.mjs"
node "$D/parcours/browser.mjs"
node "$D/signal/alertes.mjs"
node "$D/signal/operations.mjs"
```

## Aperçu animé

Avec Chromium et FFmpeg installés, lancer `node docs/cqc-reprise/2026-12-14/atelier/apercu.mjs /tmp/appuis.mp4` vers un fichier neuf. Le film de 27 secondes compare six duos à échelle commune sur un fond gradué. Le moteur dessine les entrées, les pas des machines, les gardes et les provocations. La mise en scène de démonstration maintient la caméra fixe.
