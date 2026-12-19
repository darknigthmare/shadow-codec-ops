# Rétablissement P21 · Mk.II et Gekko nain

La [sonde initiale](../archive/machines-initial.json) a signalé un écart entre les contrats P21 et les quatre vues vivantes de chaque moteur. L’enregistrement atomique bloquait les deux tenues Rétro.

Les fichiers V1 et tous les PNG restent intacts. Le contrat V2 vise les deux machines inscrites au vestiaire et les quatre vues actuelles de Core et Versus. Les pièces utilisent les parents, décalages, canaux et détachements des définitions courantes. Les deux tiges optiques du Mk.II rejoignent chacune le nouveau pivot de caméra par rotation et mise à l’échelle uniforme. Les 22 points distaux des segments articulés sont contrôlés par les tests de géométrie.

Les 42 liaisons historiques de textures Rétro restent disponibles. Les neuf ajouts P30 du Mk.II (quatre parties de pince par vue et un câble à gauche) conservent leurs graphismes source, ainsi que la variante de coque de service gauche. Le contrat identifie explicitement chaque héritage autorisé. Aucun autre élément Rétro ne peut utiliser l’atlas original. Aucune nouvelle illustration ni taille canonique certifiée. Hauteurs de référence inchangées de 155 et 133 px. Le Gekko nain conserve un même squelette radial dans les deux sens et deux dessins indépendants.

La [sonde finale](probe.json) relève zéro écart entre les structures normalisées. Les [contrôles Chromium](browser.json) couvrent les aperçus, portraits et 32 rendus de poses dans les deux modules. Les deux UID de complément appartiennent au sélecteur Versus. Le test y équipe les deux tenues via les vestiaires puis lance une partie locale et vérifie les déplacements au clavier et les appels réels de rendu. Aucun combat Core de ces UID n’est revendiqué. La [planche](poses.png) de Core, identique octet par octet à celle de Versus, présente le repos, la marche, le coup léger et le spécial de chaque vue.

```sh
node --test scripts/test-cqc-p21-machine-costumes-20261212.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/scale/archive/probe-machines.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/scale/p21/check-browser.mjs
```
