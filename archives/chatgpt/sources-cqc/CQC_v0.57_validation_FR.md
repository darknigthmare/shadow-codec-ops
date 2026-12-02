# Validation CQC 0.57

Les bancs de cette version passent sans échec. Leurs compteurs ne sont pas additionnés : un contrôle de champ JSON, une variation de pose et un scénario de progression ne mesurent pas la même chose.

| Domaine | Réussites | Échecs | Rapport |
|---|---:|---:|---|
| Progression et sauvegarde | 387 | 0 | `unit-results-v057.json` |
| Interface, lecture et commandes | 66 | 0 | `runtime-results-v057.json` |
| Régressions des règles de combat | 25 | 0 | `combat-fixes-results-v057.json` |
| K.-O. et déterminisme des profils | 355 | 0 | `combat-results-v057.json` |
| HTML complet du moteur | 754 | 0 | `engine-runtime-results-v057.json` |
| Raccordement des modes | 23 | 0 | `module-integration-results-v057.json` |
| États graphiques des acteurs | 5702 | 0 | `combat-actors-v057-results.json` |
| Contenu et références (assertions structurelles) | 33257 | 0 | `content-results-v057.json` |
| Paquet et HTML autonomes | 290 | 0 | `package-results-v057.json` |

Douze tests supplémentaires vérifient les attributions de parole et les corrections artistiques. Le contrôle des catalogues confirme 49 champs autorisés dans les huit nouveaux modules, sans changement des rôles de combat ni de la prose Arcade.

## Rendus des histoires

Les vraies fonctions d’interface et de dessin ont parcouru les 354 récits : 2 124 scènes et 354 états de fin. Tous les textes complets sont distincts. Pour chacun des 354 récits, aucune image d’introduction ne partage le même hash de pixels avec une image de son propre épilogue.

Le total est de 1 886 images distinctes au niveau des pixels : certains plans sont partagés entre des récits différents. Les neuf planches offrent 54 environnements, dont 52 cellules utilisées actuellement. Les 455 plans overhead, 194 scènes silhouette et quatre fins explicitement sans personnage sont contrôlés. Les 354 écrans de récit terminé reprennent bien leur dernière composition d’épilogue.

La planche narrative est une composition éditoriale de rendus natifs, pas une capture CSS. Les fins sont préparées via le core avec huit résultats synthétiques puis parcourues par l’UI ; ce banc ne prétend pas gagner ces campagnes dans le moteur de combat.

## Moteur et autonomes

Les 354 profils sont démarrés et dessinés dans le HTML complet du moteur. Les trente arènes illustrées et les 354 portraits sont chargés. Les tests de K.-O., de finishers et de wrappers utilisent de vraies entrées, règles et remontées de résultat, avec positions et ressources préparées pour rendre les essais déterministes.

Le Versus autonome démarre avec huit scripts inline et des images embarquées. Le moteur partagé extrait du véritable Chroniques autonome récupère ses atlas depuis un parent simulé, reçoit les messages de lancement et d’entrée, produit un contact réel puis un K.-O. et renvoie un résultat unique au bon token. Le DOM parent et le modèle d’origine d’un navigateur ne sont pas certifiés par ce dernier essai.

Les six images de combat sont produites par drawGame et drawFinisher dans le véritable moteur Canvas natif. La dernière utilise un K.-O. accéléré en préparant un adversaire à un point de vie, puis le traitement normal du finisher.

## Limites

Le contrôle navigateur local a été bloqué par la politique de l’environnement. Aucun autre accès navigateur ni contournement n’a été utilisé. Ces tests utilisent Node VM, un DOM en mémoire, du stockage simulé, des entrées synthétiques et le Canvas natif. Ils ne certifient pas la disposition CSS réelle, le focus d’un navigateur, Safari mobile, une manette physique ou l’équilibrage sur des parties humaines.

Les contrôles de contenu prouvent la conservation des textes et la validité des références ; ils ne prouvent pas la qualité littéraire ou l’exactitude de chaque détail de lore. Quatre cents attributions ont reçu une revue contextuelle ; 2 432 restent identifiées comme heuristiques. Les acteurs en combat restent procéduraux et les environnements narratifs sont partagés.

## Reproduction

Depuis le dossier du projet, avec Python 3.11 ou plus, Node et la dépendance @napi-rs/canvas disponible, exécuter `python tools/validate_v057.py`. Les outils `tools/render_combat_v057.cjs` et `tools/render_story_v057.cjs` régénèrent les revues natives. `python tools/build_chronicles_v057.py` reconstruit les deux HTML autonomes avec les assets déjà présents.

Le ZIP est vérifié séparément par CRC, tailles et SHA-256 après extraction dans un autre dossier. Le fichier de vérification fourni à côté de l’archive contient les résultats et ceux de la relance des bancs après extraction. Le rapport de préservation de la v0.56 est inclus dans `tests/preservation-v056-v057.json`.
