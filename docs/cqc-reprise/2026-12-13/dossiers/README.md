# Tenues de collection et archives

[Suivi Excel](tracking/CQC-Vestiaire-dossiers-20261213.xlsx) · [Chroniques](../story/README.md) · [Contrôles du vestiaire](../wardrobe/browser/)

## Retrouver une tenue

Dans **Versus**, saisir le nom d’une tenue ou le combiner avec le nom du combattant. Par exemple, **Old Snake Digital Red** affiche l’incarnation correspondante. Ouvrir son vestiaire pour comparer le dessin d’archives et l’adaptation. La recherche accepte **Expedition polaire** sans accent. Les filtres se limitent aux catégories présentes chez le personnage. **Tout afficher** rétablit la liste si la recherche ne donne rien.

Au clavier, Échap ferme d’abord la fenêtre active. Dans la sélection des stages, il revient aux personnages. Le retour au menu fonctionne en accès direct et depuis Shadow Ops. Les sélections de J1 et J2 restent indépendantes.

## Les 39 ajouts

Les dessins sont des poses fixes du projet. Une pose native est reflétée dans le sens opposé. Les mentions **Archives** et **Adaptation** distinguent les dessins retrouvés des interprétations. Elles ne certifient pas une correspondance exacte avec les œuvres d’origine.

| Source | Apport |
| --- | --- |
| [Collection](../collection/sources.json) | 20 créations numérotées et une tenue hors série. La feuille **Collection OC** indique les personnages et identifiants. |
| [Dossiers](sources.json) | 13 poses provenant des passes P60, P61, P64, P67 et P69. Les 13 PNG sont utilisés directement à leur définition d’origine. |
| [Originaux](../portraits/sources.json) | Cinq autres dessins pour Teliko, Snake AC!D, Seth, Sunny MGS4 et GEKKO. Le choix Original reste disponible. |

Pour la collection, les 19 poses de P54 reprennent les cadres du classeur P55. **Expédition polaire** (OC-002) est une nouvelle interprétation de la fiche P53 de Vulcan Raven, d’après son sprite d’origine de Pass38. Le PNG perdu de P53 garde une empreinte distincte dans le suivi. **Quart de pluie · Passerelle** est une création séparée du scout Diamond Dogs. Les noms et les poses des différentes époques de Kaz et de Meryl sont indépendants.

Les trois motifs OctoCamo d’Old Snake, les bandages de Snake AC!D 2, le casque et gilet de l’éclaireur et le pod déployé de Virgil disposent désormais chacun d’un dessin d’archives en plus de l’adaptation précédente. La combinaison rouge de Volgin garde son propre identifiant. Son torse nu reste une adaptation, comme les tenues de convalescence d’Amanda, de Kaz en maillot et de Mistral en armure intégrale. Le classeur recense encore trois demandes sans pose.

Les deux avatars Captain de la démo TGS 2017, les deux configurations MGO2 et MGO3, la pose radio Genome et le garde SaintLogic au bouclier sont suivis séparément des commandes P50. La hauteur en combat tient compte de la posture assise de Snake AC!D 2 (66 %) et de celle du garde accroupi (72 %).

## Refaire les vérifications

Exécuter depuis la racine du dépôt avec les dépendances du projet, sharp, Playwright, Chromium et openpyxl. Le contrôle des deux lots de planches peut récupérer les objets historiques de GitHub dans des dossiers temporaires distincts.

```sh
D=docs/cqc-reprise/2026-12-13
node "$D/dossiers/catalogue.cjs"
for lot in collection portraits
do
  CQC_BLOB_CACHE="$(mktemp -d)" node "$D/wardrobe/pack.cjs" "$lot"
  node "$D/wardrobe/catalogue.cjs" "--$lot" --verify
done
node "$D/portraits/check.mjs"
node "$D/dossiers/navigation.mjs"
for lot in portraits dossiers collection
do
  node "$D/wardrobe/browser/review.mjs" "--$lot"
done
python -B "$D/dossiers/tracking/suivi.py"
```

Le contrôle des 2 039 premiers choix et les contrôles des compléments, des restitutions, des originaux et des dossiers précèdent la dernière insertion de la collection. Leurs rapports conservent les empreintes de la version testée. Sur la version finale, le contrôle de collection vérifie à nouveau les 2 093 liaisons précédentes de Versus et les 356 de Core, puis exerce les nouveaux choix des deux joueurs.
