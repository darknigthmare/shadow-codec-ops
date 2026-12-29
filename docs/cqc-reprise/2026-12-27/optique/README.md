# CQC Versus et Veilbreak · Réglages de l’image

La roue du match propose les onglets **Duel** et **Image**. On retrouve les réglages d’image dans les options de CQC et en pause. Le Versus autonome et celui lancé depuis Shadow Ops chargent le même moteur. Dans Veilbreak, le menu principal et la pause donnent accès aux mêmes réglages pour le combat. Core garde son rendu antérieur.

**Classique** conserve le rendu initial et ne crée aucun contexte WebGL au démarrage. **Nouvelle génération** active les dix-neuf cases. Les trois anciens profils entièrement actifs à sept, dix et quatorze réglages adoptent les nouveaux effets. Les profils personnalisés conservent leurs choix et démarrent avec les nouvelles cases décochées. Modifier une case donne un profil **Sur mesure**. Valider enregistre les préférences dans `cqc-optique-v1` et les transmet aux autres fenêtres de même origine. Annuler conserve le réglage précédent. En cas de stockage indisponible, les choix restent utilisables dans la fenêtre courante.

| Réglage | Fonction et limites |
| --- | --- |
| Éclairage du décor | Le moteur traite les couleurs peintes comme une base, les convertit en lumière linéaire et repère la source dominante à partir de 32 × 14 échantillons. Le point lumineux suit la parallaxe du plan éloigné. Les peintures intègrent déjà leur éclairage, on ne dispose donc pas d’un albédo physique indépendant. |
| Occlusion ambiante | Le relief apparent des poses, les silhouettes voisines et la proximité du sol assombrissent les creux et le dessous des pieds. La zone de contact s’efface pendant un saut. |
| Lumière volumétrique | La lumière du décor, les projecteurs encore en état et jusqu’à six sources locales traversent une carte de couverture des silhouettes. Le réglage reste indépendant des rayons du décor. |
| Vent et mouvement | Les accessoires compatibles réagissent au vent, à la vitesse et aux impacts. Chaque point d’attache dépend de l’apparence et de la pose. Mouvement réduit coupe cet effet. |
| Décors destructibles | Les caisses, les lampes, les fûts et les équipements du lieu réagissent aux coups, projectiles et explosions. L’illustration de fond et les collisions des combattants restent intactes. |
| Matières sur GPU | Les shaders WebGL2 calculent la lumière sur les corps, les reflets et la diffusion de la peau. La préparation des cartes et les masques de couverture restent sur CPU. |
| Ombres projetées | Les silhouettes des acteurs alimentent une carte de profondeur de 640 × 284. La projection orthographique sur le sol tient compte de la hauteur des sauts. Le filtrage adoucit les bords. Les indications de visée et les textes restent en dehors de la carte. |
| Relief et matières | Le moteur calcule la normale à partir du contour et des variations de luminosité de chaque pose. Un masque distingue les surfaces mates, la peau probable et les zones métalliques. |
| Diffusion sous-cutanée | Diffuse la lumière à l’intérieur des zones de peau exposée. La teinte dépend de l’épaisseur estimée et de la couleur reçue. |
| Reflets | Les armes et blindages reprennent la palette du lieu selon l’angle de la surface. Les silhouettes se reflètent sur les sols humides. Un saut écarte les pieds de leur reflet. L’interface et les repères de visée restent exclus. |
| Éclairage interactif | Jusqu’à six sources locales par image. Les tirs, projectiles, explosions et lames énergétiques éclairent le décor et les corps proches. Les sources suivent la simulation. Les modes d’atténuation des flashes et de mouvement réduit les éteignent. |
| Météo dynamique | La pluie laisse des traînées, la neige se dépose sur les surfaces exposées et la poussière s’accroche aux vêtements. Le déplacement soulève des projections au sol. |
| Usure des blindages | Les machines portent jusqu’à six marques de combat. Deux brèches découvrent les mécanismes. Les joueurs peuvent conserver les dégâts visibles sans les effets animés avec Mouvement réduit. |
| Qualité adaptative | Ajuste le décor et les détails de l’éclairage avec un objectif de 60 images par seconde. Le HUD, les personnages et les commandes gardent leur précision. |
| Brume atmosphérique | L’atténuation dépend de la distance apparente à l’horizon, du temps et des couleurs mesurées. Les salles industrielles conservent leur teinte même lorsque la fiche du décor indique de la poussière. |
| Rayons de lumière | Sur WebGL2, treize échantillons du décor vers la source évaluent le passage de la lumière. Canvas utilise des faisceaux simplifiés. |
| Rendu filmique | Courbe de Hable normalisée sur le fond avant dessin des combattants, des premiers plans et de l’interface. Canvas utilise une table SVG et un éclaircissement des tons moyens sur les navigateurs dépourvus de filtres. |
| Particules d’impact | Éclats déterministes pour impacts, parades et explosions. Maximum de 128 par image. Le mouvement réduit les coupe et le réglage d’atténuation des flashes réduit leur nombre et leur intensité. |
| Regroupement GPU | Un appel instancié par image contenant des éclats visibles. Il faut activer les particules. Ce réglage porte sur leur coût de dessin. |

Les trois contextes WebGL2 peuvent revenir séparément au rendu Canvas et se rétablir sans relancer le combat. Les réglages restent locaux à l’affichage. Les options d’image ne modifient ni les statistiques ni les commandes enregistrées.

## Règle de duel · Avaries des machines

Dans la roue de Versus, ouvrir **Duel** et cocher **Avaries des machines**. Dans Veilbreak, le combat libre propose **Avaries ciblées** pour les adversaires compatibles. La règle est expérimentale et désactivée par défaut. La pause indique l’intégrité des systèmes. Les nouvelles rediffusions enregistrent `machineDamage` uniquement si la règle était active. Les anciennes conservent leurs règles.

Les rediffusions sans numéro de version des avaries gardent les effets uniformes de la première version. Les nouvelles parties activées enregistrent la version 2. Chaque machine a sa propre fiche dans l’onglet **Avaries** du [registre Lucarne](Lucarne.xlsx). Les noms et les conséquences de la panne sont consultables en pause.

| Cible | Attaque | Résistance en part des PV max | Conséquence après rupture |
| --- | --- | ---: | --- |
| Propulsion | Coup bas ou spécial bas | 22 % | Mobilité réduite selon le type de propulsion. Sur un poste fixe, six images de démarrage supplémentaires. |
| Armement | Coup haut, plongeant ou lourd après priorité des coups bas | 24 % | Selon le système touché, perte de portée, vitesse, puissance, projectiles ou guidage, ou allongement de l’amorce. Seules les attaques qui utilisent cette arme sont touchées. |
| Noyau | Autres coups | 26 % | Hausse des dégâts reçus selon le blindage. |

Le ciblage utilise le niveau du coup. Le moteur détache un fragment par système et ancre sa chute au lieu de l’impact. Les tirs partis avant la panne conservent leur puissance. Chaque manche répare les trois systèmes. Le ralentissement reste plafonné si une plaque de Veilbreak freine déjà la machine. Les trois zones de jeu coexistent avec les traces d’usure purement visuelles du réglage Image.

## Objets et lumière

Trois accessoires occupent la ligne du combat, dont un équipement propre au terrain. Onze arènes de Versus et cinq sites de Veilbreak ajoutent deux fûts de carburant. Quand l’un explose, l’onde atteint la caisse puis le second fût aux pas 20 et 40. Une frappe directe peut devancer la propagation. Les explosions de décor ne blessent pas les combattants. Le métal et le verre du projecteur reflètent les acteurs et les sources locales actives. Les éclats lumineux suivent les réglages d’accessibilité.

Dans Veilbreak, l’Arsenal permet de feuilleter les 61 états de 20 équipements. Les quatre pièges de terrain changent aussi de dessin pendant un duel. Le jeu compose les 59 dessins complémentaires avec les pièces existantes. Ces variantes ne constituent pas une livraison de 59 fichiers PNG.

Le bois, le métal et les caisses virtuelles dépendent du lieu. Le projecteur des sites équipés cesse d’émettre si sa tête casse. Les impacts laissent jusqu’à seize marques au sol. Le jeu suit les contacts à chaque pas de simulation même quand le décor est masqué. Les dégâts persistent entre les manches et disparaissent lors d’une revanche.

Le volume est une approximation en espace écran. Les cônes traversent un masque de 256 × 144, 160 × 90 ou 128 × 72 pixels avec huit, cinq ou trois échantillons par rayon selon la qualité. La densité dépend du lieu. Les faisceaux ne traversent ni les menus ni les jauges. Les options de réduction des mouvements et des flashes neutralisent les éclairs de combat.

## Comment lire les effets

Le moteur travaille sur la silhouette déjà animée, après la transformation des pièces. Il conserve son opacité, y compris pour un camouflage. Les deux premières composantes de la carte contiennent la normale en X et Y. Les suivantes estiment la part de métal et la présence de peau à partir de la couleur, de l’équipement, du sens de l’arme et du type de corps. Les buffers sont réutilisés. Aucun fichier de sprite ne change.

Cette estimation 2,5D a des limites. Une peinture grise ou une manche beige peut être mal classée. L’environnement réfléchi vient d’un échantillonnage du décor au chargement. Les poses, positions et lumières transitoires changent le résultat pendant le combat. La carte d’épaisseur est une approximation à partir de la distance au bord du masque de peau. La lumière rouge se diffuse davantage que la bleue, sans franchir les contours ni les gants. Cette diffusion reste indépendante du réglage Relief et matières.

Les cartes sont calculées pour le costume actif et la pose en cours. Chaque profil tient compte du combattant, de la tenue, du matériau, du couvre-chef et de l’arme. Une grille de 32 × 40 points au maximum mesure les couleurs et le contraste dans quatre bandes de la silhouette. Ces mesures modulent les normales, la rugosité et la réponse du métal. Le rendu peut ainsi traiter une nouvelle tenue dès que son sprite est disponible. Les cartes sont temporaires et ne remplacent pas des masques peints à la main.

Le cache garde au plus douze poses dans une limite de 12 Mio. Il compare le profil, le pivot et les pixels RGBA du rectangle visible avant chaque réemploi. La lumière du décor, les tirs, les intempéries et les dommages sont appliqués ensuite pour éviter de les figer dans la pose. Le cache des paramètres de tenue est limité séparément à 512 profils.

La réflexion au sol utilise le plan de contact à la ligne 568. Le jeu projette la silhouette éclairée, atténue les reflets avec la distance et ajoute une légère déformation stable. Dans Versus, la pluie, les embruns et les indications du décor pilotent cette projection. Dans Veilbreak, cinq surfaces la reçoivent. La mer à l’arrière-plan ne suffit pas pour rendre un pont humide. Les marqueurs du pilote, les débris et l’interface restent séparés des silhouettes.

## Cadence, météo et dégâts

Le moteur mesure le temps entre deux dessins pendant le combat. Dix retards de plus de 22 % par rapport à la cible de 16,67 ms font baisser la qualité d’un niveau. Chaque image à temps résorbe un retard. Un autre contrôle porte sur 30 intervalles, chacun plafonné à deux périodes. Si le cumul dépasse 33 périodes, les retards intermittents font aussi baisser la qualité. Le moteur remonte d’un niveau après 180 images consécutives sous 18 ms. Si le nouveau niveau provoque une baisse dans les 30 premières images, il attend 600 images fluides avant la prochaine tentative. La pause, le retour en arrière d’une rediffusion ou un autre combat réinitialisent cette adaptation. Désactiver la qualité adaptative conserve tous les détails des cases cochées.

En cours de duel, ouvrir **Pause → Réglages de l’image** pour lire la cadence obtenue sur l’appareil. La moyenne porte sur les 120 derniers intervalles au maximum, regroupés par six sur le graphique. La mesure commence après douze intervalles et une demi-seconde de combat. Seules les images dessinées à des instants de simulation différents sont comptées. Le menu garde la mesure en pause et la retire après un changement de profil. Ces valeurs restent en mémoire, sans sauvegarde ni envoi.

| Niveau | Décor Canvas ou WebGL2 | Voisins pour la peau | Fréquence des sondes de reflet |
| --- | --- | --- | --- |
| Complet | 1 280 × 720 | 8 | Chaque pixel |
| Intermédiaire | 960 × 540 | 4 | Tous les deux pixels |
| Allégé | 640 × 360 | 2 | Tous les quatre pixels |

La caméra, le plan de contact et les masques de peau conservent leur repère initial. Sur Canvas, le dernier niveau utilise un éclaircissement des tons moyens pour remplacer le filtre filmique SVG. Le calcul logiciel allégé estime la lumière incidente par blocs de 2 × 2 pixels pondérés par leur opacité. Seule la variation de couleur est appliquée au dessin original. L’opacité et les contours restent à la définition de jeu. Le masque des précipitations réutilise la zone mesurée quand elle couvre tous les pixels utiles. Les effets ne changent aucune statistique de combat.

Les conditions du décor actif priment sur les anciennes indications des fiches de stage. Trente-trois arènes de Versus et neuf sites de Veilbreak déposent de la neige, de la pluie, des braises ou d’autres particules sur les silhouettes. Un sol humide peut encore éclabousser au passage d’un combattant. Celui-ci ne produit aucune projection au sol quand il saute. Les dépôts suivent la pose et le temps de simulation. Le mode Mouvement réduit fige leur animation et coupe les projections.

La première marque apparaît dès la première perte de vie, les suivantes à 16 %, 31 %, 48 %, 66 % et 83 % de vie perdue. Deux ouvertures révèlent progressivement grille, vérin et câble à 42 % et 72 %. Le moteur cherche une zone opaque sur la coque et conserve le point dans le repère du corps. Le niveau du coup oriente la recherche. Les traces ne suivent pas la rotation de chaque pièce indépendamment. Les panneaux détachables déjà simulés dans Veilbreak restent gérés par le jeu. Une réparation réduit le nombre de marques, une nouvelle manche les efface.

## Marée · Galerie, marches et combat

Le [classeur Marée](Maree.xlsx) permet de retrouver une tenue, sa marche, son portrait et les dix techniques du combattant. L’onglet **Écarts** conserve les alertes du premier passage et la mesure après correction. Le relevé initial a accompagné les travaux sur plusieurs versions. Les classeurs [Ressac](Ressac.xlsx) et [Averse](Averse.xlsx) conservent les inventaires antérieurs.

### Dossiers des combattants

Choisir **Tenues et gestes** pour examiner une incarnation et sa garde-robe sans changer le duel en préparation. Rechercher un nom ou un épisode, choisir la technique, puis retourner la vue, lire au ralenti ou avancer image par image. Une pression sur le portrait arrête la lecture et ouvre la vue agrandie. Échap revient au même instant du geste.

La commande de mouvement prend le nom du geste de la tenue. **Marche**, **Roulage** ou **Glisse** montre le transfert du poids. **Survol** et **Vol** permettent d’inspecter les appareils. Pour les systèmes fixes, **Analyse**, **Balayage** ou **Signal** fait fonctionner les panneaux, les optiques ou les projections. **Retour au geste** retrouve la technique et l’image où elle a été interrompue.

Les 3 441 apparences de Versus disposent d’un cycle dans le lecteur lorsque le mouvement est activé. Parmi elles, 710 ont plusieurs dessins de marche, 2 704 articulent une pose existante et 27 utilisent le système de pièces de la machine. **Mouvement réduit** conserve la pose de référence et retire les cycles articulés. Les 27 machines regroupent 25 modèles d’origine et les versions rétro du Mk. II et du Dwarf Gekko.

Le contrôle parcourt les deux sens, revient à la technique suspendue et vérifie l’image, le nom du geste et la sélection. Sur 228 134 images examinées, 14 508 proviennent des 320 planches chargées à la demande dans le vestiaire, et 3 836 des 27 machines. L’onglet **Appuis** détaille les durées et le nombre de vues différentes. Plusieurs rendus d’un même dessin restent un seul dessin source.

Dans **Galerie**, filtrer les séries et feuilleter les portraits. L’ouverture d’un portrait utilise la définition de sa planche. La galerie affiche les peintures locales même si la source de combat distante tarde à répondre. Le chargement de la tenue intervient au retour aux gestes.

| Série | Portraits peints | Couverture |
| --- | ---: | ---: |
| Tenues d’origine | 382 / 382 | 100 % |
| Châssis Metal Gear, toutes variantes comprises | 385 / 385 | 100 % |
| Nouvelle génération | 23 / 23 | 100 % |
| Autres tenues de Parallaxe | 6 / 6 | 100 % |
| Ensemble des apparences | 796 / 3 441 | 23,1 % |

Les 433 nouvelles peintures comprennent 27 dossiers d’origine, 384 châssis et 22 tenues de la série **Nouvelle génération**. Cette série inclut le portrait existant de Parallaxe, la tenue d’infiltration de Venus et la marionnette B. Rechercher « nouvelle génération » ou « next gen » retrouve les 23 entrées sous leur nom d’origine.

Les 796 images de la galerie ont des empreintes distinctes après décodage. Pour les 2 645 autres tenues, le Codex place le dessin de la tenue devant un paysage. L’onglet **À illustrer** les identifie toutes.

Les portraits se distinguent des poses au repos. Dans les comparaisons de la galerie hors ligne, l’échantillon à 88 pixels contient 792 silhouettes distinctes. Les paires Eguabon et The General, ADAM et Ocelot, Jeff Jones et Leone partagent le dessin prévu par leur fiche. Les deux Box-Tank à obus assommant et fumigène utilisent aussi le même carton. Chaque identité conserve son propre dossier.

### Contrôle des gestes

Le [relevé par tenue et par commande](Maree-commandes.jsonl.gz) indique la durée, le nombre de vues différentes, les contacts avec les bords et la surface visible dans les deux orientations. Il couvre les 3 820 techniques d’origine et les 30 590 commandes des 3 059 tenues alternatives. Certaines sources viennent du dépôt à une révision précise. Le jeu en contrôle la taille et l’empreinte avant affichage.

Pour chaque image, le navigateur dessine le geste à 840 × 780 et échantillonne le résultat à 84 × 78. Le contrôle vérifie la tenue, la phase, l’avancement, la présence du dessin, les bords et la variation du rendu. Une différence entre deux images peut provenir d’une pièce mobile ou d’un changement d’éclairage. La justesse artistique et les détails inférieurs au pas d’échantillonnage demandent toujours un examen visuel.

Les 34 410 commandes donnent 3 470 742 images contrôlées dans les deux sens. Les 144 commandes figées et les 987 commandes qui touchaient le bord au premier relevé passent le dernier contrôle. Cela représente 1 131 commandes distinctes. Pour 34 002 commandes, le sens qui présente le moins de variations donne trois rendus différents. Ce chiffre reflète surtout les trois phases du geste. Les tirs simples et les salves des 21 variantes de Box-Tank donnent au moins 29 vues de chaque côté.

Le cadrage du Codex reste fixe entre les techniques et la marche d’une même tenue. Sur 322 ajustements, 218 déplacent le centre et 104 adaptent l’échelle. Le combat et la sélection gardent leurs propres caméras.

### Parallaxe · Huit tenues de Station Méridien

La tenue d’origine conserve ses 72 dessins. Ressac, Nouvelle génération, Châssis cybernétique, Tenue de soirée, Dité, Totem animal, Mort-vivant et Châssis blindé disposent chacun de six planches transparentes. Chaque tenue réunit 38 dessins, dont quatre appuis distincts par sens de marche. Les dix commandes emploient des poses de transition communes. La balise courte, la pose à distance, le rappel et le terminal ont des dessins distincts.

Les 32 duels au clavier vérifient la tenue au démarrage, les quatre appuis, le contact avec la garde, le départ des tirs et les deux balises. Sur le pont du tanker, l’écart maximal mesuré au canon reste inférieur à 0,30 pixel dans les deux sens. La simulation place les balises à 72 et 120 unités.

### Déroulé, déplacement et mécanismes

Les 780 premières tenues du lot et les 1 674 suivantes couvrent 381 combattants. Le moteur vérifie l’incarnation, la tenue, l’empreinte de la planche et la cellule avant de l’articuler. Sept tenues de Raiden et Sam possèdent deux profils peints séparément, ce qui porte le total à 2 461 dessins. Cinq autres planches sont orientées à gauche. Le moteur conserve leur sens d’origine.

| Mouvement | Dessins | Ce qui se déplace |
| --- | ---: | --- |
| Déroulé du pied | 1 847 | Les hanches, genoux et chevilles transfèrent le poids du talon à la pointe. Six variantes de Fatman roulent sur leurs patins. Le bras de Miller guide la béquille, y compris dans sa tenue sans prothèse. La main de Meryl soulève sa robe pendant le pas. |
| Châssis et porteurs | 452 | Les 1 127 appuis suivent les articulations des pieds ou des roues. Sur les cartons-chars, les deux porteurs marchent sous la coque. |
| Créatures et unités à plusieurs pattes | 70 | Les 247 membres suivent leur propre cycle, avec des décalages entre les pattes, les mains ou les tentacules. |
| Fauteuils, appareils et systèmes fixes | 88 | Les essieux, pales, volets, vérins et capteurs ont chacun leur mouvement. Le lancement d’un cycle de signal ne déplace pas la nacelle. |
| Postures basses | 4 | Le personnage assis, à genoux ou au sol pousse sur ses mains, ses pieds ou ses genoux. |

Les découpes isolent aussi 2 291 avant-bras et 976 éléments portés, dont des lames, des fourreaux et des pans de vêtement. La marche suit la distance parcourue dans le monde, indépendamment du zoom. Elle s’interrompt à la garde, au saut, à l’impact et au début d’une technique. Les vitesses, les commandes et les zones de contact sont conservées.

L’onglet **Mécanismes** donne les limites de chaque cycle à partir du pivot. Le cadrage de sélection tient compte des deux côtés avant l’entrée, dès la pose de repos. Dans le lecteur, le décalage destiné aux longues attaques ne s’ajoute plus au cadrage du pas. Les échantillons des pièces restent dans la cellule source, même avec le filtrage des pixels sur une rotation.

L’onglet **Déroulé** rassemble les mesures par tenue et par sens. Les 4 908 orientations produisent chacune 36 vues de mouvement différentes. Sur les 176 688 vues, le dernier pixel visible se situe entre −1 et +2 pixels de la ligne de sol. Les contrôles incluent aussi 78 528 vues dans un cadre de 184 × 320 pixels. En additionnant les compteurs par tenue et par sens, on mesure 41 396 vues d’entrée et 27 492 de retrait.

Pour les semelles, le test des articulations examine 193 positions, retour au départ compris. Il compare les longueurs des segments et la position du point porteur entre deux instants consécutifs. À une hauteur normalisée de 200 pixels, le décalage entre ces deux mesures reste inférieur à 0,03 pixel tant que le même point de la semelle porte le poids. Les patins suivent la rotation des roulettes. Le contrôle automatique mesure la continuité et la visibilité. La fidélité du dessin reste à juger à l’œil.

### Changement d’appui des machines

Fenrir posait parfois les quatre pattes en retard lors du changement de diagonale. Sur 448 poses en déplacement, 206 n’avaient aucun appui. Après correction, chaque pose conserve au moins deux appuis et les 1 072 intervalles de contact ont une cible fixe. Le contrôle à vitesse variable couvre aussi 24 000 poses avec inversions et arrêts. Le contrôleur d’origine et les séquences de tir conservent leurs données. Le pont précédent est conservé dans [l’archive des contrôles](../../2026-12-28/parc/fenrir-undead-bridge.txt).

Pour les Gekko, la jambe proche et la jambe éloignée conservent leur branche de flexion au passage du corps. Le Dwarf Gekko transmet la charge par les paumes. Les tests parcourent chaque côté, chaque appui et le retour au début du cycle.

### Marches et gestes mécaniques

- **Vent et mouvement** suit 300 apparences de 232 combattants, dont 273 en Versus et 27 dans Veilbreak. Les 50 cycles déjà dessinés restent en place. Les 242 marches qui manquaient rejoignent les huit premières marches articulées. Les 250 utilisent des segments de jambe séparés, avec des mouvements de bras et de tissu adaptés aux dessins. Les tenues de Parallaxe sont comptées séparément.
- Les contrôles portent sur 18 000 positions en marche, 4 288 en entrée et 2 840 en recul. Sur les marches articulées, l’écart de contact avec le sol va de −1 à 0 pixel. Les silhouettes de sélection et les positions de garde utilisent des contrôles distincts.
- Le châssis de Mantis dans The Twin Snakes utilisait deux fois le même appui vers la gauche. Le second dessin vient désormais d’une image indépendante. La cellule originale qui touche le bord reste exclue. Les deux appuis ont la même ligne de sol. Dans la mire à 1,8 fois la taille de combat, les hauteurs sont de 404,14 et 404,23 pixels.
- Les machines gardent leur point d’appui pendant les tirs. Le tir du lance-missiles et celui de la mitrailleuse commandent des pièces séparées. Les deux assemblages de Tripods avancent des bras différents selon leur tenue. La main de Khamsin suit le manche de la hache et les systèmes fixes signalent leurs actions par l’optique ou les évents.
- **Usure des blindages** déforme les plaques sur six degrés selon cinq matériaux. **Avaries** commande les pannes. Les 33 machines de Versus, 214 tenues supplémentaires et 19 machines de Veilbreak passent chacune par 74 poses. Les contrôles portent sur 19 684 poses, 59 052 points d’attache, 798 ruptures et 988 cadrages de Versus.
- Dans Veilbreak, les tirs du PDW, du drone et du pilon ont des projectiles distincts. Dix séquences dessinent 84 images à la volée.
- Les trois géantes de Veilbreak passent chacune 812 positions de contrôle. Douze duels et séquences de riposte vérifient les plaques, les points faibles, les deux manches et le retour au menu. Les huit petites machines passent 296 mesures de marche et 432 poses de rupture, y compris les chutes et les réinitialisations.

### Arsenal · 35 rencontres dans 16 dossiers

Les vignettes montrent les machines au repos. Le filtre par épisode et **À neutraliser** permettent de retrouver les cibles restantes. Le dossier **Prototypes** réunit le bipède de Peace Walker, REX de The Twin Snakes et le prototype de RAY. Les identifiants et les étapes des dossiers précédents sont conservés. Une partie d'entraînement ne crédite aucun record.

Le pied se lève pendant la préparation de la frappe puis revient au sol pour l'impact. Les frappes à distance sont annoncées par une onde au sol. Pour une salve, les trois traits anticipent les directions des trois projectiles. Le mécanisme vise une position verrouillée et continue de suivre ses propres articulations quand l'opérateur s'éloigne. Les canons de Kodoque ont chacun leur recul. Les angles de Metal Gear D, Gekko, REX TTS et RAY prototype ont été recalés. Mk. II, Mk. III et les petites unités reprennent les proportions de Versus.

Les cibles sont des zones de jeu. Les trois attaches du silo matérialisent les verrous de la mission. Sur Mk. III, le capteur sert de cible au brouilleur. Ces adaptations, les hauteurs relatives et les limites mécaniques ne constituent pas un relevé de dimensions réelles.

| Vérification | Mesure |
| --- | --- |
| Couverture du menu | Les 35 fiches et les 16 dossiers s'ouvrent. Les trois missions du nouveau dossier ont été enchaînées avec rechargement après la première. |
| Combat autonome | Le pilote de test a terminé chacune des 35 missions par les commandes du moteur. Il a neutralisé 138 pièces sur 42 unités, renforts compris, en 64 519 pas. |
| Appuis et cibles | 111 attaques suivies depuis trois places sur 24 864 pas, avec 623 poses et 2 085 cibles mesurées sur le rendu. Le cadre et les appuis restent fixes. |
| Portée et esquive | Chaque attaque a été testée contre dix positions au sol. Les 111 possèdent une position exposée et une esquive depuis cet endroit. Une arme neutralisée avant son tir ne cause aucun dégât. Sur 67 attaques à distance, 66 peuvent atteindre le point de départ. Le rail fixe de Chaioth rencontre la cible à 820 unités. |
| Duels spécialisés | Les cinq combats sont gagnés par les commandes du jeu. Ils ont leur propre rythme et leur propre sauvegarde. Ces adversaires figurent aussi dans les 35 fiches de l’Arsenal. |

Dans **Pause → Réglages de l’image**, neuf options partagées commandent le fond, les ombres, la météo, la lumière des tirs et les impacts. Une destruction part de la dernière position intacte de la pièce. Les fragments restent sur le terrain entre les vagues et disparaissent au redémarrage. Le mouvement réduit place directement les débris au repos. Les sept rencontres dont le décor prévoit de la pluie, de la neige, de la poussière ou des braises reprennent la météo du lieu. Seul l'arrière-plan change de résolution avec la charge. L'opérateur, la machine, le premier plan et les indications restent en 1 280 × 720.

Les essais des 35 impacts passent sur Canvas et WebGL2 logiciel, y compris en mouvement réduit. Sur les sept rencontres exposées à la météo et sur REX, deux allers-retours entre les profils à la même image de l'explosion restituent exactement la vue initiale stabilisée. Sur GRAD, les trois premières lectures de WebGL logiciel diffèrent déjà entre elles en Classique. Le rapport les conserve séparément. Douze formats tactiles ont été vérifiés dans Chromium. Les dix commandes de jeu ont également été pressées à 844 × 390.

Les feuilles **Arsenal** et **Attaques** du [classeur](Maree.xlsx) détaillent les résultats de chaque mission, les abscisses et les esquives réussies depuis la position de référence.

### Défis d’AC!D et de Revengeance

Choisissez le combat dans les opérations de machines. **Duel** donne accès à une cible. En **Chronique**, AC!D classe le résultat du dossier choisi. L’**Archive** de Revengeance enchaîne RAY, GRAD et EXCELSUS, dans cet ordre. Chaque mission renouvelle les réserves du joueur.

| Action | AC!D | Revengeance |
| --- | --- | --- |
| I | Tirer une carte | Frapper à portée ou enchaîner les coupes en mode Lame |
| J | Déployer un leurre ou une impulsion EMP | Parer |
| K | Changer de cible | Activer le mode Lame ou utiliser une impulsion EMP contre GRAD |
| L | Utiliser une ration | Appliquer une nanopâte |
| R ou ↓ + I | Recharger au relais à gauche | Changer de cible |

Les flèches servent à se déplacer, sauter et s’accroupir. Maintenez **Maj** pour courir. **Échap** suspend le combat. En paysage sur un petit écran, les commandes encadrent l’arène. En portrait, la santé, la cible et les réserves figurent au-dessus du jeu.

Le décor, les pièces et l’opérateur de l’épisode doivent être prêts avant le lancement. Un changement de cible annule le départ en attente. En cas d’interruption du chargement, le bouton de lancement permet de reprendre. Les lieux utilisent les illustrations disponibles de l’épisode. Les effets de profondeur, les distances de combat et les points faibles sont adaptés à l’arène 2D.

Les repères orange délimitent la zone de danger. Leurs traits inférieurs se rejoignent à l'impact. Pour une lame haute, baissez-vous ou parez. Pour la lame basse, sautez ou parez. La touche **Parade** se détache pendant la fenêtre de réaction si le personnage peut agir. Une parade ouvre la lame aux frappes. Quand elle est fragilisée, enclenchez **Lame** puis répétez **Coupe**.

La jauge générale d’EXCELSUS additionne ses appuis, ses deux lames et son cœur. Les barres courtes détaillent la phase en cours. Quand le dernier appui cède, le chronomètre du duel s'arrête pendant la transition. Le châssis descend pendant 42 pas puis absorbe le choc en 12 pas. En mouvement réduit, il prend directement sa position finale. Bras et lames pivotent autour de leur centre commun après rupture. Le contact avec le sol utilise les contours de découpe des pièces.

Les feuilles **Défis**, **Écrans** et **EXCELSUS** reprennent les essais réalisés dans Chromium sur ordinateur, avec émulation tactile pour les gestes. Les séquences d'appuis et de lames utilisent des ruptures et des attaques simulées. Les parties complètes sont pilotées au clavier. Les trajectoires et les masses projetées constituent une adaptation en deux dimensions.

| Vérification | Mesure |
| --- | --- |
| Cinq combats complets | 6 486 pas sur cette exécution, avec un opérateur, un fond et un premier plan dessinés à chaque pas. Les 543 comparaisons à temps égal conservent les appuis quand le joueur change de côté. |
| Lames | Les traits des 24 coupes traversent le point visé. L’écart géométrique est inférieur à 0,000001 unité de jeu avant arrondi à l’écran. Les douze variantes du combat d’EXCELSUS se terminent sans attaque issue d’une lame détruite. |
| Appuis d’EXCELSUS | 24 ordres des appuis × 2 ordres des lames × 2 réglages de mouvement. Sur 3 276 poses et 5 184 contrôles des articulations, l'écart maximal mesuré est inférieur à 0,00003 pixel. Dans la bande de contrôle, le dernier pixel d'opacité supérieure à 45 sur 255 atteint la ligne 589. Le sol est à 590. |
| Poignets | Pendant les 84 pas actifs observés, la hauteur de la pointe reste dans la tranche annoncée. L'autre lame reste en place. Le test porte sur la hauteur. L'onde de coupe conserve sa portée propre. |
| Contact au sol | À position identique, la première zone de Kodoque retire 620 points au joueur resté à terre. Le joueur qui saute conserve ses 10 000 points. |
| Archive | La série de trois victoires, le temps cumulé et l’ordre des rencontres sont conservés au rechargement. |
| Commandes | Les onze boutons restent accessibles sur chacune des deux pages dans quinze formats. Saut bref, course à deux doigts, annulation du toucher, pause, perte de focus, changement de cible et reprise après interruption du chargement sont rejoués dans chaque page. |

### Décors en mouvement

Les 141 arènes de Versus et les 20 sites de Veilbreak comprennent 515 éléments destructibles. Chaque lieu reçoit un équipement adapté au terrain. On trouve 41 girouettes, 27 vannes, 29 tourets et 64 relais. Une vanne percée émet un jet, un câble se déroule, le signal du relais faiblit et les pales réagissent aux rafales.

**Météo dynamique** pilote aussi deux plans d’air à des profondeurs différentes. La force et le déplacement du vent suivent le temps du combat. La fumée se déporte, les précipitations se déplacent plus vite au premier plan et les impacts soulèvent la matière du sol. Les lieux sans précipitations conservent un ciel sec. Les équipements brisés restent visibles d’une manche à l’autre et sont réparés au début d’une revanche.

**Lumière volumétrique** ajoute la fumée et l’éclairage local des explosions. Les éclats créent des ondes en atteignant un sol mouillé. Les réglages de réduction des mouvements et des flashes restent indépendants. Les tests parcourent chaque terrain dans Chromium, en Canvas et en WebGL2 logiciel. Un contrôle numérique séparé combine 256 configurations, trois niveaux de qualité et deux états de chargement des illustrations, soit 247 296 cas.

### Salve · Munitions et entraînement

Les trois Box-Tank en tenue d’origine conservent leurs deux opérateurs et leurs quatre bottes. Le tube s’oriente sur son embase, recule à chaque départ et revient dans son logement. Le bord du canon suit le mouvement du tube. La visée est fixe pour chaque dessin. Elle ne suit pas la cible. Chaque obus part de la bouche visible au moment du tir, y compris les deux départs retardés de la salve.

La munition explosive laisse une traînée chaude. Deux bandes vertes et une onde froide identifient l’anesthésiant. Le fumigène a une bande claire et laisse un nuage qui épouse le sol. La fumée de fond se déporte avec le vent quand les volumes sont actifs. La zone de couverture reste fixe. Les munitions fumigènes et anesthésiantes ne déclenchent plus d’incendie du décor. **Sans flash** et la réduction des mouvements masquent l’éclair de bouche.

En entraînement, ouvrir **Pause → Dojo → Collisions et trajectoires**. Les points indiquent le trajet d’une grenade déjà lancée. Les points élargis marquent les rebonds. Le compte à rebours donne le délai de détonation en secondes de jeu. Le cadre représente la zone de touche et l’ellipse représente la couverture de fumée. Plusieurs obus visant le même point partagent le compte à rebours le plus proche. Les tirs guidés, ceux qui reviennent et ceux qui quittent le terrain sans exploser restent sans prévision.

Les trois onglets du [classeur](Maree.xlsx) détaillent ces essais.

| Onglet | Mesure |
| --- | --- |
| Munitions | Les 96 essais sur Canvas et WebGL logiciel couvrent 192 départs et autant d’impacts. Écart maximal de 0,000023 pixel entre le centre de bouche dessiné et le départ de l’obus avant arrondi à l’écran. |
| Distances | Deux cartons au sol, sans déplacement initial. Pour chaque portée entière de 160 à 1 000, les dégâts et la somnolence concordent entre J1 et J2. Les points d’impact restent à moins de 0,009 unité de différence horizontale et 2,62 de différence verticale. Les 100 920 projections concordent avec les 20 184 points d’impact sur ces 10 092 duels. |
| Projections | Sur 180 images de Parallaxe, la copie ciblée des silhouettes donne les mêmes pixels que la couche complète. Les rectangles couvrent en moyenne 5,4 % de la surface des deux couches. |

### Affûts · Les sept tenues de chaque Box-Tank

Chaque version possède un point de fixation et un bord de bouche relevés sur son propre dessin. Un manchon relie le tube mobile à la tourelle. Le recul accompagne chacun des trois départs. Dans le Codex, faire avancer la technique image par image pour observer la préparation, le départ et le retour. Le réglage de la visée reste celui du carton d’origine, quelle que soit la tenue.

Les onglets **Affûts** et **Portées** distinguent le contrôle du dessin et celui des règles du duel. Le premier suit la bouche, l’éclair et l’obus sur les deux moteurs de rendu. Avec les trois tenues d’origine, les 768 scénarios totalisent 1 536 départs et autant d’impacts. L’écart maximal entre le canon et l’obus est inférieur à 0,000024 pixel avant arrondi à l’écran. Le second compare les trois cartons et leurs 21 variantes au sol. Sur 80 736 duels, les 161 472 obus et les 807 360 prévisions retrouvent la portée, les dégâts et la somnolence de la tenue d’origine pour chaque côté. Le fumigène peut couvrir une cible sans lui infliger de dégâts.

### Plans fixes et ombres mobiles

Quand la caméra reste stable pendant trois images, le jeu conserve les couches fixes du fond jusqu’à la première couche animée. Cette surface occupe au plus 3 686 400 octets pour les pixels. Un déplacement, un zoom, un changement de résolution ou un autre décor imposent un nouveau dessin. La pluie, les ombres, les combattants et les objets détruits restent indépendants. Dans Veilbreak, le fond peut être conservé quand les mouvements sont réduits.

L’onglet **Plans** compare les 161 lieux à trois résolutions avec et sans mouvement. Les 2 898 comparaisons retrouvent exactement les pixels du dessin direct, transparence comprise. Dans Versus, avec mouvement, 110 lieux permettent de conserver le fond entier, 12 seulement ses premières couches et 19 demandent un dessin complet à chaque image.

L’onglet **Textures** compare 42 scènes de duel en Canvas et WebGL 2 logiciel, à 1 280 × 720. Quand le fond entier est stable, le jeu peut conserver sa texture sur la carte graphique. Le masque d’ombre est envoyé à chaque image. Un déplacement de caméra et un zoom imposent chacun un nouvel envoi.

### Éclairage du duel · mesures de Marée

`cadence.mjs` alterne les modules d’éclairage du commit `1509f783` et ceux de Marée sur le même pont sous la pluie. Les deux versions utilisent le même moteur de combat, les mêmes poses et les mêmes effets. La mesure inclut la lecture d’un pixel sur une surface indépendante. Chaque version dessine 120 images par scène avec Canvas et 48 avec WebGL2 logiciel. Le test utilise Chromium avec une fenêtre tactile de 844 × 390. Les médianes ci-dessous sont en millisecondes par image. L’onglet **Rendu** fournit aussi le temps CPU et le 95ᵉ percentile.

| Scène | Canvas avant | Canvas après | SwiftShader avant | SwiftShader après |
| --- | ---: | ---: | ---: | ---: |
| Repos, allégé | 77,5 | 41,7 | 273,2 | 215,4 |
| Déplacement, allégé | 76,7 | 42,0 | 281,0 | 214,7 |
| Explosion, allégé | 84,2 | 47,1 | 271,2 | 212,2 |
| Déplacement, complet | 97,1 | 92,5 | 328,9 | 317,9 |
| Classique | 18,0 | 16,4 | 66,6 | 71,6 |

En déplacement au niveau allégé, la médiane baisse de 45,2 % sur Canvas. Avec SwiftShader, le gain précédent était de 23,6 %. La copie ciblée des silhouettes intervient uniquement sur Canvas 2D. Les rendus Nouvelle génération dépassent encore les 16,67 ms sur cette machine. Le témoin Classique conserve le même rendu et varie aussi entre les passages. Sur Canvas, 35 puis 69 images sur 120 respectent ce budget. Une mesure sur téléphone physique est nécessaire pour connaître la cadence sur cet appareil.

`cadence.mjs --zone` isole la dernière modification par rapport à `685ec7fb`. Sur les deux niveaux allégés de Canvas, un dessin unique permet de restreindre les copies au rectangle du combattant avec trois pixels de marge. Les compositions multiples, les ombres portées sur la source, les filtres et les rotations gardent une couche complète. En déplacement au niveau le plus léger, la médiane passe de 55,9 à 43,6 ms. En qualité complète, le témoin varie de 92,4 à 99,9 ms. Ces mesures indépendantes subissent la charge de la machine.

### Coût du fond à caméra fixe et en travelling

`cadence.mjs --plans` isole la conservation des plans fixes par rapport à `45c86c04`. Chaque cellule donne les médianes avant et après en millisecondes par image. Le pont, les options et la position des personnages sont identiques dans les deux versions. Les deux dernières scènes font avancer la caméra et empêchent toute réutilisation du décor.

| Scène | Canvas | WebGL 2 logiciel |
| --- | ---: | ---: |
| Repos, allégé | 46,6 → 42,2 | 222,3 → 202,6 |
| Déplacement, allégé | 48,1 → 44,1 | 230,0 → 219,0 |
| Explosion, allégé | 46,3 → 43,7 | 240,7 → 214,8 |
| Déplacement, complet | 84,9 → 75,4 | 361,7 → 308,8 |
| Classique | 12,7 → 5,0 | 77,8 → 53,7 |
| Travelling, allégé | 37,8 → 37,0 | 204,0 → 201,7 |
| Travelling classique | 14,5 → 14,6 | 73,5 → 72,3 |

En Classique à caméra fixe, 117 images sur 120 prennent au plus 16,67 ms avec Canvas, contre 107 auparavant. Les pics varient selon les passages. Le 95ᵉ percentile de l’explosion sur Canvas augmente de 85,9 à 142,5 ms malgré la baisse de la médiane. Le profil avancé demande encore des optimisations et une vérification sur téléphone.

### Ciel fixe et ombres mobiles

Sur un plan fixe entièrement dessiné, les couleurs du ciel ne changent pas avec la pose des combattants. WebGL 2 reprend la partie haute de l’image éclairée et traite à nouveau la bande du sol où les ombres se déplacent. L’éclairage des personnages, la météo, la fumée et les reflets restent animés. Changer de scène, de lumière, de focale, de résolution ou d’option visuelle renouvelle l’image.

Une surface de 3 686 400 octets peut être allouée en 1 280 × 720 et 960 × 540. En 640 × 360, son coût de copie annule souvent le gain. Ce niveau conserve donc le calcul direct. Si la carte graphique refuse la surface, le jeu continue avec les ombres et l’éclairage WebGL 2. La perte du contexte complet bascule vers Canvas en attendant le retour de WebGL.

Les contrôles de l’onglet **Ciel** comparent les 921 600 pixels de chaque image avec le calcul direct. Ils couvrent la marche, la garde, un saut, un impact, le travelling, le zoom et le repos sur chaque résolution. Le test vérifie séparément les changements d’éclairage, de brume, de rayons, de courbe filmique et d’ombres.

`cadence.mjs --ciel --gpu` alterne la version `c1618477` et le calcul du ciel fixe, 48 images par version et par situation. Sous SwiftShader, les médianes de déplacement passent de 333,0 à 260,8 ms en définition complète et de 248,8 à 236,0 ms en définition intermédiaire. Sur l’explosion intermédiaire, la médiane passe de 274,3 à 251,6 ms.

La série complète est dans **Rendu**. Même les témoins fluctuent. En allégé, sans réutilisation du ciel, la médiane du duel passe de 195,7 à 209,6 ms. En travelling intermédiaire, le 95ᵉ percentile monte de 579,2 à 837,6 ms. Le test inclut la lecture synchrone d’un pixel et utilise un GPU émulé. Il reste à mesurer la régularité des images sur appareil.

### Éclairage en mouvement · mesures de Ressac

Les sources sans influence sur les pixels visibles sont écartées avant le calcul des matières. Les réflecteurs tiennent compte de la présence de métal. Pour chaque profil, 192 images sont comparées à la révision `ac0dffe7`. Les quatre profils Chromium, Canvas et WebGL2 logiciel sur ordinateur et écran tactile émulé, donnent 768 images et 707 788 800 pixels identiques.

Dans la scène comportant six projectiles et deux lampes, le calcul Canvas des matières sur deux acteurs passe de 19,55 à 14,45 ms sur ordinateur et de 17,10 à 11,72 ms sur écran tactile émulé. Avec deux lampes directes seules, il passe de 19,27 à 21,03 ms sur ordinateur et de 18,10 à 14,00 ms sur écran tactile émulé. Sur WebGL2, les essais de la scène mixte écartent 320 des 504 sources cumulées par profil. Les mesures de temps de SwiftShader fluctuent selon la charge. La cadence en partie sur appareils physiques reste à mesurer.

### Mesures précédentes du processeur · Averse

Le moteur peut réutiliser un éclairage déjà calculé si les pixels, le cadrage et la lumière concordent. La limite est de douze entrées et 12 Mio. La comparaison avec `96e83c1d` retrouve exactement les mêmes 132 710 400 pixels sur 144 images.

| Situation | Avant, en ms | Après, en ms |
| --- | ---: | ---: |
| Pose immobile | 7,28 | 3,42 |
| Alternance de poses | 13,72 | 5,10 |
| Translation | 7,58 | 6,55 |
| Variation de la lumière du décor | 7,45 | 7,93 |
| Lumière directe mobile | 19,88 | 21,32 |
| Réflecteur mobile | 13,17 | 13,58 |

Ces mesures isolent le traitement des matières dans Chromium. Elles varient selon la charge. L’éclairage changeant reste coûteux. Seul un essai du jeu complet sur appareils physiques permettra de confirmer la cible de 60 images par seconde.

## Chroniques illustrées

Ouvrir **Chroniques**, rechercher une histoire, lancer le prologue puis choisir **Illustration**. Les flèches parcourent les tableaux sans déplacer la progression du récit. Sur une composition, **Voir le décor seul** retire les objets et le personnage. Le lecteur garde le personnage à gauche du texte sur ordinateur et place les deux motifs sous le titre sur mobile. La galerie reprend le cadre entier.

Le [registre Lucarne](Lucarne.xlsx) donne pour chaque page l’histoire, l’emplacement, le traitement et les planches. Les anciennes peintures restent en place. Six nouvelles séries de six tableaux illustrent la piscine, le cachet, la gourde, la borne d’arcade, la selle et la quittance. Chaque planche de 1 374 × 1 145 pixels contient deux colonnes et trois rangées. La taille d’affichage de la galerie ne constitue pas une résolution UHD native.

| Traitement | Histoires | Pages |
| --- | ---: | ---: |
| Peinture déjà disponible | 96 | 576 |
| Peinture ajoutée | 6 | 36 |
| Composition avec décor, personnage et détail peint | 252 | 1 512 |
| Total hors exercices | 354 | 2 124 |

Les 27 détails peints se répartissent sur trois planches de 1 254 × 1 254 pixels. Le choix dépend de l’accessoire et du texte de la page. Les 252 histoires composées restent à peindre individuellement. Les intermèdes, simulations et couvertures conservent leur traitement.

Le contrôle exhaustif attend les images décodées puis compare les empreintes des rendus réduits à 128 × 72 pixels dans Chromium. Cela détecte un doublon de composition et un chargement incomplet. La relecture artistique et la conformité au récit restent des contrôles manuels. Le test de lecture ouvre Khamsin à 1 440 × 900 et à 390 × 844, feuillette la galerie, isole le décor et vérifie le retour à la bonne page.

## Vérification

Depuis la racine du dépôt avec Playwright et Chromium installés. Utiliser `CQC_BROWSER_PATH` si le navigateur se trouve ailleurs que dans `/usr/bin/chromium`.

### Contrôles de Marée

Les commandes suivantes produisent des fichiers de mesure dans un dossier temporaire. Le contrôle intégral dure plus longtemps que le contrôle d’une seule image par geste. On peut le répartir entre plusieurs processus en passant deux indices numériques avant les options. Le premier est inclus et le second est exclu. Les tenues natives nécessitent curl et un accès aux fichiers du dépôt.

```sh
export CQC_CAPTURE="$(mktemp -d)"
cdossier=docs/cqc-reprise/2026-12-27/optique
node --test scripts/test-cqc-p21-machine-costumes-20261212.mjs scripts/test-cqc-ressac.mjs
node "$cdossier/ressac.mjs" --maree
node "$cdossier/portraits.mjs"
node "$cdossier/galerie.mjs"
node "$cdossier/pas.mjs"
node "$cdossier/pas.mjs" --natifs
node "$cdossier/articulations.mjs" --extremes
CQC_ARSENAL_REPORT="$CQC_CAPTURE/tirs-arsenal.json" npm run cqc:machines:check
node "$cdossier/vignettes.mjs"
node "$cdossier/navigation-arsenal.mjs" --captures
node "$cdossier/arsenal.mjs" --missions
node "$cdossier/duels-machines.mjs"
node "$cdossier/operations-machines.mjs"
node "$cdossier/operations-machines.mjs" --contacts
node "$cdossier/operations-machines.mjs" --archive
node "$cdossier/appuis-excelsus.mjs"
node "$cdossier/navigation-defis.mjs"
node "$cdossier/effets-arsenal.mjs" --captures
node "$cdossier/effets-arsenal.mjs" --gpu
node "$cdossier/tempete.mjs" --all --matrix
node "$cdossier/tempete.mjs" --all --gpu
node "$cdossier/fluidite.mjs"
node "$cdossier/cadence.mjs"
node "$cdossier/cadence.mjs" --gpu
node "$cdossier/cadence.mjs" --zone
node "$cdossier/cadence.mjs" --plans
node "$cdossier/cadence.mjs" --plans --gpu
node "$cdossier/cadence.mjs" --ciel --gpu
node "$cdossier/plans.mjs" --all
node "$cdossier/textures.mjs"
node "$cdossier/textures.mjs" --gpu
node "$cdossier/textures.mjs" --gpu --sans-ciel
node "$cdossier/projections.mjs"
node "$cdossier/munitions.mjs"
node "$cdossier/munitions.mjs" --gpu
node "$cdossier/distances.mjs" --all
node "$cdossier/munitions.mjs" --tenues
node "$cdossier/munitions.mjs" --tenues --gpu
node "$cdossier/distances.mjs" --tenues --all
node "$cdossier/variantes.mjs" 0 382 --complet --strict --base
node "$cdossier/commandes.mjs" "$CQC_CAPTURE"/integrales-all-*.jsonl
# Vérifier le relevé livré sans relancer le navigateur
node "$cdossier/commandes.mjs"
```

Pour réévaluer les cadrages, réunir les limites des gestes et des marches. Le dernier script produit le catalogue à comparer avec `public/cqc/src/cqc-codex-cadrages.js`.

```sh
node "$cdossier/variantes.mjs" 0 382 --cadres --base
node "$cdossier/pas.mjs" --cadres
node "$cdossier/cadrages.mjs" --marches="$CQC_CAPTURE/cadrages-pas.json" "$CQC_CAPTURE"/cadrages-all-*.jsonl > "$CQC_CAPTURE/cadrages.js"
```

Une fois les cadrages installés, rejouer les marches et les gestes. L’option `--selection=fichier.json` de `variantes.mjs` accepte un tableau de clés `uid:tenue` pour contrôler un sous-ensemble. Utiliser un dossier de sortie distinct pour conserver les résultats du passage intégral.

### Autres contrôles

```sh
node --test scripts/test-cqc-optique*.mjs scripts/test-cqc-appuis-machines.mjs scripts/test-cqc-machines-degats.mjs scripts/test-cqc-degats-decor.mjs scripts/test-cqc-lucarne.mjs scripts/test-cqc-ressac.mjs
node docs/cqc-reprise/2026-12-27/optique/tenues.mjs --all
node docs/cqc-reprise/2026-12-27/optique/variantes.mjs --local
# Le lot natif utilise curl pour les fichiers distants du dépôt
node docs/cqc-reprise/2026-12-27/optique/variantes.mjs --native
node docs/cqc-reprise/2026-12-27/optique/ressac.mjs
node docs/cqc-reprise/2026-12-27/optique/marche.mjs
node docs/cqc-reprise/2026-12-27/optique/marche.mjs --appuis
node docs/cqc-reprise/2026-12-27/optique/articulations.mjs
node docs/cqc-reprise/2026-12-27/optique/vol.mjs
node docs/cqc-reprise/2026-12-27/optique/matieres.mjs
node docs/cqc-reprise/2026-12-27/optique/matieres.mjs --mobile
node docs/cqc-reprise/2026-12-27/optique/matieres.mjs --webgl
node docs/cqc-reprise/2026-12-27/optique/matieres.mjs --webgl --mobile
node docs/cqc-reprise/2026-12-27/optique/pluie.mjs
node docs/cqc-reprise/2026-12-27/optique/pluie.mjs --gpu
node docs/cqc-reprise/2026-12-27/optique/recits.mjs --all
node docs/cqc-reprise/2026-12-27/optique/lecture.mjs
node docs/cqc-reprise/2026-12-27/optique/objets.mjs
node docs/cqc-reprise/2026-12-27/optique/chaine.mjs
node docs/cqc-reprise/2026-12-27/optique/chaine.mjs --canvas
node docs/cqc-reprise/2026-12-27/optique/accessoires.mjs --gpu
node docs/cqc-reprise/2026-12-27/optique/volume.mjs
node docs/cqc-reprise/2026-12-27/optique/avaries.mjs --plates --roster
node docs/cqc-reprise/2026-12-27/optique/gpu.mjs
node docs/cqc-reprise/2026-12-27/optique/gpu.mjs --canvas
node docs/cqc-reprise/2026-12-27/optique/horizon.mjs
node docs/cqc-reprise/2026-12-27/optique/horizon.mjs --canvas
node docs/cqc-reprise/2026-12-27/optique/accessoires.mjs
node docs/cqc-reprise/2026-12-27/optique/ombres.mjs
node docs/cqc-reprise/2026-12-27/optique/qualite.mjs
node docs/cqc-reprise/2026-12-27/optique/qualite.mjs --canvas
node docs/cqc-reprise/2026-12-27/optique/surfaces.mjs
# Contrôle facultatif en ligne des tenues référencées dans GitHub
node docs/cqc-reprise/2026-12-27/optique/surfaces.mjs --pinned
node docs/cqc-reprise/2026-12-27/optique/blindage.mjs
node docs/cqc-reprise/2026-12-27/optique/blindage.mjs --reduced
node docs/cqc-reprise/2026-12-27/optique/coques.mjs
node docs/cqc-reprise/2026-12-27/optique/tirs.mjs
node docs/cqc-reprise/2026-12-27/optique/contours.mjs
node docs/cqc-reprise/2026-12-27/optique/veilbreak.mjs --all
node docs/cqc-reprise/2026-12-27/optique/veilbreak.mjs --canvas --all
node docs/cqc-reprise/2026-12-27/optique/controle.mjs --all
node docs/cqc-reprise/2026-12-27/optique/controle.mjs --canvas --all
```

Sans `--all`, le test rapide couvre les quatre premières arènes de Versus ou deux sites de Veilbreak avec deux adversaires chacun. La variable facultative `CQC_CAPTURE` désigne un dossier existant qui recevra huit captures WebP pour le test Versus et quatre pour le test Veilbreak.

- 164 tests Node couvrent les 17 536 configurations historiques, la parallaxe, les ombres, le repli, les éclats, les sources lumineuses, le relief, les matières, les reflets, la diffusion, la cadence, la météo, les dégâts et le catalogue des tableaux.
- Le test de pause observe le rendu réel dans Versus et Veilbreak, sur quatre tailles de fenêtre par jeu de 320 × 520 à 1 366 × 768. Il vérifie la lisibilité du graphique, le retour après annulation et la remise à zéro après un changement de profil.
- La mesure des surfaces avant Ressac couvrait 3 440 associations de combattant et tenue dans Versus et 120 dans Veilbreak. Dans Versus, le contrôle local des matières porte sur 3 276 poses de référence, dont 26 machines articulées. Le complément en ligne vérifie les empreintes des planches de 164 tenues avant de contrôler leur masque. Veilbreak comprend 80 tenues et 40 adversaires. La vérification échantillonne la pose de référence de chaque apparence. Elle n’évalue pas chaque image de chaque animation.
- 141 arènes sur 141 chargées, rendues puis comparées sous les deux profils dans Chromium avec WebGL2 logiciel et dans une fenêtre tactile de 844 × 390 sans WebGL. Le test vérifie les changements de pixels et la stabilité des données de combat. Onze sols reçoivent la projection humide. Quatre arènes Versus et deux sites Veilbreak ont fait l’objet d’une comparaison visuelle détaillée.
- Six tirs de carabine de Parallaxe ont été joués depuis les deux côtés du pont du tanker. Chaque côté donne les mêmes 26 positions et les mêmes dégâts en Classique, en Nouvelle génération et avec les flashes atténués. La bouche de l’arme et la balle éclairent d’abord deux points, puis la balle reste seule éclairée, suivie du point d’impact.
- Dans Veilbreak, les 20 boss et les 20 ennemis ont été affrontés sur les 20 sites, avec 19 machines articulées et cinq sites humides. Les 40 duels ont été comparés sur chacun des deux moteurs. L’état du jeu, la caméra et l’interface restent stables. Entre deux dessins Classique de la même pose, Chromium a modifié certains pixels dans 16 cas sur 40 avec SwiftShader et aucun sur Canvas. Après un redessin de stabilisation, les 80 retours à Classique sont identiques au pixel près.
- Sur Veilbreak, le contour de lisibilité d’un pilote éloigné est ajouté à la composition finale. Face à Goliath à 26 % de zoom, le test constate un seul contour dans chaque profil. Face à Rail Warden à 89 %, aucun contour n’est nécessaire.
- Le retour à Classique redonne les pixels initiaux sur le duel témoin. Une frappe et une explosion produisent 38 éclats en un appel WebGL2. La perte puis la restauration des trois contextes ont été simulées.
- Sur la mire d’ombre, le bord commence à la ligne 568. Un saut de 120 pixels déplace l’ombre de 31 pixels. Le flash éclaire le corps et laisse son ombre intacte.
- En Versus, les 33 entrées classées machines ont affiché six zones endommagées, de la fumée et des étincelles dans 17 duels de contrôle. Le test fixe la vie à 12,5 % et simule un impact récent.
- Sur Goliath, une série d’attaques au clavier a fait apparaître six marques et deux ouvertures. Le mode Mouvement réduit conserve les mêmes seuils sans afficher de fumée ni d’étincelles. Les dégâts préservent chaque valeur de transparence contrôlée.
- Le test de qualité force les trois niveaux sur une pose fixe du pont du tanker. Chaque mesure inclut le dessin et la lecture synchrone d’un pixel. Le test vérifie les dimensions des trois passes, les quatre coins du décor, la réutilisation des cartes et la conservation des données du duel. Ces mesures sur serveur sans carte graphique physique ne prédisent pas la cadence sur téléphone.

- Le mouvement secondaire couvre 300 apparences de 232 combattants, dont 273 tenues dans Versus et 27 dans Veilbreak. Les deux pas d’Old Snake préservent l’épaule et animent le ruban. Le contrôle porte sur 1 604 dessins orientés, dont 624 au repos, 852 en marche, 52 en garde, 44 accroupis et 32 en saut. Les 300 profils incluent la marche. Les 852 poses orientées de marche correspondent à 482 dessins et 370 miroirs. Le décalage d’un élément souple s’arrête sur les pixels opaques du corps. Les poses non réglées restent intactes.
- Pour les avaries, le test sur les 19 machines Veilbreak vérifie trois fragments distincts par orientation au repos, soit 114 découpes. Les 33 machines de Versus passent le contrôle des trois fragments en 17 matchs avec dégâts injectés. Un duel enregistré sur 1 676 pas de simulation reproduit la rupture au pas 448. Une ancienne rediffusion reste sans avaries.
- Le test de décor désactive les flashes pour deux explosions simulées, vérifie la disparition du faisceau et tire deux fois à la carabine lors de la revanche. La résistance du projecteur passe de deux à un puis à zéro.
- Le contrôle des shaders compare 27 rendus sur WebGL2 logiciel et 27 sans WebGL à la référence CPU. Transparence identique, écart maximal de couleur visible inférieur à un niveau sur 255.

Les deux moteurs évitent de redessiner quand la simulation n’a pas avancé. Dans Versus, les changements de réglage, de taille et de pause redemandent une image. À 120 Hz, une simulation à 60 pas par seconde requiert 60 dessins sur la seconde de test. L’essai couvre aussi 60, 90, 144 et 240 Hz.

Le test de volume utilise la révision Git `aaba7f34` comme référence. Il compare les pixels et les compteurs dans 36 situations, aux trois niveaux de qualité. Il mesure ensuite séparément le coût de la lumière volumétrique et de l’occlusion. La cadence de jeu sur matériel physique reste à mesurer.

### Mesures de rendu antérieures

Le [classeur de référence avant Lucarne](Horizon.xlsx) réunit les 141 arènes de Versus, les 40 duels de Veilbreak, les 120 attaches vérifiées et les résultats des deux séries. La part de pixels modifiés décrit une différence entre deux profils sur un cadrage fixe. Elle ne mesure pas la qualité de l’image.

Dans Chromium, neuf dessins par niveau sont intercalés sur le même duel figé. Chaque cellule de temps donne la médiane en millisecondes, lecture synchrone d’un pixel comprise. Une première série a tourné avec les contrôles du vestiaire, la seconde après la fin des autres tests.

| Contexte | Moteur | Complet | Intermédiaire | Allégé | Réemplois des cartes |
| --- | --- | ---: | ---: | ---: | ---: |
| Seul | Canvas sans GPU | 87,2 | 89,6 | 86,2 | 58/60 |
| Seul | SwiftShader | 257,3 | 224,5 | 196,7 | 57/60 |
| En parallèle | Canvas sans GPU | 99,4 | 106,6 | 182,7 | 58/60 |
| En parallèle | SwiftShader | 479,5 | 352,4 | 446,9 | 57/60 |

Les deux moteurs utilisent ici le processeur du serveur. Aucun n’atteint 16,67 ms par dessin sur ce test avec lecture bloquante. Les variations entre les deux séries limitent les conclusions sur le gain du mode adaptatif. Une mesure sur téléphone et GPU physique reste nécessaire.
