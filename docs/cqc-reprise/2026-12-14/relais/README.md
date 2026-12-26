# Relais · Du Tanker à Zanzibar

[Voir les 32 tenues en mouvement](selection.mp4) · [Ouvrir la planche](tenues.jpg) · [Explorer la progression](Progression.html) · [Consulter le registre](../registre/CQC-Animations-20261214.xlsx) · [Comparer les cadrages](Cadrage.xlsx)

Dans **Versus**, choisissez le mercenaire de Gurlukovich face à Raiden VR. Passez ensuite au garde de SaintLogic et à Solid Snake de *Metal Gear 2*. Les quatre combattants arrivent et repartent à des rythmes différents. La vidéo alterne ces duels pour montrer toutes les nouvelles tenues. Changer de tenue sans changer de profil conserve la transition courte du vestiaire.

## Quatre profils, quatre approches

| Combattant | Mouvement dans le sélecteur | Terrain d’essai existant |
| --- | --- | --- |
| Mercenaire de Gurlukovich | Ses bottes frappent la passerelle. Il s’arrête pour écouter avant le deuxième pas. | Cale du Tanker |
| Raiden VR | Il démarre en position basse, dépasse légèrement sa marque et freine pour reprendre sa garde. | Grille VR |
| Garde de SaintLogic | Il s’arrête devant le lecteur puis fait un pas pour franchir le portique. | Passerelle de sécurité de SaintLogic |
| Solid Snake, MG2 | Il teste le sol, ramène son appui en arrière et franchit le passage. | Forteresse de Zanzibar |

Les châssis Metal Gear gardent leur démarche lourde et les zombies leur démarche chancelante. La version VR de Raiden reste distincte de ses autres incarnations. Son adaptation X Raiden frappe avec les mains liées. Sur Snake, le seau couvre toujours la tête et le torse, même au sol.

![Les 32 apparences regroupées par combattant sur leurs terrains d’essai](tenues.jpg)

Le jeu conserve les [32 cellules de repos](../registre/repos-2b65bb75.csv) dans leurs 26 fichiers d’origine. Chaque planche de 1 536 × 1 024 pixels ajoute six dessins pour la marche, la garde, la flexion, l’attaque, l’impact et la chute. Le moteur utilise leur reflet pour la vue vers la gauche. Les 192 poses sont des adaptations des tenues fournies. Le bras du bouclier et la longueur apparente du sabre varient avec la perspective.

## Repères dans la vidéo

La vidéo dure 41 secondes. Les chapitres permettent de retrouver chaque famille dans un lecteur compatible. Après les quatre premiers duels, chaque chapitre présente le mercenaire face à Raiden VR, puis le garde face à Snake.

| Début | Tenues à l’écran |
| ---: | --- |
| 0 min 00 s | Boucliers, X Raiden, bouteille d’oxygène, uniforme du Tanker, Raiden Rétro, garde sans cagoule et Snake sous le seau |
| 0 min 10 s | Châssis cybernétiques |
| 0 min 15 s | Dité |
| 0 min 20 s | Furry |
| 0 min 25 s | Metal Gear |
| 0 min 29 s | Mercenaire Rétro et trois smokings |
| 0 min 34 s | Zombies |
| 0 min 39 s | Retour aux tenues d’origine du mercenaire et de Raiden VR |

## Comparer les mouvements

Dans l’atelier, sélectionnez **Arrière** pour comparer les replis. Chacun prend trois images de préparation, dix-huit images actives et vingt-trois images de reprise à 60 images par seconde. La [table des 40 commandes](../registre/commandes-relais.csv) conserve les durées et les postures des trois phases.

| Technique | Préparation | Phase active | Reprise |
| --- | --- | --- | --- |
| Repli Gurlukovich | Flexion | Marche | Garde |
| Déviation d’entraînement de Raiden | Flexion | Garde | Marche |
| Carte repli du garde | Garde | Marche | Flexion |
| Repli de Zanzibar | Garde | Marche | Flexion |

Le garde reste à couvert pour lire une carte de contrôle. Snake passe de la garde au coup de coude puis se dégage. Au ravitaillement, le mercenaire termine accroupi tandis que Snake se remet en marche. Les techniques partagent des dessins et les durées déterminent quand le moteur passe d’une pose à l’autre.

## Progression dans le Versus

| Apparences avec gestes ou pièces mobiles | Après Bastion | Après Relais | Couverture | Au repos seulement |
| --- | ---: | ---: | ---: | ---: |
| Origine | 382 | 382 / 382 | 100 % | 0 |
| Créations du projet | 1 115 | 1 140 / 2 643 | 43,13 % | 1 503 |
| Officielles ou adaptées | 200 | 207 / 415 | 49,88 % | 208 |
| **Ensemble** | **1 697** | **1 729 / 3 440** | **50,26 %** | **1 711** |

Ces quatre profils passent chacun de 2 à 10 tenues avec gestes sur 10. Les planches 966 à 997 couvrent 25 créations et 7 tenues officielles ou adaptées. Le bouclier de SaintLogic et la bouteille d’oxygène de Snake ne figurent pas dans P50. Les 30 autres apparences portent le total de ce catalogue à 1 303 sur 2 986 dans le Versus.

Le registre compte 161 profils entièrement couverts sur 382 et 33 191 dessins distincts après déduction des reflets exacts. Sur les 1 729 apparences couvertes, 1 703 ont les six gestes du corps et 26 utilisent uniquement leurs pièces mobiles. Ces chiffres mesurent la présence des gestes et des pièces mobiles. La fluidité de chaque coup et la fidélité aux jeux d’origine demandent un examen visuel séparé.

Les 32 duels ont couvert 640 commandes et 4 256 contrôles de phase, dont 1 056 pendant la phase active. Le relevé à 60 images par seconde comprend 15 624 images de simulation dans chaque sens. Les essais de présentation et de fin de manche portent sur 640 séquences classiques et 640 séquences en mouvement réduit. Les deux séries d’essais réunissent les six paires possibles de combattants.

## Cadrage de la sélection

Le canon du châssis du mercenaire décale le corps dans son cadre. La garde déploie les pattes de l’autre côté. Le cadrage réserve cette largeur dès le repos pour que le bord du cadre ne déplace plus le châssis au changement de pose. Les 3 808 placements de gestes contrôlés sur 14 formats tiennent dans leur cadre sans correction horizontale de dernière minute.

Pour chaque écran ci-dessous, le test relève 272 passages et 192 vues de poses distinctes en comptant les deux côtés. Il soustrait le déplacement prévu par la trajectoire puis mesure l’écart de la silhouette avec sa position au repos.

| Écran | Écart horizontal moyen | Maximum horizontal | Maximum au sol |
| --- | ---: | ---: | ---: |
| 1 440 × 900 | 0,42 px | 4 px | 2 px |
| 1 280 × 720 | 0,39 px | 3 px | 1 px |
| 390 × 844 | 0,39 px | 4 px | 1 px |

Les 896 portraits de repos couvrent les 32 tenues des deux côtés sur 14 formats. Pour chaque tenue, J1 et J2 ont la même hauteur visible. En portrait sur téléphone, la marge minimale est d’un pixel. Le garde au bouclier de SaintLogic conserve le réglage de sa vue plongeante. Son corps se tient derrière le bouclier à 72 % de la hauteur de référence, soit 151 pixels sur 210 en duel. La marche et la garde conservent cette échelle.

Le [classeur de cadrage](Cadrage.xlsx) réunit les 3 122 variantes du sélecteur rapide et les 322 du vestiaire à la demande. Quatre options figurent dans les deux menus. À 1 440 × 900, le cadre mesure 401 × 531 pixels. Les 6 880 vues tiennent dans ce cadre et restent à moins de huit pixels de la ligne du sol.

Trois tenues plus anciennes présentent un écart de contour supérieur à huit pixels entre J1 et J2 malgré une stature de référence identique. Cet écart atteint 12 pixels pour le manteau du Double Tripod, 15 pour Solidus Rétro et 17 pour Laughing Octopus Nouvelle génération. Parmi les 340 profils humains d’origine, 337 sont à moins de 10 % de l’échelle de Solid Snake. Le cadre limite les ailes de Raging Raven, les bras de Screaming Mantis et la hauteur de Big Boss dans *Snake’s Revenge*.

## Consulter le dossier hors ligne

Dans le dossier décompressé, ouvrez **Ouvrir.html**. La vidéo comporte huit chapitres. L’atelier montre les poses de chaque adversaire pendant une technique. La galerie donne accès aux 32 planches et le registre permet de trier les 3 440 apparences.

Pour recréer ce dossier depuis la racine du dépôt, choisissez un répertoire de destination qui n’existe pas encore. Le générateur utilise Chromium.

```sh
node docs/cqc-reprise/2026-12-14/relais/galerie.mjs /tmp/Relais-complet --complet
```

## Reproduire les essais

Depuis la racine du dépôt avec Chromium, ces commandes contrôlent les découpes, les deux adversaires et le rendu des transitions. Les trois dernières produisent puis vérifient l’atelier hors ligne et créent la galerie dans un dossier neuf.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/relais/planches.mjs"
node "$D/relais/versus.mjs"
node "$D/relais/duels.mjs"
node "$D/relais/gestes.mjs"
node "$D/ressac/appuis.mjs" --relais
node "$D/ressac/appuis.mjs" --relais --hd
node "$D/ressac/appuis.mjs" --relais --compact
node "$D/sillage/parcours.mjs"
node "$D/sillage/cadrage.mjs"
node "$D/sillage/cadrage.mjs" --relais
node "$D/sillage/rapide.mjs"
node "$D/prisme/stature.mjs"
node "$D/relais/atelier.mjs" /tmp/Relais.html
node "$D/relais/atelier-test.mjs" /tmp/Relais.html
node "$D/relais/galerie.mjs" /tmp/CQC-Relais
```

Le classeur de cadrage utilise Python, XlsxWriter, openpyxl et les fichiers de référence du [registre](../registre/README.md). La mesure du vestiaire à la demande utilise un cache local dont les empreintes ont été vérifiées. Elle ne mesure pas la disponibilité du réseau.

```sh
D=docs/cqc-reprise/2026-12-14
export CQC_REGISTRE_CACHE=$(mktemp -d)
python3 -B "$D/registre/sources.py" "$CQC_REGISTRE_CACHE"
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/local.json" node "$D/prisme/stature.mjs" --costumes
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/vestiaire.json" node "$D/prisme/stature.mjs" --vestiaire
python3 -B "$D/phare/mesures.py" "$CQC_REGISTRE_CACHE/local.json" "$CQC_REGISTRE_CACHE/vestiaire.json" --relais
```
