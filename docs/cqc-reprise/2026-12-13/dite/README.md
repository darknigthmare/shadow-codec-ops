# CQC · Dité

[Les 32 tenues](CQC-Dite.xlsx) · [Versus](versus.jpg) · [Core](core.jpg) · [Sources](sources.json) · [Contrôle des pixels](proof.json)

Choisir **Dité** dans le menu des costumes ou dans le vestiaire. Les deux Jonathan et les différentes incarnations restent séparés. Le choix est indépendant pour chaque joueur. Ces 32 costumes originaux proviennent des dessins P50 du projet. Ils utilisent une pose fixe par personnage, retournée en miroir pour l’autre orientation. Les trois planches conservent les pixels natifs.

La sélection porte sur les fiches Core de la famille Survive dont les planches étaient disponibles localement et dont le cadrage droit était à vérifier. Il reste 1 789 demandes de poses dans le suivi, dont 288 de cette famille. Le suivi précédent est conservé.

Le test Chromium parcourt les 32 choix des deux côtés dans les deux clients, puis vérifie Amanda et Big Boss MG2 en combat. Les 128 aperçus sont distincts des deux duels témoins. Le contrôle de régression vérifie aussi les 333 entrées en combat des costumes zombies.

Depuis la racine du dépôt, utiliser les commandes suivantes avec Node, sharp, Playwright, Chromium et openpyxl. Pour les objets P50 absents d’un clone partiel, fournir un répertoire temporaire vide dans la variable ZOMBIE_GIT_CACHE. Le ZIP contient les planches, la galerie et le suivi. Extraire le dossier complet et ouvrir index.html.

```sh
D=docs/cqc-reprise/2026-12-13/dite
node docs/cqc-reprise/2026-12-12/undead/art/pack.cjs --dite
CQC_BROWSER_PATH=/usr/bin/chromium node "$D/browser.cjs"
python3 "$D/suivi.py" /tmp/galerie-dite
npm run cqc:check
```
