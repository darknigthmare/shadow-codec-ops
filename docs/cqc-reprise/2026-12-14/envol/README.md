# Envol · Quinze façons d’entrer en scène

[Voir les 105 tenues en mouvement](selection.mp4) · [Comparer les silhouettes](tenues.jpg) · [Filtrer la progression](Progression.html) · [Ouvrir le registre Excel](../registre/CQC-Animations-20261214.xlsx) · [Vérifier le cadrage](Cadrage.xlsx)

Dans **Versus**, changez de combattant pour voir celui qui quitte le cadre céder sa place au suivant. Un second choix peut interrompre la transition. Changer de tenue garde le même combattant à l’écran. La vidéo parcourt les sept nouvelles tenues de chaque profil par paires. L’éclaireur des Diamond Dogs du lot Essor accompagne la dernière tenue.

## De la sélection au combat

Chaque ligne associe un mouvement de sélection au lieu utilisé pour vérifier les combats. Ces quinze décors existaient déjà. Les différentes incarnations conservent leurs listes de tenues séparées.

| Profil | Mouvement dans le cadre | Terrain d’essai |
| --- | --- | --- |
| Black Ninja | Schneider plonge pour esquiver et reprend appui en deux temps. | Bureau du Ninja |
| Crying Wolf | Elle court au ras du sol, s’arrête sur la piste et bondit à nouveau. | Ruines de Shadow Moses |
| Elisa / Ursula | Un bref effacement interrompt la foulée au changement d’identité. | San Hieronymo |
| Elsie et Frances | Les deux sœurs avancent sur deux impulsions, la seconde plus courte. | Tour Ebro |
| Gustava Heffner | Une seule poussée lance une longue glissade qui se termine sur la carre extérieure. | Forteresse de Zanzibar |
| Iroquois Pliskin | Il quitte son abri, marque un temps d’observation et franchit la dernière distance. | Big Shell, étai B |
| Ishmael | Il s’interrompt à mi-chemin et revient brièvement sur ses pas. | Hôpital de Chypre |
| Laughing Beauty | Deux soubresauts précèdent son élan vers l’adversaire. | Villa sud-américaine |
| Laughing Octopus | Son camouflage se réactive brièvement pendant qu’elle se replie. | Laboratoire de Naomi |
| Homme en feu | Il avance de deux pas lourds avec un bref vacillement des flammes. | Vallée de Lufwa |
| Otacon, MGS1 | Il hésite au bord de son abri avant d’avancer, puis s’y réfugie au retrait. | Laboratoire de Shadow Moses |
| Raging Beauty | Privée de ses ailes, elle amorce un décollage qui se transforme en saut. | Tour Echo’s Beacon |
| Screaming Beauty | Trois tractions irrégulières la soulèvent avant qu’elle ne retouche le sol. | Outer Haven |
| Tatyana | Deux pas mesurés à l’arrivée, une seule esquive pour quitter le cadre. | Groznyj Grad |
| Vulcan Raven | Après deux pas pesants, il amortit le poids de son canon. | Entrepôt frigorifique |

![Une posture de chaque tenue, par combattant](tenues.jpg)

Le jeu conserve les [125 dessins de repos](../registre/repos-e89aadf2.csv). Vingt tenues disposent d’un dessin distinct pour chaque orientation, sept pour Wolf, sept pour Octopus et six pour Raven. Les 85 autres utilisent le reflet du premier dessin. Chaque tenue reçoit une planche de 1 536 × 1 024 pixels. Ses six poses couvrent la marche, la garde, la flexion, l’attaque, l’impact et la mise au sol. Le moteur les retourne pour le second côté et réutilise certaines poses dans plusieurs techniques.

À la sélection, comparez **Laughing Beauty**, **Raging Beauty** et **Screaming Beauty**. En duel, la touche **I** de J1 déclenche *Étreinte*. Les trois combattantes disposent de neuf images de préparation, trois de contact et trente-deux de reprise. Laughing Beauty part en flexion et finit en garde. Raging Beauty lève sa garde puis reprend sa marche. Screaming Beauty avance et termine en position basse.

Les [150 commandes de référence](../registre/commandes-envol.csv) donnent les trois phases et leurs durées par profil. L’atelier permet de comparer les gestes et de sauter à la première image active de chaque technique. Les dessins de repos de Gustava et de l’Homme en feu en châssis mécanique gardent leurs masques. Leurs nouveaux points d’appui corrigent un décalage vertical de 13 et 28 pixels en combat.

## Progression des gestes et des pièces mobiles

| Apparences | Après Essor | Après Envol | Couverture | Au repos seulement |
| --- | ---: | ---: | ---: | ---: |
| Origine | 382 | 382 / 382 | 100 % | 0 |
| Créations du projet | 1 010 | 1 110 / 2 643 | 42,00 % | 1 533 |
| Officielles ou adaptées | 173 | 178 / 415 | 42,89 % | 237 |
| **Ensemble** | **1 565** | **1 670 / 3 440** | **48,55 %** | **1 770** |

Ces quinze profils passent chacun de 2 à 9 apparences animées sur 9. Au total, 156 profils sur 382 ont maintenant des gestes pour toutes leurs tenues. Le registre mesure la présence de gestes en jeu. Il ne valide ni une animation dessinée image par image pour chaque coup ni une correspondance exacte avec les jeux d’origine.

Les 105 matchs de contrôle ont couvert 2 100 commandes des deux côtés et 14 028 vérifications de phase, dont 3 528 pendant la phase active. Un autre passage a vérifié les dix gestes de présentation et de match par tenue et par côté, avec et sans réduction des animations. Le mode réduit maintient la dernière pose de chaque séquence.

## Appuis et cadrage

Le sélecteur tient compte des membres déployés et des armes dès la première pose. La largeur réservée évite notamment de perdre la flexion de l’Homme en feu en Furry lors du retrait sur téléphone. Sur 14 formats, le calcul du placement de 11 564 gestes dans leur cadre a abouti sans repli involontaire au repos ni correction horizontale de dernière minute.

Pour mesurer les transitions dans Chromium, le contrôle enlève le déplacement prévu par la trajectoire puis relève la position médiane du corps et la ligne de sol. Il couvre 826 passages sur 518 vues de gestes distinctes par format, entrées et retraits compris. Un appui écarté ou une arme devant le corps peuvent déplacer la médiane de la silhouette.

| Écran | Écart horizontal moyen | Maximum horizontal | Maximum au sol |
| --- | ---: | ---: | ---: |
| 1 440 × 900 | 0,79 px | 15 px | 1 px |
| 1 280 × 720 | 0,62 px | 12 px | 1 px |
| 390 × 844 | 0,55 px | 9 px | 1 px |

Le [classeur de cadrage](Cadrage.xlsx) distingue les 105 tenues d’Envol, les 382 combattants d’origine et les 3 440 apparences du catalogue. Quatre options communes au sélecteur rapide et au vestiaire à la demande ne comptent qu’une fois. Sur un écran de 1 440 × 900, chaque cadre mesure 401 × 531 pixels. Les mesures retiennent les pixels dont l’opacité atteint 64 sur 255.

Au repos, les 105 tenues d’Envol ont la même stature de référence à gauche et à droite. Leur silhouette visible varie au maximum de six pixels entre les deux orientations, sur la variante Metal Gear de Vulcan Raven. Le bas de chaque dessin est à moins d’un pixel du sol.

Les 6 880 vues du catalogue restent à l’intérieur du cadre et à moins de huit pixels de la ligne de sol. Trois tenues présentent encore une différence de contour de plus de huit pixels malgré la même stature de référence. Le Double Tripod en manteau présente 12 pixels d’écart, Solidus Rétro 15 et Laughing Octopus Nouvelle génération 17. Parmi les 340 profils humains d’origine, 337 sont à moins de 10 % de l’échelle de Solid Snake. Le cadre limite l’envergure de Raging Raven et de Screaming Mantis ainsi que la hauteur de Big Boss dans *Snake’s Revenge*.

## Reproduire les essais

Depuis la racine du dépôt avec Chromium, ces commandes contrôlent les découpes, les deux adversaires et le rendu des transitions. Les trois dernières produisent puis vérifient l’atelier hors ligne et créent la galerie dans un dossier neuf.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/envol/planches.mjs"
node "$D/envol/versus.mjs"
node "$D/envol/duels.mjs"
node "$D/envol/gestes.mjs"
node "$D/ressac/appuis.mjs" --envol
node "$D/ressac/appuis.mjs" --envol --hd
node "$D/ressac/appuis.mjs" --envol --compact
node "$D/sillage/parcours.mjs"
node "$D/sillage/cadrage.mjs"
node "$D/sillage/rapide.mjs"
node "$D/prisme/stature.mjs"
node "$D/envol/atelier.mjs" /tmp/Envol.html
node "$D/envol/atelier-test.mjs" /tmp/Envol.html
node "$D/envol/galerie.mjs" /tmp/CQC-Envol
```

Le classeur de cadrage utilise Python, XlsxWriter, openpyxl et les fichiers de référence du [registre](../registre/README.md). La mesure du vestiaire à la demande utilise un cache local dont les empreintes ont été vérifiées. Elle ne mesure pas la disponibilité du réseau.

```sh
D=docs/cqc-reprise/2026-12-14
export CQC_REGISTRE_CACHE=$(mktemp -d)
python3 -B "$D/registre/sources.py" "$CQC_REGISTRE_CACHE"
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/local.json" node "$D/prisme/stature.mjs" --costumes
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/vestiaire.json" node "$D/prisme/stature.mjs" --vestiaire
python3 -B "$D/phare/mesures.py" "$CQC_REGISTRE_CACHE/local.json" "$CQC_REGISTRE_CACHE/vestiaire.json" --envol
```
