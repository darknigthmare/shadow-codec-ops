# VEILBREAK · Marche des agents

Les planches de marche reprennent les dessins originaux des agents et de leurs tenues du catalogue. Chaque PNG est une planche native à fond transparent avec quatre silhouettes distinctes orientées à droite. La marche de service associe deux planches par agent. Les sept tenues alternatives utilisent chacune les quatre poses principales.

| Pose | Service | Autres tenues |
| --- | --- | --- |
| Appui A | 1 | 1 |
| Flexion | 2 | — |
| Passage | 3 | 2 |
| Poussée | 4 | — |
| Appui B | 5 | 3 |
| Flexion | 6 | — |
| Passage | 7 | 4 |
| Poussée | 8 | — |

La distance parcourue au sol fait avancer le cycle. Reculer inverse son sens. Les contacts alternés sur les appuis A et B servent aux pas sonores. Les costumes conservent le même pas que la tenue de service de leur agent. Les arrêts, poussées subies, transitions de relais, sauts et accélérations brèves suspendent le cycle de marche. Les données de rendu sont conservées séparément des acteurs de la simulation.

Le dessin suit la ligne du sol et le centre du corps mesuré sur chaque silhouette. Le moteur utilise directement les rectangles de la planche, sans rééchantillonnage préalable des fichiers. Les proportions restent constantes à chaque dessin. Le léger changement de hauteur entre flexion et poussée accompagne le transfert de poids. Les poses sont discrètes. Il peut subsister de petits écarts de détails vestimentaires ou d’appui entre dessins, surtout sur les cycles à quatre poses.

En mouvement réduit, le combat conserve la pose de base. Si les dessins intermédiaires ne se chargent pas, les quatre poses principales restent utilisables. Si la planche principale manque, la tenue choisie reste visible au repos. Les hitboxes et la trajectoire dépendent toujours du moteur.

## Vérification

Depuis la racine du dépôt avec Playwright et Chromium disponibles, lancer les commandes suivantes.

```sh
node docs/cqc-reprise/2026-12-12/breakwater/walk/admit.mjs
node docs/cqc-reprise/2026-12-12/breakwater/walk/test.mjs
```

- `admit.mjs` recalcule les composantes alpha, les rectangles de découpe et les empreintes des planches et des tenues de référence. Il compare le résultat au module et à `report.json`.
- `test.mjs` vérifie la cadence et les cas limites en machine virtuelle et contrôle le passage de relais des deux équipes en 2 contre 2. Il commande les deux côtés d’un combat local dans Chromium et vérifie les fichiers dessinés, les rectangles, le sens et les proportions, marche avant et arrière. Il simule également une image absente et le mouvement réduit.
- `--write` réactualise `qa.json` et les planches de contrôle JPEG. `--pending` réutilise les tests des tenues déjà contrôlées dont les empreintes sont identiques, pour une admission progressive. `--quick` omet les JPEG.
- Les contrôles visuels comparent chaque groupe de poses sur une ligne de sol commune. Les JPEG ne sont pas utilisés en combat.
