# Annonces de duel

[La planche de contrôle](showcase.jpg) réunit les six annonces sur le toit de la station radio. Le premier plan situe le bandeau sous les appuis des combattants. Les cinq extraits suivants utilisent le même cadrage pour comparer le départ, le gain de manche, l’égalité, la victoire et la provocation.

Le calque est dessiné en coordonnées fixes de 1 280 × 720, une fois la caméra restaurée. Le numéro de manche laisse place au signal de départ quand il reste 45 temps de simulation. En mouvement réduit, seul le libellé de départ change. Le joueur victorieux est identifié par son numéro et son nom. La provocation utilise une bande plus petite.

## Reproduction

Depuis la racine du dépôt, ces commandes contrôlent les libellés, les transitions, la conservation de l’état du contexte, les limites des tracés et l’espacement des textes.

```sh
node --test docs/cqc-reprise/2026-12-12/cadence/cards/test.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/cadence/cards/browser.mjs
```

Le contrôle Chromium fige le premier plan du vrai terrain et dessine chaque annonce isolément. Il mesure le rendu des noms des deux côtés et compare l’emprise du bandeau à la position des panneaux et de la légende sur six formats d’écran. Le test porte sur le dessin. Les enchaînements déclenchés par le moteur se vérifient séparément en combat.

L’option `--write` de la seconde commande régénère la planche et [les mesures](report.json).
