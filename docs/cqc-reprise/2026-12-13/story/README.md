# Chroniques, décors et galerie

Les Chroniques proposent 354 récits et 26 simulations de combat. Parmi les récits, 85 présentent trois tableaux de prologue et trois d’épilogue, soit 510 peintures. Les 269 autres utilisent 1 614 compositions associant un décor au personnage de l’incarnation concernée. Les simulations gardent les couches de terrain de leur exercice.

## Retrouver les illustrations

Dans **Chroniques → Galerie**, saisir le titre du récit ou le nom du personnage. La couverture reprend le premier tableau du prologue. Les quatre séries ci-dessous complètent les 486 peintures historiques. Elles illustrent les récits du jeu CQC.

| Récit | Incarnation | Parcours |
| --- | --- | --- |
| *Les noms du sentier* | Amanda, Peace Walker | Du camp de guérilla à la forêt, puis au village et au camp au soir |
| *Le fil resté au quai* | XOF Trooper, Ground Zeroes (1975) | Du quai de Camp Omega à l’escalier de service, puis retour au quai à l’aube |
| *La carte du mauvais port* | Solid Snake, Metal Gear sur NES | De la jungle d’Outer Heaven à l’abri de ravitaillement, puis retour en forêt après les épreuves |
| *La réponse laissée ouverte* | Virgil AT-9, Metal Gear Survive | De la console centrale au diagnostic virtuel, puis retour au sas du camp |

La galerie permet de relire un prologue dès le lancement du récit. L’épilogue se débloque après huit victoires. La commande **Illustration** permet de feuilleter le chapitre en cours sans avancer dans le récit. Dans une composition, **Voir le décor seul** isole le fond. Les peintures complètes et les simulations n’ont qu’une vue par plan.

## Décors

Le filtre **Décors seuls** permet de rechercher un lieu parmi les 148 décors. Le module `chronicles-scene-links-v056.js` réaffecte 357 compositions dans 147 récits. Cette passe corrige 46 plans, dont l’épilogue du pod Mammal qui montre désormais une bibliothèque d’archives. Cunningham retrouve la tour radio dans « Tour de transmission ». Les 18 nouveaux décors du bassin, des studios et des locaux militaires apparaissent dans 164 plans. Quinze cases d’atlas auparavant inutilisées retrouvent une scène. Les récits utilisent 654 des 658 cases du catalogue. La galerie conserve aussi les deux vues de la promenade de Manhattan, l’épave en mer et celle de la vallée. Aucun récit ne reprend ces quatre vues.

## Vérification locale

Depuis ce dossier, avec Node.js 24, Playwright et Chromium disponibles, lancer les deux commandes suivantes.

```sh
node audit.mjs
TMPDIR=/dev/shm node browser.mjs
```

L’audit compare les 2 124 panneaux à leur version source. Il vérifie les chemins, la conservation des 486 peintures historiques et les 24 PNG distincts des quatre séries. Il contrôle aussi la tour de Cunningham, les archives du pod Mammal et les six décors de Vamp. Seuls les champs visuels des panneaux doivent changer.

Le test Chromium réutilise le serveur HTTP local du 12 décembre. La variable `CHROMIUM_PATH` permet de choisir le navigateur. Il contrôle la galerie de 380 parcours, les 148 décors et la mise en page à 320, 390, 768 et 1 280 pixels de largeur. Il vérifie aussi le rendu des 52 panneaux de simulation, une composition pour chacun des 18 nouveaux décors, la tour de Cunningham, les archives du pod Mammal, les quatre lieux exclusifs à la galerie et les six tableaux du premier récit.

Pour chaque série du tableau, le test ouvre la couverture et les six plans, vérifie le feuilletage et le retour à la page initiale, puis relève les fichiers effectivement dessinés à l’écran. Il simule les résultats de huit combats dans une sauvegarde locale temporaire pour ouvrir l’épilogue. Ce test ne remplace pas une inspection visuelle individuelle des 2 124 panneaux.

Pour vérifier également les filtres, la reprise, le retour à la carte consultée et le verrouillage de la galerie pendant un duel, lancer `TMPDIR=/dev/shm node navigation.mjs`. Ce contrôle utilise un moteur de combat simulé.
