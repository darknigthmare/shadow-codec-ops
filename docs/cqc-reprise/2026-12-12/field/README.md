# VEILBREAK · Les tenues de terrain

[Effectif](menu/effectif-1366.jpg) · [Terrain](menu/terrains-1366.jpg) · [Guide de combat](guide/guide-1366.jpg) · [Classeur de suivi](tracking/CQC-Veilbreak-terrain-20261212.xlsx)

Depuis le portail CQC, ouvrir **VEILBREAK** à l’adresse `/cqc/?module=veilbreak`. Choisir un agent puis une vignette de tenue. Le sélecteur reste accessible au clavier. En 2v2, le bouton de réserve permet de changer de tenue pour le second agent. En combat libre, les deux adversaires peuvent porter des tenues différentes du même agent.

## Les cinq nouvelles collections

| Planche | Parti pris |
| --- | --- |
| [Gala de Nacre](gala/contact.jpg) | Tenue de soirée adaptée à la carrure et à l’équipement personnel |
| [Châssis de rupture](chassis/contact-sheet.jpg) | Articulations, plaques et silhouette propres à chaque agent |
| [Rétro](retro/contact.jpg) | Dix dessins dans le style des jeux d’arcade |
| [Brèche saline](derive/contact-sheet.jpg) | Vêtements réparés, protection et matériel de survie |
| [Revenant de Nacre](revenant/contact.jpg) | Décomposition, dépôts salins et tissus déchirés |

Les 50 poses originales s’ajoutent aux 30 précédentes. Chaque agent garde sa taille, ses appuis et les propriétés de ses techniques. Les contrôles portent sur les pixels visibles et les deux pieds. [Les 25 combats du dojo](dojo/wardrobe.json) incluent des duels miroir. Les tests observent les images effectivement dessinées et vérifient le retour au menu.

La grille de sélection demande une seule planche par agent. Les dix planches pèsent ensemble 1 115 020 octets. Les 80 sprites de combat pèsent 97 418 707 octets. Ces chiffres comparent uniquement les fichiers du vestiaire. Le grand aperçu et le moteur de combat continuent à lire les fichiers natifs. Le générateur [build-veilbreak-look-sheets.mjs](../../../../scripts/build-veilbreak-look-sheets.mjs) associe chaque case à son identifiant de tenue.

## Les visages et les décors

[Boss 01 à 10](portraits/portraits0.jpg) · [Boss 11 à 20](portraits/portraits1.jpg) · [Adversaires 01 à 10](portraits/portraits2.jpg) · [Adversaires 11 à 20](portraits/portraits3.jpg)

Les 40 portraits complètent ceux des dix agents. Ils apparaissent dans le choix de l’adversaire, en combat et en pause. Le [registre des portraits](portraits/admission.json) relie chaque référence à son PNG d’origine et au WebP du jeu à la même définition.

Les [20 secteurs](scenery/README.md) gardent leurs cinq plans et leur sol. Chaque décor reçoit ses propres mouvements, du banc de poissons derrière les hublots jusqu’au remorqueur de la barge. Le réglage de mouvement réduit et la pause arrêtent ces animations. Le sélecteur regroupe les lieux par acte et permet d’annuler le changement.

## S’entraîner

- En pause, ouvrir **Techniques** et déplier une ligne pour voir les temps, les ressources et les suites possibles. Les indications de direction tiennent compte du côté de l’adversaire. Sur téléphone en portrait, les fiches se placent l’une sous l’autre.
- Dans le dojo, choisir **Suivre au dojo** pour compter les exécutions du geste. L’enregistreur du mannequin garde jusqu’à dix secondes de commandes. **M** ouvre la séquence, **R** enregistre et **P** lance ou arrête la lecture. [Utiliser la boucle et la riposte](dojo/README.md).
- Depuis la pause, **Retour à la sélection** rend la main sur le portrait actif. Le retour ne valide aucune victoire.
- Dans CQC Core et Versus, la [reprise du vestiaire](archive/README.md) vérifie séparément les préférences de J1 et J2 après rechargement.

## Périmètre et vérification

Ces créations prolongent les références originales de VEILBREAK. Les poses sont fixes, à leur définition native. Les trente neutralisations sont consultables sous forme de fiches. Les cycles d’animation, les séquences de fin de combat, les articulations complètes de 16 machines et les autres travaux ouverts figurent dans le [suivi cumulatif](tracking/README.md). Les 1 200 simulations remontent à la révision 750e310. Les 2 154 demandes historiques CQC restent ouvertes.

[Contrôles de livraison](qa/checks.json) · [40 adversaires en combat](qa/frames.json) · [Grille et terrain](menu/menu-report.json) · [Guide et pause](guide/probe.json)

Les contrôles mobiles utilisent les formats et entrées tactiles émulés de Chromium. Pour économiser l’espace disque lors de la compilation locale, les ressources immuables de CQC sont liées dans la sortie par des liens physiques. Les programmes sont copiés séparément. Le contrôle final compare le manifeste et les fichiers après compilation.

Reproduire les tests depuis la racine avec les dépendances du projet et Chromium installé.

```sh
npm run qa
CQC_TEST_DIST=1 npm run cqc:originals:browser
CQC_TEST_DIST=1 npm run cqc:frames:browser
CQC_TEST_DIST=1 npm run cqc:versus:browser
node docs/cqc-reprise/2026-12-12/field/dojo/wardrobe.mjs
```
