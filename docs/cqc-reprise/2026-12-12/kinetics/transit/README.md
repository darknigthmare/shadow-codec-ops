# VEILBREAK · quatre machines en mouvement

Les deux vues de contrôle montrent la phase initiale puis une pose de phase finale, à l’échelle de l’arène. Les captures de combat proviennent du canevas 1280 × 720 au lancement d’un entraînement dans chaque secteur.

| Machine | Détail mobile | Vues de contrôle | En combat |
|---|---|---|---|
| Aerie 09 | Deux soufflantes à cinq pales, derrière les carénages et les moyeux | [521 × 233](vb_boss_aerie_09.webp) | [Soufflerie](vb_boss_aerie_09-arena.webp) |
| Bellwether VT6 | Deux rotors à quatre pales avec raccourci de perspective | [725 × 358](vb_boss_bellwether_vt6.webp) | [Piste d’évacuation](vb_boss_bellwether_vt6-arena.webp) |
| Rail Warden | Quatre roues visibles sous les boîtes d’essieu | [806 × 323](vb_boss_rail_warden.webp) | [Gare de triage](vb_boss_rail_warden-arena.webp) |
| Rime Cask | Les deux chenilles, sept galets et les deux volants orange | [806 × 332](vb_boss_rime_cask.webp) | [Cale réfrigérée](vb_boss_rime_cask-arena.webp) |

Les contours des pales fixes sont masqués dans le dessin. Les pièces secondaires sont tracées sur le canevas avec les repères du PNG d’origine. La coque garde sa géométrie. Les roues et les maillons suivent la distance signée du véhicule dans la simulation. Les immobiliser conserve l’angle courant. Les optiques réagissent à la phase, aux actions et aux impacts. En mouvement réduit, les pièces sont fixes. À la défaite, le moteur reprend le dessin complet.

## Contrôles

Depuis la racine du dépôt, avec Node, Playwright et Chromium.

```sh
node --test scripts/test-cqc-veilbreak-transit-20261212.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/kinetics/transit/probe.mjs
```

[Relevé de contrôle](probe.json) · Les comparaisons de pixels utilisent les images en mémoire avant compression. Le seuil de différence correspond à une somme des écarts absolus RGBA supérieure à dix. Les poses comparées isolent le temps, le déplacement, la marche arrière et le changement de phase. Les quatre captures d’entraînement confirment le chargement effectif dans chaque arène. Les phases avancées ont été examinées par rendu contrôlé. Les coques restent monoblocs et les pièces animées restent purement visuelles.
