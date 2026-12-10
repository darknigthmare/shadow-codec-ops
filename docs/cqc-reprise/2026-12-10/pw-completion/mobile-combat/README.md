# Arène du Versus sur mobile

À 390 × 844, le style du module pause imposait `inset: 0 0 90px` au conteneur du jeu. Son sélecteur avec `#fightScreen` prenait priorité sur la règle mobile qui réservait la place du HUD. Le canvas commençait à y=0 ; le HUD occupait y=46–166, tandis que le personnage s’étendait de y=88,8 à 173,6. Seuls ses pieds restaient visibles.

Le correctif dans `unified-versus-v055.html` donne la priorité au placement du duel mobile : haut à 166 px, bas à 106 px, canvas centré dans cette zone. La règle exclut les histoires intégrées et les équipes, dont le placement existant est conservé. Aucune coordonnée de combat, caméra, échelle native, source d’image ou fonction de jeu n’a changé.

La capture avant et son rapport se trouvent dans [before/](before/). Le test échouait sur l’intersection réelle du canvas et du HUD. Après correction, [after/layout-report.json](after/layout-report.json) passe les quatre configurations 390 × 844 et 1440 × 1000, en duel et en 2v2. Il vérifie les rectangles DOM, les limites du sprite réellement dessiné, les pieds, les commandes tactiles, le mouvement et la pause/reprise. Le canvas garde exactement le même rectangle pendant le déplacement et après reprise.

À 390 px en duel, le canvas complet occupe maintenant y=342,3–561,7, à l’intérieur de la zone disponible entre le HUD et les commandes. Le sprite mesuré occupe y=431,1–515,9. Les captures conservent le format 16:9 du jeu.

Pour rejouer ce contrôle explicite, servir le projet, installer les dépendances verrouillées et fournir Chromium comme décrit dans [le guide navigateur](../../qa/browser-test-setup.md). Aucun environnement Codex implicite ni installation automatique de navigateur n’est nécessaire :

```sh
CQC_TEST_ORIGIN=http://127.0.0.1:8339 CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-10/pw-completion/mobile-combat/check-layout.mjs
```

Le rapport et les captures vont dans un nouveau dossier temporaire annoncé en sortie. `CQC_BROWSER_EVIDENCE` permet de choisir un autre dossier ; utiliser un emplacement distinct des preuves conservées ici. Le test accepte aussi `CQC_PLAYWRIGHT_MODULE` pour un module Playwright compatible.

La validation dédiée utilise les vrais combats et le renderer, avec un mannequin immobile pour les assertions de placement. La relecture des parcours du menu et des costumes reste couverte séparément par le rapport Versus.
