# Flux · Quatre profils complets et comparaison des techniques

À partir de `5f578e69`, Bloody Brad, Dwarf Gekko, Metal Gear Mk. II et le prototype de Raiden gagnent chacun cinq tenues animées. Chacun atteint sept apparences animées sur sept. Les poses de repos restent identiques. Les hauteurs des deux petites machines suivent désormais celles des versions articulées, soit 133 et 155 unités à l’échelle de référence.

[Les vingt tenues](tenues.jpg) · [Suivi hors ligne](Progression.html) · [Données](progression.json) · [Classeur](../registre/CQC-Animations-20261214.xlsx)

Dans **Versus → Pause → Techniques → Comparer les rythmes**, choisir les deux commandes puis déplacer le curseur. Les deux pistes partent au même instant. Elles indiquent le décalage entre les activations. Le personnage dont la récupération est terminée revient au repos. Les silhouettes apparaissent quand les deux commandes possèdent trois dessins distincts. La comparaison porte sur les durées. Le résultat d’un contact dépend aussi de la distance et de la situation en jeu.

[Vue ordinateur](pause.jpg) · [Vue mobile](pause-mobile.jpg)

## Couverture au 15 décembre 2026

| Catégorie | Animées | Recensées | Restantes |
| --- | ---: | ---: | ---: |
| Origine | 382 | 382 | 0 |
| Créations | 683 | 2 643 | 1 960 |
| Officielles | 168 | 415 | 247 |
| Ensemble | 1 233 | 3 440 | 2 207 |

Les 1 233 apparences comprennent 1 207 animations de corps et 26 assemblages articulés. Sur 382 profils, 85 ont toutes leurs tenues animées. La prochaine série à deux apparences sur huit regroupe 47 profils. La mesure compte les apparences prises en charge indépendamment du nombre de dessins de chaque geste.

## Contrôles

Depuis la racine du dépôt avec Chromium et les dépendances des [contrôles communs](../controle-tenues/), exécuter chaque commande séparément.

```sh
cd docs/cqc-reprise/2026-12-14/flux
node planches.mjs
node versus.mjs
node gestes.mjs
node core.mjs
node comparer.mjs
```

| Contrôle | Résultat |
| --- | --- |
| Planches | 20 feuilles de 1 536 × 1 024, soit 120 poses distinctes |
| Versus | 40 premiers affichages, 400 déclenchements et 400 transitions |
| Présentation et fin de manche | 20 duels, 400 gestes normaux et 400 gestes en mode réduit |
| Core | 120 commandes de Bloody Brad, 360 phases vérifiées |
| Pause | 300 paires et 4 036 contrôles sur la chronologie commune |
