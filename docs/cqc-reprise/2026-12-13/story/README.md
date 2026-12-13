# Chroniques, décors et galerie

Sur les 354 récits, 82 comportent chacun six tableaux dédiés. Les 492 tableaux comprennent les 486 peintures historiques et les six nouveaux plans du récit d’Amanda dans **Peace Walker**, *Les noms du sentier*. Les 272 autres récits utilisent 1 632 compositions associant un décor au personnage de l’incarnation concernée. Les 26 simulations supplémentaires conservent les couches du terrain de leur exercice.

Dans **Chroniques → Galerie**, chercher « Amanda » pour retrouver le récit. La première image sert de couverture. Les trois premiers tableaux suivent le groupe de guérilla sur le sentier, de son camp à la forêt. L’épilogue passe par le village et rejoint le camp au soir. Ces tableaux sont des illustrations du récit CQC.

Le module `chronicles-scene-links-v056.js` ajoute les décors à l’exécution, après les extensions du catalogue. Il réaffecte 312 compositions de 131 récits, dont la tour radio de l’épilogue de Cunningham sur la scène « Tour de transmission ». Parmi eux, 156 utilisent l’un des 18 nouveaux plans du bassin, des studios et des locaux militaires. Quinze cases d’atlas auparavant inutilisées retrouvent une scène. Trois autres restent visibles dans la galerie sans attribution à un récit précis, faute de correspondance assurée. Il s’agit de la promenade de Manhattan au soir et des deux épaves en mer et dans la vallée.

Dans **Chroniques → Galerie**, sélectionner **Décors seuls** pour parcourir les 148 lieux ou saisir leur nom. La galerie des récits montre une vignette du prologue. La relecture d’un prologue exige d’avoir lancé le récit et son épilogue reste verrouillé avant les huit victoires. En cours de lecture, **Illustration** affiche la composition complète et **Voir le décor seul** isole le fond. Les tableaux peints et les simulations n’ont qu’une vue.

## Vérification locale

Depuis ce dossier, avec Node.js 24, Playwright et Chromium disponibles, lancer les deux commandes suivantes.

```sh
node audit.mjs
TMPDIR=/dev/shm node browser.mjs
```

L’audit compare les 2 124 panneaux à leur version source, vérifie leurs chemins et contrôle que seuls les champs visuels ont changé. Il contrôle aussi la conservation des 486 tableaux historiques, les six PNG distincts du récit d’Amanda et la tour radio de Cunningham. Le test navigateur réemploie le serveur HTTP local de la passe du 12 décembre. La variable `CHROMIUM_PATH` permet de choisir le navigateur.

Le 13 décembre 2026, le test Chromium a validé la galerie de 380 parcours et les 148 décors aux largeurs de 320, 390, 768 et 1 280 pixels. Il a vérifié le changement de vue, le retour au récit, la conservation de la progression, le rendu des 52 panneaux de simulation, une composition pour chacun des 18 nouveaux décors et les six tableaux du premier récit. Il contrôle également la couverture, le prologue et la visionneuse d’Amanda, les six sources PNG affichées sur le canevas de son récit et la tour de Cunningham. Aucune erreur de page ni réponse HTTP en échec n’a été relevée pendant ce test. La conformité visuelle de l’ensemble des 2 124 panneaux n’a pas été inspectée individuellement.
