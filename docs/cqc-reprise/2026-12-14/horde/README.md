# CQC Versus · Horde

[Collection Zombie](Zombie.xlsx) · [Registre du jeu](../registre/CQC-Animations-20261214.xlsx) · [Commandes](../registre/commandes-horde.csv) · [Dessins de repos](../registre/repos-219211f4.csv)

## Jouer

Dans **Versus**, choisissez un combattant, ouvrez le vestiaire, puis choisissez sa tenue Zombie. Certaines portent un nom propre. Pour Big Boss dans *Peace Walker*, cherchez **Décomposition — MSF**. Pour comparer deux époques d’un même personnage, changez de profil.

Dans la galerie hors ligne, ouvrez **Collection** et choisissez **Nouveautés**. Passez de la marche à la garde, retournez la vue, puis choisissez une technique. **Lire** rejoue les dessins au rythme du combat. Le ralenti au quart de la vitesse aide à voir les frappes dont le contact dure un seul temps de simulation. Le curseur parcourt aussi les dessins hors combat. Les vignettes WebP sont réduites pour la consultation. Le jeu charge les planches PNG.

## Ce que couvre le décompte

| Tenues Zombie | Avec gestes avant | Ajouts | Avec gestes après |
| --- | ---: | ---: | ---: |
| Archives | 148 | 185 | 333 |
| Autres tenues locales ou à la demande | 36 | 4 | 40 |
| Soldat XOF de l’hôpital, 1984 | 0 | 1 | 1 |
| **Ensemble** | **184** | **190** | **374** |

Les 374 tenues de la famille réunissent 2 944 dessins comptés dans le registre. Le maquillage officiel de Captain ajoute une fiche de sept dessins à la galerie. Il reste séparé de sa variante Zombie.

Huit créatures de *Survive* sont déjà infectées dans leur apparence d’origine. Ce sont Armored Wanderer, Big Mouth, Crawler, Frostbite, Mortar, Tracker, Wanderer et Wanderer Bomber. Elles figurent dans **Cas distincts** du classeur, hors du total des 374 tenues.

## Les 190 nouvelles animations

Chaque planche de 1 536 × 1 024 pixels comporte six dessins. De gauche à droite, la première rangée présente la marche, la garde et la posture basse. La seconde présente la frappe, l’impact subi et le K.-O. En combat, les dix commandes combinent ces poses pendant la préparation, le contact et la reprise. La durée des coups et leurs dégâts restent ceux du jeu. Une pose peut servir à plusieurs techniques.

Les 194 vues de repos antérieures sont conservées. Big Boss de *Peace Walker*, les Skulls Brume et Camouflage et Kaz de *MGSV* ont deux vues de repos dessinées. Les 190 planches d’action utilisent le reflet pour l’autre direction. La main qui tient l’arme et les accessoires asymétriques peuvent donc changer de côté. Deux incarnations, Augustine Eguabon et le Général de *Ghost Babel*, partagent déjà le même rectangle de repos. Elles gardent des planches de gestes distinctes.

Les 100 % correspondent aux six états, aux dix commandes et aux dix séquences par tenue. Ils ne mesurent ni la fidélité graphique ni le nombre de dessins intermédiaires. Les 11 tenues à la demande gardent leur mode de chargement dans le jeu. Une fois la galerie téléchargée, toutes ses fiches fonctionnent hors ligne.

## Refaire les vérifications

Depuis la racine du dépôt, avec les dépendances du projet et Chromium, exécuter les commandes suivantes. Le générateur de galerie utilise les sources référencées dans le registre. Un cache du registre peut être fourni en dernier argument pour travailler hors ligne.

```sh
H=docs/cqc-reprise/2026-12-14/horde
node "$H/planches.mjs"
node "$H/transitions.mjs"
node "$H/gestes.mjs"
node "$H/duels.mjs"
python3 -B "$H/collection.py"
node "$H/galerie.mjs" /tmp/Horde.html
node "$H/galerie-test.mjs" /tmp/Horde.html
```

| Vérification des nouveautés | Mesure |
| --- | ---: |
| Découpes distinctes | 1 140 |
| Vues de sélection sur 14 formats, côtés gauche et droit | 5 320 |
| Placements des poses pendant la sélection et le retrait | 18 592 |
| Débuts de match sur les deux emplacements | 380 |
| Séquences en mouvement normal et en mouvement réduit | 3 800 + 3 800 |
| Commandes de combat dans les deux sens | 3 800 |
| Vérifications des phases dont 6 230 au contact | 25 230 |

Pour répartir les duels, les bornes facultatives indiquent le premier match inclus puis le premier match exclu. Les plages `0 64`, `64 127` et `127 190` donnent ensemble le même parcours que la commande sans arguments. Chaque essai vérifie également le retour au costume d’origine puis à la tenue Zombie.
