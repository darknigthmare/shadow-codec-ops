# Chroniques, décors et galerie

Les Chroniques proposent 354 récits et 27 simulations de combat. Parmi les récits, 96 présentent trois tableaux de prologue et trois d’épilogue, soit 576 peintures. Les 258 autres utilisent 1 548 compositions associant un décor au personnage de l’incarnation concernée. Les simulations gardent les couches de terrain de leur exercice.

## Retrouver les illustrations

Dans **Chroniques → Galerie**, saisir le titre du récit ou le nom du personnage. La couverture reprend le premier tableau du prologue. Les quinze séries ci-dessous complètent les 486 peintures historiques. Elles illustrent les récits du jeu CQC.

| Récit | Incarnation | Parcours |
| --- | --- | --- |
| *Les noms du sentier* | Amanda, Peace Walker | Du camp de guérilla à la forêt, puis au village et au camp au soir |
| *Le fil resté au quai* | XOF Trooper, Ground Zeroes (1975) | Du quai de Camp Omega à l’escalier de service, puis retour au quai à l’aube |
| *La carte du mauvais port* | Solid Snake, Metal Gear sur NES | De la jungle d’Outer Heaven à l’abri de ravitaillement, puis retour en forêt après les épreuves |
| *La réponse laissée ouverte* | Virgil AT-9, Metal Gear Survive | De la console centrale au diagnostic virtuel, puis retour au sas du camp |
| *Le plan qu’on peut emporter* | Malak, The Phantom Pain | Un bout de carton, une lampe de lecture et le choix du départ |
| *Le titre sur la liste* | Viscount, The Phantom Pain | De la liste du camp au témoignage pour les autres captifs |
| *La carte avec des absents* | Éclaireur Diamond Dogs, The Phantom Pain | Du relevé de terrain à la transmission des incertitudes |
| *Le cadre trop étroit* | Solid Snake, The Twin Snakes | De la caméra retournée au départ des techniciens par la voie dégagée |
| *Le nom sur l’écusson* | Mosquito, The Phantom Pain | De l’écusson décousu à la séparation sur la route côtière |
| *Le geste transmis* | Soldat MSF, Peace Walker | Du film d’entraînement au dojo laissé prêt pour la prochaine équipe |
| *La ville sur la table* | Volgin, Metal Gear Solid Δ | De la maquette illuminée de la forteresse à la dernière lampe sur la table |
| *Les coutures du retour* | Naked Snake, Metal Gear Solid Δ | De la sangle usée au bivouac au choix d’un nouveau passage en forêt |
| *La chanson inachevée* | Paz Ortega Andrade, Peace Walker | De la répétition sur le pont de Mother Base à la partition et au relevé de transmission dans sa cabine |
| *Le premier véhicule* | Roy Campbell, Portable Ops | De la cour des détenus au carrefour de San Hieronymo, puis à la clé confiée au camp provisoire |
| *L’exercice qui attend* | Raiden, entraînement VR de Metal Gear Solid 2 | Du compte à rebours bloqué à trois secondes à la pluie observée depuis la fenêtre du centre |

La galerie permet de relire un prologue dès le lancement du récit. L’épilogue se débloque après huit victoires. La commande **Illustration** permet de feuilleter le chapitre en cours sans avancer dans le récit. Dans une composition, **Voir le décor seul** isole le fond. Les peintures complètes et les simulations n’ont qu’une vue par plan.

## Décors

Le filtre **Décors seuls** permet de rechercher un lieu parmi les 148 décors. Le module `chronicles-scene-links-v056.js` réaffecte 333 compositions dans 137 récits. Dans l’épilogue du pod Mammal, on retrouve une bibliothèque d’archives. Cunningham retrouve la tour radio dans « Tour de transmission ». Les 18 nouveaux décors du bassin, des studios et des locaux militaires apparaissent dans 157 plans. Quinze cases d’atlas auparavant inutilisées retrouvent une scène. Les récits utilisent 720 des 724 cases du catalogue. La galerie conserve aussi les deux vues de la promenade de Manhattan, l’épave en mer et celle de la vallée. Aucun récit ne reprend ces quatre vues.

## Vérification locale

Depuis ce dossier, avec Node.js 24, Playwright et Chromium disponibles, lancer les deux commandes suivantes.

```sh
TMPDIR=/dev/shm node audit.mjs
TMPDIR=/dev/shm node browser.mjs
```

L’audit compare les 2 124 panneaux à leur version source. Il vérifie les chemins, la conservation des 486 peintures historiques et les 90 PNG distincts des quinze séries. Il contrôle aussi l’ordre des six plans de Campbell, la tour de Cunningham, les archives du pod Mammal et les six décors de Vamp. Seuls les champs visuels des panneaux doivent changer.

Le test Chromium réutilise le serveur HTTP local du 12 décembre. La variable `CHROMIUM_PATH` permet de choisir le navigateur. Il contrôle la galerie de 381 parcours, les 148 décors et la mise en page à 320, 390, 768 et 1 280 pixels de largeur. Il vérifie aussi le rendu des 54 panneaux de simulation, une composition pour chacun des 18 nouveaux décors, la tour de Cunningham, les archives du pod Mammal, les quatre lieux exclusifs à la galerie et les six tableaux du premier récit.

Pour chaque série du tableau, le test ouvre la couverture et les six plans, vérifie le feuilletage et le retour à la page initiale, puis relève les fichiers effectivement dessinés à l’écran. Il simule les résultats de huit combats dans une sauvegarde locale temporaire pour ouvrir l’épilogue. Ce test ne remplace pas une inspection visuelle individuelle des 2 124 panneaux.

Pour vérifier également les filtres, la reprise, le retour à la carte consultée et le verrouillage de la galerie pendant un duel, lancer `TMPDIR=/dev/shm node navigation.mjs`. Ce contrôle utilise un moteur de combat simulé.
