# VEILBREAK · Ombres de contact

La garde, le geste léger et la marche ont des positions de semelles différentes. Le module `battle-ground.js` dessine une ombre courte sous chaque appui visible. Le moteur garde la main sur les déplacements, les collisions et le moment où chaque pas se fait entendre.

Le client appelle `VeilbreakGround.draw(ctx, art.path, cell, h)` au centre des pieds, après avoir orienté le dessin de l’agent. La fonction renvoie le nombre de contacts. Elle accepte une cellule nulle pour la garde et renvoie zéro si la tenue ou la phase est inconnue. Les coordonnées sont exprimées en millièmes de hauteur pour accompagner le zoom. Le module conserve un seul dégradé par contexte graphique.

## Recalcul

Depuis la racine du dépôt, après toute modification des planches, des pivots ou des rectangles de pose, exécuter les commandes suivantes. Playwright utilise le navigateur installé par défaut. La variable `CQC_BROWSER_PATH` permet de sélectionner un autre exécutable Chromium.

```sh
node docs/cqc-reprise/2026-12-12/breakwater/ground/admit.mjs --write
node docs/cqc-reprise/2026-12-12/breakwater/ground/admit.mjs
node --test docs/cqc-reprise/2026-12-12/breakwater/ground/test.mjs
```

Le premier appel met à jour le tableau de coordonnées, le relevé `contacts.json` et la [planche des semelles de service](contacts.jpg). Le deuxième compare les coordonnées calculées aux données livrées. Chaque appui est contrôlé sur canevas aux hauteurs de 104 et 230 pixels dans les deux orientations.

## Portée

Le calcul lit le bas des silhouettes en transparence dans Chromium, durant la préparation des données. La bande couvre 2,7 % de la hauteur en marche et 4,5 % en garde ou pendant le geste léger, pour tenir compte de la perspective. Le calcul regroupe les crampons proches et distingue une ou deux semelles. Un second pied très près du sol peut donc projeter une ombre légère avant de toucher le sol. La frappe sonore reste synchronisée sur le changement d’appui du moteur.

Le test Node vérifie la position par rapport au rectangle que dessine `VeilbreakPoses.draw`, le changement d’échelle, la restauration du contexte et le comportement en l’absence de données. Le double de contexte de test ne fournit aucune fonction de lecture de pixels.
