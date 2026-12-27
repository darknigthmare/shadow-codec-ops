# Les trois temps d’une commande

[Registre des animations](../registre/CQC-Animations-20261214.xlsx) · [Mesures dans le jeu](duels.mjs) · [Détail des 504 tenues](attendus.json)

Dans la sélection, le bas du nouveau costume apparaît pendant que l’ancien disparaît. Les deux parties utilisent la même horloge et se rejoignent sur une seule ligne de pixels. Les changements rapides et la réduction des animations conservent leur traitement distinct.

En combat, Parallaxe en tenue Nouvelle génération tenait la pose de frappe pendant les 22 images de son coup léger. Il s’accroupit désormais pendant 6 images, frappe pendant les 3 images actives et revient en garde pendant les 13 dernières. Les entrées, les dégâts et les durées sont inchangés.

| Tenues | Commandes à trois poses avant | Après | Commandes améliorées |
| --- | ---: | ---: | ---: |
| 150 premières planches | 0 / 1 500 | 1 500 / 1 500 | 1 500 |
| 342 planches avec les cinq spéciales | 1 710 / 3 420 | 3 420 / 3 420 | 1 710 |
| 12 tenues Éclat | 84 / 120 | 120 / 120 | 36 |
| 2 207 planches suivantes | 22 070 / 22 070 | 22 070 / 22 070 | 0 |
| **2 711 tenues de la série** | **23 864 / 27 110** | **27 110 / 27 110** | **3 246** |

Les 95 incarnations de ce lot utilisent 103 enchaînements de dix commandes. Huit incarnations ont des poses actives différentes selon la tenue. Les 72 dessins spéciaux d’Éclat restent réservés au contact. La préparation et la reprise utilisent les dessins déjà disponibles. Plusieurs commandes peuvent partager les mêmes trois dessins dans des ordres et à des vitesses différents.

## Lecture du registre au moment du lot Rythmes

Les 678 tenues alors recensées dans **À enrichir** figurent désormais dans **Enchaînements**. [Voir les résultats du lot suivant](../impulsion/README.md).

**Rythmes** ouvre le relevé des deux sens pour chaque tenue modifiée. La colonne « Jeux de poses » regroupe les mêmes dessins quel que soit leur ordre. Ainsi, sur les douze tenues Éclat, les dix commandes passent de sept à dix séquences à trois poses, réparties en huit ensembles de dessins. Le décompte de trois poses ne mesure ni la fluidité entre les poses, ni la présence d’une animation dessinée spécialement pour chaque technique.

**À enrichir** couvre aussi les 703 autres apparences dessinées, dont les planches natives à plusieurs images. Sur ces planches, 2 967 commandes disposent d’au moins trois dessins différents du repos dans chaque sens. Les 4 063 autres se répartissent entre 1 669 commandes à un dessin et 2 394 à deux dessins quand on retient le côté le moins fourni. La feuille donne la priorité aux huit tenues auxquelles il reste une seule commande sous ce seuil.

## Résultats du 27 décembre 2026

Les deux séries de Chromium 156.0.8078.79 ont couvert les 504 tenues en J1 et en J2, soit 504 duels. Les 10 080 commandes ont passé les 40 320 contrôles, dont les 144 contacts dédiés d’Éclat. Les 333 premières images de combat du vestiaire Zombie ont également été vérifiées. La sélection a été testée avec des changements rapprochés, une tenue officielle, les deux côtés et la réduction des animations.

## Reproduire les contrôles

Depuis la racine du dépôt avec les ressources locales, Chromium et Playwright disponibles.

```sh
node --test scripts/test-cqc-cimes-20261214.mjs scripts/test-cqc-eclat-20261215.mjs scripts/test-cqc-relais-tenues-20261227.mjs
cd docs/cqc-reprise/2026-12-14
node rythmes/duels.mjs
python3 -B rythmes/apercu.py /tmp/Parallaxe.html
cd registre
bash reproduire.sh --check
python3 -B comparaison.py --rythmes
```

Le contrôle mobile utilise des pages de 390 × 844 pixels, par groupes de 21 duels. Pour le partager en deux, lancer `node rythmes/duels.mjs 0 252` et `node rythmes/duels.mjs 252 504` depuis ce même dossier. Le deuxième joueur est décalé de 252 entrées. Chaque tenue passe donc une fois de chaque côté. Le contrôle observe la planche, le rectangle et le sens du dessin à la fin de la préparation, au contact et à la reprise. Le quatrième contrôle porte sur la fin de la commande et la disparition de son dessin d’action. Zandatsu passe d’abord par une frappe légère confirmée.

Le registre compare les poses et les durées des 27 110 commandes avec [7bf6c0a1](https://github.com/darknigthmare/shadow-codec-ops/commit/7bf6c0a171a8451511f4a3ef23c01e1936b789b8). Pour les commandes auparavant fixes, le contrôle remplace temporairement les deux poses extérieures par le contact actuel avant de comparer l’empreinte au relevé initial. Toute modification d’une durée, d’un contact ou d’un enchaînement préexistant fait échouer la comparaison.

L’aperçu HTML autonome utilise la planche 027 et ses pivots. Le curseur parcourt une commande à 60 images par seconde, avec un ralenti réglable. Les positions dans l’arène sont neutralisées pour comparer les poses.
