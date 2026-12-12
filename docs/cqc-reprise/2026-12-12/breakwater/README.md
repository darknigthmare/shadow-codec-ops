# VEILBREAK · À pied dans Nacre

Dans **Équipe**, sélectionnez un agent puis **Mouvements** près de sa silhouette. Faites défiler les tenues, ralentissez la lecture ou choisissez une pose. Le bouton **Équiper la tenue** valide le choix. En relais, le salon agit sur le membre affiché. La croix et Échap reviennent à l’équipe sans modifier la tenue.

[Revoir les gestes](menu/README.md) · [Classeur de suivi](tracking/CQC-Veilbreak-marche-20261212.xlsx) · [Lot précédent](../tide/README.md)

![Marche et vignettes dans le salon d’essayage](menu/marche-1366.jpg)

## Marche, appuis et sons

Les dix agents ont huit tenues chacun. Les dix tenues de service ont reçu deux planches de quatre dessins. Les soixante-dix autres ont une planche de quatre dessins chacune. Les 90 nouveaux PNG transparents représentent 360 poses et 124 776 302 octets. Les planches natives ont des dimensions variables, autour de 2 170 × 724 px pour quatre poses. La marche dépend de la distance parcourue. Reculer inverse la séquence. Un déplacement bloqué, une projection ou une entrée en relais ne déclenche pas de faux pas.

- Voir les planches de [service](walk/service.jpg), [Extraction](walk/extraction.jpg), [Après le contrat](walk/after_contract.jpg), [Gala](walk/gala.jpg), [Châssis](walk/chassis.jpg), [Rétro](walk/retro.jpg), [Brèche saline](walk/derive.jpg) et [Revenant](walk/revenant.jpg).
- Les [ombres de contact](ground/README.md) suivent les semelles de 680 silhouettes, en garde, en marche et pendant le geste léger. Les 2 720 vérifications couvrent les deux orientations et deux échelles. Les coordonnées sont calculées avant la livraison pour éviter de relire les pixels en combat.
- [Écouter les pas](steps/footsteps.mp3). Les 20 décors existants utilisent sept matières. Pour chaque agent, le timbre change selon le sol et le pied en appui. Les [essais du mixeur](steps/README.md) valident 400 combinaisons ainsi que le silence pendant la pause.
- Les [six effets de contact](effects/README.md) utilisent 40 dessins vectoriels pour distinguer l’impact direct, la garde, la parade, la rupture, le dégagement et l’absorption. Le repère des gestes légers correspond approximativement à la hauteur de la paume.

## Effet des carénages

Dans **Combat libre**, choisissez une géante. La jauge de coque signale la protection contre les impacts hauts et médians. Celle des appuis correspond à la mobilité. Dans **Pause → Techniques**, les effets s’affichent sous le nom de la machine.

| Adversaire | Coque ouverte, dégâts hors garde | Appuis rompus, vitesse au sol | Coup haut de référence |
| --- | ---: | ---: | ---: |
| STILT-04 | +16 % | −22 % | 520 → 603 |
| Drydock Goliath | +14 % | −18 % | 520 → 593 |
| Custodian K8 | +18 % | −20 % | 520 → 614 |

Les bonus commencent au coup suivant. Les coups bas ne bénéficient pas de la rupture de coque. Les saisies et les dégâts en garde conservent leurs valeurs. Le ralentissement s’applique aux déplacements commandés et épargne le recul subi. La simulation reste indépendante du chargement des illustrations. Les autres modes de CQC conservent leurs règles. Les [trois duels au clavier](arena/README.md) couvrent les deux ordres de rupture sur six manches, avec 177 impacts et contrôle des remises à zéro.

![Exemples de contacts en combat](effects/combat.webp)

## Vérification

[Compilation et suites de tests](qa/checks.json) · [Rencontres sous Chromium](qa/frames.json) · [Versus tactile](qa/versus-touch.json) · [Simulations de campagne](qa/matrix.json) · [Relecture du classeur](tracking/readback.json)

Les 1 159 tests comprennent les 725 tests Vitest et les 434 tests CQC. La version compilée a également été ouverte sous Chromium pour contrôler les vingt décors, les quarante adversaires, les trente illustrations de victoire et les huit configurations de Versus. Le manifeste conserve les 3 998 chemins précédents et en ajoute 94.

Les trois séries totalisent 1 200 matchs et 2 848 manches sans expiration du chronomètre. Parmi les 400 paires agent-adversaire, 27 ont changé de bilan de victoires ou de durée en manches, toutes face aux trois géantes. Les 370 paires hors géantes conservent leurs résultats. Sur les 90 matchs contre les géantes, les agents en gagnent 52, contre 55 auparavant.

| Adversaire | Victoires des agents avant | Victoires des agents après |
| --- | ---: | ---: |
| STILT-04 | 17 / 30 | 17 / 30 |
| Drydock Goliath | 20 / 30 | 18 / 30 |
| Custodian K8 | 18 / 30 | 17 / 30 |

Les simulations utilisent les commandes CPU du jeu et les graines du [premier relevé](../scale/qa/matrix.json). Pour les rejouer, utiliser depuis la racine du dépôt les commandes suivantes.

```sh
CQC_RECORD_MATRIX=1 CQC_RECORD_BOUTS=1 node --test scripts/test-cqc-veilbreak-bouts-20261212.mjs
npm run cqc:originals:check
```

La compilation locale réutilise les médias statiques immuables par liens physiques. Vite traite l’application et les autres fichiers sont copiés. Le manifeste et les fichiers compilés sont vérifiés séparément. Ce procédé économise de la place dans l’environnement de travail. La configuration Vercel reste inchangée. Certains PNG de travail et leur version intégrée partagent le même stockage local. Les remplacer par renommage pour modifier une seule copie dans cet espace.

## Limites

Les quatre poses des tenues alternatives produisent un pas plus saccadé que les huit poses de service. Quelques tenues de Gala et Châssis lèvent davantage le genou. Les accessoires tenus au repos peuvent encore disparaître pendant le geste léger. Les débris n’ont pas de collision propre. Les nouveaux effets sur la mobilité et les dégâts concernent les trois géantes. Les tests tactiles utilisent des écrans émulés et les simulations ne remplacent pas des essais humains d’équilibrage. Les 2 154 demandes historiques de CQC restent ouvertes.
