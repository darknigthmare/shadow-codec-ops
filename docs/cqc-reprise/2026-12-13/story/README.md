# Chroniques, décors et galerie

Les 354 récits comprennent 486 tableaux dédiés à 81 récits et 1 638 compositions pour les 273 autres. Les compositions associent le décor au personnage de l’incarnation concernée. Les 26 simulations supplémentaires conservent les couches du terrain de leur exercice. Les nouvelles images représentent des lieux originaux. Les scènes composées ne constituent pas des peintures individuelles ni des reproductions à l’identique.

Le module `chronicles-scene-links-v056.js` ajoute les décors à l’exécution, après les extensions du catalogue. Il réaffecte 311 panneaux de 130 récits. Parmi eux, 156 utilisent l’un des 18 nouveaux plans du bassin, des studios et des locaux militaires. Quinze cases d’atlas auparavant inutilisées retrouvent une scène. Trois autres restent visibles dans la galerie sans attribution à un récit précis, faute de correspondance assurée. Il s’agit de la promenade de Manhattan au soir et des deux épaves en mer et dans la vallée.

Dans **Chroniques → Galerie**, sélectionner **Décors seuls** pour parcourir les 148 lieux ou saisir leur nom. La galerie des récits montre une vignette du prologue. La relecture d’un prologue exige d’avoir lancé le récit et son épilogue reste verrouillé avant les huit victoires. En cours de lecture, **Illustration** affiche la composition complète et **Voir le décor seul** isole le fond. Les tableaux peints et les simulations n’ont qu’une vue.

## Vérification locale

Depuis ce dossier, avec Node.js 24, Playwright et Chromium disponibles, lancer les deux commandes suivantes.

```sh
node audit.mjs
TMPDIR=/dev/shm node browser.mjs
```

L’audit compare les 2 124 panneaux à leur version source, vérifie leurs chemins et contrôle que seuls les champs visuels ont changé. Il vérifie aussi les 486 tableaux intacts. Le test navigateur réemploie le serveur HTTP local de la passe du 12 décembre. La variable `CHROMIUM_PATH` permet de choisir le navigateur.

Le 13 décembre 2026, le test Chromium a validé la galerie de 380 parcours et les 148 décors aux largeurs de 320, 390, 768 et 1 280 pixels. Il a vérifié le changement de vue, le retour au récit, la conservation de la progression, le rendu des 52 panneaux de simulation, une composition pour chacun des 18 nouveaux décors et les six tableaux du premier récit. Aucune erreur de page ni réponse HTTP en échec n’a été relevée pendant ce test. La conformité visuelle de l’ensemble des 2 124 panneaux n’a pas été inspectée individuellement.
