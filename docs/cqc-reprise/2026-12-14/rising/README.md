# Rising — costumes officiels et stages complémentaires

Lot du 14 décembre 2026 pour **CQC Versus Legacy / MGS Codec Simulator**, préparé sur la PR [36](https://github.com/darknigthmare/shadow-codec-ops/pull/36), à partir de `c4f24c4b0cff64c4fc2c55fbd0540c5884368610`.

**Sept tenues déjà présentes au repos reçoivent leurs poses de combat dans les deux directions. Trois lieux de Rising deviennent des stages à quatre plans.** Le lot contient 14 planches de personnages et 3 atlas de décor, copiés sans réencodage dans les assets du jeu. Les références, les prompts et les SHA256 retenus sont dans [production-receipt.json](production-receipt.json).

## Les sept tenues

| Personnage | Tenue du menu | Identifiant | Planches |
|---|---|---|---|
| Raiden | Custom Body — Blue | `mgr-custom-body-blue` | [148 droite / gauche](checks/mgr-custom-body-blue.png) |
| Raiden | Custom Body — Red | `mgr-custom-body-red` | [149 droite / gauche](checks/mgr-custom-body-red.png) |
| Raiden | Custom Body — Desperado | `mgr-custom-body-desperado` | [150 droite / gauche](checks/mgr-custom-body-desperado.png) |
| Raiden | Mariachi | `mgr-mariachi-uniform` | [151 droite / gauche](checks/mgr-mariachi-uniform.png) |
| Raiden | Costume du prologue, cravate jaune | `official--business-suit` | [152 droite / gauche](checks/official--business-suit.png) |
| Raiden | Costume de l’épilogue, cravate grise et gants noirs | `official--epilogue-suit` | [153 droite / gauche](checks/official--epilogue-suit.png) |
| Jetstream Sam | DLC, avant remplacement du bras droit | `official--dlc-original-right-arm` | [154 droite / gauche](checks/official--dlc-original-right-arm.png) |

Chaque planche RGBA de 1536 × 1024 contient six poses : **marche, garde, accroupissement, attaque, réaction et KO**. Les deux directions sont dessinées séparément : **84 poses au total**, sans retournement horizontal des nouvelles actions. Les rectangles suivent les silhouettes réellement produites ; ils ne supposent pas six cellules fixes qui couperaient certaines armes ou poses couchées.

Les vues au repos déjà approuvées restent intactes. Les quatre premières tenues avaient deux repos natifs. Les trois tenues d’archives conservent leur repos historique et son reflet opposé ; seules leurs nouvelles actions disposent de deux dessins indépendants.

### Détails d’identité vérifiés

Le corps Blue conserve ses muscles bleus sous les plaques graphite ; Red conserve les muscles rouges sans recolorer toutes les plaques ; Desperado garde ses éléments sombres et ses accents rouges. Le Mariachi reprend sombrero, poncho à motifs et franges dorées. Le prologue conserve le visage d’apparence humaine, la cravate jaune et l’œil gauche intact. L’épilogue conserve la peau du visage, les fines coutures, les gants noirs et l’œil gauche découvert. Le Sam du DLC porte l’exosquelette crème des deux bras, avant la prothèse noire du jeu principal.

Les corrections de production comprennent les gardes trop proches du repos, les KO trop redressés, l’objet ambigu de la garde Red, l’attribution des mains dans la garde de Sam et les fonds semi-transparents de deux vues gauches. Les fichiers corrigés ont été réinspectés à la taille de jeu. La revue détaillée distingue les captures officielles, les captures natives hébergées secondairement et les éléments encore interprétés : [REFERENCES.md](REFERENCES.md).

## Les trois stages

| Stage du menu | Identifiant | Éléments de référence |
|---|---|---|
| World Marshal — jardin japonais | `mgr_wm_japanese_garden` | Pagode rouge, lanternes ambrées, pont rouge, cerisiers pâles et murs à croisillons |
| World Marshal — réception | `mgr_wm_reception` | Globe holographique bleu, comptoir courbe, colonnes cylindriques inox, mezzanine et escalier |
| Pakistan — aire des hangars | `mgr_pakistan_airfield_apron` | Tour de contrôle rectangulaire contreventée, bande rouge, cabine vitrée saillante, hangar cintré et relief aride |

Chaque atlas RGBA de 1672 × 941 contient **quatre composants distincts** : fond, architecture, sol et avant-plan. Le renderer les place séparément avec leurs profondeurs de parallaxe ; le sol reste au contact de combat `y = 568` dans le repère 1280 × 720.

Le jardin remplace, pour cette admission, le candidat P63 dont le pavillon et les feuillages ne correspondaient pas aux captures inspectées. Les anciens fichiers P63 restent conservés. Le nom « réception » désigne précisément le côté du globe et du comptoir ; le nom « aire des hangars » désigne le cadrage R-07 vérifié, sans l’assimiler à toute la base.

Le cadrage final du jardin montre davantage d’étages de la pagode. La réception couvre toute la largeur de caméra pour éliminer une couture de mur ; la partie supérieure du globe reste hors champ. Les avant-plans couvrent les caméras extrêmes, sans coupure au bord. Ces choix modifient seulement les rectangles et les placements du renderer : aucun pixel des atlas n’a été retouché par un script.

## Intégration dans le jeu

Les tenues se sélectionnent par leurs options existantes de Raiden et Sam dans les deux moteurs de combat. L’inscription exige la concordance du personnage, du costume, du SHA256 et du rectangle de repos. Les deux PNG d’action sont préchargés avant que la tenue soit déclarée prête. Une direction absente, tronquée ou attribuée au mauvais costume conserve le fonctionnement de secours historique.

Les commandes propres à Raiden et Sam sont reliées aux poses disponibles dans Core et Versus. Elles réutilisent ces six états ; le lot ne prétend pas ajouter des sprites différents pour chaque coup spécial. Les trois scènes sont raccordées au registre des stages et aux cinq modules consommateurs : Core, Versus, chroniques, arsenal et réseau de soutien.

Le manifeste runtime ajoute 26 fichiers, actualise 9 fichiers existants et conserve les 4 895 entrées précédentes. Les nouveaux fichiers sont accessibles depuis les pages du jeu. La vérification incrémentale porte sur les tailles, SHA256 et liens des 35 fichiers concernés ; elle ne remplace pas un téléchargement et un audit intégral de tous les anciens assets. Voir [checks/manifest-report.json](checks/manifest-report.json).

## Vérification réalisée

| Contrôle | Résultat observé |
|---|---|
| Tests ciblés costumes et stages | 7 réussis, aucun échec |
| Rendu des personnages dans Chromium 158 | 84 poses dessinées, 14 PNG distincts, aucune nouvelle action reflétée |
| Rendu des stages dans Chromium 158 | 3 stages × caméras −220, 0 et +220, avec les sprites réels de Raiden et Sam |
| Intégrité des images reçues par HTTP | 17 PNG comparés à leur SHA256 déclaré |
| Console et chargements de la page de contrôle | Aucune erreur JavaScript, aucune ressource manquante |
| Conservation et cas d’erreur | Repos inchangés ; direction manquante ou erronée rejetée ; portraits historiques utilisables |

Le test navigateur utilise les renderers de production avec les sept véritables enregistrements du vestiaire, isolés des archives sans rapport. Il ne constitue pas un test complet de toutes les pages du projet ni une compilation Vite. Les résultats détaillés sont dans [checks/browser-report.json](checks/browser-report.json).

### Reproduire les contrôles

Après installation des dépendances du dépôt :

```bash
node --test scripts/test-cqc-vestiaire-20261214.mjs scripts/test-cqc-rising-stage-completion-20261214.mjs
node scripts/check-cqc-rising-browser-20261214.mjs
```

Le contrôle navigateur accepte `CQC_BROWSER_PATH`, `CQC_PLAYWRIGHT_MODULE` et `CQC_RISING_OUTPUT` si Chromium, Playwright ou le dossier de résultats se trouvent ailleurs. Ses captures sont des preuves de rendu ; les PNG de production restent dans `public/cqc/assets`.

## Portée de la fidélité

L’objectif est la fidélité aux costumes et aux lieux du jeu d’origine, avec comparaison des captures, des couleurs, de l’anatomie visible et des accessoires. **Une copie géométrique ou pixel à pixel 1:1 n’est pas certifiée.** Les cheveux, certains motifs et détails d’armure, les poses de duel et la conversion des lieux 3D en arènes latérales comportent une part d’interprétation.

Une image par état ne constitue pas une animation complète image par image. Les mouvements intermédiaires, les poses propres à chaque technique, les vues de repos opposées encore reflétées et les autres tenues du registre restent à produire. Les indicateurs de progression comptent des apparences dotées d’actions ; ils ne signifient pas que tous leurs mouvements sont terminés.

## Progression du registre après ce lot

Le rapprochement par personnage et identifiant de tenue confirme exactement les sept changements attendus :

| Catégorie | Avec actions | Total | Restant au repos seul |
|---|---:|---:|---:|
| Ensemble | **886** | **3 440** | **2 554** |
| Apparences d’origine | 382 | 382 | 0 |
| Costumes originaux créés pour CQC (OC) | 391 | 2 643 | 2 252 |
| Costumes officiels ou adaptés | **113** | **415** | **302** |

Le total comprend 860 apparences avec gestes du corps et 26 avec mouvements de pièces seuls. Ce comptage ne signifie pas que chaque tenue possède un moveset entièrement dessiné. Il rapproche 3 118 lignes du catalogue actif avec 322 statuts historiques différés, dont les sources d’index ont été vérifiées inchangées. Les médias différés n’ont pas tous été téléchargés et exécutés à nouveau. Le registre historique Excel reste le point de départ avant ce lot ; le reçu ci-dessous contient les 3 440 lignes rapprochées et leurs sept changements.

Reçu et limites : [checks/coverage-incremental-receipt.json](checks/coverage-incremental-receipt.json).

## Aperçus du renderer

![Raiden et Sam dans le jardin de World Marshal](checks/mgr_wm_japanese_garden-0.png)

![Raiden et Sam dans la réception de World Marshal](checks/mgr_wm_reception-0.png)

![Raiden et Sam dans l’aire des hangars du Pakistan](checks/mgr_pakistan_airfield_apron-0.png)

![Mariachi : six états dans les deux directions](checks/mgr-mariachi-uniform.png)
