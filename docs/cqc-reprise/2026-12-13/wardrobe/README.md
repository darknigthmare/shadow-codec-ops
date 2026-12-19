# Vestiaire CQC du 13 décembre

Le [classeur](tracking/CQC-Vestiaire-20261213.xlsx) suit les 2 987 lignes de l’inventaire P50. Une ligne décrit une tenue pour une incarnation précise. Dans Versus ou Core, choisir le combattant puis ouvrir **Vestiaire**. Les deux joueurs peuvent habiller le même combattant différemment. Le choix reste attaché à son incarnation.

| Origine | Nouvelles options | Contenu |
| --- | ---: | --- |
| Créations des archives | 1 785 | 346 totems, 340 mécas, 288 Dité, 276 châssis, 272 tenues de soirée et 263 rétro |
| Gala | 2 | Les dessins de cérémonie de Snake et de sa version Peace Walker coexistent avec les smokings officiels |
| Atelier | 4 | Ivoire pour Tatyana, Ambre pour EVA Delta, Cigale pour The Fear Delta et Canopée pour The End Delta |
| Tenues des jeux | 248 | Illustrations du projet classées dans la catégorie officielle, sur 62 incarnations |
| **Total** | **2 039** | **366 incarnations dans Versus, dont 337 options également disponibles dans Core** |

Les 1 791 créations ajoutées complètent les 812 déjà recensées. Dans le suivi officiel, 65 identifiants existaient en jeu, 42 autres correspondaient à une tenue de la même époque sous un autre nom et une configuration R‑00 avait déjà sa propre entrée dans l’Arsenal. L’onglet **À finir** garde 27 tenues sans illustration exploitable et une fiche XOF dont l’épisode de 1984 ne correspond pas à l’opérateur de 1975.

## Dessins et limites

Les quatre créations de l’[atelier](atelier.png) sont de nouveaux dessins originaux. Les 2 035 autres choix réemploient les illustrations historiques du projet à leur définition d’origine. Les archives ne garantissent pas la fidélité de chaque interprétation au jeu de référence. Aucune nouvelle tenue n’est déclarée certifiée ou animée sur deux faces.

Les 2 039 choix utilisent 2 033 dessins distincts. Les deux identifiants historiques d’Eguabon partagent six illustrations tout en gardant leurs choix séparés. Chaque choix utilise une seule pose, orientée à droite et réfléchie pour la gauche. Les gestes et mouvements du moteur restent disponibles. L’archive ne remplace ni les tenues animées ni les corps d’origine. Un combattant assis ou agenouillé conserve une hauteur visuelle réduite. Les collisions et les règles des combats restent inchangées.

Les 206 planches PNG sont locales. Le chargement de leurs images suit la sélection et utilise le cache de rendu existant. Le conditionnement conserve les pixels RGBA des cellules, avec quatre pixels de marge entre elles. Des polygones de découpe empêchent les fragments des cases voisines de s’afficher. Les relevés [OC](oc-corrections.json) et [OF](of-corrections.json) décrivent les ajustements de cadre et d’appui.

## Vérification et reproduction

Depuis la racine du dépôt, avec Node.js 24, sharp, Playwright, Chromium, Python et XlsxWriter installés, ces commandes contrôlent le lot local et reconstruisent les supports de consultation.

```sh
W=docs/cqc-reprise/2026-12-13/wardrobe
node "$W/catalogue.cjs" --verify
node --test scripts/test-cqc-wardrobe-pages-20261213.mjs
node "$W/browser/review.mjs"
python "$W/tracking/suivi.py"
node "$W/gallery.cjs" Galerie.html
```

Le [test navigateur](browser/review.mjs) compare les rectangles réellement dessinés aux sources dans les deux sens. Le [test de données](catalogue.cjs) vérifie les empreintes de chaque PNG et, avec `--verify`, de chaque cellule décodée. Les vignettes de la galerie autonome sont des aperçus compressés. Le moteur utilise les PNG.

Le contrôle approfondi ci-dessous requiert les objets Git des archives P50. Dans un clone partiel, le script de conditionnement récupère uniquement les objets manquants depuis le dépôt d’origine dans un répertoire Git temporaire vide. Les quatre fichiers de sources restent la référence pour les identifiants, le cadrage et les empreintes. Utiliser le même environnement de compression pour reproduire les empreintes des PNG.

```sh
python "$W/sources.py"
for group in oc gala atelier of
do
  CQC_BLOB_CACHE="$(mktemp -d)" node "$W/pack.cjs" "$group"
done
```

[Chroniques et galerie](../story/README.md) · [Menu des Chroniques](../menu/story-1440.jpg) · [Menu mobile](../menu/extras-390.jpg)
