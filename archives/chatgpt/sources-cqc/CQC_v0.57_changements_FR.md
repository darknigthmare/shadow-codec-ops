# CQC Versus Legacy 0.57 — changements

Base : archive v0.56 réellement disponible et vérifiée, SHA-256 `2d95fb8b28efa9beada950bd101dc8eee20dbfbca1b775a4c4002f3d497bee03`. La v0.57 conserve les 354 profils et l’intégralité des récits individuels de cette base.

## Combats

- Une garde maintenue continue à bloquer pendant la réaction à un coup bloqué. Les attaques basses, le relâchement et la rupture de garde gardent leurs effets.
- Tenter d’enchaîner une technique sans ressource ou en délai de recharge ne supprime plus la récupération du coup précédent.
- Les directions pressées dans la fenêtre de finisher sont mémorisées et tiennent compte du côté du gagnant et des touches personnalisées.
- F2 suspend aussi le choix et l’animation d’un finisher ; F1/F2 peuvent fermer leur archive pendant la pause. Échap ferme aussi une archive dans le moteur embarqué sans ouvrir une seconde pause dans les Chroniques.
- Le niveau `legend` est reconnu par l’IA ; le mutateur de ressources libres fonctionne hors entraînement.
- Changer d’arène dans la galerie n’empile plus plusieurs boucles d’animation. Fermer la galerie arrête sa boucle.
- Les pistolets et revolvers ne sont plus systématiquement dessinés comme des fusils lors d’une attaque balistique.

## Apparence

Les trente arènes existantes possèdent désormais leur panorama peint. La caméra déplace le fond et un premier plan distinct ; la météo évolue avec le temps de simulation. La ligne physique de combat reste identique. Les métadonnées d’OKB Zero utilisent le climat aride du nouveau décor.

Les acteurs procéduraux ont des membres articulés et des poses liées à leur état réel : déplacement, garde, accroupissement, saut, dash, attaque, recul et chute. L’extension d’un coup suit sa préparation, sa période active et sa récupération. Les armes, coiffes et accessoires disponibles restent liés au profil ; les machines et animaux possèdent des morphologies adaptées. Ce travail ne constitue pas une livraison de sprites finaux dessinés image par image.

Les 354 portraits illustrés de la v0.56 apparaissent aussi dans la sélection et les fiches du Versus actuel. Les illustrations passent par un cache et un chargement différé ; un rendu procédural reste disponible si une image manque.

## Histoires et cohérence des scènes

La prose v0.56 est conservée : 354 récits, trois introductions et trois conclusions chacun, deux paragraphes par scène, huit duels avec transitions. La v0.57 ajoute dix-huit environnements narratifs : cabines, chambres et couloirs médicaux, salle d’instructeurs, plateau de préproduction, bassin, escalier, pont offshore, projection, camion et avion de ligne.

Les nouvelles chambres, cabines et vues de studio utilisent des planches distinctes pour l’introduction et l’après-épreuve. Cinquante entrées de présentation sont corrigées sur vingt-deux profils : quarante-sept changements de fond et quatre suppressions de personnage, dont une entrée qui cumule les deux. Les douze scènes recensées comme manquantes pendant cet audit reçoivent aussi leurs décors. Cette couverture concerne l’audit ciblé ; elle ne certifie pas chaque détail visuel des 2 124 scènes.

Les plans `overhead` privilégient maintenant l’objet sans imposer un portrait. Le filtre de silhouette s’applique aussi aux illustrations chargées. Les fins de Paz, Night Fright, Jennifer et du preset Parasite Camo explicitement vides n’affichent plus de personnage. L’écran de récit terminé conserve la dernière conclusion, au lieu de réafficher le huitième adversaire.

Les 2 832 textes avant duel possèdent une annotation d’attribution : 2 576 paroles du protagoniste, 35 de l’adversaire et 221 indications narratives ou interventions sans attribution certaine. Quatre cents annotations ont reçu une revue contextuelle ciblée ; 2 432 suivent la convention éditoriale majoritaire et restent marquées comme heuristiques dans les données. Les actions silencieuses ne reçoivent plus automatiquement le nom de l’adversaire et des guillemets.

## Lecture, commandes et sauvegardes

Le journal conserve les scènes effectivement affichées. Passer un prologue n’y ajoute plus tous ses panneaux. Fermer les options ou les repères conserve le défilement ; changer de scène revient en haut. Le défilement automatique attend le bas du texte et un délai après la lecture manuelle.

Les fenêtres de pause, d’options, de confirmation et la galerie utilisent les commandes standard de manette. L’appui qui ferme une pause ne devient plus un coup dans le duel. Les appuis tactiles sont suivis par contact ; la déconnexion et la perte de focus relâchent les commandes. La recherche accepte les accents omis et les contrôles concernés ont des noms accessibles.

La sauvegarde affiche le nombre réel de copies vérifiées. Une collision entre deux fenêtres ne remplace plus silencieusement la progression de l’autre : la partie courante reste en mémoire et exportable, puis les options permettent de reprendre explicitement la sauvegarde disponible. L’import volontaire conserve sa fonction de remplacement.

## Intégration

Le Command Front ouvre les Chroniques, le Versus et huit copies de modules v0.57. Roster Command, Combat Academy, Battle Operations et Arcade utilisent le moteur corrigé. Le catalogue des finishers ouvre ce même moteur. Roster attend son annonce de disponibilité avant un lancement unique, au lieu de dépendre d’une temporisation fixe.

Support Network, Episode Archives et Saga conservent leurs moteurs locaux et leurs objectifs propres. Leur navigation donne accès aux nouvelles Chroniques. Les cinq corrections de nom ou de rôle déjà validées dans le catalogue v0.56 sont propagées aux nouveaux écrans concernés ; les classes et valeurs de combat restent distinctes de ces libellés narratifs.

Les versions historiques restent disponibles dans l’archive. Les protocoles `cqc55` et les interfaces historiques restent compatibles. Les sauvegardes narratives conservent leurs clés. La nouvelle version fournit aussi un HTML autonome pour le Versus libre, en plus de celui des Chroniques.
