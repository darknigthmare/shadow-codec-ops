# Riptide · Contrôle des contacts bas

Exécuter `node docs/cqc-reprise/2026-12-12/riptide/effects/test.mjs` à la racine du dépôt. Le navigateur par défaut est Chromium dans `/usr/bin/chromium`. La variable `CQC_BROWSER_PATH` permet d'en choisir un autre. L'option `--write` renouvelle les quatre planches et le relevé `probe.json`.

Le test ouvre la vraie arène locale sur la chaussée des douanes (`vb_stage_customs_causeway`). Il arrête l'horloge de rendu entre les images, règle l'écart de départ et envoie les commandes clavier des deux joueurs. Chaque paire d'agents voisins du catalogue porte la tenue de même rang. Les deux sens d'attaque et les deux écarts initiaux de 130 et 98 unités donnent 160 blocages sur 40 duels. Les planches `contacts-1.webp` à `contacts-4.webp` montrent le premier dessin de chaque impact à 130 unités. Chaque légende indique le joueur qui frappe et sa tenue.

Le point de contact part de la chaussure mesurée sur la pose active. À courte distance, l'éclat remonte vers le tibia à raison de 0,24 unité par unité de pénétration apparente. Cette projection visuelle reste une approximation. Les collisions, la portée et les dégâts sont fixés par le moteur.

Pour chaque ligne de `arena`, la sonde capture les deux silhouettes dessinées par le moteur et isole l'éclat de garde. Les mesures de la première exposition, `overlapAttack` et `overlapGuard`, comptent les pixels d'effet avec alpha ≥ 128 qui recouvrent le dessin concerné avec alpha > 96. `peak` reprend la comparaison sur ces mêmes silhouettes deux ticks plus tard. `bottom` est la dernière ligne visible de l'effet avec alpha ≥ 8, relevée toutes les deux images de 0 à 10. Elle doit rester au-dessus des appuis à y = 568. Le sous-objet `near` donne les mêmes contrôles à 98 unités. Les huit entrées `slides` vérifient séparément que la glissade de Switchback atteint sa pose active sans produire d'impact indu.

La sonde couvre chaque tenue en attaque et en garde sur un terrain et deux distances au sol. Elle ne balaie pas toutes les combinaisons d'adversaires, les sauts ou les machines.
