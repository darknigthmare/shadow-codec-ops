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

### Les huit tenues de Parallaxe

Ressac, Nouvelle génération, Châssis cybernétique, Tenue de soirée, Dité, Totem animal, Mort-vivant et Châssis blindé ont chacun 86 dessins sur onze planches. Chaque sens a son propre encrage. Les 14 planches de direct et de coude avaient porté le total à 400 dessins. Les 24 nouvelles planches de prise, de capteur et de carabine ajoutent 288 dessins pour atteindre 688. La tenue de base de Parallaxe conserve sa série distincte.

| Commande | Préparation | Action | Retour | Dessins par côté | Poses rendues par côté |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direct | 7 | 3 | 13 | 6 | 9 |
| Coup de coude | 16 | 5 | 28 | 8 | 15 |
| Balayage | 13 | 4 | 24 | 7 | 20 |
| Prise | 9 | 2 | 35 | 7 | 18 |
| Leurre local | 30 | 1 | 27 | 8 | 20 |
| Rappel du leurre | 12 | 1 | 18 | 6 | 12 |
| Carabine | 18 | 1 | 29 | 9 | 19 |
| Décrochage | 8 | 10 | 18 | 7 | 17 |
| Trace optique | 22 | 1 | 28 | 7 | 17 |
| Croisement de trajectoires | 38 | 1 | 34 | 12 | 31 |

Le test des images sources parcourt chaque phase des dix commandes à 60 Hz. Il retrouve tous les nouveaux dessins en jeu. La pose active reste celle du contact ou de l’émission à l’instant prévu. Le décrochage se poursuit pendant le déplacement. Pour les collisions et les limites de l’arène, le moteur conserve la silhouette de référence de chaque phase.

Dans le Codex, les 160 séquences couvrent 7 296 pas. En additionnant les signatures propres à chaque séquence, on passe de 2 080 à 2 848 poses en mouvement normal. Les 720 retours sur une position passée retrouvent la même vue. Le contrôle en mouvement réduit compte 1 232 vues. Aucun contact avec le cadre dans les deux séries. Certaines poses de garde ou de repos servent à plusieurs commandes.

En duel au clavier, le premier état observable arrive après un pas. Les huit tenues et les deux côtés représentent donc 7 136 pas observables. Les deux opérateurs s’écartent pour le contrôle du tir complet, car à distance de départ les balles interrompent le rangement de la carabine. Un essai distinct mesure la sortie réelle de la balle. Sur les huit pas suivants, le point de bouche et son angle sont projetés depuis le dessin de recul. Le test vérifie 256 alignements en classique et en nouvelle génération, ainsi que l’extinction de l’éclair si cette option est désactivée.

Les canons des 24 variantes de Tank Box ont aussi été rejoués après l’ajout des articulations. Les 384 scénarios Canvas et les 384 scénarios WebGL donnent des relevés identiques à leur référence. Les 1 536 départs et impacts et les 10 624 vues contrôlées gardent un écart de pointe inférieur à 0,000024 pixel.

```sh
node --test scripts/test-cqc-ressac.mjs
node docs/cqc-reprise/2026-12-27/optique/ressac.mjs --maree
```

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

## Appuis et tempo à 60 pas par seconde

Un **dessin** désigne une région d’une planche. Une **pose** associe un dessin à la position de ses pièces. Une **vue** est le résultat peint, comparé à cadrage constant dans le Codex. Plusieurs pas peuvent conserver une même pose, y compris au contact ou pendant une interruption. Une hausse du nombre de vues ne mesure ni les performances du GPU ni le nombre de nouveaux dessins.

### Attaques et appuis

- Le Versus et le Core lisent les repères par empreinte de planche et rectangle. Le registre de la première passe compte 30 765 cellules réparties en 4 779 groupes sur 4 668 planches distinctes pour la taille, le col, l’avant-bras et les éléments suspendus. Les ajouts de Parallaxe portent ce registre à 31 137 cellules sur 4 706 planches distinctes. Les pivots suivent le sens du dessin. Les figures, les armes et les fils utilisent leurs points d’attache propres.
- Les jambes utilisent un transfert de poids quand les deux appuis sont séparables. Le solveur à deux segments conserve les longueurs et verrouille les chevilles. Les repères couvrent 8 015 cellules de 1 884 tenues. 7 017 de ces dessins disposent en plus de lignes de coupe inclinées sur 8 683 genoux. Une posture sans séparation fiable garde sa base solidaire.
- Sur 48 090 rendus de ces cellules, les pixels aux semelles sont les mêmes que dans le rendu neutre de la cadence. Par rapport à la source brute, 26 des 149 contrôles rapprochés diffèrent déjà par l’échantillonnage du rendu neutre. La ligne de contact ne change pas. Le contrôle numérique de continuité porte sur 777 455 positions. La planche de Cunningham a permis de rectifier 23 plis sur 16 poses.
- Les machines et créatures ont deux registres spécialisés, 3 050 cellules d’archive et 735 cellules des séries dessinées. Les cartons utilisent le pli de la coque et laissent les appuis au sol. Sur Tank Box d’origine, les vues du léger, du lourd, de la commande avant, de la spéciale et du super passent respectivement à 9, 13, 17, 22 et 27 vers la droite. Les armes en rafale retrouvent leur pose de référence aux départs de coup.
- Sur les 27 assemblages, l’écart angulaire maximal entre deux pas du double trépied en manteau descend de 30,3 à 23,0 degrés. Celui du modèle nain descend de 26,4 à 22,8 degrés. Les 540 séquences conservent leurs 28 038 pas et leurs 200 départs. Le relevé antérieur `assemblages.csv` reste disponible comme référence.
- Le premier contrôle du Codex en mouvement normal couvre 40 tenues dont les neuf cartons, soit 800 séquences et 39 694 pas. On compte 13 034 vues en additionnant les signatures propres à chaque séquence, au moins neuf par séquence, et 3 838 retours sur une position passée. Aucun contact avec le cadre. Le réglage du super à visière ouverte et celui de la commande arrière de Little Gray déplacent la caméra, à échelle constante. Le contrôle des deux tenues entières passe sur 1 906 pas.

### Trois autres terrains de combat

Dans le **Core**, la posture suit le temps propre du combattant, y compris lors des chocs et des pauses. Une action très courte retrouve son dessin d’entrée disponible dès la première mise à jour. La comparaison de développement sur 94 combattants de base et 2 214 séquences donne 2,75 puis 11,62 configurations de dessin par séquence en moyenne. Les configurations comptent les paramètres articulés au centième. Les 103 164 pas de simulation et 748 départs concordent. Un contrôle de rendu séparé couvre 30 séquences en navigateur et les quatre moyens de réduire le mouvement.

Dans **l’Arsenal et les défis**, le pilote dissocie ses appuis, son geste et son arme. Les articulations de veille ont leur horloge propre et libèrent les pièces pendant le tir. COCOON oriente les batteries, Gander ses tourelles et Battle Gear son viseur. Le radôme de REX cesse de pivoter à sa destruction. Les deux grilles de refroidissement d’EXCELSUS et du bulldozer utilisent les ailettes de leurs dessins. Arsenal Gear conserve ses trappes fermées au repos pour réserver leur ouverture au signal d’attaque.

Les 835 séquences d’opérateur et 142 attaques de machine contrôlées présentent plusieurs poses. Le suivi des six veilles sur 96 pas en mission donne de 45 à 96 états de rendu et 12 images distinctes sur 12 prises espacées pour chaque machine. Sur les sept missions de comparaison, 50 347 matrices et 84 vues proches du contact conservent les repères attendus. Les pilotes de test terminent les 35 missions en 64 519 pas et les 12 parcours supplémentaires d’EXCELSUS en 16 397 pas.

Dans **Veilbreak**, les contours des manches, du gant, de la cape et de la botte suivent mieux les articulations. Les mesures d’ouverture, de collision et de géométrie des arènes ont été rejouées. Le contrôle de la salle d’entraînement couvre 16 formats, 80 présentations et 360 images.

### Reproduire les mesures de cadence

```sh
node --test scripts/test-cqc-cadence.mjs scripts/test-cqc-cadence-machine.mjs scripts/test-cqc-transfert.mjs scripts/test-cqc-cadence-core.mjs scripts/test-cqc-arsenal-gestes.mjs scripts/test-cqc-appuis-machines.mjs
mkdir -p captures
CQC_CAPTURE=captures node docs/cqc-reprise/2026-12-27/optique/variantes.mjs 0 8 --complet --strict --base --cadence
```

Le dernier appel couvre les huit premiers combattants et produit `cadence-all-0-8.jsonl`. Décaler les deux bornes de huit jusqu’à 382 pour couvrir le registre. Le mode normal mesure chaque pas sur le canevas de la fiche, relève les vues sur un échantillon de 84 × 78 pixels et rejoue des positions dans l’ordre inverse. La mesure en mouvement réduit reste disponible en retirant `--cadence`.

## Lire et entendre les tirs

### Préparation

Dans Versus, le signal sonore et la fermeture du réticule se produisent ensemble, de six à onze pas avant le contact selon la durée de préparation. Le repère de la lame suit la portée du premier au dernier pas actif. Un missile guidé indique seulement son axe initial sur un horizon maximal de 22 pas. L’avertissement s’arrête au départ, à l’interruption ou au changement de technique. Le mouvement réduit conserve le trait et fixe le réticule.

Le contrôle en navigateur porte sur 191 tenues et 37 commandes avec avertissement. En comptant chaque côté, 642 axes de tir et 22 portées de lame sont vérifiés. Les 32 022 mesures de préparation et 5 976 rendus comprennent les deux orientations et le réglage de mouvement réduit. Le premier projectile est mesuré **au moment de la création**, avant le guidage ou la gravité. L’écart maximal observé sur sa position et sa direction est nul. Le contrôle de la lame compare la géométrie des zones actives.

### Vol, renvoi et armement

Les 664 commandes de lancer et de brouillage du registre ont été rejouées dans les deux sens. Les 1 328 essais conservent les mêmes états de simulation sur 126 318 pas et 3 304 départs. La traînée raccorde désormais les 16 ricochets et 14 retours auparavant invisibles à l’inversion. Lors des 302 rebonds au sol, la partie entrante reste attachée au point de contact puis se dissipe. Le sol sec, la neige, la poussière et la pluie donnent des réactions différentes. Un renvoi conserve le dessin de l’objet et change l’attribution de la touche.

Les 33 commandes de piège conservent leurs zones et leurs délais sur 13 518 pas. Deux utilisent leurs dessins propres. Les 31 autres ouvrent leurs appuis à l’armement. Sur 2 112 rendus échantillonnés, le nombre de rectangles de secours passe de 1 984 à zéro. Les fragments du brouilleur suivent les événements de coupe en temps réel. Pour retrouver les fragments dans une relecture, il faut rejouer l’événement.

### Son et éclairage

La banque Web Audio de Versus passe de 51 à 71 timbres procéduraux. Aux 18 charges déjà présentes s’ajoutent 53 repères de préparation ou de verrouillage. La comparaison des états finaux couvre 665 essais, lame incluse. Le relevé par commande retrouve les 1 652 départs au pas attendu. L’impact dans le décor, le renvoi et l’interception suivent la position du contact.

Le calcul des matières économise des lectures de pixels sur les lignes peu occupées. Les contrôles numériques couvrent 672 configurations. Sur le banc isolé de l’éclairage réduit, le temps médian d’attaque passe de 7,03 à 5,61 ms et celui de l’explosion de 7,15 à 5,90 ms. En jeu complet, seuls 17 blocs sur 24 sont plus rapides sur ordinateur et 14 sur 24 au format mobile émulé. Certaines médianes de marche et d’attaque sur mobile régressent. Ces mesures en navigateur logiciel ne garantissent pas 60 images par seconde sur téléphone.

```sh
node --test scripts/test-cqc-visee.mjs scripts/test-cqc-bruitages.mjs scripts/test-cqc-projectile-rebonds.mjs scripts/test-cqc-optique-matieres.mjs
mkdir -p captures
CQC_CAPTURE=captures node docs/cqc-reprise/2026-12-27/optique/visee.mjs
```

## Signaux de combat de Veilbreak et du Core

Dans Veilbreak, le tir, la traînée, le point de contact et le son suivent le même événement. Un lest marque son demi-tour. Le grappin déploie son crochet. Un tir intercepté donne deux éclats séparés. Quand une action est interrompue, sa préparation disparaît avec elle. Le premier et le deuxième changement de phase des vingt boss ont des signaux différents. Les réglages de mouvement réduit ou sans flash gardent les informations de fusée et écartent les nouveaux effets lumineux.

| Contrôle de Veilbreak | Résultat |
| --- | --- |
| 50 profils, 53 commandes, 93 départs | 17 timbres au lieu de 7, 17 traînées distinctes au lieu de 11 |
| Annonce avant le tir | 47 commandes longues ou de précision et les ruées de 11 machines |
| Deux tirs rapprochés de Switchback | Les deux départs sont audibles à 100 ms d’intervalle même sur huit pas rattrapés |
| Contact de 13 types sans fusée dans les deux sens | 26 points au bord de la cible, 208 états du signal |
| Deux seuils de 20 boss, deux orientations | 80 transitions, 1 576 images locales sur 1 576 pas actifs |
| Géants | 12 duels, 35 820 pas sur les quatre parcours de contrôle, dont un en mouvement réduit |

Les images locales sont les empreintes des pixels de l’effet seul, comparées au sein de chaque séquence. Les volumes, la direction et les timbres sont calculés dans la banque Web Audio du jeu. Les 324 essais de charge entre 32 et 96 kHz ne montrent pas d’écrêtage.

Dans le Core, le registre du mode intégré contient 66 éléments et celui du défi autonome en contient 64. La vérification contrôle les deux machines nécessaires dans chaque registre et leurs paramètres. Les deux opérations AC!D peuvent se lancer sans que les autres entrées invalident leur pilote.

Le son conserve la priorité des échantillons chargés par le joueur. Les tirs déclenchés puis détruits au contact pendant un seul pas ont désormais le timbre de leur arme. Sur les 95 combattants de base à deux distances, le contrôle couvre 380 commandes et 302 tirs. Il ne reste aucune des 68 erreurs de timbre repérées au contact. Sur quinze boss, les 88 alertes, 243 pas de création de dangers et 36 explosions se font entendre. Les vérifications ciblées du Core en navigateur ont écarté les trois galeries hors parcours. La page autonome AC!D a été chargée intégralement.

```sh
node --test scripts/test-cqc-veilbreak-echos.mjs scripts/test-cqc-veilbreak-relief.mjs
node --test scripts/test-cqc-acid-registre.mjs scripts/test-cqc-core-bruitages.mjs
```

## Lire et entendre les machines

Les 35 machines de l’Arsenal utilisent leur portée et leur orientation réelles pour prévenir le joueur. Sur les 111 attaques, 107 avertissements ont évolué. Les quatre canons possédaient déjà leur propre affichage. Les 111 avertissements sont lisibles sur la prise à 640 × 360. Le choc se place à la première intersection avec le volume atteint. Les tests comparent les deux règles de collision du jeu sur 1 920 segments.

| Zone | Séquences rejouées | Pas par version | Contrôle |
| --- | ---: | ---: | --- |
| Arsenal | 111 | 7 748 | États de combat identiques à chaque pas |
| AC!D et Revengeance | 15 | 1 350 | RAY annonce les 78 unités de hauteur du rayon. Le rail et les missiles ont un préavis. |
| Mêmes duels depuis le Core | 15 | 1 350 | Sur les 14 contacts, mêmes dégâts et mêmes 33 éléments d’effets |
| Autres géants du Core | 22 | 4 787 | Les 18 anciens cadres de chute disparaissent après la dernière munition. |

La projection d’un missile est limitée à son trajet rectiligne et à sa durée restante. Le joueur peut encore l’intercepter. La commande de mouvement réduit garde la lecture de la menace, sans la faire pulser.

Les deux pilotes AC!D du Core reprennent les corps et les postures de leurs salles autonomes, à 82 pixels au repos. Les trois rencontres de Revengeance gardent leur équipement de chapitre et ses gestes à environ 102 pixels. Les commandes de reprise restent accessibles pendant le rechargement. Un décodage tardif de l’ancienne salle ne peut plus changer de pilote.

Sur 71 séquences de ces cinq combats, 2 965 pas gardent les mêmes états et volumes avant et après. La somme des images distinctes par séquence passe de 118 à 2 780. Ce total compte des rendus de pièces articulées. Les quatre arrêts sur défaite restent fixes. La réduction du mouvement fige bien les 213 prélèvements de contrôle. Les contrôles ciblés du Core ont omis les galeries hors parcours.

Les cinq nouveaux timbres d’Arsenal et des salles autonomes demandent ensemble 227 840 octets de son mono une fois tous chargés. Sur les séquences d’essai, 36 contacts ne sonnent plus en double. Les trois tirs du Harrier aux pas 40, 43 et 46 conservent leurs intervalles de 50 ms même quand le navigateur rattrape quinze pas. Les 24 981 relectures d’un état déjà sonorisé sont silencieuses. Six chargements à froid et 85 mélanges de charge à pleine puissance ont servi à contrôler la pause, la sourdine, la reprise et les crêtes.

```sh
node --test scripts/test-cqc-machines-alertes.mjs scripts/test-cqc-pilotes-core.mjs scripts/test-cqc-bruitages.mjs
```

## Portrait, repos et gestes de manche

Les entrées et sorties suivent le choix de chaque côté. Le portrait sortant reste visible tant que le remplaçant attend son image. Changer de tenue, faire pivoter le téléphone ou revenir sur le même combattant ne réactive pas un chargement périmé. Les gardes et accroupissements réutilisent les articulations de la tenue choisie.

Le banc de sélection a inclus une réponse retardée de 900 ms et dix-huit changements à 84 ms d’intervalle. La surface du calque entrant à la première mesure passe de 0 à 132 069 pixels opaques ou partiellement opaques, fond compris. Sur quatre combattants, la somme des images distinctes par groupe passe de 5 à 73 à l’entrée et de 7 à 26 au retrait, hors caméra, fond et motif. Chaque groupe conserve son dessin source.

Les introductions, provocations et fins de manche gardent les mêmes décisions, durées et cellules aux 461 360 pas comparés. Sur quinze apparences et 105 séquences, la somme des vues distinctes par séquence hors motifs passe de 608 à 2 934 pour les mêmes 9 480 pas. Sur ces quinze apparences, la plus longue tenue du même rendu vivant descend de 56 à 9 pas. Sur l’inventaire de 5 110 séquences, la plus longue tenue des mêmes instructions de pose descend de 60 à 9 pas. Ce second relevé porte sur les ordres du moteur, avant affichage.

Les 4 802 repères de repos s’ajoutent uniquement aux cellules absentes des repères de combat. Ils comprennent 2 857 attaches de col et 40 attaches de marionnettes sur vingt dessins. Le moteur réserve ces repères au repos, y compris lors de la lecture dans le Codex. Il laisse la priorité aux mouvements des armes, aux gestes de manche et aux assemblages dédiés. La période du curseur suit celle de la tenue.

Les 27 assemblages ont été repris à part. Sur les deux faces, le nombre de vues au repos qui changent au fil du temps passe de 22 à 27 tenues. Les 54 côtés donnent 21 poses sur les 21 instants échantillonnés. Le mouvement réduit fige les mécanismes indépendants, y compris depuis les préférences du Codex et du Versus. Les 6 440 demandes hors repos restent identiques. Une pose désigne ici un rendu à l’écran, plusieurs poses pouvant partager le même dessin.

Pour contrôler un lot du Codex, les bornes du dernier appel sont des indices, fin exclue. Sans bornes, il parcourt tout l’effectif. L’option `--selection=choix.json` accepte une liste de clés `uid:tenue`.

```sh
node --test scripts/test-cqc-rituels-mouvement.mjs scripts/test-cqc-respiration.mjs scripts/test-cqc-veille-machines.mjs scripts/test-cqc-repos-reduit-machines.mjs
node docs/cqc-reprise/2026-12-27/optique/repos.mjs 0 16
```

Le [contrôleur P50 de Fenrir](fenrir-p50-controller.txt) garde les octets du relevé initial. Le test d’archives contrôle leur empreinte et celle du script actif dans le manifeste. En mouvement normal, les deux contrôleurs donnent les mêmes articulations, les mêmes quatre appuis et la même visée sur 120 pas de chaque côté. Le mode réduit fige le balancement au repos sans arrêter le temps de simulation.

## Pas, sons de manche et retombées

Le portrait sortant libère sa place et l’arrivée sonne au premier geste chargé. Un changement annulé ne joue plus le signal en attente. L’entrée, la provocation, la prise et la réception ont des repères distincts. En fin de manche, un K.O., le temps écoulé et une égalité ont chacun leur signal. Le relais d’équipe reste silencieux si le combat se termine au même instant.

Dans le Core, le pas lit le déplacement du combattant. L’appui articulé suit le cycle du corps. Sur les boucles de deux à quatre dessins, l’écartement de la silhouette dans les 7 % inférieurs donne une estimation de l’appui par côté. Le contrôle de 780 boucles sur 752 feuilles a relevé 2 402 franchissements du repère sur trois passages. Il ne valide pas à l’œil toute l’anatomie. Le blocage par un mur, le recul subi et les redessins du même instant ne créent pas de pas.

Les 16 nouveaux timbres s’ajoutent aux 80 précédents, dont les signaux PCM restent identiques. Une fois tous demandés, les nouveaux sons occupent 387 840 octets en mémoire mono à 32 kHz. Les 101 mélanges de charge à douze sources gardent une crête inférieure à 0,866. Le duel au clavier du Core conserve la même empreinte sur 448 instants de jeu. Sur le pont du Versus, les deux pas sonnent aux instants 114 et 125, le K.O. aérien au pas 152 et sa réception au pas 155. Les réglages de volume, de sourdine et de mouvement réduit s’appliquent aux accentuations.

### Contacts et sol

Le décor conserve le dernier segment du tir jusqu’au point de contact après sa disparition. Dix-huit cadrages d’effets de contact séparent mieux les dessins voisins. Les explosions directes éclairent la scène et déclenchent un panache. Les débris rebondissent puis ralentissent à la hauteur du sol.

| Contrôle | Résultat observé |
| --- | --- |
| 1 033 combats relus dans Chromium | États de jeu finaux identiques, dont 872 prises et 26 projections verticales |
| 53 tirs de roquettes à plusieurs distances | 22 impacts directs avec lumière et panache au point d’impact |
| 3 456 images de particules | 26 384 sommets sous le sol avant, aucun sur les 174 496 sommets après |
| 69 envois WebGL2 | Un appel par envoi, 7 420 sommets identiques à ceux de Canvas |
| Sauts de 382 combattants sur 141 terrains | 764 impulsions au pas 1, 764 réceptions au pas 34, 764 états finaux identiques |
| 146 comparaisons des gerbes de saut | 14 592 sommets identiques sur les deux moteurs, aucun sous le sol |

Le balayage des 764 duels précède le réglage final des pièces mécaniques et des couleurs. Les 146 comparaisons précèdent la dernière retouche de rotation et de couleur des pétales. Sur la révision retenue, les 100 scénarios ciblés couvrent 66 fins de manche aériennes, 32 interruptions par une frappe et deux appels d’assistance. Les 34 comparaisons d’images montrent les 22 projections attendues et les douze autres paires restent identiques. Les pièces exposent des appuis lisibles dans 22 des 46 orientations du catalogue natif de machines. Sans donnée d’appui, la carrure donne une estimation.

Les essais ont utilisé Chromium et SwiftShader pour WebGL2. La médiane de calcul du tir simple hors dessin passe de 4,15 à 3,82 µs. Celle d’une explosion basse avec sa gerbe passe de 7,45 à 10,06 µs. Le surcoût dépend des particules visibles et ces mesures sur un hôte partagé ne permettent pas de prédire une cadence sur téléphone.

```sh
node --test scripts/test-cqc-marche-core.mjs scripts/test-cqc-bruitages-rituels.mjs scripts/test-cqc-retombees.mjs scripts/test-cqc-receptions.mjs
```

### Vérification des appuis et des collisions

Sur les 94 originaux et les 21 costumes à plusieurs dessins du Core, les deux orientations couvrent 10 164 pas de simulation et 626 cellules visitées. Le contrôle Node suit les cellules, les dimensions déclarées des planches et les appels du son, sans interpréter les pixels. Les 596 appuis audibles excluent douze contacts de patins et de plate-forme. Les 920 images de garde n'ont déclenché aucun pas. Les marches à un dessin vérifient la feuille et le rectangle de la tenue avant d'appliquer le cycle.

Les douze parcours des géants de Veilbreak couvrent 35 336 pas dans le navigateur, sur le terrain, aux collisions et pendant les ouvertures avec et sans mouvement réduit. Les quatre relevés des géants comportent les empreintes des scripts d'impact actuels.

## Appel, suspension et réception

Le saut se règle sur la vitesse verticale du jeu. Les trois directions du Versus gardent les mêmes 33 pas en l'air et reprennent contact au pas 34. Les deux moteurs utilisent 19 poses de référence par envol. Un dessin source peut servir à plusieurs poses. Le bassin, les genoux, les chevilles et le matériel ont leurs propres articulations. Les machines gardent leurs points d'attache et les poses simplifiées respectent le réglage de mouvement réduit.

Le relevé réunit 2 704 variantes à un seul dessin de marche, 710 fiches à plusieurs dessins et 27 assemblages. Les 738 repères supplémentaires s'appliquent aux rectangles de saut correspondants. Les commandes, les attaques et le déplacement du combat conservent leurs horloges. Les coups en l'air gardent la priorité sur le saut libre.

### Comment vérifier

Dans le dossier des combattants, ouvrir une tenue puis choisir **Saut**. Sélectionner **Recul**, **Vertical** ou **Avance**. Les trois repères placent le curseur au départ, au sommet et à la réception. Le bouton **Retour au geste** restitue la technique et son image précédente. **Agrandir** masque le dossier. Échap le rétablit, les flèches changent l'image, Début et Fin rejoignent les bornes, L contrôle la lecture. La vitesse minimale est le huitième de la cadence de jeu.

| Contrôle | Observation |
| --- | --- |
| 18 formats entre 280 et 1 366 pixels de large | La scène tient à l'écran aux trois repères. Les 17 commandes testées restent accessibles, sans chevauchement. |
| 82 apparences de 62 combattants, deux côtés et trois trajectoires | 25 092 images, aucun dessin vide ou coupé. Les 2 460 retours au curseur retrouvent les mêmes images. |
| 164 vues après retrait du déplacement de la caméra | De 16 à 26 silhouettes distinctes, médiane de 19, dont 155 vues à 19. |
| 22 corrections des articulations de marche et de saut | 36 images de marche par côté. Le pied reste entre −2 et +2 pixels du sol. Les 704 vues de sélection étroite restent cadrées. |
| 25 originaux mécaniques et deux variantes rétro | Sur 162 vols du test spécialisé, 62 silhouettes restaient immobiles auparavant. Les 156 vols ordinaires présentent 19 poses. Les six du Hammerhead atteignent 26 rendus avec le rotor indépendant. |
| 6 440 comparaisons de poses et matrices hors saut | Les 23 assemblages du moteur commun retrouvent leur trajectoire d'origine. |

La mesure spécialisée a utilisé une page de contrôle allégée dans Chromium, avec les moteurs et les dessins du jeu. Le passage sur 82 apparences utilise le véritable dossier à l'écran. Il comprend les commandes de retour et les poses centrées, au-delà des images visibles d'un vol. Il ne valide pas à lui seul l'ensemble des incarnations et des costumes. Les contrôles de contours sur les 2 711 montages directionnels relèvent encore quelques petits îlots et recouvrements près des articulations repliées.

### Pas mécaniques et accessoires

Les poignées de l'arme de Khamsin suivent les deux mains. Les pivots de la botte en appui dans Core glissaient de près de quatre pixels par pas. Après réglage, les 113 déplacements par face restent sous un millième de pixel sur les repères des dessins. Sur 1 132 pas de jeu, les 22 séquences Core gardent la même empreinte et les 878 matrices hors marche et envol restent identiques. Les 24 assemblages relus dans les deux sens ont fourni 767 appuis, dont 235 accents audibles sur 13 profils avec jambes. Trois timbres supplémentaires portent la banque à 99 sons.

Le préchargement des accessoires de scène est indépendant de l'ouverture du combat. Les dessins qui arrivent après les trois premières secondes remplacent le rendu vectoriel dès leur réception, même pendant une pause. Le contrôle a simulé des réponses tardives, dont deux à 4,3 et 6 secondes.

```sh
node --test scripts/test-cqc-envol.mjs scripts/test-cqc-envol-machines.mjs scripts/test-cqc-appuis-porteur.mjs scripts/test-cqc-degats-decor.mjs
node docs/cqc-reprise/2026-12-27/optique/commandes-air.mjs
node docs/cqc-reprise/2026-12-27/optique/envol.mjs 0 8
```

Omettre les deux bornes pour parcourir les 382 combattants. L'option `--cadres` relève les limites de l'image. Le mode complet vérifie aussi la lecture à rebours. La variable `CQC_CAPTURE` désigne un dossier existant qui recevra les mesures.

## Marches, tirs et son dans le dossier

Les commandes **Effets** et **Écoute** s'activent séparément dans le dossier d'une tenue. Les effets suivent la même horloge que le geste. Au ralenti, le coup part à son image et garde le timbre enregistré par le mélangeur du jeu. Le curseur et la pause restent muets. La fermeture coupe le mélangeur de consultation. Les préférences du match restent intactes.

Le dessin du combattant et celui de l'arme forment l'image principale. Les lignes de visée, flammes, projectiles et balayages occupent un calque indépendant qui attend la fin du chargement des textures. La lecture du corps ne s'arrête jamais pour ce chargement. La galerie et ses mesures de silhouette gardent l'image principale. L'option sans flash retire les éclats ajoutés. Une flamme déjà peinte sur une planche reste visible.

### Repères de contrôle

| Essai | Résultat |
| --- | --- |
| 382 combattants, dix techniques et deux directions | 7 638 gestes admis par le moteur de consultation. Il manque la cible étourdie nécessaire aux deux projections conditionnelles de Raiden. |
| 1 328 trajectoires avec géométrie complète dans Chromium | Les 3 304 départs observés conservent leurs instants du Versus. Les douze roquettes du Slider sont présentes. |
| 61 dessins de tir historiques | 50 canons localisés dont sept avec une flamme peinte. Les onze autres conservent le projectile sans ajouter de flamme sur une main vide. L'observateur de recul prend la matrice du bras à l'instant du tir. |
| Vérification sonore séparée, 7 640 techniques orientées | 10 328 effets aux mêmes instants que les évènements de référence. Sur 238 séquences, l'absence de cible ou d'action audible laisse le son au repos. |
| Couche graphique et contexte audio dans le dossier | Meryl prépare la salve au pas 0 et tire aux pas 35, 41, 47, 53, 59 et 65. Retour sur image, chargement ralenti, quatre tailles de fenêtre entre 320 et 1 250 pixels, agrandissement et inversion du côté. |
| 392 entrées de marche à plusieurs dessins, 784 vues orientées | Les poses distinctes cumulées passent de 1 826 à 6 922 aux mêmes instants. 782 vues progressent. Blade Wolf garde les neuf poses de son articulation propre dans les deux sens. |
| 527 cellules auparavant rigides dans les gestes de match | 17 304 lectures sur 328 640 pas. Les repères sollicitent deux pièces sur 3 124 lectures, trois sur 14 022 et quatre sur 158. |
| 13 844 échantillons de marche et 1 874 prélèvements supplémentaires de Core | Les rectangles, la ligne basse et le centre des dix lignes inférieures au seuil alpha 64 restent en place. |

Les poses articulées ajoutent une reprise d'appui entre les dessins sans changer leur cadence de sélection. Les options de réduction des mouvements conservent les dessins natifs. L'essai isolé de son utilise la géométrie standard. La position des buses des machines se vérifie dans le Versus équipé. Une munition peut quitter le cadre du dossier. La simulation d'aperçu se termine avec la commande, sans cible dessinée ni faux dommage.

```sh
node --test scripts/test-cqc-cadence-marche.mjs scripts/test-cqc-codex-ecoute.mjs scripts/test-cqc-codex-visee.mjs scripts/test-cqc-codex-recul.mjs
node docs/cqc-reprise/2026-12-27/optique/calques.mjs
```

## Garde, rupture et transmission des chocs

Une parade tient maintenant compte du temps passé en défense, de la position haute ou basse, de la retenue du coup et de la sortie de garde. Les observateurs de Core et de Versus lisent les pas de la simulation. Un redessin en pause, une seconde passe d'éclairage et un arrêt sur impact n'avancent pas ces horloges. Les états des combattants sérialisés restent identiques. Les pièces détachées, les prises autour de la hache et les appuis des machines gardent leurs propres contraintes.

L'élan du contact, son sens et son intensité modulent la réaction. Dans le dossier, ouvrir **Réactions** et choisir une garde ou un choc permet de la lire dans les deux sens et de revenir à l'image de la technique précédente. Les démonstrations de chocs fixent une force et une durée pour l'observation. En match, les données viennent du contact effectivement reçu.

| Contrôle | Résultat et périmètre |
| --- | --- |
| Appuis en défense | 65 280 contrôles sur 1 211 masques réels. Les 648 couples haute et basse du contrôle visuel se distinguent, de même que les 648 couples accroupissement et garde basse. Les 972 comparaisons avec mouvement réduit ou coupé conservent leur état de référence. |
| Chocs des machines | 23 assemblages × 2 orientations × 9 types de choc. Les 414 essais suivent 9 660 poses en contrôlant liaisons et appuis. Les contrôles spécifiques exercent aussi les quatre pattes de Fenrir et la prise de Khamsin. |
| Consultation détaillée | 18 apparences ciblées, 7 092 vues. Les 1 296 retours à un instant donné retrouvent le même rendu. Aucune image vide, coupée ou figée sur tout le geste. |
| Reprises après les rafales | 407 longues tenues hors verrou de visée raccourcies à six pas au plus dans la sélection mesurée. Les 466 verrouillages utiles conservent leur durée. Sur les 37 séquences rejouées en détail, 121 poses distinctes supplémentaires, sans déplacement des 96 contacts ou visées observés. |
| Raccords sonores | 3 154 duels dans Core et 8 099 dans Versus. Les 13 907 contacts gardent leurs dates et leurs dégâts sur 616 847 pas. Quatre nouveaux timbres. Core évite notamment 1 354 doubles gardes, 549 sons de coup dans le vide en rupture et 14 fausses fléchettes. Versus restitue 13 départs ou impacts écartés. |

### Registre des poses au repos

`Maree-repos.jsonl.gz` contient les 3 441 apparences des 382 combattants, dans les deux sens. La liste est rapprochée par identifiant de celle des techniques. Le parcours totalise 419 802 rendus et vérifie aussi la relecture aux mêmes instants. Sur 6 882 orientations, 6 824 gagnent des poses et aucune n'en perd. Le nombre de poses distinctes cumulées aux instants mesurés passe de 8 354 à 128 478. Par orientation, de 17 à 21 variations internes et de 8 à 9 dans la sélection courte du Codex. Aucun déplacement de la ligne basse. Les 20 646 relectures sont stables. Il s'agit de rendus articulés des dessins existants.

```sh
node docs/cqc-reprise/2026-12-27/optique/mesure-repos.mjs
node --test scripts/test-cqc-garde.mjs scripts/test-cqc-garde-machines.mjs scripts/test-cqc-choc.mjs scripts/test-cqc-choc-machines.mjs scripts/test-cqc-bruitages-contacts.mjs scripts/test-cqc-reprises-articulees.mjs
node docs/cqc-reprise/2026-12-27/optique/commandes-air.mjs
node docs/cqc-reprise/2026-12-27/optique/chocs.mjs 0 1 --detail
```

Le contrôle détaillé des réactions accepte une liste d'apparences par `--selection=fichier.json`. Le parcours sans cette option lit la tranche de combattants demandée. La mesure exhaustive du repos et la sélection ciblée de chocs couvrent des gestes différents.

Les 18 tailles de fenêtre testées, de 280 à 1 366 pixels de large, laissent les 19 commandes accessibles. Un second parcours a repéré le recul de Fortune en tenue cyborg contre le bord. Les réactions disposent maintenant de leur propre cadrage pour cette tenue, le châssis de Big Boss de MG1 et Owl en tenue d'origine. Les 2 292 lectures détaillées de ces trois apparences conservent une marge minimale de 14 pixels dans le relevé à 210 × 195. Aucun déplacement de la caméra en cours de réaction, aucune modification du cadrage des attaques. Le contrôle détaillé comptabilise désormais aussi les séquences animées dans son bilan de sortie.

## Tranchants et départs de tir

À arme égale, deux cadres peuvent montrer une pièce différente. Le rendu part de la cellule affichée et de sa propre matrice. Une lame peinte reçoit son reflet, une chaîne ses maillons, un poing ou une crosse un déplacement d'air. Aucune étincelle de contact n'est créée sur une attaque dans le vide.

| Contrôle | Résultat et limites |
|---|---|
| Profil des coups | 104 cellules originales annotées sur 84 feuilles, 260 lectures de geste, 1 276 pas actifs et 3 987 positions contrôlées dans le dessin. Distance maximale au pixel visible le plus proche inférieure à 0,71 pixel sur le banc de mesure. Chaque pointe suit sa propre pièce, y compris les doubles lames. |
| Codex | 37 combattants, 133 techniques, 266 passages en comptant les deux faces. Les 1 302 pas actifs sont couverts, y compris les deux armes à chaîne articulées. Aucun effet ne déplace le combattant ou ne touche le bord du cadre. 798 relectures stables. La démonstration de la coupe qui exige une ouverture simule celle-ci sur la cible d'étude seulement. La vérification en duel conserve la condition normale. |
| Hache articulée | 44 parcours au clavier. Sur les 28 impliquant la hache, au moins une des quatre dents suivies traverse la zone de contact à chacun des 138 pas de frappe, contre aucun auparavant. Dans le Codex, les 2 300 poses de contrôle restent dans le cadre. |
| Archives mécaniques | 68 tenues de 11 machines. Sur les 250 départs des deux côtés, les écarts médian et maximal au repère passent de 134,17 et 418,72 pixels à moins de 0,001 pixel dans la caméra de test à 0,91. Cette mesure compare les coordonnées aux repères de la feuille. Elle ne mesure pas leur précision artistique. |
| Canons et visée | Dans le Codex, 58 émissions et 54 lueurs sur six machines suivent leur bouche. Dans le duel, 52 lueurs et lumières locales suivent les canons. Le Gekko n'ajoute plus une rotation de huit degrés à une visée déjà résolue. Le Hammerhead garde sa butée mécanique de dix degrés. Le D-Walker conserve son tir de tranquillisant sans faux flash au centre du châssis. |
| Recul | 64 couples de technique et de face sur 16 acteurs. Les 272 positions relevées pour les munitions de Meryl restent identiques. Les 80 lueurs sur canon visible suivent la pose à moins de 0,001 pixel. Les 64 états de retour sans canon visible éteignent la lueur. |
| Bruitages | Cinq nouveaux timbres synthétisés. Sur 30 parcours du Core, les 60 transitions de vulnérabilité deviennent audibles, dont 51 précédemment muettes. Les 14 retombées donnent 14 chocs au lieu de 21. Les 25 fins testées distinguent 13 expirations et 12 K.-O. Les 772 pas pertinents de la vérification des événements conservent leurs données. |

```sh
node --test scripts/test-cqc-balancier.mjs scripts/test-cqc-tranchant.mjs scripts/test-cqc-codex-visee.mjs scripts/test-cqc-codex-ecoute.mjs
node --test scripts/test-cqc-feu-recul.mjs scripts/test-cqc-ligne-de-feu.mjs scripts/test-cqc-bruitages-volets.mjs
node docs/cqc-reprise/2026-12-27/optique/tranchant.mjs
```

Le parcours Chromium accepte `--selection=fichier.json` pour filtrer les identifiants. Il met en regard les pas actifs avec les effets désactivés et activés, puis revient au dernier, au premier et à un pas central de la séquence.

## Visée, prises et armement des autres tenues

Un pas désigne ici une mise à jour à 60 Hz. Un dessin est un rectangle précis sur une feuille identifiée par son empreinte. Tourner l'avant-bras, déplacer le canon ou éclairer une arête donne une autre pose visible sans ajouter un dessin.

| Vérification | Mesure |
|---|---|
| Rythme des gestes | 695 lectures ciblées, 66 756 pas par version. Le cumul de poses passe de 12 383 à 15 676, sans immobilité au-delà de six pas dans cet échantillon. Les 2 018 pas de verrouillage et les 2 780 contrôles en mode réduit restent inchangés. Pour les 44 lectures rejouées en Chromium, le maximum passe de 25 à 6 pas, le cumul de poses de 771 à 968 pour 3 850 pas et 308 recherches par version. |
| Départs de tir | 632 séquences complètes et 61 932 pas, 644 projectiles, 2 994 lueurs de bouche et 9 286 éclairages inchangés. Les retours de pièces secondaires ne déplacent pas le départ de tir. |
| Contact mécanique | Sur 11 machines, les 116 trajectoires corrigées portent la pièce au contact pendant 574 pas contre 238. La simulation est identique sur les 252 commandes de 22 assemblages. Les 64 essais de charge, répartis entre quatre distances, deux sens et les deux réglages de mouvement, passent de 36 glissements à zéro. |
| Tranchants des tenues | 511 dessins annotés sur 380 feuilles, 37 combattants, 316 tenues alternatives, 1 174 couples de tenue et de commande. Les deux sens donnent 1 810 vues par symétrie et 538 à dessin orienté. Deux vues utilisent une seconde cellule en cours d'action. Les reflets suivent 17 points de l'arc déjà peint sur 60 dessins. |
| Suivi graphique | 44 238 relevés au voisinage des pixels peints et des articulations sur 11 454 pas, distance maximale de 1,52 pixel. Le lecteur Chromium retrouve le support sur les 11 454 pas des 2 348 vues et vérifie 7 044 retours dans la séquence. La marge minimale est de deux pixels. |
| Impact ou esquive | Dans le Codex, l'appareil photo de Teliko en châssis et du soldat lourd GRU d'origine garde respectivement au moins 15 et 9 pixels de marge pendant les réactions. |
| Sons | 21 timbres supplémentaires, les 108 tampons précédents conservés. Le choix dépend du poing, de la crosse, de la botte ou de la lame visible. Quand deux adversaires portent le même nom, le son suit le côté et le personnage actif. Vérification des 1 528 affectations sur les 382 combattants, dont 232 homonymes, et de 288 rencontres en équipe rejouées sur 17 280 pas. |

### Dessins sources

Depuis la racine, `node docs/cqc-reprise/2026-12-27/optique/mesure-dessins.mjs` vérifie le relevé `Maree-dessins.jsonl.gz`. Le collecteur `dessins.mjs` mesure la cellule retenue par le lecteur du jeu, en préparation, pendant l'activité et pendant le retour, sans compter plusieurs fois le même rectangle. Pour les machines assemblées il n'existe pas de rectangle unique représentatif de l'ensemble.

Les 3 441 apparences donnent 68 820 lectures sur 3 470 742 pas. Les 27 assemblages couvrent 540 de ces lectures. Pour les autres, 4 687 feuilles et 26 700 rectangles distincts alimentent les 68 280 lectures, dont 67 932 avec trois dessins, 188 avec quatre et 160 avec six à douze dessins. Ces dernières correspondent aux huit tenues de Parallaxe. C'est l'état de référence avant l'enrichissement des transitions. Les articulations et les effets ont leur propre mesure, indépendante de ces nombres.

## Gestes, matières et prises de contact

La même technique peut effleurer le sol avec une griffe, une botte ou le bord d'un caisson selon la tenue choisie. Le point de départ du sillage est lu sur la feuille de cette tenue, reporté sous la transformation de la pièce et transmis à l'effet par le jeton du combattant. L'effet accompagne le geste même s'il rate. L'étincelle de contact dépend toujours de la collision du moteur. Une lame ou une hache possédant déjà un tracé garde la priorité.

| Contrôle | Résultat |
|---|---|
| Repérage | 8 882 poses relues sur 4 193 feuilles, dont 8 804 rectangles distincts. La relecture a changé 5 651 fiches, dont 5 131 positions et 2 719 matières, avec recouvrement. |
| Matières | 4 739 mains, 1 525 bottes, 681 crosses, 736 griffes, 1 019 mécanismes, 50 tentacules et 132 caisses. Les deux côtés possèdent leur propre entrée quand le dessin change. |
| Calage géométrique | Sur les masques de ces poses à 225 px de référence, 122 740 positions actives sur 122 740 retrouvent la matière visible. La distance maximale au centre du pixel couvert est de 0,716 px après arrondi par excès. 197 des 26 536 passages de cellule gardent un point fixe, notamment les appuis bas. Une même commande peut changer de cellule en cours d'activité. |
| Lecture du Codex | 17 combattants, 1 100 lectures orientées, 5 064 pas actifs avec sillage, 3 300 retours au curseur identiques. Aucune modification du corps ni sortie de cadre. La marge minimale de 7 px est mesurée sur la réduction à 210 × 195. |
| Saisies de Fenrir | Le talon entre dans la portée et dans le volume du défenseur avant recul pour les 32 scénarios, contre zéro précédemment. Les trois autres appuis restent au sol. Le point de collision haut peut encore se trouver à 10,23 px de la matière visible lorsque le défenseur masque le membre. |
| Bruitages | 29 nouveaux timbres. Sur 34 986 départs sans lame du Versus, 11 396 changent de son. 9 944 se distinguent du costume de base. 118 essais avec douze voix simultanées donnent une crête absolue de 0,845. |

Le contrôle sur masques examine l'ancrage des feuilles. Il ne couvre ni l'ordre de superposition du navigateur, ni les appels qui passent par un assemblage spécialisé. Dans le navigateur, les caisses et le loup utilisent les transformations de leurs panneaux et de leurs pattes. Avant ces branchements, 114 des 1 556 pas du premier échantillon ne présentaient aucun sillage. Ces mêmes pas sont couverts après correction.

Le script `frappe.mjs`, dans le dossier `2026-12-27/optique`, lit les deux orientations du Codex successivement avec et sans effets. `--selection=chemin.json` prend un tableau d'identifiants de combattants. `--debut` et `--fin` délimitent une plage. Il compare le corps, le calque, les sorties des fenêtres actives et les retours du curseur. L'option `--court` ne vérifie qu'un côté et un retour. Les résultats complets n'utilisent pas cette option.

## Enchaînements, réserves et appuis mécaniques

### Ce que voit le joueur

Le départ d'un coup peut emprunter une préparation, un transfert de poids ou une garde de sa propre tenue. Le combattant revient par une garde, un appui ou sa position de repos. Le moteur conserve la pose active, deux pas de préparation au contact, trois pas de dégagement, l'anticipation d'un tir signalé et la fin des salves. Une coupure intermédiaire dure au moins deux pas de 1/60 s. Une tenue, une direction, une horloge ou un dessin non reconnu garde la séquence d'origine. Le réglage de mouvement réduit est lu à la pose suivante.

Les décisions sont indexées par feuille et rectangle de marche et de repos. Les 264 contours supplémentaires du bassin appartiennent uniquement à l'intervalle de transition. Ils restent invisibles à la visée, aux sauts, à la marche et aux rituels même après préchauffage du cache. Les 264 axes tombent sur un pixel visible. Le geste reste défini par la commande existante. Ce lot réemploie le matériel graphique disponible. Il n'ajoute pas de planche.

### Mesure des dessins

Dans le répertoire `docs/cqc-reprise/2026-12-27/optique`, le fichier `Maree-dessins.jsonl.gz` fige la référence. Le relevé suivant se nomme `Enchainements.jsonl.gz`. Depuis la racine du dépôt, ces commandes relisent les deux registres et vérifient les plages protégées.

```sh
dir=docs/cqc-reprise/2026-12-27/optique
node "$dir/mesure-enchainements.mjs"
node "$dir/mesure-dessins.mjs" "$dir/Enchainements.jsonl.gz"
node --test scripts/test-cqc-enchainement.mjs scripts/test-cqc-bruitages-ressources.mjs scripts/test-cqc-veilbreak-appuis.mjs
```

Le navigateur a lu les 3 441 apparences des 382 profils. Les 27 assemblages mécaniques ont leurs propres articulations. Ils comptent pour 540 lectures dans les deux sens et n'entrent pas dans l'histogramme des dessins. Sur les 68 280 lectures restantes, 58 031 emploient au moins un intervalle différent et 56 364 utilisent plus de dessins. La somme des dessins distincts par lecture passe de 205 780 à 285 024. En regroupant les doublons par empreinte et rectangle entre toutes les lectures, on passe de 26 700 à 31 675 cellules, réparties sur 5 212 feuilles. La somme par lecture inclut les réemplois entre plusieurs commandes.

| Dessins distincts dans une lecture | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Lectures | 11 728 | 38 671 | 14 068 | 2 437 | 993 | 269 | 82 | 15 | 1 | 16 |

Sur 3 442 704 pas, 340 930 sélections de dessin changent. Chacune des trois phases de chaque commande conserve tous ses dessins précédents. Les 298 370 pas actifs, les 639 770 pas de la fenêtre élargie du contact et les 214 070 pas protégés autour des tirs gardent leur dessin. Ces ensembles se recouvrent.

Sur les 58 031 lectures qui changent, le contrôle des matrices de dessin de Cadence relève 42 499 gains et aucune perte du nombre de poses distinctes, sans tenue maximale plus longue ni exposition isolée supplémentaire. Ce contrôle compare les positions et les rotations des pièces. La comparaison visuelle distincte du Codex à 840 × 780 porte sur six techniques. Elle passe de 21 à 50 dessins cumulés et de 83 à 89 rendus distincts cumulés sur 277 pas. Sur les 100 pas où le dessin diffère, les pixels du corps diffèrent aussi. Les 177 autres pas sont identiques. La frappe lourde originale de Quiet utilise encore un bras malgré son nom de coup de talon.

### Son

Dans le Versus, 21 timbres de mécanismes différencient 330 des 391 recharges ou récupérations. Les 782 lectures du Codex dans les deux sens conservent le départ, la hauteur et le timbre du duel. Le Core a été vérifié séparément sur 286 situations. Le choix du son tient compte du remplissage réel de la jauge ou de la chaleur évacuée.

Les sept marcheurs lourds de Veilbreak font entendre le contact avec le sol, puis la détente de l'articulation. Sur 116 parcours et 23 200 pas, 202 appuis deviennent audibles. Les 44 mouvements sans appui restent silencieux. Les deux diagonales de chaque mécanisme sur 20 terrains donnent 280 rendus. Les 70 duels comparés conservent les mêmes états de simulation et les 802 appels sonores existants. La banque d'appuis de géants charge au plus 264 000 octets par terrain. Le mouvement réduit, une pause ou l'absence de la pièce empêche l'émission d'un appui artificiel.

## Appuis des machines, réactions et Core

### Core

Les transitions suivent le geste, le rythme et le sens de chaque coup. Le début, l'impact et le retour sont pilotés par l'horloge de la commande. Le tir conserve son orientation au moment du départ. Pour une salve de couteaux, Blade Wolf charge les épaules et le bassin puis les relâche, les quatre pattes en appui.

Les 95 combattants ont été parcourus. Pour les 94 à planches, les 2 298 séquences orientées couvrent 107 772 pas. En additionnant le nombre de dessins distincts de chaque séquence, on passe de 6 278 à 8 992. Le total analogue des poses rendues passe de 28 080 à 31 511. Aucune séquence ne perd de pose ni ne prolonge sa plus longue immobilité. La recharge de Raiden MGS2 passe de 2 à 17 poses, le crochet de Snake MG2 de 3 à 15 et la salve de Blade Wolf de 1 à 25. Khamsin conserve ses 1 328 configurations articulées.

Sur les 2 322 commandes et 129 931 pas de simulation par version, les états et les 784 tirs restent identiques. Le rendu Canvas sous Node couvre 16 212 images. Parmi les 576 tenues alternatives disponibles en local, 558 reçoivent une transition. Les 26 328 points actifs et les 4 686 points de tir sondés restent inchangés. Les 104 fiches distantes indisponibles ne figurent pas dans cette comparaison.

### Codex et sauts

Le Codex cadre chaque saut et chaque réaction sur l'ensemble du geste. L'échelle reste fixe pendant la lecture. Les 3 441 apparences ont été échantillonnées des deux côtés. Les hauteurs médianes de départ passent de 360 à 469 pixels en saut, de 522 à 586 en réaction. Le contrôle complémentaire dans Chromium porte sur 34 549 rendus de 53 tenues, dont 28 vérifiées à chaque pas. Les plus petites marges sont de 35 pixels au saut et 39 en réaction. L'imperméable du Double Tripod retrouve le sol au pas 34. Les 902 images de réception confirment l'alignement dans les deux sens.

Des clés de liaison et de saut pointaient vers 36 mêmes cellules de 20 smokings. Le registre de la liaison pouvait masquer celui de l'envol. Les deux registres et leurs caches ont été séparés. Les 108 trajectoires concernées retrouvent 19 poses sur les 33 pas de vol et une tenue maximale de trois pas. Les 532 autres parcours de comparaison restent identiques. Les tests chargent et lisent les registres dans les deux ordres, à froid et à chaud.

### Lieu des effets mécaniques

Dans le Versus et le Codex, la plaque choisie fournit le point de départ et la direction du sillage. Le contact d'une chaussure, d'une pince ou d'un carénage doit rejoindre le volume de frappe. Les hologrammes, capsules et sondes peuvent émettre depuis un point extérieur. Dans ce cas le fil ou la décharge rejoint une position intérieure au volume actif de la commande. L'impact sur la cible et sa garde conservent leur propre signal. Les options de lumière, particules, mouvement réduit et suppression des éclairs sont prises en compte.

Les Mk. II et III dégagent la pince de la cuisse en tournant le poignet et l'épaule. L'impulsion avant du châssis de Khamsin engage le pied avant et maintient l'autre au sol. Le retour ne déplace le pied arrière qu'après la réception du premier. Le déplacement mesuré tient compte d'une charge bloquée. Les cinq gestes à la hache restent sur leurs dents d'origine.

Les 2 028 pas actifs du contrôle des volumes sur 23 machines et deux modes comprennent 1 508 frappes physiques, toutes à l'intérieur du volume, et 520 émissions, dont 302 démarrent hors du volume. Les pièces émettrices restent visibles et leurs points tombent sur un pixel occupé. Fenrir et la plateforme de Cunningham ont un rendu distinct, couvert par le contrôle dans Chromium.

Le contrôle visuel porte sur 25 combattants, leurs originaux et deux variantes rétro. Il couvre 264 séquences orientées, 1 172 pas actifs et 792 retours au curseur par mode. Une lecture séparée de la silhouette, de l'effet et de son origine vérifie les attaches. Les 24 séquences rétro privées d'effets utilisaient les dimensions d'une planche absente. Le Codex reprend désormais la géométrie du châssis porteur. Les deux jeux de plaques du petit Gekko ont des angles et des pivots différents. Les points communs ont été choisis dans l'intérieur des deux dessins. La marge de l'effet au bord du cadre est mesurée sur la copie réduite à 210 × 195.

La marge minimale relevée en mouvement normal est de quatre pixels. Sur les séquences comptant plusieurs pas actifs, le tracé évolue en mouvement normal. Avec les mouvements réduits, 225 des 264 séquences conservent une empreinte fixe sur toute la phase active. Les 792 retours par mode retrouvent exactement le même rendu.

### Son

Les prises de posture couvrent 2 292 changements d'appui du Versus et 224 de Veilbreak. Les 570 gestes ordinaires du Core restent identiques. Les 16 ouvertures spéciales auparavant muettes rejoignent le contre existant. Les 148 parades et les 142 protections réussies dès le premier instant donnent priorité au résultat. Le Codex suit le même timbre, à la même vitesse et à la même image sur 1 832 combinaisons.

Sur 208 contrôles, un soin effectif se distingue de la tentative sans blessure. Les 98 manipulations sans gain de réserve produisent une touche sèche. Les 196 séquences de dépense et de récupération rejouent 16 964 pas par version. Les résultats et les 272 autres bruitages restent identiques. Les 95 extraits et 96 mélanges de douze sources restent sous la saturation. Les quatre séries de duels de géants couvrent 35 830 pas dans Chromium.

## Talon de la tireuse et trajectoires

### Gestes du Versus

La frappe lourde de Quiet en tenue d'origine bénéficie d'une planche supplémentaire de douze dessins. Les deux orientations ont leur propre série de six vues. Sur les 43 pas de la commande, le passage par ces dessins occupe les pas 4 à 32 inclus. La garde et le retour utilisent les appuis du registre précédent. Les cinq pas de contact gardent le talon sur sa marque et la semelle porteuse au sol. Le mouvement réduit conserve trois poses distinctes. Les limites de la commande, l'horloge, l'interruption et les dégâts relèvent toujours du moteur.

Les prises dans Chromium montrent 17 poses contre 15 sur chaque côté. Le nombre de dessins de la séquence passe de 8 à 11 vers la droite et de 7 à 11 vers la gauche. En tout, 58 des 86 pas changent de dessin, sans écart parmi les 28 pas conservés. Le bruitage et le sillage suivent le pied. Un essai avec le moteur du duel contrôle le point du talon dans la zone de frappe dans les deux sens et les deux modes. La sélection des autres tenues, les portraits et le Core ne doivent pas charger cette page. Elle reste en mémoire pendant le combat. Si le décodage, les dimensions ou la requête échouent, le jeu conserve le geste antérieur.

Le sillage d'une petite carcasse devient parfois invisible au quart de la résolution du Codex. Sur la première image du coup bas du Slider, la marque de la variante animale occupait 17 pixels à la résolution de dessin et aucun sur la copie à 210 × 195. La largeur minimale dépend désormais de l'échelle et un trait de renfort suit le carénage au faible grossissement. Les six échecs du Slider ont disparu. Le contrôle final de son groupe dans Chromium couvre 18 combattants, 1 114 séquences, 5 400 pas actifs et 3 342 retours au curseur.

L'analyse géométrique des sauts et réactions porte sur 3 414 apparences à planches. À la précision de 1/2 048 de pixel, les séquences avec plus de quatre pas sans changement passent de 201 à zéro sur 20 484 sauts, de 685 à zéro sur 61 452 réactions. À la précision de 1/16 de pixel, 11 sauts et 8 réactions conservent une portion très peu mobile. Ces contrôles suivent les articulations. Ils ne mesurent pas le nombre de nouveaux dessins.

### Vol des projectiles

La pointe des traceurs reste liée au projectile lors du changement de dessin. Dans le Versus, les 360 arrêts ou reculs visuels parasites mesurés disparaissent. Sur les 349 images contrôlées séparément, le saut parasite maximal de la pointe passe de 28 à 0,33 unité. La traînée se termine au départ, au rebond ou à la parade.

Dans le Core, le dernier segment parcouru fournit le point de contact et la bonne orientation. Les 282 impacts directs contrôlés rejoignent leur intersection. En duel local, les 288 essais couvrent 650 tirs et 33 808 pas. Les 608 événements de touche observés ont chacun leur repère. La gerbe de chevrotine couvre 94,1 % du diamètre simulé au dernier pas mesuré, contre 19,5 % auparavant. Sur huit trajets de grenade, les 504 pas en vol gardent leur indicateur de mèche et les douze contacts significatifs avec le sol produisent un signal. Les 198 superpositions de détonation disparaissent. Le contrôle porte aussi sur les zones de feu et de froid et sur le sens des marionnettes à l'arrêt.

### Mouvement du son

Le signal de passage attend que l'arrière du projectile ait dépassé la cible sans la toucher. Une salve garde une seule indication par direction. Un engin détruit ne produit plus le son du retour. Les 23 nouveaux sons courts sont synthétisés à la demande. Leur coût maximal en mono est de 548 992 octets. Les 198 tampons préexistants gardent leur contenu.

Les 1 328 exécutions du Versus et les 312 du Core donnent respectivement 427 et 121 déplacements stéréo. Les empreintes de simulation et d'événements restent identiques sur 149 393 pas. Le maximum simultané observé demeure de cinq voix dans le Versus et quatre dans le Core. Les 27 paires d'écoute et 92 mélanges à douze sources ont été vérifiés hors ligne. Les départs et les déplacements viennent des moteurs de combat.

### Référence de cadence en mouvement normal

Le fichier `Impulsion-commandes.jsonl.gz` a été obtenu sur la version `1a758bc0` avant les transitions suivantes. Les 48 groupes indépendants de Chromium utilisent le Codex à 840 × 780 et un tampon de contrôle à 84 × 78. Les 382 combattants et 3 441 apparences donnent 34 410 commandes et 68 820 séquences en comptant les deux sens. Aucun débordement constaté. Le total est de 3 470 742 pas, 1 018 400 changements ou premières apparitions de poses et 336 532 retours vérifiés. La somme des poses visuellement distinctes par séquence vaut 976 926. Le maximum d'immobilité est de six pas. Le minimum de poses visibles par séquence est de huit. Sur cette base, 16 182 séquences ont moins de douze poses.

Dans `docs/cqc-reprise/2026-12-27/optique`, la commande `node impulsion.mjs` vérifie les valeurs, le nombre de tenues, l'horloge de chaque attaque et les deux directions. Le fichier des commandes en mouvement réduit reste distinct. Pour mesurer une nouvelle version, lire les groupes de `variantes.mjs` avec `--complet --strict --base --cadence` et passer tous les fichiers JSONL à `node impulsion.mjs` pour faire ressortir les écarts. Le contrôle des dessins sources utilise `dessins.mjs` séparément.

## Six coups de talon, gardes et réceptions

### Pied d'appui et dessins sources

Quiet, Raiden de Big Shell, Venus, Ocelot, EVA et Raikov utilisent chacun une planche de douze dessins de frappe, six par côté. Cinq planches de 1 448 × 1 086 pixels rejoignent celle de Quiet. Ces 60 dessins s'ajoutent aux douze de la passe précédente. Ils ne s'appliquent qu'à la tenue d'origine et à la paire de planches de référence du combattant. Chaque préparation et chaque retour utilisent aussi les appuis du registre du personnage. Une planche non prête laisse jouer l'animation antérieure. La distance d'attaque, les 14 pas de préparation, 5 de contact et 24 de reprise sont inchangés.

Le tableau compare la commande sans le module de talon à la nouvelle lecture. Chaque paire donne droite / gauche. Un dessin est un rectangle identifié sur une planche. Une pose est une image distincte du corps après articulation, avant les effets.

| Tenue d'origine | Dessins avant | Dessins après | Poses avant | Poses après |
| --- | --- | --- | --- | --- |
| Quiet | 8 / 7 | 12 / 12 | 15 / 15 | 19 / 19 |
| Raiden MGS2 | 7 / 9 | 11 / 11 | 15 / 16 | 21 / 21 |
| Venus | 7 / 8 | 12 / 12 | 15 / 15 | 21 / 21 |
| Ocelot | 5 / 7 | 11 / 11 | 15 / 16 | 21 / 21 |
| EVA MGS3 | 8 / 7 | 12 / 12 | 15 / 15 | 21 / 21 |
| Raikov MGS3 | 4 / 5 | 11 / 11 | 13 / 15 | 21 / 21 |
| Somme sur les douze vues | 82 | 138 | 180 | 248 |

Le contrôle `node docs/cqc-reprise/2026-12-27/optique/talons.mjs` utilise le navigateur local et les sources épinglées du même dossier. En 516 pas et 96 changements directs de position du curseur, les douze lectures retrouvent leur dessin et la silhouette attendue. Un seul son part au pas 14 sur chaque vue. Entre les pas 4 et 32, le centre de la semelle porteuse varie de 1,5 pixel au maximum en largeur et reste à la même hauteur sur un canevas de 840 × 780. Le contrôle utilise les colonnes opaques sur les 54 pixels inférieurs du corps. Sur le retour de Raikov à droite, le déplacement de ce point entre les pas 39 et 41 passe de 130,5 à 17,5 pixels. Trois pivots de sa tenue sont corrigés à la lecture sur leur rectangle, empreinte et pivot d'origine.

Les 120 pas actifs contrôlés par `scripts/test-cqc-talon.mjs` couvrent aussi le mode réduit et l'attache au volume de contact. L'option de mouvement réduit garde la préparation, le contact et la reprise. Ces mesures n'impliquent pas que les costumes alternatifs possèdent les nouveaux dessins.

### Réceptions et réactions

La réception amortit la fin du saut libre tant que le joueur reste disponible. Marcher, attaquer, défendre ou reprendre son saut interrompt le geste immédiatement. Les appuis articulés ont été vérifiés sur 518 cellules de 269 tenues. Le contrôle des petits mouvements reprend les onze sauts et huit réactions signalés à la passe précédente. Les pivots de 193 cellules de 160 tenues sont corrigés sous condition. Il s'agit de 156 réactions, 20 dessins de saut et 17 pas de marche empruntés pendant un saut. L'orientation, le sens du mouvement, l'appui précédent et la provenance du dessin déterminent la correction.

Sur 2 807 tenues, l'amorti passe de trois à huit poses. L'écart horizontal médian du corps sur les 204 réactions corrigées depuis le repos passe de 55,55 à 19,25 unités. Le contrôle dans Chromium compare 7 040 paires d'images de vingt profils, dont les 2 680 paires en mouvement réduit qui restent identiques. Dans le Codex, les 130 320 positions vérifiées conservent au moins 36 pixels de marge en saut et 40 en réaction.

Le test de chargement tardif d'Arsenal contrôle aussi l'identité des fiches de référence. Le rendu et les aperçus utilisent la copie corrigée de Raikov. L'accès au catalogue par `getEntry` continue à rendre l'objet reçu lors de son installation. Un rechargement du registre reconstruit les corrections à partir des nouvelles empreintes.

### Garde, contact et conclusion

- Dans le Core, sur 5 702 situations de mêlée et 2 060 résolutions de tir, 4 165 des 8 142 réponses défensives marquaient un point hors de la zone commune. Toutes les réponses de l'essai retombent dans cette zone.
- Le Versus maintient l'arc de garde sur 20 496 pas dans les 2 292 séquences des 382 profils. Il manquait sur 18 204 pas. Les deux modes d'animation conservent aussi la fin de la garde. Sur 294 approches, 84 points débordaient de la frappe. Ils sont maintenant tous à l'intérieur.
- La lecture des matières sur 68 820 orientations couvre les métadonnées et le raccord visuel. Sur les 29 360 variantes de mêlée hors projections, 29 086 retrouvent leur matière et 274 gardent le rendu standard. Les 940 traces de lame posées sur un coup contondant ont disparu.
- Des effets de conclusion apparaissent sur 1 396 fins génériques contre 754 auparavant. Les 128 autres gardent leur rendu spécialisé. Au moment du relevé, le registre compte 381 profils, sans la fiche optionnelle de Parallaxe.

### Bruitages

Les attaques suivent le point de contact et la distance. Dans les deux moteurs, 13 088 scénarios joués sur 434 451 pas retrouvent les mêmes états et événements de simulation. Le Versus précise la matière de 544 contacts. Les gestes de marquage à vide font entendre leur mécanisme sans annoncer de succès. Le Codex sans cible les garde silencieux.

Dans 440 essais de sonorisation du décor, 491 ruptures ont été suivies. Les 52 ruptures en chaîne qui restaient silencieuses sont sonorisées ou partagent le bruit d'explosion déjà présent. Le son d'un débris suit son premier rebond et laisse la priorité au contact principal. Le réglage de mouvement réduit coupe cette retombée. Les tests de terrain traitent aussi les pas, l'impulsion, la réception et le rebond de grenade.

Les rapports de Veilbreak relus avec les nouvelles empreintes couvrent douze sessions. Les quatre groupes totalisent respectivement 13 691, 13 697, 4 222 et 4 222 pas.
