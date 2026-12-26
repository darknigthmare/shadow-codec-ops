# Escale · Le camp de Dité

[Entrées et retraits en vidéo](selection.mp4) · [Planche des 48 tenues](tenues.jpg) · [Bilan interactif](Progression.html) · [Registre Excel](../registre/CQC-Animations-20261214.xlsx) · [Cadrage](Cadrage.xlsx)

Dans **Versus**, ouvrez le dossier **DITE** de *Metal Gear Survive* et passez d’un membre du camp à l’autre pour voir son arrivée et son départ. Le vestiaire conserve une transition courte quand seul le costume change. Les châssis Metal Gear ont leur propre démarche lourde et les zombies avancent en chancelant.

![Six apparences par personnage dans les deux décors de Dité](tenues.jpg)

| Combattant | Entrée et retrait | Planches |
| --- | --- | ---: |
| Chris | Il freine à mi-chemin pour reconnaître la piste. Il recule en deux poussées sans soulever les roues. | 1016 à 1021 |
| Dan | Il franchit le périmètre à grands pas et tient la ligne avant de la quitter. | 1022 à 1027 |
| Miranda | Elle marque un arrêt à hauteur du brancard et repart à pas mesurés. | 1028 à 1033 |
| Nicholas | Il se cale derrière la barricade et vérifie son appui avant de reculer. | 1034 à 1039 |
| Goodluck | Sa transmission faiblit deux fois, avec un décalage entre les deux déplacements. | 1040 à 1045 |
| Enrique | Il glisse au ras du sol et rétablit son équilibre en deux temps. | 1046 à 1051 |
| Joseph Gruen | Sous le poids du chargement, ses trois pas raccourcissent à l’arrivée et s’allongent au départ. | 1052 à 1057 |
| Chloé Dubois | Elle rejoint le poste de secours à vive allure puis s’écarte avec précaution. | 1058 à 1063 |

Ces mouvements interprètent les rôles et les techniques du jeu. Les accessoires évoqués par les déplacements restent hors champ. Le K.-O. de Chris le fait s’affaisser sur son fauteuil. Son châssis mécanique peut, lui, se renverser.

## Essayer les techniques

Dans l’atelier, choisissez **Dan** et **Nicholas** puis **Techniques** et **Arrière**. Les deux soigneurs improvisés passent une seule image en flexion, au même instant. Dan y arrive depuis la marche et reprend en garde. Nicholas commence en garde et termine en marche. Utilisez le curseur pour examiner l’image active.

Les [80 commandes](../registre/commandes-escale.csv) utilisent les durées des techniques du jeu à 60 images par seconde. Chaque technique associe trois poses distinctes. Les mêmes dessins servent à plusieurs commandes. Le dessin d’attaque seul ne modifie ni les dégâts, ni les projectiles, ni la portée du coup.

Chaque planche de 1 536 × 1 024 pixels contient, dans l’ordre, le pas, la garde, la flexion, l’attaque, l’impact et le K.-O. Les [48 cellules de repos](../registre/repos-1f9f4465.csv) restent dans les 32 fichiers du projet. Les vues opposées utilisent le reflet de la planche. Sur le châssis de Goodluck, la planchette change de main pendant l’attaque. La queue de Chloé en panda roux est masquée au K.-O. Dan zombie porte des bandages et attaque à main nue.

## Couverture des animations

| Apparences | Avant Escale | Avec Escale | Part animée | Au repos seulement |
| --- | ---: | ---: | ---: | ---: |
| D’origine | 382 | 382 / 382 | 100 % | 0 |
| Créations du projet | 1 152 | 1 200 / 2 643 | 45,40 % | 1 443 |
| Officielles ou adaptées | 213 | 213 / 415 | 51,33 % | 202 |
| **Ensemble** | **1 747** | **1 795 / 3 440** | **52,18 %** | **1 645** |

Les huit profils passent de 1 à 7 apparences animées sur 7. Le registre recense 171 profils complets sur 382. Parmi les 1 795 apparences couvertes, 1 769 disposent de poses du corps et 26 utilisent uniquement leurs pièces mobiles. Dans le catalogue P50 du Versus, la couverture atteint 1 368 sur 2 986. Chaque taux mesure la présence des gestes, indépendamment de leur fidélité.

Les 48 duels couvrent 960 commandes des deux côtés et 48 348 images de simulation. Le contrôle observe 6 480 instants aux limites des phases, dont 1 680 pendant l’action. Les dix séquences de présentation et de fin de manche sont aussi vérifiées avec réduction des mouvements.

## Prochaines tenues

Le [classeur des 21 prochains profils](Suite.xlsx) et le [relevé source](suite.csv) recensent 126 tenues déjà présentes au repos. Les 97 fichiers PNG correspondent au manifeste. Dix-sept profils d’origine utilisent un montage de pièces et quatre des poses du corps. Les variantes Zombie, Dité et Metal Gear de Raiden R-00 ont chacune deux dessins de repos distincts, à conserver des deux côtés.

L’index des fichiers de Pass 38 permet de vérifier tous les PNG d’origine de 18 profils par leur taille et leur CRC32. Pour Raiden R-00, deux des sept fichiers concordent. Les références de Fenrir et de Raptor ne figurent pas dans cet index.

## Cadrage

Les contrôles de sélection portent sur 14 formats du téléphone à l’écran large. Ils suivent les deux adversaires, le premier affichage et les transitions. Les 48 nouvelles tenues donnent 1 344 vues au repos. Les 5 040 placements des gestes intermédiaires respectent les limites du cadre. La mesure utilise la hauteur de référence de chaque combattant et l’axe du corps. Une antenne ou une arme peut dépasser le sommet du corps.

Le [classeur de cadrage](Cadrage.xlsx) rassemble les 3 122 variantes du sélecteur rapide et les 322 du vestiaire à la demande. Les quatre options communes ne comptent qu’une fois. Sur un écran de 1 440 × 900, le cadre mesure 401 × 531 pixels. Les 6 880 vues du catalogue restent à l’intérieur du cadre et à moins de huit pixels de la ligne du sol.

Trois tenues antérieures présentent un écart de contour supérieur à huit pixels entre J1 et J2 malgré une stature de référence identique. Le manteau du Double Tripod donne 12 pixels d’écart, Solidus Rétro 15 et Laughing Octopus Nouvelle génération 17. Parmi les 340 profils humains d’origine, 337 sont à moins de 10 % de l’échelle de Solid Snake. Le cadre limite les ailes de Raging Raven, les bras de Screaming Mantis et la hauteur de Big Boss dans *Snake’s Revenge*.

## Dossier hors ligne

Décompressez l’archive puis ouvrez **Ouvrir.html** pour naviguer dans les sept chapitres de la vidéo, choisir un duel dans l’atelier, comparer les poses de chaque tenue ou consulter les deux classeurs. Pour recréer ce dossier depuis la racine du dépôt, indiquez un nouveau dossier de destination. Chromium doit être disponible.

```sh
D=docs/cqc-reprise/2026-12-14/escale
node "$D/galerie.mjs" /tmp/Escale-complet --complet
node "$D/galerie-test.mjs" /tmp/Escale-complet/Galerie.html
```

## Reproduire les essais

Depuis la racine du dépôt avec Chromium, ces commandes contrôlent les découpes, les deux adversaires et le rendu des transitions. Les trois dernières produisent puis vérifient l’atelier hors ligne et créent la galerie dans un dossier neuf.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/escale/planches.mjs"
node "$D/escale/versus.mjs"
node "$D/escale/duels.mjs"
node "$D/escale/gestes.mjs"
node "$D/ressac/appuis.mjs" --escale
node "$D/ressac/appuis.mjs" --escale --hd
node "$D/ressac/appuis.mjs" --escale --compact
node "$D/sillage/parcours.mjs"
node "$D/sillage/cadrage.mjs"
node "$D/sillage/cadrage.mjs" --escale
node "$D/sillage/rapide.mjs"
node "$D/prisme/stature.mjs"
node "$D/escale/atelier.mjs" /tmp/Escale.html
node "$D/escale/atelier-test.mjs" /tmp/Escale.html
node "$D/escale/galerie.mjs" /tmp/CQC-Escale
```

Le classeur de cadrage utilise Python, XlsxWriter, openpyxl et les fichiers de référence du [registre](../registre/README.md). La mesure du vestiaire à la demande utilise un cache local dont les empreintes ont été vérifiées. Elle ne mesure pas la disponibilité du réseau.

```sh
D=docs/cqc-reprise/2026-12-14
export CQC_REGISTRE_CACHE=$(mktemp -d)
python3 -B "$D/registre/sources.py" "$CQC_REGISTRE_CACHE"
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/local.json" node "$D/prisme/stature.mjs" --costumes
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/vestiaire.json" node "$D/prisme/stature.mjs" --vestiaire
python3 -B "$D/phare/mesures.py" "$CQC_REGISTRE_CACHE/local.json" "$CQC_REGISTRE_CACHE/vestiaire.json" --escale
```
