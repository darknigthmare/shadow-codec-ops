# Registre des animations du Versus

[Ouvrir le classeur](CQC-Animations-20261214.xlsx) · [Techniques et signatures](../../2026-12-13/techniques/README.md)

**Profils** recense les incarnations jouables avec Parallaxe activé. **Tenues** liste l’original et tous les choix des deux contrôles du vestiaire. Filtrer la colonne **Support** sur *Repos seul* pour cibler les tenues sans dessin d’action. Les assemblages de pièces ont leur propre catégorie, car les mouvements de leurs articulations ne se comptent pas en images du corps entier.

## Comparer une intention et son rendu

1. Dans **Intentions**, filtrer le personnage et l’épisode. Les colonnes de sélection à final expriment la partition en français. Chaque durée entre parenthèses est en images de simulation, à 60 images par seconde. Le motif et les dix partitions appartiennent à l’incarnation, quel que soit le costume. Un trait du récit peut inspirer une attitude sans que sa chorégraphie soit officielle.
2. Dans **Rituels**, chercher la tenue précise. La piste utilitaire ou le mouvement de contact peuvent renvoyer à une autre pose suivant les dessins disponibles. Si le moteur n’admet pas la tenue, son motif peut accompagner le combat sans nouvelle séquence du corps.
3. Dans **Synthèse**, comparer la couverture des dix événements. Les partitions sont comptées par incarnation, les dessins disponibles par apparence. Une seule image indique une pose fixe. Les cas où une seule direction atteint deux dessins sont classés à part. Les sorties du perdant restent des poses de maintien.

La colonne **Succession raccourcie** de **Rituels** indique les événements qui emploient moins de pistes successives que de temps écrits. Une même piste peut fournir plusieurs images. Par exemple, la défaite au temps de Venom dans sa tenue d’origine passe de la marche à la posture accroupie. Cette posture couvre deux temps consécutifs. La séquence montre six dessins distincts dans chaque sens.

## Lire une ligne

- **Poses** décrit les pistes présentes dans le catalogue actif. Un tiret indique qu’aucune piste ne porte ce nom. Une piste absente peut être remplacée par une autre pose pendant le combat.
- **Commandes** décrit les dessins que le sélecteur choisit pour chaque technique. La lettre regroupe les commandes qui partagent exactement les mêmes ensembles d’images hors repos. Sa signification est propre à la ligne. Les nombres donnent les dessins distincts par côté. Un nombre seul vaut pour les deux côtés ou pour la seule orientation source en cas de reflet. Deux nombres séparés par une barre se lisent droite puis gauche. **R** indique la reprise du repos, **+ R** un mélange d’images propres et de repos.
- **Rituels** recense les pistes successives choisies par le moteur et le nombre de dessins distincts pendant la séquence. Les mentions successives d’une même piste sont regroupées. En sélection et au retrait, le cadrage et le chargement peuvent empêcher l’affichage d’une pose. Le final du vainqueur est relevé sur toute sa partition. En jeu, il accompagne l’entrée et la sortie de la scène de finition, où les poses d’impact sont prioritaires. Le paramètre de réduction des animations peut aussi raccourcir la présentation.
- **Réemplois** signale les choix dont tous les dessins coïncident, en conservant les identifiants séparés. Le total des dessins distincts élimine aussi les recoupements partiels entre les options.

Ainsi, *Sauvetage en mer* et *Pilote d’essai* de Paz, ainsi qu’*Évasion virtuelle* de Raiden VR, disposent chacune d’un repos et de six poses à droite. La gauche est leur reflet. Leurs dix commandes font appel à quatre dessins différents, dont la garde et la position accroupie. Les rituels réemploient ces images, sans séquence de dessins dédiée.

## Limites de la mesure

Le relevé suit la page Versus locale avec la sélection et le vestiaire actifs. Les tenues à la demande passent par le chargeur du jeu, avec les octets GitHub épinglés servis depuis un dossier temporaire. Les contrôles n’attestent ni la disponibilité future du réseau, ni la fidélité graphique au matériau d’origine.

Les cadres sont décodés en RGBA avec Pillow, avec découpe polygonale lorsque le catalogue la demande. Les marges transparentes, la couleur des pixels entièrement transparents et les reflets horizontaux exacts sont neutralisés avant comparaison par SHA-256. Cette égalité est stricte. Un changement de couleur, de cadrage visible ou de masque peut produire une image différente sans représenter une nouvelle posture. Les PNG additionnels des pièces ne comptent pas comme des poses du corps entier.

Les commandes sont échantillonnées à chaque image du sélecteur de base de leur attaque au sol sans interruption, hors effets, accessoires, décalages de projectiles et interruptions de combat. Les variations de cadence ou d’ordre d’un même ensemble d’images sont regroupées. Ce relevé ne mesure pas la fluidité.

Pour les rituels, le relevé consulte `CQC_RITUELS_MATCH.pose` puis `CQC_COMBAT_SPRITES.selectFrame` pour chaque instant, tenue et direction à vitesse normale. Il compare chaque durée de `beats` à un calcul indépendant suivant les poids de la partition, cinq unités par majuscule et deux par minuscule. Les essais de rendu du [match](../rituels/match.mjs), de la [sélection](../rituels/selection.mjs) et des [trois tenues](../rituels/terrain.mjs) apportent des contrôles complémentaires.

## Reproduction

Depuis ce dossier, avec Python 3.10 ou plus récent, Pillow, XlsxWriter, openpyxl, Node.js 22 ou plus récent, Playwright, Chromium, Git et curl. Le dossier temporaire doit pouvoir accueillir les références distantes et les captures intermédiaires. Le téléchargement reste limité aux références publiques immuables du [relevé du 12 décembre](../../2026-12-12/field/archive/sources.json). Chaque fichier est vérifié par sa taille et son empreinte avant utilisation.

```sh
TMPDIR=/dev/shm CQC_BROWSER_PATH=/usr/bin/chromium bash reproduire.sh
```

La commande compare toutes les lignes après relecture, puis remplace le classeur par renommage atomique. Ajouter `--check` pour garder le fichier existant et vérifier sa reproduction binaire avec les mêmes versions des dépendances. Le script retire les fichiers temporaires à la sortie.

Cette édition utilise Python 3.12.14, Pillow 13.0.0, XlsxWriter 3.2.9, openpyxl 3.1.5 et Node.js 24.22.3. Les 151 fichiers de métadonnées distantes et les 553 PNG distants du relevé Versus représentent 1 402 379 382 octets avant décompression des images. Les objets Git disponibles localement et conformes aux empreintes évitent autant de téléchargements.
