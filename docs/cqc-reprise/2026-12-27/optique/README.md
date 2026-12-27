# CQC Versus et Veilbreak · Réglages de l’image

La roue du match propose les onglets **Duel** et **Image**. On retrouve les réglages d’image dans les options de CQC et en pause. Le Versus autonome et celui lancé depuis Shadow Ops chargent le même moteur. Dans Veilbreak, le menu principal et la pause donnent accès aux mêmes réglages pour le combat. Core garde son rendu antérieur.

**Classique** conserve le rendu initial et ne crée aucun contexte WebGL au démarrage. **Nouvelle génération** active les dix cases. Les anciens profils entièrement actifs adoptent aussi les trois nouveaux effets. Les profils personnalisés à sept options conservent leurs choix et démarrent avec les nouveaux effets éteints. Modifier une case donne un profil **Sur mesure**. Valider enregistre les préférences dans `cqc-optique-v1` et les transmet aux autres fenêtres de même origine. Annuler conserve le réglage précédent. En cas de stockage indisponible, les choix restent utilisables dans la fenêtre courante.

| Réglage | Fonction et limites |
| --- | --- |
| Éclairage du décor | Le moteur traite les couleurs peintes comme une base, les convertit en lumière linéaire et repère la source dominante à partir de 32 × 14 échantillons. Le point lumineux suit la parallaxe du plan éloigné. Les peintures intègrent déjà leur éclairage, on ne dispose donc pas d’un albédo physique indépendant. |
| Ombres projetées | Les silhouettes des acteurs alimentent une carte de profondeur de 640 × 284. La projection orthographique sur le sol tient compte de la hauteur des sauts. Le filtrage adoucit les bords. Les indications de visée et les textes restent en dehors de la carte. |
| Relief et matières | Le moteur calcule la normale à partir du contour et des variations de luminosité de chaque pose. Un masque distingue les surfaces mates, la peau probable et les zones métalliques. |
| Reflets | Les armes et blindages reprennent la palette du lieu selon l’angle de la surface. Les silhouettes se reflètent sur les sols humides. Un saut écarte les pieds de leur reflet. L’interface et les repères de visée restent exclus. |
| Éclairage interactif | Jusqu’à six sources locales par image. Les tirs, projectiles, explosions et lames énergétiques éclairent le décor et les corps proches. Les sources suivent la simulation. Les modes d’atténuation des flashes et de mouvement réduit les éteignent. |
| Brume atmosphérique | L’atténuation dépend de la distance apparente à l’horizon, du temps et des couleurs mesurées. Les salles industrielles conservent leur teinte même lorsque la fiche du décor indique de la poussière. |
| Rayons de lumière | Sur WebGL2, treize échantillons du décor vers la source évaluent le passage de la lumière. Canvas utilise des faisceaux simplifiés. |
| Rendu filmique | Courbe de Hable normalisée sur le fond avant dessin des combattants, des premiers plans et de l’interface. Canvas utilise une table SVG et un éclaircissement des tons moyens sur les navigateurs dépourvus de filtres. |
| Particules d’impact | Éclats déterministes pour impacts, parades et explosions. Maximum de 128 par image. Le mouvement réduit les coupe et le réglage d’atténuation des flashes réduit leur nombre et leur intensité. |
| Regroupement GPU | Un appel instancié par image contenant des éclats visibles. Il faut activer les particules. Ce réglage porte sur leur coût de dessin. |

Les deux contextes WebGL2 peuvent revenir séparément au rendu Canvas et se rétablir sans relancer le combat. Les réglages restent locaux à l’affichage. La simulation et le format des rediffusions sont inchangés.

## Comment lire les effets

Le moteur travaille sur la silhouette déjà animée, après la transformation des pièces. Il conserve son opacité, y compris pour un camouflage. Les deux premières composantes de la carte contiennent la normale en X et Y. Les suivantes estiment la part de métal et la présence de peau à partir de la couleur, de l’équipement, du sens de l’arme et du type de corps. Les buffers sont réutilisés. Aucun fichier de sprite ne change.

Cette estimation 2,5D a des limites. Une peinture grise ou une manche beige peut être mal classée. L’environnement réfléchi vient d’un échantillonnage du décor au chargement. Les poses, positions et lumières transitoires changent le résultat pendant le combat. La diffusion sous-cutanée reste à traiter avec une carte d’épaisseur dédiée.

La réflexion au sol utilise le plan de contact à la ligne 568. Le jeu projette la silhouette éclairée, atténue les reflets avec la distance et ajoute une légère déformation stable. Dans Versus, la pluie, les embruns et les indications du décor pilotent cette projection. Dans Veilbreak, cinq surfaces la reçoivent. La mer à l’arrière-plan ne suffit pas pour rendre un pont humide. Les marqueurs du pilote, les débris et l’interface restent séparés des silhouettes.

## Vérification

Depuis la racine du dépôt avec Playwright et Chromium installés. Utiliser `CQC_BROWSER_PATH` si le navigateur se trouve ailleurs que dans `/usr/bin/chromium`.

```sh
node --test scripts/test-cqc-optique*.mjs
node docs/cqc-reprise/2026-12-27/optique/ombres.mjs
node docs/cqc-reprise/2026-12-27/optique/tirs.mjs
node docs/cqc-reprise/2026-12-27/optique/contours.mjs
node docs/cqc-reprise/2026-12-27/optique/veilbreak.mjs --all
node docs/cqc-reprise/2026-12-27/optique/veilbreak.mjs --canvas --all
node docs/cqc-reprise/2026-12-27/optique/controle.mjs --all
node docs/cqc-reprise/2026-12-27/optique/controle.mjs --canvas --all
```

Sans `--all`, le test rapide couvre les quatre premières arènes de Versus ou deux sites de Veilbreak avec deux adversaires chacun. La variable facultative `CQC_CAPTURE` désigne un dossier existant qui recevra huit captures WebP pour le test Versus et quatre pour le test Veilbreak.

- 27 tests Node couvrent les 128 configurations historiques, la parallaxe, les ombres, le repli, les éclats, les sources lumineuses, le relief, les matières et les reflets.
- 141 arènes sur 141 chargées, rendues puis comparées sous les deux profils dans Chromium avec WebGL2 logiciel et dans une fenêtre tactile de 844 × 390 sans WebGL. Le test vérifie les changements de pixels et la stabilité des données de combat. Onze sols reçoivent la projection humide. Quatre arènes Versus et deux sites Veilbreak ont fait l’objet d’une comparaison visuelle détaillée.
- Six tirs de carabine de Parallaxe ont été joués depuis les deux côtés du pont du tanker. Chaque côté donne les mêmes 26 positions et les mêmes dégâts en Classique, en Nouvelle génération et avec les flashes atténués. La bouche de l’arme et la balle éclairent d’abord deux points, puis la balle reste seule éclairée, suivie du point d’impact.
- Dans Veilbreak, les 20 boss et les 20 ennemis ont été affrontés sur les 20 sites, avec 19 machines articulées et cinq sites humides. Les 40 duels ont été comparés sur chacun des deux moteurs. L’état du jeu, la caméra et l’interface restent stables. Entre deux dessins Classique de la même pose, Chromium a modifié certains pixels dans 16 cas sur 40 avec SwiftShader et aucun sur Canvas. Après un redessin de stabilisation, les 80 retours à Classique sont identiques au pixel près.
- Sur Veilbreak, le contour de lisibilité d’un pilote éloigné est ajouté à la composition finale. Face à Goliath à 26 % de zoom, le test constate un seul contour dans chaque profil. Face à Rail Warden à 89 %, aucun contour n’est nécessaire.
- Le retour à Classique redonne les pixels initiaux sur le duel témoin. Une frappe et une explosion produisent 38 éclats en un appel WebGL2. La perte puis la restauration des deux contextes ont été simulées.
- Sur la mire d’ombre, le bord commence à la ligne 568. Un saut de 120 pixels déplace l’ombre de 31 pixels. Le flash éclaire le corps et laisse son ombre intacte.
- Chaque essai chronomètre cinq dessins avec relecture synchrone d’un pixel. Sur ce serveur partagé sans carte graphique dédiée, les médianes de cette passe sont de 13 et 56 ms sur Canvas, de 12 et 189 ms sur SwiftShader pour Classique et Nouvelle génération respectivement. Les mesures incluent la synchronisation et la charge concurrente. Il reste à mesurer la fluidité sur GPU physique et téléphone avant de recommander le profil complet par défaut.
