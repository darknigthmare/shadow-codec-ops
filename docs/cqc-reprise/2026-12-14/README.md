# CQC • Du choix du combattant au résultat

[Registre des animations](registre/README.md) · [Commandes et signatures](../2026-12-13/techniques/README.md) · [Chroniques](../2026-12-13/story/README.md)

## Provoquer en Versus

À l’arrêt, relâchez la garde et appuyez sur **1** pour J1 ou **2** pour J2. Sur manette, utilisez **Select** (bouton 8 en configuration standard). Sur petit écran, touchez **Provoquer** pour J1. Les touches du clavier sont indiquées dans le répertoire **Techniques** et suivent vos réglages.

La réplique dure 1,2 seconde. Marcher, sauter, attaquer, se protéger ou recevoir un coup met fin au geste immédiatement. Les deux joueurs peuvent provoquer ensemble. Il faut relâcher le bouton et laisser passer 2,5 secondes avant de recommencer. Les changements de combattant et de manche coupent la réplique. La pause interrompt le décompte.

Les 382 [répliques et indications de jeu](../../../public/cqc/src/cqc-repliques.js) sont écrites pour cette version. Le geste reste visuel et conserve les dix commandes, les dégâts, la défense et la jauge de chaque incarnation. Le bit 512 enregistre la demande dans les replays. Les enregistrements précédents restent lisibles et gardent leurs commandes.

## Poses et transitions

Les deux cadres de sélection sont indépendants. Une sortie libère la vignette précédente. Les planches compatibles fournissent une pose d’entrée. Pour les autres tenues, seul le cadre change. Le zoom, le remplacement rapide d’une tenue et la préférence de réduction des animations sont pris en compte.

En combat, 353 des 381 apparences de base du Versus habituel disposent des séquences dans les deux sens. Avec Parallaxe, le total passe à 354 sur 382. Les 25 assemblages et trois autres apparences gardent leur rendu courant. La réplique reste disponible. La prise en charge de chaque costume est détaillée dans le [classeur](registre/CQC-Animations-20261214.xlsx).

L’entrée, la provocation, la victoire, la défaite au temps, le K.-O., le nul et le résultat enchaînent les poses disponibles sur la planche de la tenue. Plusieurs profils partagent un rythme et certains gestes se répètent. La carte de résultat intervient une fois la scène de fin terminée. Les finishers existants sont conservés.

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
CQC_TERRAIN_SHEET=/tmp/terrain.png node "$R/terrain.mjs"
node scripts/test-cqc-versus-touch-20261212.mjs
node docs/cqc-reprise/2026-12-13/wardrobe/browser/review.mjs --terrain
node docs/cqc-reprise/2026-12-13/story/audit.mjs
node docs/cqc-reprise/2026-12-13/story/browser.mjs
```

Le contrôle de provocation simule le bouton de manette et pilote les images du jeu dans Chromium. Les tests de résultat et de récit accélèrent les manches ou simulent leur issue. Le contrôle des planches compare le fichier, le rectangle, le sens de chaque dessin et les pixels réellement affichés.
