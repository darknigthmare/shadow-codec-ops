# Autres vies

Depuis Extras, ouvrir **Vestiaire** puis **Autres vies**. Sélectionner la mission ou chercher le nom d’un personnage, puis choisir l’âge. **Côte à côte** place deux tenues sur la même ligne de sol. Le choix de droite reste limité à cette fiche. Quand seul un portrait existe pour l’original, la galerie précise qu’il est hors échelle. Les flèches permettent d’avancer ou de reculer d’une pose, même pendant la comparaison. L’adresse de la page garde l’âge, le mouvement et, à l’arrêt, le numéro de la pose.

Le sélecteur d’âge distingue les créations des **Fiches d’origine**. Les filtres **Enfance · original** et **Âge avancé · original** ouvrent respectivement les 12 et 32 fiches qui représentent déjà ces âges. Les 36 autres fiches concernées donnent un raccourci direct. Depuis Liquid, **Enfance · Eli** ouvre Eli dans son propre épisode. Si plusieurs versions existent, elles se retrouvent dans **Autres incarnations**.

**Techniques du Versus** donne accès aux frappes, esquives, soins et autres actions sans projectile. Choisir la touche de J1 ou le nom du geste. Les réglages de commandes du jeu priment sur les touches par défaut. Le bouton **1×** passe à la demi-vitesse puis au quart de vitesse. Dans un geste articulé, le curseur sous le dessin permet de s’arrêter à un instant précis. Les flèches du clavier déplacent le curseur quand il a le focus. Les traits sous les commandes choisissent la pose dessinée. Le curseur et la vitesse sont communs aux deux tenues.

Lorsqu’un mouvement correspond à plusieurs commandes, le sélecteur de technique distingue Versus et Dojo, la touche, et la carte AC!D si nécessaire. Les liens du classeur conservent ce choix avec `ordre`. L’exemple de [la carte MK22](../../../../public/cqc/modules/costume-ages.html?uid=core__clown&tenue=oc-elder&duo=oc-child&geste=shoot&ordre=dojo.acPlay.tranq&pose=5) ouvre deux âges au même instant du geste.

**Lire** conserve les planches du seul mouvement en cours. Pendant le chargement, la première pose reste visible. Une erreur de préparation permet de réessayer depuis cette pose. Le changement de technique ou d’âge remplace la séquence. La pause et la fermeture du duo arrêtent la lecture. La réduction des mouvements laisse la lecture à l’initiative du joueur.

Le bouton **Voir l’original** compare au dessin de la même fiche. **Autres incarnations** ouvre la fiche d’origine d’un autre épisode, par exemple celle d’Eli depuis Liquid. Un lien partagé avec `origine=1` conserve ce mode de lecture. Les créations qui y sont proposées appartiennent uniquement à la fiche ouverte. **Essayer en Versus** équipe temporairement J1. Le bouton **Dojo** apparaît pour les 227 tenues dont le personnage figure dans la sélection Arcade. Il ouvre directement l’entraînement. Dans les deux cas, le choix précédent reste enregistré. La préparation du match permet aussi d’équiper chaque joueur séparément.

Exemples pour une instance locale du jeu

- [Meryl de Shadow Moses, enfant](../../../../public/cqc/modules/costume-ages.html?uid=core__meryl_mgs1&tenue=oc-child)
- [Meryl de Shadow Moses, âgée](../../../../public/cqc/modules/costume-ages.html?uid=core__meryl_mgs1&tenue=oc-elder)
- [Meryl de Shadow Moses, deux versions au contact](../../../../public/cqc/modules/costume-ages.html?uid=core__meryl_mgs1&tenue=oc-child&duo=oc-elder&geste=attack&pose=4)
- [Meryl, deux âges au contact du Coup de fougue](../../../../public/cqc/modules/costume-ages.html?uid=core__meryl_mgs1&tenue=oc-child&duo=oc-elder&geste=technique&ordre=vs.heavy&pose=4&phase=active&ralenti=2)
- [The Boss en marche à deux âges](../../../../public/cqc/modules/costume-ages.html?uid=core__boss&tenue=oc-child&duo=oc-elder&geste=walk&pose=3&instant=2&ralenti=4)
- [Meryl, l’avion vient de quitter sa main](../../../../public/cqc/modules/costume-ages.html?uid=core__meryl_mgs1&tenue=oc-child&duo=oc-elder&geste=shoot&pose=5)
- [Fatman après la pose au sol](../../../../public/cqc/modules/costume-ages.html?uid=core__fatman&tenue=oc-child&duo=oc-elder&geste=arcade0&pose=6)
- [Clown, comparaison avec la carte MK22](../../../../public/cqc/modules/costume-ages.html?uid=core__clown&tenue=oc-elder&duo=oc-child&geste=shoot&ordre=dojo.acPlay.tranq&pose=5)
- [Snake AC!D 2, technique spéciale](../../../../public/cqc/modules/costume-ages.html?uid=core__snake_acid2&tenue=oc-elder&duo=oc-child&geste=launch&ordre=vs.super&pose=5)
- [Sunny, projection adulte](../../../../public/cqc/modules/costume-ages.html?uid=roster50__sunny_mgs4&tenue=oc-adult)
- [Khamsin et sa machine de concours](../../../../public/cqc/modules/costume-ages.html?uid=core__khamsin&tenue=oc-child)

Les tenues inventées sont signalées par « Création CQC ». Leurs mensurations et leur histoire relèvent de la direction artistique du jeu. Les personnages existants conservent leurs dessins et leurs fiches, y compris les différentes périodes d’une même vie.

## Suivi

Le [classeur Autres vies](Autres-vies.xlsx) permet de filtrer les personnages, d’ouvrir les tenues et de retrouver leurs commandes, accessoires et retouches. Dans *Techniques*, les 6 479 associations de geste et de tenue sans projectile donnent accès à la première pose active. Les durées de préparation, de contact et de reprise sont en soixantièmes de seconde. La colonne *Instants* indique le nombre d’expositions du geste, plusieurs pouvant utiliser le même dessin. Dans *Commandes*, trois liens par ligne ouvrent la préparation, le départ et la suite du geste. Un second choix de technique s’affiche quand plusieurs commandes utilisent la même pose. Il précise le mode, la touche et, le cas échéant, la carte. Le lien du classeur retient ce choix avec le paramètre `ordre`. Dans l’onglet *Aperçu*, la cellule B26 indique l’adresse du vestiaire à utiliser. Elle pointe vers l’aperçu Vercel de la branche, qui peut demander une connexion et différer du dernier commit. Pour utiliser un serveur local, remplacer cette valeur par l’URL complète de son module `costume-ages.html`.

Depuis ce répertoire, exécuter `python3 tableau.py` avec XlsxWriter installé pour reconstruire le classeur à partir des registres et des contrôles.

## Recensement

Le [registre initial](registre.json) dénombre les 382 fiches pour les projections en jeune adulte et à l’âge adulte. Il contient 216 créations pour des adultes et 12 pour des jeunes.

Le [registre des générations](generations.json) traite l’enfance et l’âge avancé indépendamment. Il porte sur 321 fiches humaines. Les 61 autres couvrent 34 machines et IA, cinq animaux et 22 entités sans personne identifiable, dont neuf cartons.

| Âge | Stade déjà représenté, alias compris | Tenues jouables par épisode |
| --- | ---: | ---: |
| Enfance | 17 | 304 |
| Âge avancé | 63 | 258 |

Les deux âges ont été dessinés pour 241 profils. Les doublons sont écartés au moyen du champ `existing`. Il indique par exemple Eli pour Liquid Snake, Tretij pour Psycho Mantis et les incarnations tardives d’Ocelot pour Revolver Ocelot. `family` regroupe des identités pour cet inventaire. Le jeu reste indexé par la paire `uid` et `tenue`.

Chaque entrée documente sa décision. Une tenue dessinée possède un champ `design`, une tenue prête pour le combat un champ `gestes` dans ce dessin. Seules les séries complètes de poses peuvent être essayées. Les [planches initiales](planches.json) et les [planches des générations](planches-generations.json) indiquent les dimensions et les empreintes des fichiers WebP sans perte et de leurs sources.

## Dessins et simulation

Chaque série jouable comprend un repos, quatre temps de marche, un saut, une garde, une position basse, trois temps de frappe, un recul et une chute. La vue vers la gauche utilise le reflet des dessins vers la droite. Les techniques réutilisent ces poses selon la séquence de chaque commande. Les images d’une même planche peuvent être séparées par une coupe oblique. Les polygones de découpe des mouvements sont validés avant leur admission.

Les 790 créations sont jouables, soit 10 270 dessins de base. Les deux pilotes possèdent en plus une silhouette et douze poses à pied pour l’étude en galerie. Choisir le mouvement dans la liste pour l’observer image par image.

Les [gestes de tir et de lancer](tirs.json) ajoutent 874 dessins aux 528 tenues dotées de techniques à distance en Versus. Les 1 421 commandes sont vérifiées dans les deux orientations. Le repère d’émission est mesuré sur l’objet ou l’arme du dessin. Une seconde pose permet par exemple de distinguer un lancer d’un tir. Les commandes de mêlée et les autres tenues conservent leurs gestes.

En Arcade et au Dojo, les [391 associations de commande et de tenue](gestes-arcade.json) couvrent 184 tenues de 75 combattants. Le moteur réemploie le dessin du Versus dans 313 cas. Les 78 autres utilisent 72 dessins propres à ces techniques. La carte effectivement choisie dans AC!D, le SOCOM de Raiden et le spray de Zanzibar ont chacun leur geste. Le vestiaire indique comment les déclencher. Les techniques de mission restent soumises aux conditions du scénario.

Les [accessoires des enfants](accessoires.json) reprennent en vol les formes et les couleurs des 379 dessins à distance. Les 51 silhouettes se répartissent entre huit sons de départ et deux sons de passage. La commande et le propriétaire initial déterminent l’objet. Une parade ou un relais ne lui font pas changer de forme. La trajectoire, les zones d’effet, les dégâts et les délais restent ceux de la simulation.

### Mouvement du corps

Les tenues possèdent chacune douze poses articulées. Le dessin à terre reste immobile. Les 9 480 poses ont leurs propres repères de bassin. Quand le contour le permet, 4 028 ont aussi une articulation de tête, 1 381 un avant-bras indépendant et 2 640 une découpe des jambes, dont 34 en l’air. Une jambe qui recoupe un manteau ou une arme reste solidaire de la pose. Ces repères s’appliquent en combat et dans la galerie. Ils ne modifient ni les collisions ni les temps de jeu. Les pilotes montrés à pied dans la galerie et les dessins du lancer conservent leurs cycles dédiés.

Le mode **Respiration** suit deux cycles du combattant. La marche utilise quatre appuis dessinés et douze instants. Dans le saut, la montée et la descente sont réglées sur le temps de vol du Versus. La galerie cadre le saut sur place, sans simuler l’arène ni les dégâts. La séquence d’une technique inclut une pause de présentation avant et après le geste. Ces deux pauses sont exclues des mesures. Un lien avec `phase=active` reste sur la première image active même si les mouvements réduits masquent l’armement et l’accompagnement.

### Du lâcher à la reprise

La galerie décompose chaque lancer en quatre moments après la préparation. **Départ** et **En vol** deviennent **Pose au sol** et **Lâcher** pour les accessoires déposés. **Accompagnement** puis **Reprise** terminent le mouvement. Les trajectoires sont raccourcies pour tenir dans la vue. La touche de changement de sens et le mode côte à côte permettent de comparer les appuis.

Les [946 gestes à distance](detail-lancers.json) concernent 221 fiches de personnage. L’objet quitte la main sur 607 dessins de départ, dont 377 pour les enfants. Un contour propre à chaque pose sépare l’objet des doigts. L’animation des doigts et de la poignée se cale sur le temps du tir. Elle laisse les 339 autres dessins intacts. Le lanceur, la baguette à bulles ou le bras restent visibles quand ils doivent le rester.

Pour 56 gestes, [deux dessins supplémentaires](accompagnements.json) prolongent le mouvement du corps. Ces 112 poses ont chacune leur propre ancrage. Les 56 gestes sont compris dans les 607 lâchers. Ils couvrent les 45 lâchers qui ont un dessin de départ réservé à l’Arcade. Les gestes partagés avec le Versus ne font pas partie de ces 45. Le moteur peut déjà dessiner la main ouverte si la page suivante est encore en cours de chargement. Les options de réduction des mouvements et des éclairs sont prises en compte.

Les versions jeune et âgée de Fatman, Viper et Python utilisent six objets distincts au sol. Le trajet part de l’appui mesuré, puis se termine à l’emplacement réel avant l’activation. Les chronomètres et les zones restent fixes. En combat, l’effet suit le propriétaire et la commande de la simulation. Une parade ne crée pas de deuxième raccord avec la main.

La lecture de 52 cellules d’effets sur 16 séries corrige les empiétements sur les effets voisins. Neuf limites partagées séparent les dessins adjacents, notamment le faucon de l’essaim et la marionnette des éclats de roche. Les planches d’origine sont conservées.

### Retouches et échelle

Les [retouches de poses](reprises.json) remplacent 124 dessins dans 98 tenues. Les neuf dernières planches reprennent 53 appuis de marche et sept poses de combat. Le Doktor porte la pièce articulée à hauteur du torse. Le coup de Gálvez part du bras muni de la prothèse. Eguabon garde sa carte, Flemming son carnet et Dalton son dossier. Ce sont des corrections du cycle principal. Elles ne s’ajoutent pas au nombre de poses.

Les [gabarits](gabarits.json) distinguent la taille estimée du personnage (`taille`), la hauteur de la fiche du jeu (`origine`) et celle retenue pour le rendu de la création (`visuel`). Ces trois mesures sont en centimètres. Les jeunes adultes gardent la hauteur de référence de leur épisode. La taille affichée et les règles de collision sont indépendantes. Les coefficients `collision` et `collisionOrigine` restent identiques pour les 790 tenues. La hauteur visible des personnages en fauteuil tient compte de la position assise. Pour Chris âgé et Huey enfant dans *Peace Walker*, la roue arrière sert de repère lorsque le buste se déplace. Les pilotes de Khamsin et de Big Boss dans *Snake’s Revenge* utilisent le gabarit de leur machine en combat. Le menu des poses donne accès aux pilotes à pied. La caméra des équipes tient compte des remplaçants géants dès la mise en place. Les parties de Core conservent leurs choix dans le replay.

## Vérification

Depuis la racine du dépôt, avec Node. Les parcours du jeu demandent Playwright et Chromium. La variable `CQC_BROWSER_PATH` peut indiquer le chemin de Chromium.

```sh
node --test scripts/test-cqc-ages.mjs scripts/test-cqc-bruitages-vol.mjs
node docs/cqc-reprise/2026-12-30/ages/check.mjs
node docs/cqc-reprise/2026-12-30/ages/lachers.mjs
node docs/cqc-reprise/2026-12-30/ages/lecture.mjs
node docs/cqc-reprise/2026-12-30/ages/ralenti.mjs
node docs/cqc-reprise/2026-12-30/ages/techniques.mjs
node docs/cqc-reprise/2026-12-30/ages/appuis.mjs
node docs/cqc-reprise/2026-12-30/ages/equite.mjs
```

Le contrôle de galerie et de combat parcourt les 790 comparaisons côte à côte, y compris les 241 fiches avec les deux créations Enfance et Âge avancé, et les 469 changements de tenue au cours du mouvement. Il vérifie les appels de dessin dans les deux orientations, la correspondance des cellules, les essais et les lancements de duels. Il couvre aussi les objets des enfants dans les deux moteurs, la présence des portraits dans la grille et l’arrivée au Dojo au format mobile. Le contrôle d’équité compare la simulation avec celle des apparences d’origine et relit un combat contre Gander après un changement de sauvegarde. La date de départ est fixe dans la page de test. L’enregistrement est relu avec sa tenue, puis trois copies rejouent les mêmes entrées avec l’original, l’enfant et la version âgée. Leur résultat doit être identique. Ce contrôle régénère aussi `gabarits.json` avec l’option `--write`. Avec `--write`, ces deux contrôles enregistrent leurs résultats après réussite dans [controle.json](controle.json) et [equite.json](equite.json).

Le contrôle des [techniques](techniques.json) interroge le moteur du Versus à chaque instant de simulation. Il vérifie la commande, la durée de chaque phase, le dessin, le recadrage et la première pose active. Les 6 479 actions et les 1 421 tirs ou lancers du Versus forment les dix commandes des 790 tenues. Le relevé compte 310 596 instants vérifiés pour les actions sans projectile, puis autant en mode réduit. **Ralenti** vérifie les 44 fiches d’origine, les 36 raccourcis et les contrôles de lecture, dont le curseur et la conservation d’un instant dans l’adresse.

Le contrôle des [appuis](appuis.json) compare le dessin au repos et les rendus articulés à cinq moments dans les deux orientations. Il recherche les parties détachées, les changements de surface, les déplacements de semelle au sol et les dépassements de cadre. Il examine 94 800 rendus sur un canevas normalisé à 200 unités de hauteur de personnage. Les scripts `appuis.mjs` et `techniques.mjs` n’écrivent leur relevé qu’avec `--write` et après réussite. Pour recalculer les repères depuis les planches WebP, exécuter `node docs/cqc-reprise/2026-12-30/ages/articulations.cjs` avec le module `sharp` disponible. Cette commande vérifie l’empreinte du résultat. L’option `--write` remplace le registre des repères.

Le contrôle de lecture suit les poses en duo de Venus, Viper et Meryl pendant trois tours. Chaque planche est décodée au premier passage. Ce test contrôle les appels explicites à `decode()` du vestiaire, indépendamment de la gestion mémoire interne du navigateur. Il vérifie aussi le retour au mode solo, la commande de la carte MK22 sur mobile et la reprise après une coupure simulée du chargement.

Le contrôle des [lâchers](lachers.json) choisit les mouvements dans le vestiaire, avance de pose en pose et inverse le sens. Il vérifie la cellule utilisée, la présence de l’objet et les limites visibles sur le canevas à une résolution de 980 × 676. Il couvre 7 568 rendus, soit 946 gestes à quatre instants dans les deux orientations. Il vérifie également les 1 812 commandes du classeur. Pour 69 commandes, le projectile est différent de celui de la première technique du même dessin. Le mode, la carte et la commande choisie restent identiques quand on change l’âge ou qu’on ouvre le duo. L’option `--write` enregistre le relevé. Les vérifications automatiques ne jugent ni la ressemblance ni tous les détails de continuité graphique.
