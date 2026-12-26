# CQC Versus · Essaim

[Entrées et retraits en vidéo](selection.mp4) · [Planche des 126 tenues](tenues.jpg) · [Progression](Progression.html) · [Registre Excel](../registre/CQC-Animations-20261214.xlsx) · [Cadrage](Cadrage.xlsx)

## Prendre les commandes

Dans Versus, choisissez un profil et ouvrez ses tenues. Alternez entre **Dité**, **Furry**, **Metal Gear**, **Rétro**, **Soirée** et **Zombie**. Chaque variante dispose maintenant de six dessins d’action. Pour voir une entrée complète, passez à un autre adversaire puis revenez. Changer de tenue sur le même combattant déclenche une transition plus courte.

Dans le dossier décompressé, ouvrez **Ouvrir.html**. Choisissez une famille et un duel pour rejoindre directement le passage dans la vidéo. **Atelier** permet de comparer deux adversaires et de décomposer une technique. **Galerie** montre les six dessins de chaque tenue sur fond sombre ou clair et donne accès à la planche PNG.

| Temps | Sélection |
| --- | --- |
| 0 min 00 | Dité |
| 0 min 30 | Furry |
| 0 min 59 | Metal Gear |
| 1 min 28 | Rétro |
| 1 min 57 | Soirée |
| 2 min 26 | Zombie |
| 2 min 55 | Retour aux tenues d’origine |

## Les 21 profils

| Groupe | Profils | Tenues animées dans ce lot |
| --- | --- | ---: |
| Gekko | Desperado, lance-missiles, unité suicide, Tripods en manteau | 24 |
| Machines | Mk. III, Mastiff, Raptor, Fenrir, Hammerhead, Slider, Khamsin | 42 |
| Modules | Arthropod, Avian, Mammal, Reptile | 24 |
| IA | AL, GW, JD, TJ, TR | 30 |
| Cyborg | Raiden R-00 | 6 |

Les trois Gekko n’approchent pas de la même façon. Le modèle lance-missiles marque un arrêt pour stabiliser sa visée. L’unité suicide poursuit sa charge. Le Slider vire à l’approche et le Mk. III freine avant de se dissimuler. Les [trajectoires](../../../../public/cqc/src/cqc-rituels-selection.js) utilisent le même point d’appui que la sélection. Les costumes conservent leur propre gabarit dès le premier affichage, y compris les ailes déployées du Slider et le rotor du Hammerhead.

## Ce que couvre le registre

Chaque planche de 1 536 × 1 024 pixels contient, dans l’ordre, le pas, la garde, la flexion, l’attaque, l’impact et le K.-O. Les [129 vues au repos](../registre/repos-00674e5d.csv) restent associées à leurs fichiers d’origine. Trois variantes de R-00 ont une vue de repos distincte à gauche. Les actions utilisent la même planche dans les deux sens, par réflexion. Les 17 modèles articulés reprennent le relais quand on revient à leur version d’origine.

Les [210 séquences](../registre/commandes-essaim.csv) indiquent les poses et les durées des dix commandes de chaque profil. Chaque tenue suit le rythme de son profil. Les commandes emploient le pas, la garde, la flexion et l’attaque. Les deux autres états montrent l’impact et le K.-O. Le registre mesure la présence de gestes en jeu. Il ne certifie ni une animation image par image pour chaque attaque ni une reproduction à l’identique d’un jeu commercial.

## Cadrage et contrôles

Les 126 tenues ont été mesurées des deux côtés. Les Gekko sont évalués sur une surface agrandie pour inclure leurs antennes à l’échelle de combat. Le module Mammal roule sur le côté au K.-O. La vérification contrôle l’extinction de la lentille, puisque le diamètre de sa coque varie peu. Le katana de R-00 peut disparaître sur certaines poses d’impact ou de K.-O.

| Vérification | Résultat |
| --- | ---: |
| Dessins distincts par tenue, repos compris | 7 |
| Découpes de la planche d’action, marge minimale de 2 px au seuil alpha 64 | 756 |
| Duels joués dans Chromium | 126 |
| Commandes de combat observées des deux côtés | 2 520 |
| Vérifications des phases de combat, dont 4 080 en phase active | 16 680 |
| Gestes contrôlés avec puis sans réduction des animations | 2 520 par réglage |
| Premières images des combattants à l’ouverture du duel | 252 |
| Combinaisons de tenue, côté et format en sélection | 3 528 |
| Placements des gestes de sélection et de retrait sur 14 formats | 13 608 |
| Placements qui exigent un déplacement latéral pour rester dans le cadre | 0 |
| Portraits sans découpe et avec appui au sol dans le catalogue complet à 1 440 × 900 | 6 880 |

Pendant les entrées et les retraits, le contrôle enlève le déplacement volontaire du personnage pour mesurer les écarts entre sa pose et son point d’appui au repos. Chaque format réunit 576 poses distinctes et 972 passages de ces poses à l’écran.

| Écran | Écart horizontal moyen | Maximum horizontal | Maximum vertical |
| --- | ---: | ---: | ---: |
| 1 440 × 900 | 0,75 px | 15 px | 2 px |
| 1 280 × 720 | 0,61 px | 14 px | 1 px |
| 390 × 844 | 0,52 px | 6 px | 1 px |

Sur téléphone, le portrait mesure 55 × 82 px. Le Raptor touche sa dernière colonne dans trois variantes, Metal Gear, Rétro et Soirée. Le contrôle répète le dessin avec huit pixels de marge autour du cadre. Aucun pixel au seuil alpha 64 ne dépasse.

Le [classeur de cadrage](Cadrage.xlsx) distingue la hauteur de référence de la hauteur visible. Trois tenues antérieures gardent plus de huit pixels d’écart entre les deux silhouettes. Le manteau des Tripods présente un écart de 12 px, Solidus rétro de 15 px et Laughing Octopus nouvelle génération de 17 px. Les deux côtés conservent la même échelle de référence dans les trois cas.

## Suite

Le [classeur des prochaines tenues](Suite.xlsx) et le [relevé source](suite.csv) permettent de poursuivre le travail sans confondre deux incarnations. Les 163 profils qui ont sept variantes à animer représentent 1 141 tenues. Big Boss de Peace Walker, déjà animé dans 6 apparences sur 43, dispose aussi d’un suivi séparé pour ses 5 créations et ses 32 tenues officielles ou adaptées restantes. L’onglet **Autres tenues** couvre les 341 variantes des 26 autres profils. Les trois groupes réunissent les 1 519 apparences qui restent à animer.

## Dossier hors ligne

Décompressez l’archive puis ouvrez **Ouvrir.html** pour naviguer dans les sept chapitres de la vidéo, choisir un duel dans l’atelier, comparer les poses de chaque tenue ou consulter les trois classeurs. Pour recréer ce dossier depuis la racine du dépôt, indiquez un nouveau dossier de destination. Chromium doit être disponible.

```sh
D=docs/cqc-reprise/2026-12-14/essaim
node "$D/galerie.mjs" /tmp/Essaim-complet --complet
node "$D/galerie-test.mjs" /tmp/Essaim-complet/Galerie.html
node "$D/accueil-test.mjs" /tmp/Essaim-complet/Ouvrir.html
```

## Reproduire les essais

Depuis la racine du dépôt avec Chromium, ces commandes contrôlent les découpes, les deux adversaires et le rendu des transitions. Les trois dernières produisent puis vérifient l’atelier hors ligne et créent la galerie dans un dossier neuf.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/essaim/planches.mjs"
node "$D/essaim/versus.mjs"
node "$D/essaim/duels.mjs"
node "$D/essaim/gestes.mjs"
node "$D/essaim/transitions.mjs"
python3 -B "$D/relief/progression.py" "$D/essaim/Progression.html"
node "$D/relief/progression.mjs" "$D/essaim/Progression.html"
node "$D/ressac/appuis.mjs" --essaim
node "$D/ressac/appuis.mjs" --essaim --hd
node "$D/ressac/appuis.mjs" --essaim --compact
node "$D/sillage/parcours.mjs"
node "$D/sillage/cadrage.mjs"
node "$D/sillage/cadrage.mjs" --essaim
node "$D/sillage/rapide.mjs"
node "$D/prisme/stature.mjs"
node "$D/essaim/atelier.mjs" /tmp/Essaim.html
node "$D/essaim/atelier-test.mjs" /tmp/Essaim.html
node "$D/essaim/galerie.mjs" /tmp/CQC-Essaim
```

Le classeur de cadrage utilise Python, XlsxWriter, openpyxl et les fichiers de référence du [registre](../registre/README.md). La mesure du vestiaire à la demande utilise un cache local dont les empreintes ont été vérifiées. Elle ne mesure pas la disponibilité du réseau.

```sh
D=docs/cqc-reprise/2026-12-14
export CQC_REGISTRE_CACHE=$(mktemp -d)
python3 -B "$D/registre/sources.py" "$CQC_REGISTRE_CACHE"
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/local.json" node "$D/prisme/stature.mjs" --costumes
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/vestiaire.json" node "$D/prisme/stature.mjs" --vestiaire
python3 -B "$D/phare/mesures.py" "$CQC_REGISTRE_CACHE/local.json" "$CQC_REGISTRE_CACHE/vestiaire.json" --essaim
```
