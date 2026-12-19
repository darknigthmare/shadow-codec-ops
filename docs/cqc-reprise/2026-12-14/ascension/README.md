# CQC • Huit profils ont toutes leurs tenues en mouvement

[Classeur et fiches par tenue](../registre/CQC-Animations-20261214.xlsx) · [Méthode de comptage](../registre/README.md) · [Données du bilan](progression.json)

## Quatre profils complétés

Le classement repart de [d9a49547](https://github.com/darknigthmare/shadow-codec-ops/commit/d9a49547c1c29de4ca8944ef60431b8b697d5e4f). Il donne la priorité au plus grand pourcentage d’apparences animées parmi les profils incomplets. Chaque incarnation conserve son propre vestiaire.

| Incarnation | Avant | Progression initiale | Tenues mises en mouvement | Après |
| --- | ---: | ---: | ---: | ---: |
| Naked Snake, MGS3 | 44/64 | 68,75 % | 20 | 64/64 |
| Ocelot, MGS2 | 5/8 | 62,50 % | 3 | 8/8 |
| Vamp, MGS2 | 5/8 | 62,50 % | 3 | 8/8 |
| Steven Armstrong, Revengeance | 6/10 | 60 % | 4 | 10/10 |

Ces quatre profils regroupent 90 apparences, auxquelles s’ajoutent les 44 des [quatre profils précédents](../cimes/README.md). Pour ces 134 apparences, le contrôle exige les six états du corps, les dix commandes hors repos et dix séquences de présentation et de match. Plusieurs coups emploient une même posture. Chaque séquence des trente tenues du lot montre deux à cinq dessins distincts dans chaque sens.

Le jeu compte **805 apparences animées sur 3 437** (23,42 %). Elles comprennent 779 corps et 26 assemblages seuls. Il reste 2 632 tenues au repos seul. Les trente tenues existaient dans les menus. Dix-huit relèvent de la catégorie officielle ou adaptée et douze sont des créations. Le lot apporte 180 dessins transparents de marche, garde, posture basse, attaque, impact et K.-O. La vue gauche réfléchit les gestes, y compris les détails asymétriques tels que le cache-œil. La correspondance exacte avec les animations des jeux d’origine reste à examiner.

## Choix des gestes

- [Naked Snake, planches 044 à 050](jungle.md), [051 à 057](infiltration.md) et [058 à 063](variantes.md). La prise en avant mobilise l’attaque. Le camouflage passe en garde. La hauteur de référence distingue les coiffes du corps.
- [Ocelot, planches 064 à 066](variantes.md). Le pas de tireur utilise la marche et le contre utilise la garde. Le moteur Core conserve sa propre affectation des commandes.
- Armstrong se protège pendant le renforcement et s’abaisse pour la récupération. Son quadrupède mesure 230 pixels au repos, 193 en garde et 143 en position basse dans le test Versus. À terre, il bascule sur le flanc et occupe 164 pixels de haut.
- Vamp se projette en avant et s’accroupit pour se régénérer. Sa variante ailée replie ses ailes en garde. Les variantes mécaniques de cette passe utilisent des poses dessinées comme les autres costumes. Elles ne rejoignent pas le système d’articulations des boss.

### Références d’Armstrong et de Vamp

Les deux PNG de base de `combat-sprites-pass18/core__armstrong` et les six PNG de `combat-sprites/core__vamp` concordent en longueur et en CRC32 avec les entrées de l’archive P38 fournie. Les tenues de référence proviennent des rectangles de repos du vestiaire. Le [catalogue des poses](../../../../public/cqc/src/cqc-releve-actions.js) conserve les sources, empreintes SHA-256 et coordonnées de chaque rectangle. Les planches 069 et 070 ont été refaites pour éliminer un voile de fond et isoler les jambes de la pose voisine.

| Planche | Tenue | Hauteur de référence | Centres X en pixels, de gauche à droite puis de haut en bas |
| --- | --- | ---: | --- |
| 067 | Armstrong, nanomachines | 496 | 261, 743, 1248, 217, 768, 1268 |
| 068 | Armstrong, costume de sénateur | 485 | 252, 748, 1267, 172, 746, 1275 |
| 069 | Armstrong, rhinocéros | 450 | 264, 749, 1250, 223, 776, 1249 |
| 070 | Armstrong, quadrupède | 351 | 231, 766, 1281, 229, 761, 1263 |
| 071 | Vamp, châssis cybernétique | 485 | 272, 760, 1280, 223, 734, 1250 |
| 072 | Vamp, chauve-souris | 477 | 259, 753, 1265, 229, 759, 1265 |
| 073 | Vamp, bipède | 445 | 228, 747, 1278, 239, 774, 1260 |

## Contrôles reproductibles

Le test des planches vérifie que chaque pixel d’opacité supérieure ou égale à 64 sur 255 appartient à une seule case. La marge minimale mesurée est de cinq pixels. Les ancrages verticaux suivent le dernier pixel visible à ce seuil. Les 51 cellules de repos se répartissent entre 21 tenues locales avec deux directions et 9 archives avec un reflet. Les deux moteurs contrôlent les empreintes de 74 fichiers, dont les 30 nouvelles planches. Chacun écarte les 404 associations de cache entre tenues différentes du même profil.

| Test Chromium | Résultat |
| --- | --- |
| Versus | 60 premiers rendus avant disponibilité de la planche, 60 aperçus, 600 commandes J1/J2. Écart repos et marche de 2 pixels au maximum pour J1. |
| Core | 420 rendus distincts, 674 commandes, 2 022 contrôles de phase et 4 duels miroir. Écarts de hauteur debout et d’appui limités à un pixel. |

Depuis la racine du dépôt, après installation des dépendances, avec Chromium et openpyxl disponibles, utiliser un chemin de ZIP neuf. Extraire le ZIP entier pour consulter les tenues avec les flèches du clavier ou le défilement des poses.

```sh
D=docs/cqc-reprise/2026-12-14
node --test scripts/test-cqc-cimes-20261214.mjs
node "$D/ascension/planches.mjs"
node "$D/ascension/core.mjs"
CQC_ASCENSION_SHEET=/tmp/tenues.jpg node "$D/ascension/versus.mjs"
python "$D/relief/progression.py" /tmp/Progression.html
node "$D/relief/progression.mjs" /tmp/Progression.html
python "$D/sommet/galerie.py" /tmp/Progression.html /tmp/Planches.zip
```

Le bilan hors ligne affiche les quatre premiers profils incomplets et tous les ex æquo à la quatrième place. Raiden MGS2 arrive en tête avec 7 tenues sur 12. Olga du Tanker, Psycho Mantis, Revolver Ocelot MGS1, Sniper Wolf et The Pain suivent avec 5 sur 9 chacun. Les six profils ont encore 25 tenues à animer.
