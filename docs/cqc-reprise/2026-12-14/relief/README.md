# CQC • S’entraîner et suivre les progrès

[Registre Excel](../registre/CQC-Animations-20261214.xlsx) · [IA des duels](ia.md) · [Appuis des machines](machines.md) · [Reprise des chroniques](chroniques.md) · [Le premier véhicule](vehicule.md)

## Dans le dojo

Dans Versus, choisissez le combattant de J1. Ouvrez **Techniques** avec **F1**, choisissez un enchaînement puis activez **Travailler**. J1 et son partenaire apparaissent dans l’arène. Le guide affiche vos raccourcis. Touchez une première fois puis jouez la seconde commande pendant que la barre se vide. La durée disponible varie de 13 à 19 images de simulation selon l’ouverture.

**× 1** bascule à demi-vitesse et **Répéter** replace les deux combattants. Le compteur conserve les réussites du même exercice. La pause arrête le décompte. Pour quitter au clavier, utilisez **Échap**, puis **Tab** pour atteindre le retour à la sélection et **Entrée**. Le Versus suivant retrouve sa vitesse normale. Les techniques peuvent commencer sans toucher. Le jeu attend la validation du combat pour accorder la réussite.

Les [essais de combat](../../2026-12-13/techniques/duels.mjs) couvrent 3 820 commandes, 795 enchaînements et 382 signatures. Le [contrôle du guide](guide.mjs) lance chaque ouverture et teste le dernier instant admissible. Le [parcours sur six formats](guide-mobile.mjs) couvre les boutons, le focus clavier et le retour en Versus. Les chiffres dans l’arène restent petits en mode portrait.

## Bilan depuis 7cb8debf

Les lignes mesurent des périmètres différents. Le total du vestiaire inclut les trois lignes qui le suivent. L’option Parallaxe est incluse. Un geste est compté dès qu’une séquence du corps ou des commandes de pièces sont raccordées aux dix moments du match.

| Périmètre | Avant | Gain | Actuel | Cible | Taux | Reste |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Apparences animées | 738 | 9 | 747 | 3 437 | 21,73 % | 2 690 |
| Origine | 378 | 0 | 378 | 382 | 98,95 % | 4 |
| Créations du projet | 291 | 9 | 300 | 2 643 | 11,35 % | 2 343 |
| Officielles ou adaptées | 69 | 0 | 69 | 412 | 16,75 % | 343 |
| Profils IA de duel dédiés | 24 | 61 | 85 | 382 | 22,25 % | 297 |
| Chroniques avec six tableaux dédiés | 95 | 1 | 96 | 354 | 27,12 % | 258 |
| Tableaux de récit dédiés | 570 | 6 | 576 | 2 124 | 27,12 % | 1 548 |

Sur les 747 apparences animées, 722 ont des gestes du corps et 25 pilotent uniquement des pièces. Parmi les 2 690 restantes, 2 687 montrent seulement le repos. Le Raptor, Fenrir et Raiden R-00 ont encore des éléments à raccorder. Les données de commandes et de rituels des 322 variantes à la demande proviennent du relevé précédent après une interruption mémoire. Les empreintes et cellules ont été revérifiées. Le [registre](../registre/README.md) distingue les choix du jeu des demandes historiques P50.

Les 61 nouveaux profils IA incluent 60 des 381 combattants du jeu standard et Parallaxe. Les autres conservent les décisions communes. Les 354 récits écrits et les 27 simulations ont des parcours distincts. Les 258 récits restants se jouent avec des scènes composées à partir de décors et de sprites. Les constats chiffrés sur les articulations portent sur sept apparences et quatorze vues.

## Neuf tenues en mouvement

| Planche | Incarnation | Tenue |
| --- | --- | --- |
| [010](../../../../public/cqc/assets/wardrobe-archive/releve-actions-010.png) | Big Boss, Peace Walker | Tenue de soirée · Gala |
| [011](../../../../public/cqc/assets/wardrobe-archive/releve-actions-011.png) | Kaz | Soutien cybernétique MSF |
| [012](../../../../public/cqc/assets/wardrobe-archive/releve-actions-012.png) | Jetstream Sam | Soirée sans armure |
| [013](../../../../public/cqc/assets/wardrobe-archive/releve-actions-013.png) | Armstrong | Expédition Dité |
| [014](../../../../public/cqc/assets/wardrobe-archive/releve-actions-014.png) | Mistral | Tenue de soirée |
| [015](../../../../public/cqc/assets/wardrobe-archive/releve-actions-015.png) | Monsoon | Expédition Dité |
| [016](../../../../public/cqc/assets/wardrobe-archive/releve-actions-016.png) | Raiden, MGS2 | Expédition Dité |
| [017](../../../../public/cqc/assets/wardrobe-archive/releve-actions-017.png) | Solidus | Châssis cybernétique |
| [018](../../../../public/cqc/assets/wardrobe-archive/releve-actions-018.png) | Sniper Wolf | Veille arctique |

Les neuf tenues existaient déjà au vestiaire. Chacune garde son repos et reçoit six poses transparentes sur une planche de 1 536 × 1 024 pixels. Le côté opposé est réfléchi. Le jeu réutilise les dessins pour plusieurs commandes. Les contrôles couvrent 212 rendus de commandes dans Core et 180 dans Versus. Le registre détaille les 90 gestes du lot.

Les poses sont des interprétations originales des illustrations du projet. Big Boss agit les mains libres, le motif de l’avant-bras d’Armstrong varie à la chute et la répartition des bras de Mistral change selon le geste. Monsoon prend appui sur ses accessoires en position basse. Les nouveaux dessins ne constituent pas des animations image par image pour chaque technique.

## Refaire le suivi

Depuis la racine du dépôt, utiliser Node, Chromium, Playwright et Python avec openpyxl. Le tableau hors ligne contient les bilans, les profils et les tenues à animer. Le classeur est sa source pour le vestiaire. Le programme lit aussi les identifiants de l’IA et contrôle les scènes jouables. Les compteurs du bilan JSON servent de référence pour la prochaine passe.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
export CHROMIUM_PATH="$CQC_BROWSER_PATH"
D=docs/cqc-reprise/2026-12-14/relief
python "$D/progression.py" /tmp/avancement.html
node "$D/progression.mjs" /tmp/avancement.html
node "$D/guide.mjs"
node "$D/guide-mobile.mjs"
node "$D/ia.mjs"
node "$D/machines.mjs" --details
node "$D/chroniques.mjs"
CQC_RELIEF_SHEET=/tmp/tenues.jpg node "$D/planches.mjs"
node docs/cqc-reprise/2026-12-13/story/audit.mjs
node docs/cqc-reprise/2026-12-13/story/browser.mjs
```
