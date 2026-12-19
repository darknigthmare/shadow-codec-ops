# Cinq poses de présentation retrouvées

Dans **Versus → Costumes**, choisir la variante **Original · … · Archives** du personnage. Ces poses fixes restent distinctes de la tenue **Original** sélectionnée par défaut. La tenue habituelle de chaque personnage conserve ses mouvements. Le GEKKO de base conserve ses deux vues articulées.

| Profil | Pose des archives | Premier dessin | Dimensions natives |
| --- | --- | --- | --- |
| Teliko Friedman | Camouflage désert | P50 | 561 × 1 519 |
| Snake AC!D | Ardoise et bandana bleu | P50 | 486 × 1 239 |
| Seth | Forme humaine MSF | P50 | 508 × 1 514 |
| Sunny MGS4 | Tablier | P49 | 266 × 936 |
| GEKKO MGS4 | Concept MGS4 | P49 | 887 × 1 236 |

Dans le [catalogue P52](https://github.com/darknigthmare/shadow-codec-ops/blob/c7e053d23055b65456700aba4abd68070d2c6077/docs/cqc-reprise/pass52/static-poses/catalogue/manifest.json), sept entrées d’origine utilisent une planche dessinée. XOF 1984 et Mosquito étaient déjà raccordés. Les cinq autres ont les mêmes rectangles, pivots et empreintes qu’en P50. Le jeu les distingue avec l’identifiant `official--original-archives` propre à chaque profil. Leur clé de suivi reste `original`. Ce sont des illustrations du projet CQC en attente de revue artistique.

## Vérification

Le fichier [sources.json](sources.json) renvoie aux planches P52 et aux dessins historiques. Le [rapport de vérification](portraits-proof.json) indique l’emplacement des cinq poses dans les deux PNG du jeu et leur empreinte RGBA. Pour contrôler la copie à résolution native et l’absence de doublons, lancer depuis la racine du dépôt avec Node.js, sharp, Playwright et Chromium.

```sh
D=docs/cqc-reprise/2026-12-13
export TMPDIR=/dev/shm
CQC_BLOB_CACHE="$(mktemp -d)" node "$D/wardrobe/pack.cjs" portraits
node "$D/wardrobe/catalogue.cjs" --portraits --verify
node "$D/portraits/check.mjs"
```

Le premier contrôle peut demander les objets manquants à Git. Le dernier lit le sélecteur de Versus dans Chromium et compare les empreintes des cinq dessins aux 2 107 entrées des lots antérieurs. Pour ces cinq profils, il vérifie aussi les 40 autres poses du sélecteur et les 19 pièces des deux vues du GEKKO. Il compare les pixels des 37 poses locales et des 19 pièces. Pour les trois tenues distantes de Snake et de Teliko, des dimensions différentes suffisent à exclure une copie pixel pour pixel. Le contrôle ne juge pas la ressemblance artistique.
