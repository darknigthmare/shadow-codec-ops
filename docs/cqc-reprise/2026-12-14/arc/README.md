# Arc · Six profils à huit apparences

[Planche des 30 tenues](tenues.jpg) · [Bilan interactif](Progression.html) · [Suivi Excel](../registre/CQC-Animations-20261214.xlsx)

Gray Fox, Holly White, Raikov, Leone, Zero et Mei Ling avaient chacun trois tenues avec gestes sur huit au commit `2794e5f0`. Les cinq autres tenues de chaque profil ont maintenant leurs propres dessins de marche, de garde, de flexion, d’attaque, de réaction et de chute. Chaque incarnation conserve son apparence au repos et ses autres tenues.

![Les 30 tenues d’Arc dans les décors du Versus](tenues.jpg)

| Incarnation | Planches | Moteurs | Geste à comparer |
| --- | --- | --- | --- |
| Gray Fox · Metal Gear 2 | 266 à 270 | Versus et Core | Il avance à mains nues et referme sa garde, comme lors du duel à Zanzibar Land. |
| Holly White · Metal Gear 2 | 271 à 275 | Versus | Elle observe à couvert, descend sur son appui puis ressort d’un pas. |
| Ivan Raikov · MGS3 | 276 à 280 | Versus et Core | Le pas de parade alterne avec une posture droite. La version Dité tombe à plat. |
| Leone · AC!D | 281 à 285 | Versus et Core | Il s’abrite derrière son bouclier. Dans Core, la pose suit la carte engagée même si la suivante est déjà en main. |
| Major Zero · MGS3 | 286 à 290 | Versus | Il marque une pause avant de donner un ordre. Le casque du chien rappelle celui de l’opérateur. |
| Mei Ling · MGS4 | 291 à 295 | Versus | Elle affermit son appui avant le signal et remonte en garde pour retrouver son équilibre. |

Les 30 tenues sont des créations du projet. Chaque profil apporte une Dité, une Furry, une Metal Gear et une Zombie. Leone reçoit une Rétro redessinée, les cinq autres un châssis cybernétique. Les mouvements font appel à six poses par tenue, combinées avec le repos selon les durées du jeu. La direction opposée des gestes est obtenue par symétrie. Pour le repos des châssis de Raikov et de Zero, le second dessin d’origine est conservé.

## Comparer les poses hors ligne

Depuis la racine du dépôt, lancer `node docs/cqc-reprise/2026-12-14/arc/atelier.mjs /tmp/CQC-Arc-Atelier.html` avec les dépendances du projet et Chromium. Si nécessaire, préciser le chemin de Chromium dans `CQC_BROWSER_PATH`. Une fois créé, le fichier HTML peut être copié et ouvert sans connexion.

Choisir deux tenues, puis **Pose fixe** pour comparer leurs appuis. **Inverser** échange les côtés et charge le décor du nouveau J1. Les dix séquences vont de la sélection au geste final. **Lecture** relance la séquence sélectionnée. Les flèches permettent de parcourir les images une à une. L’atelier montre les poses et leurs durées, sans collisions ni effets de combat.

## Portée du bilan

Dans le Versus, les 48 tenues de ces six profils ont désormais leurs gestes. Le total passe de 997 à **1 027 apparences sur 3 440**. Il comprend 1 001 apparences avec poses du corps et 26 assemblages animés. Les 51 profils complets réunissent 537 apparences. Les 2 413 autres tenues au repos figurent toujours dans le suivi. La couverture indique la présence des poses prévues. Elle ne mesure ni la fluidité entre les poses ni la ressemblance avec une référence officielle.

## Contrôles reproductibles

```sh
node --test scripts/test-cqc-cimes-20261214.mjs
node docs/cqc-reprise/2026-12-14/arc/planches.mjs
node docs/cqc-reprise/2026-12-14/arc/versus.mjs
node docs/cqc-reprise/2026-12-14/arc/core.mjs
node docs/cqc-reprise/2026-12-14/arc/gestes.mjs
npm run cqc:check
```

Pour contrôler le fichier exporté sans réseau, lancer `node docs/cqc-reprise/2026-12-14/arc/atelier-test.mjs /tmp/CQC-Arc-Atelier.html`. Le test compare le rendu des deux repos gauches à l’image sur son décor, en tenant compte de la transparence.

| Contrôle | Résultat |
| --- | --- |
| Découpe | 30 PNG transparents de 1 536 × 1 024, 13 072 280 octets en tout. Les 180 poses ont au moins 4 px de marge au seuil alpha de 64. |
| Versus | 53 fichiers et 32 vues de repos. 600 commandes, 600 transitions, 170 vérifications sur les actions actives pendant une seule image et 120 vérifications du cache. |
| Core | 15 tenues, 410 commandes et 1 230 phases. Écart maximal de 0 px pour la hauteur et de 1 px pour le sol entre le châssis d’origine de Raikov et ses gestes. |
| Tactile simulé sous Chromium 156 | 30 duels, 60 premières images, 600 gestes en mode normal et 600 en mode réduit, soit 4 460 dessins de séquences contrôlés. |
| Zombies | 333 duels en rotation, aucune première image manquante, aucune silhouette hors cadre. |
| Atelier hors ligne | 320, 390, 768 et 1 280 px. Les 300 séquences, sept poses fixes et deux repos gauches sont vérifiés. |
| Distribution | 5 033 fichiers conservés, 30 ajoutés et 499 références externes inchangées. |
