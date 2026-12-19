# VEILBREAK · Séquences de victoire

Les 30 illustrations d'origine restent fixes. Une trajectoire propre à chaque technique rejoint le point de contact de l'illustration. Le canevas dessine le trait d'approche, les matières en mouvement et les éclats supplémentaires des machines. Les trois temps de lecture restent à 0, 960 et 2 150 ms. La coupe de sortie précède la fin de lecture à 3 200 ms.

**Commandes** — P, Espace, Start ou le bouton de pause suspendent et reprennent la séquence. Échap, la validation de la manette et le bouton de sortie la terminent. Entrée active la commande qui a le focus. Une confirmation maintenue à la victoire doit être relâchée avant de pouvoir passer la scène. La mise en arrière-plan conserve une pause manuelle. En mouvement réduit, le titre et le verdict sont disponibles dès le début, sans effet animé.

## Reproduire les contrôles

Depuis la racine du dépôt, lancer `node docs/cqc-reprise/2026-12-12/cadence/finale/test.mjs` avec Chromium. `CQC_BROWSER_PATH` permet de choisir le binaire et `--write` renouvelle les preuves. La sonde charge les images locales et commande les horodatages du rendu. Le son est remplacé par un relevé des événements. Le clavier et les pressions tactiles passent par Playwright, la manette et les changements de visibilité sont simulés.

Le fichier `probe.json` regroupe 60 lectures, une pour chaque technique contre un agent et une contre une machine. Les cinq mesures de chaque lecture donnent l'empreinte d'un pixel sur trois du canevas et le nombre de pixels échantillonnés dont l'alpha dépasse 64. Ces mesures identifient les dessins à l'instant observé. Elles ne constituent pas une mesure de fluidité.

La planche `cadence.webp` montre les trois temps de Latch puis les impacts de Pale Current, Rookglass et Morrow-6. Le fichier `portrait.jpg` montre la présentation fixe sur un écran vertical. Onze formats sont testés avec le même verdict de Breakwater. Les 60 lectures sont contrôlées dans le format paysage de référence.

Le parcours d'intégration historique `CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/encore/finale/browser.mjs` vérifie séparément les dossiers du jeu et la fin d'un duel local jusqu'au rapport et à la relecture.
