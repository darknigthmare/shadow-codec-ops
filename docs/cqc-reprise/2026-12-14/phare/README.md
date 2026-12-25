# Phare · Onze arrivées dans le Versus

[Voir les sélections et les retraits](selection.mp4) · [Comparer les 66 tenues](tenues.jpg) · [Consulter la progression hors ligne](Progression.html) · [Télécharger le registre Excel](../registre/CQC-Animations-20261214.xlsx)

Dans **Versus**, changez de combattant à gauche ou à droite. Le suivant apparaît pendant que le précédent se retire. Le mouvement est interrompu dès que vous faites un autre choix. Le changement de tenue seul conserve une transition courte. Les châssis Metal Gear gardent leur démarche lourde et les variantes Zombie leur démarche déséquilibrée.

Les deux incarnations de Paz ont chacune leurs gestes. La vidéo montre 33 paires de tenues dans les cadres du jeu. Les onze lieux ci-dessous sont les décors existants choisis pour vérifier les combats.

| Combattant | Mouvement dans le cadre | Lieu de l’essai |
| --- | --- | --- |
| Chico · Peace Walker | Il observe la clairière, marque une pause à couvert puis avance. | Bosque del Alba |
| Double Tripod · Revengeance | Les deux machines se compensent au freinage. | Avenue de Denver |
| Eli · The Phantom Pain | Il empiète sur le terrain de l’adversaire, même au moment de se retirer. | Vallée de Lufwa |
| Marionette Owl · Ghost Babel | Une première impulsion tend les fils, la seconde entraîne le corps. | Salle des poupées |
| Parallaxe · Station Méridien | La silhouette s’efface à la feinte, puis reprend ses distances. | Simulation VR |
| Paz · Ground Zeroes | Elle reprend son souffle entre deux pas prudents. | Camp Omega |
| Paz · The Phantom Pain | Le souvenir se précise, vacille puis se fixe. | Mother Base |
| Ramón Gálvez · Peace Walker | Il termine son salut avant le dernier demi-pas. | Lac Cocibolca |
| Skulls · Armure | La masse de l’armure se verrouille en deux appuis. | Piste de Nova Braga |
| Sunny · Revengeance | Trois foulées de plus en plus rapides précèdent l’arrêt. | Aire des hangars |
| Tretij Rebenok · The Phantom Pain | Il reste suspendu, puis une impulsion le porte vers l’adversaire. | Hôpital de Chypre |

![Une posture en jeu de chacune des 66 tenues](tenues.jpg)

## Les dessins et les commandes

Chaque profil passe de deux à huit apparences animées sur huit. Les 66 nouvelles planches de 1 536 × 1 024 pixels ajoutent 396 dessins. Chaque tenue dispose d’une pose de marche, de garde, de flexion, d’attaque, d’impact et de mise au sol. Le jeu combine ces six poses pour la préparation, le temps actif et la reprise de chaque commande. Les [110 séquences de référence](../registre/commandes-phare.csv) conservent les durées, les dégâts et les collisions du combat.

Les [79 dessins de repos](../registre/repos-67e7df92.csv) restent dans leurs fichiers d’origine. Treize tenues possèdent deux vues de repos dessinées séparément. Les 53 autres utilisent un reflet. Le jeu retourne les six nouvelles poses pour l’autre orientation, en les alignant sur le torse visible de chaque côté. Le cadre du châssis de Marionette Owl réserve dès le repos la place nécessaire à la garde.

## Progression dans le Versus

| Apparences avec gestes ou pièces mobiles | Après Vigie | Après Phare | Au repos seulement |
| --- | ---: | ---: | ---: |
| Origine | 382 | 382 / 382 | 0 |
| Créations OC | 898 | 964 / 2 643 | 1 679 |
| Officielles ou adaptées | 169 | 169 / 415 | 246 |
| Total | 1 449 | 1 515 / 3 440 | 1 925 |

132 combattants sur 382 ont désormais des gestes pour toutes leurs tenues. Le compteur mesure la présence de gestes en jeu. Il ne garantit ni une animation image par image pour chaque coup, ni une reproduction exacte des jeux d’origine.

## Comparer J1 et J2

Le [classeur de cadrage](Cadrage.xlsx) regroupe les mesures au repos des onze profils du lot, des 382 combattants d’origine et des 3 440 apparences. Les onglets **Phare**, **Origine** et **Catalogue** permettent de les filtrer par jeu, combattant et tenue. À 1 440 × 900, les cadres de sélection mesurent 401 × 531 pixels. Les mesures retiennent les pixels dont l’opacité atteint 64 sur 255. Les quatre apparences communes au sélecteur rapide et au chargement à la demande ne comptent qu’une fois dans le total.

Sur 6 880 vues distinctes au repos, aucune ne touche le bord. Toutes se situent à moins de huit pixels de la ligne de sol. Pour les 66 tenues du lot, la stature de cadrage de J1 et J2 est identique et les hauteurs visibles diffèrent d’un pixel au plus.

Sur le reste du catalogue, trois silhouettes dépassent huit pixels d’écart entre les deux côtés malgré une stature de cadrage identique. Ce sont Laughing Octopus Nouvelle génération (17 px), Solidus Rétro (15 px) et le Double Tripod en manteau (12 px). Le classeur les signale en jaune.

Sur 340 profils humains d’origine, 337 respectent la taille attendue à 10 % près par rapport à Solid Snake. Le cadre limite l’envergure de Raging Raven et Screaming Mantis, ainsi que la hauteur de Big Boss dans *Snake’s Revenge*. Ils restent affichés en entier.

Pour vérifier les changements de pose, le contrôle enlève le déplacement prévu par la chorégraphie. Il compare le centre du torse et la ligne de sol au dessin de repos. Les 492 contrôles par résolution couvrent 288 vues distinctes. Une même pose peut apparaître à l’entrée et au retrait.

| Écran | Écart horizontal moyen sur les vues distinctes | Maximum horizontal | Maximum au sol |
| --- | ---: | ---: | ---: |
| 1 440 × 900 | 0,78 px | 8 px | 1 px |
| 1 280 × 720 | 0,50 px | 5 px | 1 px |

Les 66 duels testent 1 320 commandes sur les deux côtés avec 8 808 contrôles de phase. Pour le Double Tripod, le retour au modèle articulé d’origine est également vérifié après le passage au manteau. La galerie fonctionne hors ligne à 320, 390, 768 et 1 280 pixels de large.

## Reproduire les vérifications

Depuis la racine du dépôt avec Chromium disponible, exécutez les commandes suivantes. La dernière crée une galerie autonome dans un nouveau dossier.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/phare/planches.mjs"
node "$D/phare/versus.mjs"
node "$D/phare/duels.mjs"
node "$D/phare/gestes.mjs"
node "$D/ressac/appuis.mjs" --phare
node "$D/ressac/appuis.mjs" --phare --hd
node "$D/sillage/parcours.mjs"
node "$D/sillage/cadrage.mjs"
node "$D/sillage/rapide.mjs"
node "$D/prisme/stature.mjs"
node "$D/phare/galerie.mjs" /tmp/CQC-Phare
```

Pour reproduire le classeur de cadrage, il faut Python, XlsxWriter, openpyxl et les fichiers épinglés du [registre](../registre/README.md). La première commande Python rassemble les fichiers et vérifie leurs empreintes. Le contrôle utilise ensuite le chargeur du jeu avec ce cache local. Il ne mesure pas la disponibilité du réseau.

```sh
D=docs/cqc-reprise/2026-12-14
export CQC_REGISTRE_CACHE=$(mktemp -d)
python3 -B "$D/registre/sources.py" "$CQC_REGISTRE_CACHE"
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/local.json" node "$D/prisme/stature.mjs" --costumes
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/vestiaire.json" node "$D/prisme/stature.mjs" --vestiaire
python3 -B "$D/phare/mesures.py" "$CQC_REGISTRE_CACHE/local.json" "$CQC_REGISTRE_CACHE/vestiaire.json"
```
