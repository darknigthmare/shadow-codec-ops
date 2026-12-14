# Les poses de repos du vestiaire

[Classeur des apparences](../registre/CQC-Animations-20261214.xlsx) · [Contrôle des rendus](audit.json) · [Sprites des 26 assemblages](CQC-Poses-Machines-20261214.zip)

Dans le menu **Versus**, ouvrir le vestiaire de Paz de *Peace Walker* ou de Raiden VR. Choisir le filtre **Adaptations**, saisir le terme de recherche du tableau, puis **Équiper**. Le second joueur peut choisir une tenue différente de la même incarnation.

| Personnage | Recherche | PNG du jeu | Dimensions |
| --- | --- | --- | ---: |
| Paz | Nage Pacifique | [Date with Paz](../../../../public/cqc/assets/wardrobe-archive/nage-pacifique.png) | 1 024 × 1 536 |
| Paz | Pilote de ZEKE | [Pilote de ZEKE](../../../../public/cqc/assets/wardrobe-archive/pilote-zeke.png) | 1 024 × 1 536 |
| Raiden VR | X Raiden | [Évasion VR](../../../../public/cqc/assets/wardrobe-archive/x-raiden-vr.png) | 1 086 × 1 448 |

Chaque tenue a un seul dessin transparent utilisable en sélection et en combat. Le moteur le reflète pour la gauche, y compris les détails asymétriques et les inscriptions. Le bas de la silhouette et la médiane des pixels au niveau de la taille donnent les points d’appui. La hauteur affichée suit celle de l’incarnation. Aucun mouvement supplémentaire n’est attribué à ces trois poses.

## Créations et références

La combinaison sportive bleue, la tenue pressurisée ivoire et rouge et la tenue d’évasion à bande orange sont des adaptations couvertes. Leurs silhouettes prennent pour références les [dessins de Paz](../../../../public/cqc/assets/combat-sprites/archive__paz/a-right-v1.png) et [ceux de Raiden VR](../../../../public/cqc/assets/combat-sprites-pass18/archive__raiden_vr/right-v1.png) fournis avec la passe 38. Leurs empreintes et les trois créations OC de terrain déjà animées figurent dans [les références de terrain](../../2026-12-13/techniques/terrain.json).

Le registre conserve séparément les identifiants historiques P50 et ceux de ces adaptations. **Sauvetage en mer**, **Pilote d’essai** et **Évasion virtuelle** restent disponibles avec leurs six poses d’action. La [table de correspondances](../registre/README.md) comptabilise 2 986 demandes dans Versus et le corps standard R-00 dans Arsenal. Certaines demandes sont couvertes par une interprétation ou une tenue déjà présente. Ce décompte ne certifie pas la fidélité aux modèles d’origine.

## Compter les poses

Avec Parallaxe, le Versus propose 3 440 choix pour 382 profils. Les trois nouvelles poses sont distinctes. Les liens entre identités d’un même personnage et les variantes partageant une silhouette restent visibles dans la feuille **Réemplois**. Le contrôle a affiché les 6 880 vues attendues. En regroupant les deux sens d’une même tenue, il reste 3 419 rendus distincts pour 3 440 choix. Les 21 réemplois se répartissent en 20 groupes, dont les trois Box-Tank. Aucun de ces groupes ne répète la même image dans le vestiaire d’une seule incarnation.

Pour les 3 414 choix avec corps, le relevé des premiers cadres donne 3 392 paires de sources distinctes. Les smokings de Zadornov et de Gálvez utilisent le même premier cadre de chaque côté et produisent deux rendus distincts. La comparaison des fichiers et celle des pixels affichés sont donc présentées séparément.

| Support au repos | Choix | Avec gestes |
| --- | ---: | ---: |
| Corps dessiné, Cunningham inclus | 3 414 | 804 |
| Pièces seules | 26 | 26 |
| Ensemble | 3 440 | 830 |

L’archive des machines fournit une silhouette transparente par assemblage, à l’image initiale du jeu, orientée à droite. Elle regroupe 24 apparences d’origine et deux variantes rétro. Les WebP mesurent 768 × 768 et conservent au moins 24 pixels de marge. Le fichier `index.json` associe chaque export à son personnage, sa tenue, son cadre et aux empreintes des textures utilisées. Ces captures normalisent le cadrage pour examiner chaque silhouette. Le combat garde ses échelles, ses animations et ses assemblages d’origine.

## Reproduire les vérifications

Depuis la racine du dépôt, utiliser Node.js, Python 3, Chromium et les dépendances du projet. Le contrôle intégral peut télécharger les sources du vestiaire chargé à la demande. Exécuter les contrôles lourds successivement pour limiter la consommation de mémoire.

```sh
D=docs/cqc-reprise/2026-12-14/poses
node "$D/catalogue.cjs"
node --test scripts/test-cqc-terrain-actions-20261214.mjs
node "$D/versus.mjs"
node "$D/planche.mjs" /tmp/tenues.jpg
node "$D/audit.mjs"
node "$D/machines.mjs" /tmp/poses.zip /tmp/poses.jpg 768 webp
```

Le contrôle interactif exerce trois duels sur 1 280 × 820, 390 × 844 et 1 440 × 900. Chaque tenue passe par les deux emplacements. Sur la planche réalisée à 3,8 fois la taille de combat, les six vues des trois sprites ont leur dernier pixel d’appui à la même hauteur. Les deux tenues de Paz occupent chacune 779 pixels de haut et Raiden VR en occupe 775. Le contrôle des premiers rendus vérifie les sources du dessin, les limites des cadres, l’opacité et les images partagées. L’export des machines accepte aussi le format PNG et un côté de 128 à 4 096 pixels.
