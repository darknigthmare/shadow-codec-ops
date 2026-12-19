# VEILBREAK · Les huit machines de 0,7 m

Le jeu anime 35 calques mobiles à partir des huit PNG d’origine. Un masque par contour retire chaque pièce du châssis avant sa rotation ou sa translation. Les coordonnées suivent le dessin source avant le recadrage transparent. L’échelle, l’orientation et les collisions restent sous le contrôle du moteur de combat.

| Machine | Calques mobiles | Mouvement |
|---|---:|---|
| Tripod Tug | 6 | Trois montants pivotent au-dessus de semelles horizontales. Deux appuis portent la charge. |
| Ceiling Crawler | 8 | Les quatre montants et leurs patins avancent par diagonales opposées. |
| Hover Lens | 2 | Les deux nacelles basculent en sens inverse autour de leurs axes. |
| Tracked Shield | 4 | La plaque accompagne son levier. Les deux parties rectilignes de la chenille défilent en sens inverse. |
| Countermine Beetle | 7 | Trois montants, leurs trois appuis et le boîtier du capteur monté sur pivot. |
| Harpoon Drone | 3 | Les deux patins se rétractent sur leurs guides inclinés. Le boîtier supérieur pivote. |
| Fixed Sentry | 2 | Le carter pivote sur sa couronne fixe. La caisse arrière coulisse par rapport au carter. |
| Courier Scanner | 3 | La traverse et les deux chariots optiques se déplacent le long du portique. |

Les surfaces masquées dans le dessin initial sont approximées par de petits fonds de raccord. Les pales, les pistons de compensation et les repères de roues sont tracés sur le canevas. Ces éléments sont exclus du compte de 35. Les roues ne tournent pas intégralement, et les calques n’ont pas de destruction indépendante.

## Contrôles

La [planche Chromium](contact.jpg) compare le PNG de chaque machine aux cinq états du rendu à deux fois la hauteur de combat. Les [mesures](contact.json) portent sur 37 positions par machine et comprennent les empreintes des fichiers. Les 296 positions respectent le sol et les bords. La base fixe, le K.O. et le mode de mouvement réduit restent stables. La mesure `detached` est la surface maximale en pixels d’un îlot séparé de la silhouette principale, en considérant les huit voisins et un alpha supérieur à 126. Le maximum relevé est un pixel pour Ceiling Crawler et Countermine Beetle. Ce contrôle cible la continuité des pièces sur les poses échantillonnées.

Le test Node vérifie les transformations rigides des 35 calques, le mouvement des axes et la compensation de chaque appui. Les tests historiques sont conservés. Depuis la racine du dépôt, ces commandes relancent les contrôles et, pour la dernière, enregistrent à nouveau les preuves.

```sh
node --test scripts/test-cqc-veilbreak-small-20261212.mjs scripts/test-cqc-veilbreak-machinery-20261212.mjs docs/cqc-reprise/2026-12-12/encore/small/test.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/encore/small/test.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/encore/small/test.mjs --update
```
