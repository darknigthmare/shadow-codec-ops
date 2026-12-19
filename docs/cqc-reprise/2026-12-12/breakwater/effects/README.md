# VEILBREAK · Lire les contacts

La [planche de combat](combat.webp) montre Latch face à Breakwater sur la chaussée des douanes. La [planche des dessins](cels.webp) isole le même effet à chaque changement de dessin. La [vue compacte](mobile.jpg) montre une rupture de garde dans une fenêtre Chromium de 844 × 390 pixels.

| Situation | Repère visuel | Dessins | Durée à 60 Hz |
| --- | --- | ---: | ---: |
| Contact direct | Étoile chaude, teintée selon le type de contact | 6 | 200 ms |
| Blocage réussi | Croissant bleu tourné vers l’attaque | 6 | 200 ms |
| Parade ou renvoi | Éclat vert prolongé par une courbe | 8 | 267 ms |
| Rupture de garde | Fissure rouge et fragments du croissant bleu | 8 | 267 ms |
| Déchope ou sortie de série | Chevrons dorés qui se séparent | 6 | 200 ms |
| Absorption | Alvéole violette qui s’ouvre | 6 | 200 ms |

## Rendu

Les 40 dessins originaux sont définis dans `public/cqc/originals/veilbreak/battle-fx.js`. Chaque dessin comporte trois tracés vectoriels indépendants pour la forme, le cœur et les éclats. Le navigateur crée les tracés à la première utilisation et les réutilise. Chaque dessin reste à l’écran pendant deux pas de simulation. Une pause conserve l’image courante.

Le moteur signale une garde sur le défenseur, puis une rupture sur l’attaquant. Le rendu associe ces événements au dégât correspondant pendant le même pas de simulation. Une rupture est prioritaire sur l’absorption. Le texte de l’interface peut changer sans affecter ce choix.

La position est mémorisée à l’instant du contact. Le coup léger utilise un repère de paume commun aux dix agents, à 80 % de la hauteur du corps depuis les pieds. Il s’agit d’une approximation des poses dessinées. Une garde basse reste près des appuis. Les machines gardent leur point de contact sur le bord de la coque. Aucun changement de portée, de dégâts ou de collision.

Avec la réduction des mouvements activée, le deuxième dessin reste fixe, plus petit et dépourvu de halo et d’éclats. Les navigateurs sans `Path2D` conservent les repères géométriques précédents. Les effets ordinaires restent limités aux seize entrées les plus récentes. Au-delà de six contacts directs simultanés, seuls les contacts supplémentaires passent à un petit éclat. Les textes restent visibles.

## Vérification

Depuis la racine du dépôt, ces commandes exécutent respectivement les tests du moteur, le contrôle du rendu dans Chromium et la régénération des captures. Les deux dernières commandes utilisent Playwright et le serveur local de contrôle du projet.

```sh
node --test docs/cqc-reprise/2026-12-12/breakwater/effects/test.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node --test docs/cqc-reprise/2026-12-12/breakwater/effects/test.mjs
node docs/cqc-reprise/2026-12-12/breakwater/effects/test.mjs --write
```

Le [relevé Chromium](probe.json) donne la version du navigateur, les combattants, les cinq plans du décor et le SHA-256 du module. Pour chaque famille, il vérifie qu’un dessin reste identique pendant deux pas, que tous les dessins attendus sont distincts et visibles, que le mode réduit garde une seule image et que l’effet disparaît à l’échéance. Le contrôle compact simule une taille de fenêtre. Il ne mesure pas les performances sur un téléphone physique.
