# Machines de transit VEILBREAK

Les masques de chaque machine isolent les pièces visibles sur sa feuille originale au moment du rendu. Le moteur dessine la coque une fois. Les pièces réutilisent la texture du même PNG à travers les masques. La caméra, le sens de marche, les contacts de jeu et les dimensions de la machine restent sous le contrôle du moteur.

Chaque planche compare la pose initiale à une pose en charge à l’échelle de l’arène. Le moteur de rendu est appelé directement avec les deux poses. Le second contrôle ouvre l’entraînement dans les deux orientations.

| Machine | Pièces mobiles et appuis | Rendu |
| --- | --- | --- |
| Aerie 09 | Deux carénages orientables entraînent chacun cinq pales. Les trois anneaux dégagés oscillent sur leurs attaches. L’anneau en partie masqué sous le fuselage reste fixe. | [521 × 233](vb_boss_aerie_09.webp) |
| Bellwether VT6 | Deux rotors à quatre pales. Chaque jambe se replie sur son axe inférieur. Le patin contre-pivote à la cheville et reste presque horizontal. | [725 × 358](vb_boss_bellwether_vt6.webp) |
| Rail Warden | Les quatre surfaces de roulement visibles tournent derrière leurs boîtes d’essieu. La caisse coulisse au-dessus des bogies lors de la compression. | [806 × 323](vb_boss_rail_warden.webp) |
| Rime Cask | Les deux brins visibles des chenilles, les sept galets et les deux volants reprennent la peinture d’origine. La citerne et son châssis suspendu accompagnent la compression. | [806 × 332](vb_boss_rime_cask.webp) |

## Limites du rendu

Les dessins fournissent une seule vue. Le calcul répète les secteurs de roue et les pales dégagés dans cette vue. La projection des pales et des maillons tient compte du raccourci apparent. Les petites surfaces cachées derrière les pivots sont reconstituées en tons métalliques. La course de suspension est déterminée par la distance parcourue et la charge visuelle. Ces mouvements restent purement visuels. Les pièces ne se détachent pas en combat et la défaite rétablit l’image complète. Le mode de mouvement réduit conserve les signaux colorés de phase.

## Vérification

Depuis la racine du dépôt avec Playwright et Chromium installés, exécuter les deux commandes suivantes.

```sh
node --test scripts/test-cqc-veilbreak-transit-20261212.mjs docs/cqc-reprise/2026-12-12/encore/transit/test.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/encore/transit/probe.mjs
```

[Rapport Chromium](probe.json) · Les 72 poses contrôlées couvrent les quatre machines à raison de 18 poses par machine. À l’échelle mesurée dans l’arène et au seuil alpha supérieur à 64, chaque silhouette reste connexe. Les dernières lignes d’appui de Rail Warden et Rime Cask restent respectivement à 322 et 331 dans leurs cadres locaux. Les écarts de répétition et de mouvement réduit à phase identique sont nuls. Les huit démarrages en entraînement vérifient le chargement du module et des quatre arènes avec chaque machine à droite sur ordinateur et à gauche en émulation tactile. Ces contrôles échantillonnent les poses et les démarrages. Ils ne couvrent pas toutes les trajectoires possibles sur chaque appareil.
