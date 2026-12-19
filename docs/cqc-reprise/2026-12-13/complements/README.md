# Le vestiaire de Chypre et Les noms du sentier

[Suivi Excel](tracking/CQC-Vestiaire-complet-20261213.xlsx) · [Duel des XOF](xof/duel.jpg) · [Rapport de jeu](../wardrobe/browser/complement-report.json) · [Chroniques](../story/README.md)

## Où les trouver

Dans **Versus**, rechercher **XOF** et choisir **Hôpital 1984** dans **The Phantom Pain**. Les sept créations de cette incarnation sont Rétro, Smoking, Dité, Zombie, Furry, Châssis cybernétique et Metal Gear. Le XOF de **Ground Zeroes** conserve son identité de 1975. Les deux peuvent se rencontrer dans un même duel.

Le vestiaire des personnages suivants contient les nouvelles adaptations. Le mot « Adaptation » identifie un dessin réalisé à partir du matériel du projet. L’appellation OF de l’inventaire indique quelle tenue était demandée. Elle ne garantit pas une concordance visuelle exacte.

| Incarnation | Adaptations |
| --- | --- |
| Snake NES, MG2 et The Twin Snakes | Lunettes infrarouges, bouteille d’oxygène et smoking noir, respectivement |
| Volgin et Naked Snake Δ | Combat torse nu, prisonnier et crocodile borgne |
| Diamond Dogs et MSF | Casque et gilet du soldat Diamond Dogs, éclaireur et garde du MSF |
| Quiet, Amanda et Snake AC!D 2 | Arrivée à Mother Base, convalescence et bandages de l’épilogue |
| Old Snake | OctoCamo Digital Red, Laughing et Snake |
| Mistral, Raiden MGS2 et Kaz PW | Deux bras en armure intégrale, ninja des missions VR et maillot |
| Virgil AT-9 | Pod ouvert |

Dans **Chroniques**, ouvrir le récit d’Amanda, **Les noms du sentier**. Les trois scènes du prologue et les trois scènes de fin suivent les quatre absents, la carte du village et la réparation du toit. Ces six illustrations ont été créées pour le récit alternatif du projet. La fin conserve sa condition de déblocage.

## Inventaire et limites

Parmi les 28 demandes précédemment ouvertes, 19 ont maintenant une adaptation. Malak, le Vicomte et Mosquito portent déjà la tenue de mission dans **Original**. Le quatrième rapprochement mène au profil distinct du XOF de 1984. Les couleurs B de Snake et Venus dans Link Battle ne sont pas établies. Les deux tenues de Paz (maillot et pilote de ZEKE) et X Raiden restent sans nouvelle pose. Le suivi compte 2 610 OC couverts et 379 correspondances sur 384 OF. Les sept OC du profil de Chypre sont les seules nouvelles lignes.

Chaque dessin du complément a une pose fixe, orientée vers la droite et reflétée pour l’autre côté. Les neuf planches dans `art/` sont les originaux de ce lot. Le script vérifie les empreintes des sprites d’entrée, conserve les pixels de chaque silhouette et mesure les points d’appui. Le contrôle RGBA compare le dessin source au contenu de la page chargée par le jeu. Il ne juge pas la conformité à l’œuvre d’origine. L’aperçu Zombie de Virgil varie d’un pixel en haut et à droite. Les appuis et le premier rendu en combat restent inchangés.

## Vérification depuis la racine du dépôt

Utiliser Node.js avec sharp, Playwright et Chromium, ainsi que Python avec XlsxWriter pour le classeur. La galerie HTML inclut ses images. Elle permet de comparer 25 poses avec la tenue d’origine. Le pod de Virgil est présenté seul car son modèle de base utilise des pièces séparées.

```sh
D=docs/cqc-reprise/2026-12-13/complements
node "$D/index.cjs"
node "$D/../wardrobe/pack.cjs" complement
node "$D/../wardrobe/catalogue.cjs" --complement --verify
node --test scripts/test-cqc-wardrobe-pages-20261213.mjs
node "$D/../wardrobe/browser/review.mjs" --complement
node "$D/xof/browser.mjs"
node "$D/../story/audit.mjs"
node "$D/../story/browser.mjs"
node "$D/gallery.cjs" /tmp/CQC-Galerie.html --check
python "$D/tracking/suivi.py"
```
