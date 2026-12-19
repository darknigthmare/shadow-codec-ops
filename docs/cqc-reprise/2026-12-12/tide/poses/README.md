# VEILBREAK · Geste léger des tenues alternatives

Les dix agents disposent chacun de sept séquences supplémentaires. Chaque PNG natif de 1 942 × 809 px contient trois dessins sur fond transparent, créés avec ImageGen à partir du sprite original de la tenue. Les 70 PNG représentent 104 035 692 octets. Les dix séquences de service sont documentées dans [le lot précédent](../../encore/poses/).

Le geste est un signal à main ouverte. Les accessoires tenus au repos peuvent donc disparaître pendant le mouvement. Les sept planches de comparaison montrent la posture de départ et les trois images réellement découpées par le moteur.

[Extraction](poses-extraction.jpg) · [Après le contrat](poses-after_contract.jpg) · [Gala](poses-gala.jpg) · [Châssis](poses-chassis.jpg) · [Rétro](poses-retro.jpg) · [Brèche saline](poses-derive.jpg) · [Revenant](poses-revenant.jpg)

## Contrôles

Le [rapport](report.json) consigne les empreintes SHA-256 des références et des feuilles admises. Le découpage suit les trois silhouettes connexes dont l’alpha dépasse 24. Le centre des appuis est mesuré sur les deux groupes de pixels des semelles. Le dessin reste à l’échelle uniforme et suit la direction du personnage. Le moteur conserve ses collisions et ses durées.

Les valeurs `spans` et `reach` du tableau `checks` sont exprimées en pixels pour une hauteur de référence de 230 px. L’écartement mesuré des semelles varie de 0,1 px au plus entre les trois dessins d’une même séquence. La posture d’attente peut avoir un écartement légèrement différent. Le contour du haut du corps avance d’au moins 34,3 px pendant la pose active par rapport aux poses adjacentes.

Les scénarios de simulation couvrent 1 687 images. Chromium vérifie la tenue réellement dessinée en arène, les trois découpes et la symétrie du second camp. Une réponse PNG illisible simulée sur Latch en tenue d’extraction permet aussi de vérifier que le jeu conserve le bon sprite.

## Reproduire les vérifications

Depuis la racine du dépôt, ces commandes relisent les PNG installés et exécutent les vérifications sans remplacer les fichiers.

```sh
node docs/cqc-reprise/2026-12-12/tide/poses/admit.mjs
node docs/cqc-reprise/2026-12-12/tide/poses/test.mjs
```

Le script `admit.mjs` propose également une admission incrémentale. Avec `--scan` suivi du dossier des reçus, il mesure les nouvelles feuilles et enregistre ses résultats dans `measures.json`, à côté du dossier. Chaque reçu porte l’identifiant d’une tenue et contient `id`, `source`, `sprite` et `prompt`. Le champ `source` désigne le PNG natif dans `/workspace/generated_images`. Après contrôle visuel, `--install` suivi du même dossier et des identifiants sélectionnés crée des liens physiques, reconstruit les coordonnées et met à jour le rapport. La commande `test.mjs --write --pending` complète les essais en arène et actualise les planches.
