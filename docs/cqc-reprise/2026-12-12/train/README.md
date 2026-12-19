# Train de fret · AC!D 2

Dans l’écran de sélection du stage, chercher « train de fret » et choisir l’épisode AC!D 2. L’autre train appartient à Opération 747 dans Snake’s Revenge. Le toit vert reste solidaire des combattants, les portiques défilent, un deuxième convoi croise la voie et la tranchée s’ouvre sur le port au coucher du soleil.

![Le toit au passage du second train](qa/frame-4.4.jpg)

## Sources et limites

Les deux captures PSP de GameSpot dans [references](references) montrent le toit vert et jaune, la lumière ambrée, les murs incurvés avec fils de sécurité et les poutrelles en treillis. Leurs URL et leurs empreintes sont enregistrées dans [la définition du décor](../../../../public/cqc/src/cqc-train-20261212.js). Ces références restent hors des ressources du jeu.

La peinture diurne P63 fournie avec le projet a servi de référence de dessin. Elle reste intacte dans l’Atlas. Le panorama portuaire, le deuxième train, la vue latérale, les intervalles de passage et l’échelle de l’arène sont des adaptations. Les positions et la cadence du jeu PSP ne sont pas certifiées à l’identique. Le joueur reste sur un seul toit. Les sauts jouables entre wagons, la grille tactique et les collisions avec les trains restent hors de cette passe.

Le [registre de génération](generation.json) conserve les huit dessins de 1 672 × 941 pixels, produits en PNG à partir de cette illustration. Les six plans utilisés pèsent 5 989 035 octets. Le port de jour et le garde-corps restent dans [reserve](reserve) pour conserver les essais sans les charger en combat. Aucun agrandissement du fichier source, aucune certification UHD.

## Rendu et contrôles

- Le ciel opaque, la tranchée, les portiques, le convoi voisin et le toit suivent cinq profondeurs. Le rebord avant partage la profondeur du sol. Le moteur [cqc-stage-layers](../../../../public/cqc/src/cqc-stage-layers.js) ne déplace sur une boucle que les trois plans du milieu à 224, 328 et 512 unités par seconde. Les morceaux en dehors du champ sont ignorés. Aucune toile intermédiaire ni horloge indépendante.
- La ligne source 438 du toit coïncide avec le sol 568 dans Versus et 578 dans Core. La rangée de contact couvre les 1 672 colonnes, avec un alpha minimum de 252 sur 255. Le ciel de fond est opaque. Le zoom de 0,75 à 1,24 et la caméra de −220 à +220 sont couverts. Les collisions et la caméra des combats restent inchangées.
- Les [six tests automatisés](../../../../scripts/test-cqc-train-20261212.mjs) vérifient l’enregistrement unique, les deux épisodes AC!D distincts, l’intégrité des images, les raccords de caméra, les limites des boucles, la réduction des mouvements et le chargement dans les six pages concernées. Commande de contrôle `node --test scripts/test-cqc-train-20261212.mjs`.
- Les [neuf vues contrôlées](qa/frames.json) ont été rendues dans Chromium sur un canevas de 1 280 × 720, avec quatre captures conservées. Les JPEG à zéro seconde et à 397 secondes avec les mouvements coupés sont identiques. Les six PNG décodés représentent environ 36 Mio en RGBA, sans compter les allocations internes du navigateur.
- Les parcours [ordinateur](qa/ui.json) et [mobile](qa/mobile-ui.json) ont ouvert les pages locales Core et Versus, cliqué sur le bouton de lancement, recherché le train de l’épisode AC!D 2 puis confirmé le combat. Les captures de sélection et de combat sont conservées dans [qa](qa). Les six PNG et le script ont répondu HTTP 200 sur chaque parcours. La vérification a ciblé les erreurs JavaScript et les réponses HTTP CQC. Le contexte de test local a toléré les erreurs de certificat des miniatures distantes historiques. Aucun réglage de sécurité du jeu n’a changé.
- Sur le format mobile paysage 844 × 390, les coordonnées du mur et du portique ont été lues sur les vrais appels de rendu avant, pendant et après une pause clavier. Elles restent fixes pendant les deux relevés de pause espacés de 650 ms et changent après reprise sur les deux moteurs. Les combats ont été lancés, sans vérification de leur résultat. Les captures sont antérieures aux ajustements éventuels du HUD dans le reste du lot.

![Ouverture sur le port](qa/frame-17.7.jpg)
