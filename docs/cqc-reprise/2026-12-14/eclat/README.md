# Éclat · Gray Fox et Raiden Rising Prototype

[Comparaison sur ordinateur](pause.jpg) · [Comparaison sur mobile](pause-mobile.jpg) · [Bilan interactif](Progression.html) · [Chiffres](progression.json) · [Classeur](../registre/CQC-Animations-20261214.xlsx)

![Coupe lourde des deux combattants dans leur tenue Bras de combat et Dité](duel.jpg)

## Voir les changements

Dans **Versus**, choisir Gray Fox et le prototype de Raiden avec deux des tenues ci-dessous. Mettre le duel en pause et ouvrir **Techniques → Comparer les rythmes**. Choisir la coupe lourde de Fox et la coupe verticale du prototype. À l’image 21, les deux gestes sont actifs. La piste permet de revenir au départ de chacun et d’examiner la reprise de la garde.

| Combattant | Apparences |
| --- | --- |
| Gray Fox | Bras de combat, Zombie, Dité, Furry, Ninja cramoisi, Metal Gear, Visière ouverte |
| Raiden Rising Prototype | Dité, Furry, Metal Gear, Smoking, Zombie |

Six nouveaux dessins par tenue servent à la frappe légère, à la frappe lourde, à la spéciale neutre, à la spéciale basse, au super et à la déviation. La frappe légère démarre en garde et se termine sur un pas. La lourde démarre en flexion et se termine en garde. Le geste actif reste visible pendant la durée fixée par la simulation. Une interruption l’annule.

Chaque tenue garde ses six dessins de base. Les quatre repos gauche spécifiques de Gray Fox restent en place. Les nouveaux gestes sont dessinés vers la droite puis réfléchis à gauche. Core conserve ses commandes et ses poses. La nouvelle séquence à trois temps concerne Versus.

## Mesure

| Indicateur | Flux · d68d9c11 | Éclat |
| --- | ---: | ---: |
| Dessins de combat hors repos sur ces douze tenues | 72 | 144 |
| Commandes avec trois dessins sur 120 | 60 | 84 |
| Durée cumulée des dix commandes par tenue, en images | 479 | 479 |
| Apparences avec gestes ou pièces mobiles sur 3 440 | 1 233 | 1 233 |
| Dessins recensés dans le jeu | 30 143 | 30 215 |

Les 72 nouveaux dessins enrichissent les tenues déjà comptées par [Flux](../flux/README.md). Pour suivre le gain de couverture depuis Onde, le bilan utilise la référence 5f578e69. L’onglet Éclat du classeur utilise d68d9c11 pour isoler les changements de poses.

Les douze planches transparentes de 1 536 × 1 024 pèsent ensemble 4 533 479 octets. L’écran des portraits charge les repos seuls. Le duel charge les dessins supplémentaires avec les gestes de base. Si les métadonnées d’une planche sont invalides ou associées à une autre version, les six dessins de base restent utilisables. Le contrôle de marge ignore les pixels dont l’opacité est inférieure à 64 sur 255. Un halo de la tenue Metal Gear de Gray Fox atteint le bord supérieur à 50 sur 255.

## Reproduire les contrôles

Depuis la racine du dépôt, avec Chromium et les dépendances des [contrôles communs](../controle-tenues/), lancer les vérifications successivement.

```sh
node --test scripts/test-cqc-eclat-20261215.mjs
cd docs/cqc-reprise/2026-12-14/eclat
node planches.mjs
node duels.mjs
node pause.mjs
node atelier.mjs /tmp/CQC-Eclat.html
node atelier-test.mjs /tmp/CQC-Eclat.html
```

Le contrôle des duels démarre douze parties, fournit à chaque combattant les ressources nécessaires, avance la simulation puis lit les rectangles effectivement peints sur le canevas. Il vérifie 144 commandes et 1 008 instants des deux côtés. Les contrôles de pause vérifient les sept séquences dans les deux orientations. L’atelier hors ligne couvre les 84 séquences et permet d’inspecter chaque phase.

## Galerie hors ligne

[Voir les six poses du Ninja cramoisi](galerie.jpg). La galerie réunit les 32 planches de Flux et d’Éclat, dont les 192 poses sont consultables sur fond clair ou sombre. Les flèches changent de planche. Sélectionner une pose pour la voir en détail. Le bouton « Enregistrer le PNG » récupère la feuille transparente d’origine.

Depuis le dossier de cette notice, choisir un dossier de sortie encore inexistant. Le script contrôle les empreintes des planches avant de les copier.

```sh
node galerie.mjs /tmp/CQC-Galerie
node galerie-test.mjs /tmp/CQC-Galerie/Galerie.html
```

Ouvrir ensuite le fichier généré `Galerie.html` en gardant son dossier `planches` à côté. Le navigateur de test charge les fichiers locaux en mode hors ligne. Les 32 planches sont vérifiées aux largeurs 320, 390, 768 et 1 280 pixels.
