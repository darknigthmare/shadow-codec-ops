# VEILBREAK • Carénages et fixations

Les huit planches se lisent de gauche à droite, puis de haut en bas. La première vue montre la machine intacte. La deuxième montre les panneaux qui prennent du jeu sous un choc. Les deux suivantes correspondent aux images 15 et 27 du KO, pendant la chute et après le rebond.

| Machine | Première pièce | Deuxième pièce |
| --- | --- | --- |
| [Umbra R1](vb_boss_umbra_r1.webp) | Hublot circulaire | Capot supérieur |
| [Cinder Pump](vb_boss_cinder_pump.webp) | Tôle striée | Trappe à poignée |
| [Counterweight](vb_boss_counterweight.webp) | Plaque du mât | Carter de l’articulation arrière |
| [Spanbreaker](vb_boss_spanbreaker.webp) | Capot de la poutre | Couvercle du treuil |
| [Aerie 09](vb_boss_aerie_09.webp) | Tôle de nez | Plaque orange sous l’aile |
| [Bellwether VT6](vb_boss_bellwether_vt6.webp) | Protection ventrale avant | Protection ventrale arrière |
| [Rail Warden](vb_boss_rail_warden.webp) | Trappe latérale | Panneau entre les phares |
| [Rime Cask](vb_boss_rime_cask.webp) | Panneau ajouré | Plaque de jupe arrière |

Les pièces proviennent des huit PNG d’origine. Un masque retire chaque face du dessin de coque avant sa rotation sur une fixation. Le moteur dessine les renforts et logements auparavant cachés. Le desserrage commence après 8 % et 39 % de dégâts. Ces seuils sont des choix d’animation. Ils n’affectent ni les collisions ni la vie. À la défaite, les panneaux quittent successivement leurs axes. Deux points du bord inférieur doivent arriver au sol aux images 22 et 23. Le mouvement réduit montre directement la posture finale.

## Vérification

Depuis la racine du dépôt, exécuter `node --test docs/cqc-reprise/2026-12-12/tide/works/test.mjs` pour contrôler les sources, le chargement et le pilote. Avec Playwright, définir `CQC_BROWSER_PATH` pour ajouter le contrôle Chromium. L’option `--write` lance également Chromium et met à jour les planches et [les mesures](probe.json).

Les mesures correspondent à des rendus Canvas à l’échelle de combat, avec les deux orientations du pilote réel et les 27 images du KO. Les contrôles portent sur les pivots, la rigidité des transformations, le contact, le rebond, le repos et la remise à zéro du round. Le test signale les pixels d’alpha supérieur ou égal à 30 situés au-delà de la ligne du sol ou sur le bord du cadre. Il ne mesure pas les performances sur téléphone réel.

Le dessin des deux familles partage les fonctions de `VeilbreakCasing` chargées par `industrial-machines.js`. Les contrôles autonomes de `transit-machines.js` doivent charger également ce fichier pour reproduire les dégâts. Sans `Path2D`, les animations historiques restent disponibles et les plaques restent en place.
