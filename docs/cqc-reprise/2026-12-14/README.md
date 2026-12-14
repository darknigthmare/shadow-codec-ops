# CQC • Du choix du combattant au résultat

[Registre des animations](registre/README.md) · [Commandes et signatures](../2026-12-13/techniques/README.md) · [Chroniques](../2026-12-13/story/README.md)

## Provoquer en Versus

À l’arrêt, relâchez la garde et appuyez sur **1** pour J1 ou **2** pour J2. Sur manette, utilisez **Select** (bouton 8 en configuration standard). Sur petit écran, touchez **Provoquer** pour J1. Les touches du clavier sont indiquées dans le répertoire **Techniques** et suivent vos réglages.

La réplique dure 1,2 seconde. Marcher, sauter, attaquer, se protéger ou recevoir un coup met fin au geste immédiatement. Les deux joueurs peuvent provoquer ensemble. Il faut relâcher le bouton et laisser passer 2,5 secondes avant de recommencer. Les changements de combattant et de manche coupent la réplique. La pause interrompt le décompte.

Les 382 [répliques et indications de jeu](../../../public/cqc/src/cqc-repliques.js) sont écrites pour cette version. Le geste reste visuel et conserve les dix commandes, les dégâts, la défense et la jauge de chaque incarnation. Le bit 512 enregistre la demande dans les replays. Les enregistrements précédents restent lisibles et gardent leurs commandes.

## Un geste propre à chaque incarnation

Dans l’onglet **Intentions** du [classeur](registre/CQC-Animations-20261214.xlsx), cherchez le nom du combattant, puis comparez deux épisodes. À Shadow Moses, Meryl hésite avant de remonter sa garde. À la tête de Rat Patrol, elle donne le rythme à son équipe. Le jeune Ocelot multiplie les défis brefs. Son incarnation de 2005 prolonge l’attente entre les gestes.

Les [382 fiches](../../../public/cqc/src/cqc-gestes.js) distinguent 356 attitudes inspirées d’un rôle ou d’un trait du récit et 26 extrapolations libres. Toutes les mises en scène sont des créations pour ce jeu. Chacune des dix situations possède 382 combinaisons distinctes d’ordre des gestes, de durée et de motif visuel. Les gestes corporels isolés peuvent être communs à plusieurs personnages.

| Moment | Mise en scène |
| --- | --- |
| Sélection et retrait | Le portrait sortant termine son geste dans son cadre. L’entrée suivante attend le décodage du bon costume. Les deux côtés gardent leur échelle et leur zoom. Les poses susceptibles de dépasser du cadre sont ignorées. |
| Introduction et provocation | Les changements de posture suivent le rythme de l’incarnation. La provocation s’interrompt à la première action du joueur ou au premier impact. |
| Victoire de manche, défaite au temps, nul et K.-O. | Les quatre réactions ont leurs propres gestes. Seul le K.-O. s’achève au sol. Les positions, collisions et résultats du moteur restent inchangés. |
| Résultat du match | Après la scène de fin, la carte montre la sortie du vainqueur. Une transmission avec indicatif et réplique représente les apparences incompatibles. |
| Conclusion du finisher | La préparation et le retour en position du vainqueur se personnalisent. Les contacts, les poses spéciales existantes, les accessoires et la réaction de l’adversaire restent prioritaires. |

Le [lecteur de séquences](../../../public/cqc/src/cqc-rituels-match.js) répartit les poses à 60 images par seconde. Les minuscules durent deux unités et les majuscules cinq. La lettre désigne le repos (`i`), la garde (`g`), la position basse (`c`), un pas (`w`), un geste de contact (`a`), l’action utilitaire (`u`), une réaction au choc (`h`) ou la chute (`k`). Le moteur lit les dessins de la tenue et du côté actifs. Il réduit la succession de poses aux dessins disponibles. Le réglage des mouvements réduits fige les postures et désactive les [24 effets](../../../public/cqc/src/cqc-motifs.js).

En combat, les séquences corporelles concernent 353 des 381 apparences de base du Versus habituel, 354 sur 382 avec Parallaxe, et 278 des 3 055 tenues alternatives. Les 25 assemblages et trois autres apparences de base conservent leur rendu actuel. Les tenues à pose fixe peuvent recevoir le motif et la réplique sans changer de silhouette. Ces enchaînements réutilisent les planches du projet. Le registre mesure les dessins disponibles à chaque étape, indépendamment des effets, des chargements et des limites du cadre.

## Trois tenues de terrain

Cherchez le nom de la tenue dans le vestiaire. Chaque tenue conserve son portrait de repos et ajoute six dessins sur une planche transparente de 1 536 × 1 024 pixels. Ils représentent la marche, la garde, la posture accroupie, l’action, l’impact et le K.-O. L’autre orientation est réfléchie. Plusieurs commandes peuvent utiliser la même pose.

| Incarnation | Tenue originale | Planche | Hauteur affichée au repos, en marche et en garde à l’échelle de référence |
| --- | --- | --- | --- |
| Paz, Peace Walker | Sauvetage en mer | [001](../../../public/cqc/assets/wardrobe-archive/terrain-actions-001.png) | 205, 205 et 204 px |
| Paz, Peace Walker | Pilote d’essai | [002](../../../public/cqc/assets/wardrobe-archive/terrain-actions-002.png) | 205, 205 et 205 px |
| Raiden VR | Évasion virtuelle | [003](../../../public/cqc/assets/wardrobe-archive/terrain-actions-003.png) | 204, 205 et 202 px |

Les [tenues de départ](../2026-12-13/techniques/terrain.json) reprennent les personnages des planches du projet fournies dans la passe 38. Les dessins d’action et les douze tableaux de *La chanson inachevée* et *L’exercice qui attend* sont des interprétations originales. Leurs silhouettes et accessoires peuvent varier. Le soldat à la guitare est une création pour la chronique de Paz.

## Refaire les contrôles

Exécuter depuis la racine du dépôt avec Node.js, Playwright et Chromium. Adapter les chemins au système. Définir la variable facultative `CQC_MATCH_PHOTOS` pour enregistrer les captures des duels dans un dossier existant.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
export CHROMIUM_PATH="$CQC_BROWSER_PATH"
R=docs/cqc-reprise/2026-12-14/rituels
npm run cqc:systems:check
node "$R/selection.mjs"
node "$R/match.mjs"
node "$R/provocation.mjs"
node "$R/finisher.mjs"
CQC_TERRAIN_SHEET=/tmp/terrain.png node "$R/terrain.mjs"
node scripts/test-cqc-versus-touch-20261212.mjs
node docs/cqc-reprise/2026-12-13/wardrobe/browser/review.mjs --terrain
node docs/cqc-reprise/2026-12-13/story/audit.mjs
node docs/cqc-reprise/2026-12-13/story/browser.mjs
```

Le contrôle du finisher de Meryl déclenche une fin de manche et suit les quatre phases à l’écran en mode normal puis en mode réduit. Le contrôle de provocation simule le bouton de manette et pilote les images du jeu dans Chromium. Les tests de résultat et de récit accélèrent les manches ou simulent leur issue. Le contrôle des planches compare le fichier, le rectangle, le sens de chaque dessin et les pixels réellement affichés.
