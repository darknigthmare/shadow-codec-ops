# Registre des animations du Versus

[Ouvrir le classeur](CQC-Animations-20261214.xlsx) · [Techniques et signatures](../../2026-12-13/techniques/README.md)

**Profils** recense les incarnations jouables avec Parallaxe activé. **Tenues** liste l’original et tous les choix des deux contrôles du vestiaire. Filtrer la colonne **Support** sur *Repos seul* pour cibler les tenues sans dessin d’action. Les assemblages de pièces ont leur propre catégorie, car les mouvements de leurs articulations ne se comptent pas en images du corps entier.

## Suivre les changements

Sur les **3 437 apparences**, 713 disposent de gestes du corps et 25 autres reçoivent des consignes articulées, soit **738 apparences** au total. Pour les 713 premières, chacune des dix séquences utilise au moins deux dessins par sens source. Les six planches ajoutées depuis la dernière révision portent le nombre de dessins distincts de 27 085 à **27 121**.

**Dernier lot** compare le vestiaire à la [révision 3cb5eeb0](https://github.com/darknigthmare/shadow-codec-ops/commit/3cb5eeb0616aceb29e28985b13582f33cfdec48f). Chaque ligne donne les images disponibles avant et après la mise à jour, les dessins ajoutés hors repos et les dix gestes de la tenue. Un dessin utilisé dans plusieurs séquences figure dans chacune, mais une seule fois dans le total de la tenue.

Les six tenues du lot passent de **1 à 7 dessins** chacune. Le fichier de repos reste identique à celui de 3cb5eeb0. Une planche par tenue fournit la marche, la garde, la position accroupie, l’attaque, l’impact et le K.-O. à droite. La gauche est obtenue par réflexion. Les colonnes X à AA indiquent les deux fichiers sources et leurs empreintes SHA-256.

| Personnage | Tenue | Jeux de poses des dix commandes | Dessins par séquence |
| --- | --- | ---: | ---: |
| The Boss | Gala de commandement | 3 | 2 à 4 |
| Naked Snake | Tenue de soirée | 3 | 2 à 4 |
| Fortune | Conductrice blindée | 4 | 2 à 3 |
| Vamp | Expédition Dité | 3 | 3 à 5 |
| Black Arts Viper | Expédition Dité | 3 | 2 à 5 |
| Solid Snake | Carapace segmentée | 4 | 3 à 5 |

Par exemple, la sélection de Viper enchaîne une garde et une récupération en position basse. Les deux dessins restent distincts même si la garde et la commande utilitaire se suivent dans la partition.

### Historique du vestiaire

**Évolution** conserve la comparaison cumulée avec la [révision 531993f6](https://github.com/darknigthmare/shadow-codec-ops/commit/531993f67b1751acd51a0ebb70c2d550f0655992). Les 74 apparences qui possédaient déjà des dessins d’action sans geste du corps restent visibles, y compris les cas encore en attente. On y trouve aussi les tenues dont le support, le nombre de dessins, les états couverts, l’accès ou la prise en charge des gestes ont changé.

Entre 531993f6 et 3cb5eeb0, le nombre d’apparences avec gestes du corps est passé de 632 à 707. Ces 75 gains comprennent 72 raccordements de dessins existants et trois tenues enrichies de nouvelles poses.

- Les six tenues Next Gen de la série P17 utilisent leurs mouvements de repli pour les chocs et les défaites. Les pistes d’impact et de K.-O. restent absentes dans **Poses**. **Rituels** indique la piste réellement utilisée.
- Trois tenues sont passées du repos seul à sept dessins chacune. Il s’agit de *Commandement en zone contaminée* pour Meryl MGS4, *Expédition Dité* pour le jeune Ocelot et *Châssis cybernétique* pour Liquid Ocelot. Six poses par tenue sont dessinées à droite et réfléchies à gauche. Les dix commandes de Liquid Ocelot se partagent trois jeux de poses hors repos. Celles des deux autres en utilisent quatre.
- Les tenues d’origine de Raptor et de Raiden R-00 disposent de dessins de combat mais demeurent sans geste du corps pendant ces événements.

**Pièces** suit séparément les 27 assemblages. Pour chaque événement, le relevé compte les instants où `CQC_RITUELS_MATCH.machinePose` fournit une consigne au rendu articulé. Une barre sépare les deux sens si leurs relevés diffèrent. Les dix événements principaux et les deux poses de sortie sont contrôlés dans les deux sens. Les poses de sortie ne comptent pas dans la colonne **Séquences complètes sur 10**. Une consigne peut maintenir la posture en cours. Le relevé ne mesure pas le déplacement visible d’une articulation.

Les 26 assemblages qui reçoivent ces consignes comprennent la plate-forme de Cunningham. Son corps est déjà présent dans **Rituels**. Seuls 25 assemblages s’ajoutent donc au décompte des apparences avec gestes du corps. Fenrir ne reçoit aucune consigne articulée pour ces événements.

## Comparer une intention et son rendu

1. Dans **Intentions**, filtrer le personnage et l’épisode. Les colonnes de sélection à final expriment la partition en français. Chaque durée entre parenthèses est en images de simulation, à 60 images par seconde. Le motif et les dix partitions appartiennent à l’incarnation, quel que soit le costume. Un trait du récit peut inspirer une attitude sans que sa chorégraphie soit officielle.
2. Dans **Rituels**, chercher la tenue précise. La piste utilitaire ou le mouvement de contact peuvent renvoyer à une autre pose suivant les dessins disponibles. Si la tenue est absente, consulter **Pièces** avant de conclure qu’elle est limitée au motif.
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

La référence [avant-531993f6.csv](avant-531993f6.csv) conserve les colonnes N, O, D, F, H, I, L et M de l’onglet **Tenues** de 531993f6. Le fichier [ecarts-3cb5eeb0.csv](ecarts-3cb5eeb0.csv) enregistre les 75 lignes modifiées à la révision suivante. Le script contrôle les deux empreintes, puis applique ces changements par identifiant de personnage et de tenue. Les deux comparaisons restent reproductibles même en l’absence d’historique Git local.

Pour confronter les 3 437 lignes de chacune des références au classeur de sa révision, depuis ce dossier dans une copie contenant ces deux révisions, exécuter les commandes suivantes.

```sh
avant=$(mktemp)
for revision in 531993f6 3cb5eeb0
do
    git show "$revision:docs/cqc-reprise/2026-12-14/registre/CQC-Animations-20261214.xlsx" > "$avant"
    python3 -B registre.py --verifier-avant "$avant"
done
rm -- "$avant"
```

Cette édition utilise Python 3.12.14, Pillow 13.0.0, XlsxWriter 3.2.9, openpyxl 3.1.5 et Node.js 24.22.3. Les 151 fichiers de métadonnées distantes et les 553 PNG distants du relevé Versus représentent 1 402 379 382 octets avant décompression des images. Les objets Git disponibles localement et conformes aux empreintes évitent autant de téléchargements.
