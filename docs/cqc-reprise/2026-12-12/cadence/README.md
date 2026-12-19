# VEILBREAK · Cadence

[Attitudes](selection/attitudes-1366.jpg) · [Duel de provocations](actors/taunts.jpg) · [Sauts et ruées](mobility/motion.webp) · [Annonces](cards/showcase.jpg) · [Finales](finale/cadence.webp) · [Lecteur hors ligne](cinema/README.md) · [Écoute](audio/cadence.mp3) · [Classeur](tracking/CQC-Veilbreak-cadence-20261212.xlsx)

## Prendre en main

- Dans **Équipe → Mouvements → Attitudes**, parcourir les trois dessins de la tenue avec les flèches. « Pas à pas » permet de s’arrêter sur un geste.
- Dans la [sélection](selection/README.md), choisir le titulaire et la réserve de chaque camp. La relève montre le départ et l’arrivée. Le changement de tenue présente la garde. « Confirmer » conserve le choix, Échap l’annule. Une réponse tardive du chargement ne peut plus rétablir un ancien costume.
- En combat, rester debout à l’arrêt et utiliser **T** pour J1, **9 du pavé numérique** pour J2, **Défi** sur écran tactile ou le bouton 8 de la manette standard. Les dix provocations durent de 47 à 65 temps à 60 Hz. Un déplacement, une garde, une attaque, un relais ou un impact les interrompent. Elles ne donnent aucun bonus. L’entraînement réserve ses commandes à l’enregistrement.
- Pendant la [neutralisation](finale/README.md), **P**, **Espace**, **Start** ou le bouton de pause suspendent la séquence. Échap permet de la passer. La pause garde l’image, même au-delà de l’ancien délai automatique de six secondes.

## À l’écran

Les dix agents de VEILBREAK disposent chacun de huit tenues. Vingt planches transparentes apportent **240 dessins** de provocation, victoire et défaite. Le [relevé de découpe](actors/atlas.json) enregistre pour chaque cellule les dimensions, le point d’appui et la planche d’origine. Les images sont natives à la résolution de la planche, sans agrandissement artificiel en UHD.

L’entrée se termine sur le point de départ du duel avant « Engagez ». À la fin de la manche, le vainqueur prend sa pose et l’adversaire retombe puis s’agenouille. Les 35 derniers temps du verdict décisif composent la sortie. Une égalité conserve les deux agents à l’écran, debout ou à terre selon leur état. Les positions dessinées n’altèrent ni les collisions ni le déplacement du décor. Les adversaires non jouables gardent leurs propres silhouettes et mécanismes.

Les [annonces](cards/README.md) et les [signaux sonores](audio/README.md) suivent ces transitions. Avec la réduction des mouvements, les poses, les libellés et les résultats restent lisibles. Dans les six longs [duels contre les géantes](arena/README.md), le premier appel sonore est passé avant l’activation du son dans le navigateur. Les deux entrées étaient visibles. Avec activation au départ, les six essais complémentaires ont joué leur première annonce. Les manettes sont simulées dans les contrôles automatisés.

Les 30 neutralisations proposent deux rendus selon le type d’adversaire. La trajectoire, les effets de matière et trois repères sonores animent les illustrations fixes. Les chorégraphies intégralement redessinées restent à produire. Les [sauts, réceptions et ruées](mobility/README.md) utilisent les dessins existants de marche, garde et préparation. Les dix demandes de dessins de saut restent ouvertes, tout comme les cycles de course et certains gestes offensifs. Le [suivi Excel](tracking/README.md) conserve les 98 feuilles antérieures et les 2 154 demandes historiques de costumes.

## Égalités et campagne

Dans VEILBREAK uniquement, une [manche nulle](draw/README.md) ne donne aucun point. À égalité sur la manche décisive, la rencontre se termine sur un nul. Dans les autres cas, deux égalités consécutives arrêtent le duel au score acquis. En campagne, le nul conserve la progression sans accorder de victoire.

La [matrice](qa/matrix.json) couvre 10 agents × 40 adversaires × 3 tirages, soit 1 200 combats et 2 847 manches. Aucun combat sans dégâts, aucune manche menée au terme du chronomètre. La [comparaison avec Riptide](qa/balance.json) isole le duel de Rookglass contre Cold Cutter, tirage 20261228. Les trois premières manches se reproduisent à l’identique. Le double K.-O. à 1–1 conclut maintenant le match. L’ancien moteur rejouait une quatrième manche. Les [40 rencontres de campagne](qa/bouts.json) détaillent séparément les résultats de Latch.

## Reproduire les vérifications

Depuis la racine du dépôt, avec Node, Chromium et Python équipé de NumPy, Pillow et SciPy, utiliser les commandes suivantes. Le contrôle des poses lit les pixels sans modifier les dessins. Le classeur et ses 200 médias sont réunis avec les liens relatifs de la feuille « Galerie Cadence ». La destination des archives doit être libre.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
D=docs/cqc-reprise/2026-12-12/cadence
python3 "$D/actors/measure.py"
python3 "$D/actors/gallery.py" /tmp/VEILBREAK-Attitudes.zip
node "$D/actors/gallery-test.mjs" /tmp/VEILBREAK-Attitudes.zip
python3 "$D/tracking/bundle.py" /tmp/VEILBREAK-Suivi-et-medias.zip
npm run cqc:originals:check
CQC_RECORD_MATRIX=1 node --test --test-name-pattern="sample every agent" scripts/test-cqc-veilbreak-bouts-20261212.mjs
```

Le [bilan des tests](qa/checks.json) distingue les contrôles du code et les essais sur la version compilée. Les 4 262 fichiers de la version précédente restent référencés. Les 20 planches et cinq modules portent le manifeste à 4 287 fichiers. Les 499 références externes demeurent inchangées. Dans cet espace de travail, la compilation Vite réutilise les fichiers publics statiques par liens physiques. Les empreintes de sortie sont vérifiées séparément.

Les essais de sélection au ralenti utilisent une horloge à 25 % pour examiner les transitions. Les essais tactiles et les captures des 40 rencontres autorisent un délai Playwright plus long quand plusieurs navigateurs partagent le processeur. Les durées en jeu et les critères de réussite restent les mêmes.

Pour les comparaisons au pixel près sur le banc des plaques et pour le duel tactile complet, Chromium a utilisé le rendu logiciel. Un essai avec accélération avait produit une image WebP différente au retour à la position de départ de STILT-04. Les tests de simulation, la comparaison stricte du dessin en rendu logiciel et les six duels d’arène ont réussi. L’ouverture directe des lecteurs par `file://` étant bloquée dans l’environnement de contrôle, le navigateur hors ligne a reçu les octets du HTML et du ZIP. Le lecteur de finales est autonome. Pour le salon, extraire le ZIP entier et ouvrir `index.html`.
