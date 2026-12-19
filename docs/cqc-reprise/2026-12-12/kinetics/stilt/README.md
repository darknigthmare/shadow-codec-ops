# STILT-04 · VEILBREAK

Le portique reprend le châssis orange, les deux optiques, les poutres de levage, les lests en béton et les jambes à balancier de la pose originale. Les quatorze PNG ont été redessinés individuellement à partir de cette référence. Les faces cachées ont donc été interprétées. Les images gardent leurs pixels natifs, sans promesse de reproduction parfaite ni de définition UHD. Le fichier `sources.json` consigne la référence, les consignes, les dimensions et les empreintes des fichiers.

## Montage

Le rendu place dix-neuf éléments rigides. Le bloc central porte deux jambes de quatre éléments chacune et deux bras de cinq éléments chacun. Chaque bras possède son propre contrepoids coulissant, une traverse suspendue et deux paires de crochets. Le châssis pivote indépendamment des bras. Les deux chaînes de jambe résolvent leurs positions à partir de la hanche et de la cheville avec un balancier intermédiaire. Les coordonnées des axes sont exprimées en pixels dans chaque PNG complet.

Une foulée correspond à 22 % de la hauteur. Chaque jambe est en charge pendant 58 % du cycle. L’avance locale du pied compense le déplacement du châssis pendant l’appui. À l’arrêt, le pied libre se pose en premier, puis le second rejoint sa position neutre sur les seize images prévues par le moteur. La pose fixe coupe les oscillations et le halo additionnel. Ces transformations restent visuelles et conservent les collisions définies dans le moteur.

## Contrôle reproductible

Depuis la racine du dépôt, exécuter `node docs/cqc-reprise/2026-12-12/kinetics/stilt/verify.cjs` avec Playwright et Chromium. Ajouter `--write` pour actualiser les trois captures et `browser.json`. Le test intercepte les requêtes vers un domaine de test et lit les fichiers locaux.

Les captures `rest.jpg` et `contact.jpg` permettent de revoir les raccords au repos et en frappe. La planche `poses.jpg` regroupe les neuf cas, de gauche à droite.

| Rangée | Gauche | Milieu | Droite |
| --- | --- | --- | --- |
| 1 | Repos | Préparation | Frappe basse |
| 2 | Récupération | Garde | Recul sur impact |
| 3 | Pas avant | Pas opposé | Affaissement final |

Le test mesure les pixels opaques sur ces neuf cas à 445 pixels de hauteur. Il relève aussi les transformations de 2 857 poses sur un repère de 1 000 pixels de haut, dont les marches dans les deux sens et les arrêts à différentes phases. Il vérifie les seize articulations fixes, les deux glissières, la rigidité des composants, le maintien d’un appui et le retour au neutre. Les écarts des pivots et des appuis sont en pixels du repère de contrôle. Celui des glissières est exprimé en pixels natifs de chaque poutre.
