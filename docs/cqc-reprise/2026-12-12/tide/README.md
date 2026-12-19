# VEILBREAK · Gestes et carénages

Dans Versus, choisis une tenue, puis exécute un geste léger. La préparation, l’extension et la reprise suivent le rythme de chaque agent. Face à STILT-04, Drydock Goliath ou Custodian K8, varie la hauteur des touches et recule après la chute d’un panneau. Les pièces détachées restent à leur point de chute même si le joueur change de côté.

[Classeur de suivi](tracking/CQC-Veilbreak-mouvements-20261212.xlsx) · [Contrôles du classeur](tracking/readback.json) · [Précédent lot](../encore/README.md)

![STILT-04 dans l’atelier de Nacre](atelier/machine.jpg)

## Les dix agents

Les sept tenues alternatives de chacun des dix agents ont reçu leur propre planche transparente de 1 942 × 809 px. Les 70 nouvelles planches comptent 210 poses. Avec les dix tenues de service du lot précédent, le geste léger dispose de trois poses pour les 80 tenues. Le moteur vérifie l’état du combattant avant de jouer la séquence. En cas d’image indisponible, il conserve la silhouette de la tenue choisie.

[Les sept collections et leurs mesures](poses/README.md) couvrent les deux orientations, l’appui des pieds et le passage d’une pose à la suivante. Les gestes se font à main ouverte. Certains accessoires visibles au repos disparaissent encore pendant le mouvement.

## Les dix-neuf machines

| Machines | Pièces mobiles | Observation |
| --- | ---: | --- |
| [Huit petites machines](small/README.md) | 8 | Une protection individuelle se détache au K.O. [Comparer les appuis](small/movement.jpg) |
| [Huit machines industrielles et de transport](works/README.md) | 16 | Deux panneaux prennent du jeu puis tombent au K.O. |
| [Trois géantes](arena/README.md) | 6 | Deux panneaux s’usent séparément selon les touches et peuvent tomber en cours de manche. [Voir la séquence](giants/sequence.jpg) |

Les [douze bruitages](audio/README.md) distinguent le décrochage et l’arrivée au sol des six panneaux des géantes. Les trois duels avec un deuxième joueur immobile ont couvert six manches. Les douze chutes ont abouti à deux points d’appui sans dérive mesurée après stabilisation. Le contrôle complémentaire des articulations porte sur [2 436 états](giants/report.json).

Les dégâts des carénages sont visuels. Les pièces n’ont pas de collision propre et ne modifient ni les dégâts ni la vitesse des adversaires. Les autres gestes, les cycles complets de déplacement et le maintien des accessoires restent à dessiner. Le suivi conserve les 2 154 demandes historiques de CQC ouvertes.

## Atelier hors ligne

Extraire l’archive complète puis ouvrir `index.html` dans un navigateur récent. Garder le dossier `originals` à côté du fichier. Les onglets **Agents** et **Machines** permettent de choisir la tenue ou la séquence de chocs, le décor, le sens et la vitesse. Utiliser le curseur pour revenir au moment précis du décrochage. Les machines sont cadrées individuellement pour voir les détails. Leur taille relative en combat se vérifie dans Versus.

[Vue ordinateur](atelier/agents.jpg) · [Vue mobile](atelier/mobile.jpg) · [Résultats de l’atelier](atelier/offline.json)

Depuis la racine du dépôt, ces commandes reconstruisent le ZIP et en testent les entrées avec Python 3, unzip, Playwright et Chromium.

```sh
atelier=docs/cqc-reprise/2026-12-12/tide/atelier
python3 "$atelier/export.py" /tmp/VEILBREAK-Atelier.zip
CQC_BROWSER_PATH=/usr/bin/chromium node "$atelier/test.mjs" /tmp/VEILBREAK-Atelier.zip
```

Le navigateur de test interdit l’ouverture directe en `file:`. Playwright a donc servi uniquement les octets du ZIP par interception locale, réseau coupé. Les 127 images ont été lues, dont les trois décors. Sur les quatre largeurs testées, les boutons et les noms restent dans le cadre. Le test ne mesure pas les performances sur un téléphone physique.

## Contrôles de livraison

- [Bilan compilé](qa/checks.json) avec 725 tests Vitest et 393 tests des sept suites CQC. TypeScript, Vite et PWA ont été vérifiés.
- [Quarante rencontres](qa/frames.json) sur les vingt décors, les vingt boss et les vingt adversaires, avec simulation tactile. Vérification du portail, des menus, de 60 scènes narratives et des 30 illustrations de victoire.
- [Versus CQC](qa/versus-touch.json) avec deux rencontres et huit configurations d’écran.
- Le manifeste conserve les 3 926 anciens chemins et en ajoute 72. Les 3 998 fichiers sont vérifiés dans la sortie compilée. Les 499 références externes restent inchangées.

Pour tenir sur le disque de travail, la compilation locale a préparé 4 689 médias statiques par liens physiques et copié les 527 autres fichiers avant de lancer Vite. La configuration du dépôt reste inchangée. Le manifeste compilé est identique à celui de `public/cqc`. Les PNG natifs identiques du dossier de génération et du dépôt partagent aussi leur stockage dans cet espace de travail. Remplacer un fichier par renommage pour modifier une seule copie locale. Les contenus versionnés sont indépendants à la récupération depuis Git.
