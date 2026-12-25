# Vigie · Huit entrées en scène

[Voir les changements de combattant](selection.mp4) · [Comparer les 48 tenues](tenues.jpg) · [Consulter le bilan hors ligne](Progression.html) · [Ouvrir le registre Excel](../registre/CQC-Animations-20261214.xlsx)

Dans **Versus**, changez de combattant à gauche ou à droite pour voir le départ du précédent et l’arrivée du suivant. L’entrée dure de 1,45 à 1,95 seconde selon le rythme du personnage. On peut enchaîner les choix sans attendre. Les versions Metal Gear et Zombie conservent leur démarche propre. Le changement de tenue seul conserve une transition courte.

| Combattant | Mouvement de sélection | Décor utilisé pour les essais |
| --- | --- | --- |
| Solid Snake · Metal Gear | Il vérifie l’ouverture avant de franchir le dernier intervalle. | Cour d’Outer Heaven |
| Running Man | Il s’élance, freine après la marque et repart d’une seule poussée à la désélection. | Salle de poursuite |
| Red Blaster | Il s’arrête devant un fil et l’enjambe. | Salle des filets |
| Jungle Evil | Il sort des herbes en deux pas bas, avec un temps à couvert. | Jungle de Zanzibar |
| Snake · AC!D Mobile | Il se révèle par balayage et avance en deux temps, comme sur une grille. | Passerelle de Lobito |
| Clown | La silhouette s’efface à la feinte, puis revient dans une autre attitude. | Tour Ebro |
| Lucy | Un faux départ précède son second pas. | Installation SaintLogic |
| Psycho Mantis · The Twin Snakes | Il inverse sa dérive en lévitation avant de se poser. | Hangar de REX |

Les trajectoires s’inspirent du rôle de chaque combattant. Les huit décors étaient déjà jouables. Le tableau indique les lieux choisis pour les essais Versus, sans modifier les rencontres de campagne.

## Du portrait au combat

Les huit profils passent chacun de 2 à 8 apparences animées sur 8. Les sept premiers reçoivent des gestes pour Châssis, Dité, Furry, Metal Gear, Smoking et Zombie. Pour Mantis, le châssis avait déjà des gestes. Sa sixième tenue à compléter était Rétro.

Les 48 dessins de repos conservent leurs [fichiers et leurs cadrages](../registre/repos-335809b0.csv). Chaque nouvelle planche de 1 536 × 1 024 pixels contient six dessins distincts pour la marche, la garde, la flexion, l’attaque, l’impact et la mise au sol. Le jeu les retourne pour l’autre orientation. Les [80 commandes](../registre/commandes-vigie.csv) combinent ces poses en trois temps. Par exemple, Running Man se baisse pour sa frappe rasante, puis lève la garde pour sa parade. Red Blaster lance ses grenades à la main. Les durées, dégâts et collisions sont inchangés.

![Les 48 variantes dans les huit décors](tenues.jpg)

## Avancement du Versus

| Apparences avec gestes ou pièces mobiles | Après Balise | Après Vigie | Au repos seulement |
| --- | ---: | ---: | ---: |
| Origine | 382 | 382 / 382 | 0 |
| Créations OC | 850 | 898 / 2 643 | 1 745 |
| Officielles ou adaptées | 169 | 169 / 415 | 246 |
| Total | 1 401 | 1 449 / 3 440 | 1 991 |

121 des 382 profils ont des gestes pour toutes leurs tenues. Parmi les 19 profils qui en avaient deux sur huit après Balise, il en reste 11, soit 66 tenues à traiter dans ce groupe.

## Cadrage et navigation

En haut de la grille, les flèches à côté de **Dossiers d’opération** permettent de parcourir les catégories par colonnes entières sur ordinateur. La molette horizontale, le glissement et le clavier restent disponibles. Les noms longs des combattants peuvent occuper deux lignes. Quand le nom est commun à plusieurs époques, le sous-titre permet de reconnaître l’incarnation.

| Écran | Cadre par côté | Vignettes entières | Poses de Vigie | Écart horizontal moyen à la taille | Écart maximal au sol |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 280 × 720 | 288 × 351 | 10 | 240 / 240 | 0,80 px | 1 px |
| 1 440 × 900 | 401 × 531 | 12 | 240 / 240 | 1,00 px | 1 px |

La garde du Metal Gear de Red Blaster dépassait de 9 à 10 pixels. Son portrait réserve dès le repos l’envergure des deux bras en garde, à la même échelle dans les deux sens. Les 188 vues des 47 autres tenues sont identiques avant et après cette correction. Les quatre séries Sillage, Ressac, Balise et Vigie cumulent 468 poses de sélection visibles sur 468 à chaque résolution. La garde de Dirty Duck, qui auparavant cédait la place au repos dans le grand cadre, est maintenant visible dans les deux sens.

En 1 440 × 900, le contrôle des 382 profils de départ dans les deux sens et de 278 vues de tenues ne trouve aucun bord touché ni aucun appui à plus de huit pixels du sol. Parmi les 340 profils humains mesurés, 337 sont à ±10 % de la hauteur attendue par rapport à Solid Snake. Les ailes de Raging Raven et les bras de Screaming Mantis imposent une limite en largeur. Big Boss de Snake’s Revenge atteint la limite en hauteur. Tous trois restent entièrement visibles à une échelle réduite.

## Vérifications

- Les 48 planches contiennent 288 poses distinctes, y compris après comparaison avec leurs reflets. La marge de découpe minimale est de 5 pixels autour des pixels d’opacité supérieure ou égale à 64 sur 255. Les poses ont été redessinées à partir des tenues du projet. Les accessoires et les appuis peuvent différer du dessin de repos.
- Les 48 duels sur les huit scènes couvrent les 960 commandes des deux côtés. Les 6 360 contrôles aux changements de phase comprennent 1 560 vérifications de la phase active. Le registre vérifie également les 46 752 instants de simulation.
- Les tests de présentation et de match contrôlent 960 séquences avec animations et autant avec les mouvements réduits. Pour chaque résolution, 348 associations entre pose, orientation et entrée ou retrait sont vérifiées dans le menu.
- La galerie hors ligne a été parcourue à 320, 390, 768 et 1 280 pixels de large. Les 18 dossiers du Versus ont été parcourus dans les deux sens sur huit largeurs, de 1 280 à 3 200 pixels.

Ces vérifications se lancent depuis la racine du dépôt, avec Chromium disponible. La dernière commande crée la galerie dans un dossier neuf.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/vigie/planches.mjs"
node "$D/vigie/dossiers.mjs"
node "$D/vigie/versus.mjs"
node "$D/vigie/duels.mjs"
node "$D/vigie/gestes.mjs"
node "$D/ressac/appuis.mjs" --vigie
node "$D/ressac/appuis.mjs" --vigie --hd
node "$D/sillage/parcours.mjs"
node "$D/sillage/cadrage.mjs"
node "$D/sillage/rapide.mjs"
node "$D/prisme/stature.mjs"
node "$D/vigie/galerie.mjs" /tmp/CQC-Vigie
```
