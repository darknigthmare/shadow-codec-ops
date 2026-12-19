# Vérifier les tenues Zombie en jeu

[Choix en Versus](versus-choice.jpg) · [Duel en équipes](versus-fight.jpg) · [Choix en Core](core-choice.jpg) · [Duel Core](core-fight.jpg) · [Meryl face à Meryl](core-related.jpg)

Le [relevé Chromium](report.json) compare le contenu des deux jeux au [vestiaire précédent](../../field/archive/catalogue.json), aux [demandes historiques](../../kinetics/archive/queue.csv) et aux huit personnages déjà zombies à l’origine selon P50.

| Client | Combattants | Options Zombie existantes | Nouveaux choix Zombie | Zombies d’origine | Aperçus J1 et J2 de cette passe |
| --- | ---: | ---: | ---: | ---: | ---: |
| Versus avec Parallaxe | 381 | 40 | 333 | 8 | 666 |
| Core | 95 | 26 | 69 | 0 | 138 |

Core partage 58 nouveaux choix avec Versus. Les 11 autres équipent dans Core des personnages dont la variante Zombie était déjà accessible dans Versus. Cinq disposent de deux dessins d’origine, les six autres utilisent une seule vue. Le total de 804 aperçus compte les deux places et les deux clients. Une pose droite peut être retournée à gauche.

## Portée

- Les 573 anciens choix de Versus et les 381 de Core sont recherchés dans le sélecteur ou le vestiaire, puis transmis au mécanisme de lancement. Ce contrôle des identifiants ne télécharge pas les anciens médias distants.
- Pour chaque nouveau choix, le test équipe les deux places séparément. Il dessine la tenue dans le canevas du vestiaire aux dimensions de 384 × 480 pixels et contrôle le fichier, le rectangle source, l’orientation et la présence de pixels visibles. Il remet ensuite chaque joueur en tenue d’origine. Les lignes de `views` donnent l’identifiant puis les limites gauche, haute, droite et basse et le nombre de pixels d’opacité supérieure ou égale à 64 sur 255 pour chaque côté.
- Dans les écrans de sélection, le test ouvre les deux vestiaires et utilise le bouton Équiper pour Amanda et Ed. Il change de personnages, recharge le jeu et change la tenue de J1 sans modifier celle de J2. Le duel en équipes de Versus contrôle également les choix des deux réserves.
- Les combats démarrent via le sélecteur de stage de Versus et le contrôleur de Core. Le test relève les dessins de chaque combattant effectivement présentés à l’écran, y compris ceux du canevas intermédiaire de Core. Le second combat de Core oppose les deux incarnations de Meryl pour contrôler leurs sources distinctes et la vue gauche de MGS4.
- Les captures illustrent ces rencontres. Elles ne constituent pas une revue artistique individuelle de chaque découpe ni un contrôle d’animation complète.

## Première image des 333 duels Versus

Le [contrôle de combat](combat.json) lance un duel local par personnage, avec Parallaxe désactivé. Chaque personnage occupe une fois chaque place. La première passe a détecté que le corps articulé d’origine de Fenrir masquait sa tenue aux deux places. Après correction, le contrôle retrouve les 666 dessins attendus, tous dans le canevas de jeu. Les portraits de Fenrir et Blade Wolf utilisent aussi les bonnes sources aux deux places de la sélection.

Le test appelle le chargeur du jeu, attend son résultat puis demande le rendu de la première image. Il relève les appels de dessin du canevas de combat et vérifie le fichier, le rectangle source, l’orientation et la projection. Dans `matches`, chaque ligne contient les deux identifiants, le numéro d’image puis les limites des deux dessins à l’écran. Toutes les mesures ont été prises à l’image 0. Le contrôle ne simule pas la suite de ces 333 affrontements.

## Reproduire

Depuis la racine du dépôt, avec Playwright et Chromium installés, lancer la commande suivante.

```sh
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/undead/browser/check.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/undead/browser/combat.mjs
```

Les essais s’exécutent uniquement sur le serveur local. Ajouter `--write` pour renouveler le relevé correspondant. Le script `check.mjs` accepte aussi `--capture` pour enregistrer les images. Les modes `--mode=core`, `--mode=versus` et `--sample` permettent de diagnostiquer une partie du parcours sans remplacer le relevé.
