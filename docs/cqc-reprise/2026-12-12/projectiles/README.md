# VEILBREAK · Effets de vol

Le catalogue d’arsenal affiche désormais une illustration dans chacune de ses 40 fiches. Les 37 objets déjà illustrés sont conservés. Les trois nouvelles images montrent le passage du tir pendant le combat. Les concepts d’objets physiques restent sans illustration. Les six refus du 10 décembre restent dans le journal historique et dans `objectConcept.generationResult` de chaque fiche concernée.

| Effet | Utilisateurs | PNG natif | Rendu observé à 1280 × 720 |
| --- | --- | --- | --- |
| Éclat ivoire et cuivre | Switchback | 2172 × 724 | 24 × 5,8 px |
| Chevron bleu | Aerie-09, Bellwether VT-6 | 2172 × 724 | 24 × 7,3 px |
| Onde olive et ambre | Custodian K8 | 1983 × 793 | 40 × 13,9 px |

Les sprites statiques originaux sont orientés vers la droite. Le client calcule leur rectangle visible et conserve leur rapport largeur/hauteur. Le sens de déplacement décide du retournement en jeu. Le tracé, les impacts et les sons sont indépendants. Les commandes et les paramètres de combat restent ceux de VEILBREAK.

Le [manifeste](veilbreak-flight-effects.json) ajoute trois fichiers aux 107 entrées du [lot précédent](../../2026-12-10/world/veilbreak-image-manifest.json), hors portraits. Il conserve les prompts, dimensions et empreintes des fichiers natifs. La revue indépendante de ces effets porte sur leur silhouette, leur orientation et leur couleur. Le projet VEILBREAK est une création originale. Le lot ne certifie aucune reproduction canonique ni définition 4K.

La [vérification Chromium](browser-readback.json) ouvre les trois dossiers puis déclenche douze attaques depuis le clavier. Elle relève les appels réels de dessin du canvas pour le spécial et le super de chaque propriétaire à droite, puis le spécial du joueur 2 vers la gauche. Le script charge les fichiers sources du dépôt dans le navigateur sans modifier la simulation. Les captures des appels de dessin vérifient le premier rendu du projectile dans chaque combat. Elles ne couvrent pas toute la durée de la salve.

Depuis la racine du dépôt avec Chromium installé, exécuter les contrôles suivants. La variable `CQC_BROWSER_PATH` peut être omise si Chromium est installé par Playwright.

```sh
node --test scripts/test-cqc-veilbreak-arsenal-20261210.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/projectiles/check-browser.mjs
```
