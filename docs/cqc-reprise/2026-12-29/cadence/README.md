# Cadence de combat

## Vérifier le son, le départ et le contact

Depuis la racine du dépôt, avec les fichiers de jeu présents, Playwright et Chromium installés, exécuter

```sh
node --test scripts/test-cqc-bruitages.mjs scripts/test-cqc-impacts.mjs
node docs/cqc-reprise/2026-12-27/optique/trajectoires.mjs
```

Le parcours des tirs utilise les fiches du vrai Versus avec Parallaxe activée. Il lit les deux orientations du duel. Le champ `age` de la munition et les pas de simulation commandent le dessin. Une munition préparée attend son départ. Un retour ou une réflexion repart avec un sillage dans le nouveau sens. Le repère d’impact est capturé avant le recul, la parade ou la disparition du projectile.

| Mesure locale du 29 décembre | Étendue du contrôle |
| --- | --- |
| Tirs | 664 commandes de 249 fiches, dont 240 rafales et une commande de brouillage |
| Son du départ | 1 652 départs au pas prévu sur 1 652 dans la série audio |
| Simulation des tirs | 1 328 comparaisons avant et après sur 121 827 pas, 3 304 départs dans les deux sens, aucune différence d’état observée |
| Orientation | 750 sorties d’arme dessinées, écart maximal au point de bouche du moteur de 0,000062 px |
| Sillages | 35 familles, 38 variantes contrôlées sur leurs 16 premiers pas |
| Impacts | 23 réactions, 404 étapes visuelles distinctes mesurées sur les 23 exemples |
| Dégâts | 2 811 commandes, deux directions et deux défenses sur un gabarit commun, 11 244 résultats sérialisés inchangés |
| Bruitages | 51 timbres distincts, 56 essais à douze voix simultanées sans écrêtage |
| Fins de combat | 1 524 séquences sonorisées, 5 227 déclenchements uniques malgré une seconde lecture de chaque phase |

Les variantes de sillage et les étapes d’impact comptent des rendus calculés entre les dessins. Le résultat de la série des tirs ne couvre pas à lui seul un ricochet ou un renvoi par parade. Les comparaisons de dégâts isolent le traitement du contact. Elles ne remplacent pas un match entier.

## Réglages en jeu

Le volume général et le volume des bruitages se multiplient. Le réglage à zéro reste muet. Le son attend un geste de l’utilisateur. Le jeu réutilise les tampons et prépare les effets usuels pendant les temps libres du navigateur. Les sons importés de Core restent prioritaires.

Versus, Arsenal, Core, AC!D et Revengeance partagent les modules de son, de vol et de contact. Veilbreak garde ses propres tirs et ses propres sons. Le mouvement réduit stabilise les effets. La suppression des éclairs laisse les dessins d’impact lisibles. Dans Veilbreak, les trois géants ont été rejoués dans les deux modes, avec et sans l’exercice sur les ouvertures. Les quatre relevés sont dans [le dossier des géants](../../2026-12-12/elevation/giants/).

Ces relevés utilisent Chromium et le rendu logiciel. Le contrôle numérique du mixage ne mesure ni la latence du haut-parleur ni le débit d’un téléphone physique.
