# Appuis des machines de Versus

Le contrôle Chromium porte sur sept apparences d’origine de P38, chacune dans les deux orientations de Versus. Il couvre le Mk. II, le Mk. III, le Gekko nain, Khamsin, le double tripode, sa variante en manteau et le Hammerhead. Les deux vues du Gekko nain utilisent sa seule planche d’origine.

| Mesure | Référence 7cb8debf | Après correction |
| --- | ---: | ---: |
| Raccords sans pixel commun sur les 704 vérifiés | 24 | 0 |
| Vues terrestres dont les appuis bougent à distance parcourue constante, sur 12 | 12 | 0 |
| Vues qui continuent de bouger avec la réduction explicite des mouvements, sur 14 | 14 | 0 |
| Écart entre les deux mains d’appui du Gekko nain au repos | 122 px | 0 px |
| Vues dont l’animation de repos varie entre deux instants, sur 14 | 14 | 14 |

## Défauts observés

- Khamsin perdait le contact de la cuisse avant avec la coque dans les huit poses de chaque orientation. Les 16 ruptures ont disparu après le recalage des deux chaînes de jambes autour des axes des planches fournies. Le pied arrière reste légèrement plus haut pour traduire la profondeur.
- À droite, le raccord vertical du double tripode quittait la sphère du bas dans les huit poses. Son extrémité a été replacée dans la sphère. Les deux variantes utilisent les mêmes règles de marche, avec une extrémité intégrée au bras d’appui pour la version en manteau.
- Le Gekko nain gardait une main en l’air. Une correction de l’angle de repos permet de poser ses deux mains et de conserver la mobilité de la troisième. Les attaches arrière des Mk. II et III restent engagées en flexion.
- Les déplacements de ces six machines terrestres proviennent de la distance parcourue dans le monde. Les pas de présentation disposent de leur propre levée sans déplacement horizontal. Le pont transmet la demande explicite de réduction des mouvements et les temps de présentation. Le Hammerhead conserve ses quatre phases visuelles par orientation en animation normale.

Les atlas, les contrats de costumes et les données de combat sont conservés. Les réglages suivent les dessins 2D disponibles. Les mesures ne certifient ni une géométrie 3D ni une reproduction exacte des animations d’origine.

## Reproduire le contrôle

Depuis la racine du dépôt, avec Chromium et Playwright configurés comme dans les tests de Versus, lancer les commandes suivantes.

```sh
TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/relief/machines.mjs --baseline
TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/relief/machines.mjs --details
TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/rituels/assemblages.mjs
```

L’option `--baseline` charge les trois scripts mécaniques de la révision Git locale `7cb8debff7ba0b1db0579f4241ca83f01f1b2cd3` dans la même page. Fournir le chemin d’un dossier existant dans `CQC_RELIEF_PHOTOS` permet de conserver deux captures par exécution. Cunningham sert de témoin sur la seconde planche et relève du contrôle des gestes.

Chaque pose est rendue par le jeu. Le test isole chaque pièce sur un canevas transparent en conservant la découpe et la transformation du moteur. Il cherche un recouvrement de pixels d’alpha au moins égal à 96 sur 255 pour les paires prévues. Les 88 paires sont contrôlées à huit instants de marche. Les écarts verticaux utilisent un cadre de 316 × 316 pixels. Les tailles de référence en match sont comparées séparément pour chaque paire de vues. Un décalage d’écran de 13 pixels à droite et 8 vers le haut doit se retrouver à l’identique sur chaque pièce. Le contrôle de mouvement réduit compare les transformations à deux instants. Le test des gestes vérifie aussi les pixels rendus et les tenues rétro.
