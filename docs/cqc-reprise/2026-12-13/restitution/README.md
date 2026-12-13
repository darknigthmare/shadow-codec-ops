# Tenues retrouvées dans les archives

[Inventaire Excel](tracking/CQC-Vestiaire-restauration-20261213.xlsx) · [Source P52](https://github.com/darknigthmare/shadow-codec-ops/tree/c7e053d23055b65456700aba4abd68070d2c6077/docs/cqc-reprise/pass52/static-poses) · [Vérification en jeu](../wardrobe/browser/restauration-report.json) · [Chroniques et galerie](../story/README.md)

Dans **Versus → Costumes**, les dix poses restaurées portent la mention **Archives**. Trois sont également disponibles dans Core. Les noms des modèles renvoient aux demandes du vestiaire. Ces dessins viennent du projet CQC et leur présence dans les archives ne certifie pas une reproduction exacte du jeu d’origine.

| Profil | Choix d’archives | Particularité |
| --- | --- | --- |
| Snake AC!D 2 et Venus | Link Battle · Couleur B | La palette blanche reste indépendante. |
| Naked Snake Δ | Prisonnier et Crocodile borgne | Deux poses de la même incarnation |
| Raiden MGS2 | Ninja · Missions VR | Le profil VR reste distinct. |
| Snake The Twin Snakes | Smoking · Gants blancs | Le smoking noir antérieur est toujours jouable. |
| Soldat MSF | Éclaireur et Garde | Les deux dessins proviennent d’une seule planche. |
| Malak | Captif · Pantalon sombre | La pose agenouillée est affichée à 68 % de la hauteur debout en combat. |
| Mosquito | Commandant mutin MSF | L’Original corrigé de P51 est proposé séparément pour préserver les sauvegardes. |

Les six adaptations qui existaient déjà conservent leur identifiant. Pour Quiet à son arrivée, Snake NES avec lunettes et Snake MG2 avec oxygène, l’inventaire retient **Original** comme apparence documentée. Le manteau et les deux équipements visibles restent proposés en tant qu’interprétations du projet. Le classeur conserve les entrées précédentes et expose les corrections sans décompter une même demande deux fois.

## Contrôles

Le fichier `sources.json` relie chaque entrée P50 à la cellule du catalogue P52 et à l’objet Git de la planche d’origine. Le réassemblage vérifie les empreintes des PNG et copie les dix rectangles à leur résolution native. La vérification compare leurs pixels RGBA au contenu des cinq pages du jeu. Chaque pose fixe regarde vers la droite et se reflète pour la gauche.

Depuis la racine du dépôt, lancer les commandes suivantes avec Node.js, sharp, Playwright, Chromium et les dépendances Python du suivi. Pour une copie partielle du dépôt, la première commande de contrôle des planches peut demander les objets Git historiques à l’origine.

```sh
D=docs/cqc-reprise/2026-12-13
CQC_BLOB_CACHE="$(mktemp -d)" node "$D/wardrobe/pack.cjs" restauration
node "$D/wardrobe/catalogue.cjs" --restauration --verify
node --test scripts/test-cqc-wardrobe-pages-20261213.mjs
node "$D/wardrobe/browser/review.mjs" --restauration
python "$D/restitution/tracking/suivi.py"
```

Le contrôle dans Chromium parcourt les deux orientations. Douze duels confrontent les anciennes adaptations aux poses retrouvées, avec inversion des côtés. Les rapports des lots antérieurs portent sur leurs propres groupes de tenues.
