# VEILBREAK · Les nuits de Nacre

[Classeur de suivi](tracking/CQC-Veilbreak-victoires-20261212.xlsx) · [Contrôles du lot](qa/checks.json) · [Lot précédent](../field/README.md)

![Galerie des séquences de victoire](qa/gallery1366.jpg)

## Après le dernier round

Les dix agents de Nacre ont chacun trois tableaux de victoire. Ouvrir le dossier d’un agent pour choisir la séquence, la laisser tourner ou couper la présentation. Le même réglage est accessible en pause dans les neutralisations. Chaque joueur conserve son propre choix pour chaque agent.

Le jeu enregistre le résultat avant d’ouvrir l’illustration. Échap, le bouton **Passer** et la manette permettent de rejoindre le bilan. Une relecture ne change ni la progression, ni le choix de la prochaine victoire. Une égalité, un entraînement ou la victoire d’un adversaire sans fiche jouable ne déclenchent aucune séquence.

- [30 illustrations](finale/admission.json) issues des sprites originaux de VEILBREAK. Les WebP gardent les 1 672 × 941 pixels des dessins générés. Les effets de pluie et de contact sont calculés dans le jeu. Les illustrations montrent la tenue de service.
- [60 variantes sonores](audio/audit.json), avec pour chacune trois ponctuations. Le texte du bilan et le son changent selon que le dernier adversaire est un agent ou une machine. [Écouter un extrait par agent](audio/signatures.mp3).
- [Relecture en combat et dans les dossiers](finale/browser.json) sur écran large, téléphone en paysage et [portrait](finale/portrait.jpg). Le mode de mouvement réduit garde l’image et le bilan fixes.

Planches de contrôle [01–09](finale/grid0.jpg), [10–18](finale/grid9.jpg), [19–27](finale/grid18.jpg) et [28–30](finale/grid27.jpg). L’index imprimé sur chaque planche commence à zéro.

## Mouvement et entraînement

[Les dix planches de mouvement](poses/poses.jpg) fournissent les trois phases du geste léger en tenue de service. Les 70 autres tenues conservent leur rendu. Les accessoires portés au repos par certains agents disparaissent pendant le geste à mains nues. Les poses sont alignées au sol et ne modifient pas les paramètres du combat.

**H** ouvre [l’historique du dojo](dojo/historique.jpg). Sur écran tactile, passer par **Séquence** puis **Historique**. Le journal garde les 32 dernières commandes et les huit derniers gestes par combattant. L’ouverture suspend la simulation et l’enregistrement du mannequin. [Contrôle des 80 tenues et de 1 300 images en équipe](dojo/report.json).

Les [huit petites machines](small/README.md), [quatre machines industrielles](industrial/README.md) et [quatre machines de transit](transit/README.md) utilisent des découpes au rendu de leurs sprites d’origine. Des raccords dessinent les zones masquées par les articulations. Les tests portent sur des poses échantillonnées. Les dégâts localisés et le détachement des pièces restent à construire.

## Vestiaire CQC et archives

Core et Versus rouvrent le [vestiaire](archive/README.md) sur la tenue équipée. Au clavier ou après une rotation, les deux actions restent accessibles aux six tailles essayées dans chaque client.

Les 166 fichiers de métadonnées historiques ont passé le contrôle d’intégrité. Sur les 554 PNG distincts du relevé initial, 280 ont une copie vérifiée dans les objets Git et [274 ont été lus et décodés sur GitHub](archive/png/README.md). La disponibilité d’une copie dans Git ne modifie pas l’adresse demandée par le jeu. Le chargement distant reste tributaire du réseau.

Les 56 cas d’aperçu à sources locales complètes ont été contrôlés dans les deux sens. Un duel utilisant deux tenues à ressources distantes a ensuite démarré dans les deux clients. Ces vérifications portent sur des tenues existantes. Les 2 154 demandes historiques de création restent ouvertes. Les [64 feuilles](tracking/readback.json) du suivi conservent les 55 feuilles précédentes.

## Vérification et export

Depuis la racine du dépôt, avec Node 24, les dépendances du projet et Chromium installé pour Playwright, les commandes suivantes contrôlent le contenu et produisent la galerie autonome. La galerie rassemble les images WebP du jeu avec son code de rendu et son moteur sonore. Elle peut être consultée sans serveur.

```sh
npm run cqc:check
npm run cqc:archives:check
npm run cqc:originals:check
npm run cqc:originals:browser
npm run cqc:frames:browser
npm run cqc:versus:browser
node docs/cqc-reprise/2026-12-12/encore/finale/gallery.mjs /tmp/VEILBREAK.html
python3 docs/cqc-reprise/2026-12-12/encore/tracking/build.py
```

[Contrôle de la galerie autonome](qa/gallery.json) dans Chromium hors ligne, avec une réponse locale en mémoire et cinq tailles d’écran. [Combat compilé](qa/frames.json) sur les vingt terrains, puis [Versus en simple et en équipe](qa/versus-touch.json). Les formats tactiles sont émulés. Les tests ne mesurent pas la fluidité sur téléphone physique.

Pour cette compilation, les médias statiques du dossier public ont été liés physiquement dans dist et les autres fichiers publics copiés avant Vite. La copie automatique et la purge initiale de Vite ont été désactivées pour cette exécution afin de tenir dans l’espace disponible. Le manifeste publié et celui du dossier compilé sont identiques. La configuration du dépôt reste inchangée.
