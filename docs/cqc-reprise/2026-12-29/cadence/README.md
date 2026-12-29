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

## Comment compter les poses

Une cellule est une région dessinée dans une planche. Une pose peut combiner plusieurs cellules et leurs articulations. Maintenir cette pose pendant quatre pas à 60 Hz dure environ 67 ms. Les résultats visuels ci-dessous se comptent séparément pour chaque commande, tenue et orientation. Ils ne mesurent ni le débit d’un écran physique ni un nombre de dessins inédits.

### Ressac

Le direct et le coude disposent de deux nouvelles planches de Parallaxe. Chaque sens a son propre encrage. Dans le duel joué au clavier, le direct montre six cellules distinctes en 23 pas théoriques, dont trois pas actifs. Le coude en montre huit en 49 pas, dont cinq actifs. Les cellules précédentes servent à la garde et au retour. Ressac passe de 38 à 50 dessins en comptant les deux sens. Les huit tenues de la série ont à présent 316 dessins. Le contrôle par touches observe le combat après sa première mise à jour.

### Machines du Versus

Le [relevé des assemblages](assemblages.csv) couvre 25 combattants, deux tenues supplémentaires, dix commandes et les deux directions. Les 540 séquences totalisent 28 038 pas, dont 27 996 états visuels distincts au sein de leur séquence. La mesure utilise le rendu Chromium du Codex à 840 × 780, lu à 210 × 195. La suspension, le bras, l’outil et la pointe ont leurs propres temps de départ et de rappel. Les 3 020 extrémités de phase vérifiées concordent entre Codex et Versus. Les 2 700 retours au même pas donnent les mêmes pixels.

Les vérifications des appuis portent sur les déplacements libres. Les 29 326 contacts consécutifs mesurés restent fixes à moins de 0,000001 unité. Les 200 départs de projectile gardent leur position et leur instant. Le plus grand écart angulaire de cette révision vaut 30,3° sur l’avant-bras éloigné du double Tripod en manteau, pendant les six pas de préparation du coup léger.

### Veilbreak

Le [relevé des duels](veilbreak.csv) suit dix commandes par silhouette et les phases supplémentaires des boss. Les 800 séquences des dix agents en huit tenues passent de 1 à 4 cellules et de 2 à 47 poses en médiane. Le maintien le plus long passe de 55 à 4 pas. Les 390 séquences humaines adverses passent de 2 à 49,5 poses médianes sur leur illustration initiale.

Les 410 séquences de machines passent de 51 à 53 poses médianes. Sur ce groupe, 107 en gagnent, 254 gardent le même nombre et 49 en perdent. Par exemple, la première phase du Rail Warden passe de 7 à 54,5. Les poses comptent ici les transformations des cellules arrondies au dixième de pixel, caméra et déplacement du personnage exclus. Les deux rotors vectoriels du Hover Lens ont été vérifiés séparément sur 515 pas. Les 83 408 états de simulation et les 276 pas de lancement observés concordent avant et après.

Dans le CSV, `horloge` donne les durées de préparation, de contact et de reprise. `temps` compte les pas rendus après mise à jour, `phase` le palier du boss, `gel` le plus long maintien consécutif. `calme` porte sur sept instants de contrôle en mouvement réduit.

Pour rejouer les contrôles ciblés depuis la racine du dépôt

```sh
node --test scripts/test-cqc-appuis-machines.mjs scripts/test-cqc-ressac.mjs scripts/test-cqc-veilbreak-posture.mjs
node docs/cqc-reprise/2026-12-27/optique/ressac.mjs --tenue=ressac
```
