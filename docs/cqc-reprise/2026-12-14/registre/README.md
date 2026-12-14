# Registre des animations du Versus

[Ouvrir le classeur](CQC-Animations-20261214.xlsx) · [Techniques et signatures](../../2026-12-13/techniques/README.md)

**747 apparences sur 3 437** disposent de gestes du corps ou de consignes articulées, soit **21,7 %**. Le total comprend 722 apparences avec gestes du corps et 25 couvertes seulement par leurs pièces. Parmi les 2 690 restantes, 2 687 ont uniquement le repos, deux ont des poses de combat sans rituels et un assemblage reste sans consigne. Sur l’ensemble, 717 couvrent les six états du corps, sept en couvrent une partie et 26 utilisent uniquement des pièces.

| Choix du Versus | Avec gestes avant | Ajout | Avec gestes après | Équipables | Reste |
| --- | ---: | ---: | ---: | ---: | ---: |
| Origine | 378 | 0 | 378 | 382 | 4 |
| OC | 291 | 9 | 300 | 2 643 | 2 343 |
| OF ou adaptation | 69 | 0 | 69 | 412 | 343 |

**Avancement** mesure les gestes parmi les apparences équipables du Versus, avec Parallaxe activé. La ligne 4 donne l’ensemble. Chaque axe répartit ces mêmes apparences par type, famille, accès, menu, direction, support ou épisode. Additionner les lignes de plusieurs axes compterait les mêmes choix plusieurs fois.

- **Avant** correspond à la [révision 7cb8debf](https://github.com/darknigthmare/shadow-codec-ops/commit/7cb8debff7ba0b1db0579f4241ca83f01f1b2cd3). **Actuel** compte une fois chaque option avec dix gestes composés du corps ou des consignes articulées. Le **taux** divise cet effectif par les options équipables de la ligne. Le **reste** dénombre les choix sans l’un ni l’autre.
- **Poses 6/6**, **Poses partielles**, **Repos seul** et **Pièces seules** répartissent toutes les options selon leurs dessins. Un geste peut réutiliser une autre piste quand un état manque. À l’inverse, une planche complète peut servir au combat sans être raccordée aux gestes de présentation.
- Les **OC** regroupent les créations et réinterprétations du vestiaire, dont les sept variantes Next Gen P17 et P18 identifiées par leur clé. Les **OF** regroupent les variantes classées `canonical` par le jeu, y compris les adaptations. Cette classification ne certifie pas la fidélité aux sources.
- **Par profil** détaille les choix avec gestes sur les options équipables de chaque famille. **À animer** filtre les cas restants et indique le travail à prévoir. **Profils** décrit aussi la tenue d’origine de chaque incarnation. **Tenues** liste l’intégralité des choix des deux contrôles avant le chargement des variantes à la demande.

**Demandes P50** relie les 2 987 commandes du [catalogue Dossiers](../../2026-12-13/dossiers/tracking/CQC-Vestiaire-dossiers-20261213.xlsx) à leurs identifiants en jeu. Ses dénominateurs sont différents de ceux du vestiaire. Les 2 603 OC ont tous un choix dans Versus. Sur 384 demandes OF, 380 disposent d’un rattachement, parfois à une tenue d’origine ou à une adaptation. **Hors sélection** isole trois demandes sans pose et la demande R-00 gérée dans Arsenal. Les sept tenues de l’XOF de 1984 restent hors du total P50.

## Suivre les changements

**Dernier lot** compare les neuf tenues passées du repos seul à sept dessins depuis 7cb8debf. Elles concernent les tenues de soirée de Big Boss dans Peace Walker, Sam et Mistral, les châssis de Kaz dans Peace Walker et de Solidus, ainsi que les tenues de Dité d’Armstrong, Monsoon, Raiden dans MGS2 et Sniper Wolf.

Les neuf fichiers de repos sont inchangés. Les nouvelles planches apportent **54 dessins distincts** à droite, avec reflet à gauche. Chacune des 90 séquences observées mobilise deux à cinq dessins. Les dix commandes de chaque tenue utilisent trois ou quatre jeux de poses hors repos. Le spécial bas de Big Boss en tenue de soirée emploie la position accroupie.

Une autre cellule de **Commandes** a été rectifiée. Pour Viper en tenue de Dité, la commande Super du Versus emploie la position accroupie, comme le prévoit déjà le catalogue de 7cb8debf. Cette correction n’ajoute aucun dessin ni geste.

**Lot précédent** conserve les six tenues ajoutées entre la [révision 3cb5eeb0](https://github.com/darknigthmare/shadow-codec-ops/commit/3cb5eeb0616aceb29e28985b13582f33cfdec48f) et 7cb8debf. Chaque ligne donne les images disponibles avant et après la mise à jour, les dessins ajoutés hors repos et les dix gestes de la tenue. Un dessin utilisé dans plusieurs séquences figure dans chacune, mais une seule fois dans le total de la tenue.

Les six tenues du lot précédent sont passées de **1 à 7 dessins** chacune. Le fichier de repos reste identique à celui de 3cb5eeb0. Une planche par tenue fournit la marche, la garde, la position accroupie, l’attaque, l’impact et le K.-O. à droite. La gauche est obtenue par réflexion. Dans les deux onglets, les colonnes X à AA indiquent les fichiers sources et leurs empreintes SHA-256.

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

La page Versus locale a fourni les deux menus, les 633 choix locaux, les 2 482 archives et les 27 assemblages. Pour les 322 choix à la demande, l’export du navigateur a été interrompu par une limite de mémoire. Cette édition reprend leurs commandes et leurs rituels du classeur de 7cb8debf. Les identifiants, les 704 empreintes distantes, les pistes et les 10 681 cellules des 320 planches du corps ont été revérifiés séparément. Les deux assemblages à la demande sont inclus dans le nouveau relevé des pièces.

Le script de reproduction relit tous les choix à la demande avec le chargeur du jeu et les octets GitHub épinglés servis depuis un dossier temporaire. Le transfert des cellules est désormais découpé en blocs de 128 pour limiter la mémoire de l’export. Les contrôles n’attestent ni la disponibilité future du réseau, ni la fidélité graphique au matériau d’origine.

Les cadres sont décodés en RGBA avec Pillow, avec découpe polygonale lorsque le catalogue la demande. Les marges transparentes, la couleur des pixels entièrement transparents et les reflets horizontaux exacts sont neutralisés avant comparaison par SHA-256. Cette égalité est stricte. Un changement de couleur, de cadrage visible ou de masque peut produire une image différente sans représenter une nouvelle posture. Les PNG additionnels des pièces ne comptent pas comme des poses du corps entier.

Les commandes sont échantillonnées à chaque image du sélecteur de base de leur attaque au sol sans interruption, hors effets, accessoires, décalages de projectiles et interruptions de combat. Les variations de cadence ou d’ordre d’un même ensemble d’images sont regroupées. Ce relevé ne mesure pas la fluidité.

Pour les rituels, le relevé consulte `CQC_RITUELS_MATCH.pose` puis `CQC_COMBAT_SPRITES.selectFrame` pour chaque instant, tenue et direction à vitesse normale. Il compare chaque durée de `beats` à un calcul indépendant suivant les poids de la partition, cinq unités par majuscule et deux par minuscule. Les essais de rendu du [match](../rituels/match.mjs), de la [sélection](../rituels/selection.mjs) et des [trois tenues](../rituels/terrain.mjs) apportent des contrôles complémentaires.

## Reproduction

Depuis ce dossier, avec Python 3.10 ou plus récent, Pillow, XlsxWriter, openpyxl, Node.js 22 ou plus récent, Playwright, Chromium, Git et curl. Le dossier temporaire doit pouvoir accueillir les références distantes et les captures intermédiaires. Le téléchargement reste limité aux références publiques immuables du [relevé du 12 décembre](../../2026-12-12/field/archive/sources.json). Chaque fichier est vérifié par sa taille et son empreinte avant utilisation.

```sh
TMPDIR=/dev/shm CQC_BROWSER_PATH=/usr/bin/chromium bash reproduire.sh
```

La commande compare toutes les lignes après relecture, puis remplace le classeur par renommage atomique. Ajouter `--check` pour garder le fichier existant et vérifier sa reproduction binaire avec les mêmes versions des dépendances. Le script retire les fichiers temporaires à la sortie.

La référence [avant-531993f6.csv](avant-531993f6.csv) conserve les colonnes N, O, D, F, H, I, L et M de l’onglet **Tenues** de 531993f6. Les fichiers [ecarts-3cb5eeb0.csv](ecarts-3cb5eeb0.csv) et [ecarts-7cb8debf.csv](ecarts-7cb8debf.csv) enregistrent les 75 puis les six lignes modifiées. Le script contrôle les empreintes, puis applique ces changements par identifiant de personnage et de tenue. Les comparaisons restent reproductibles même en l’absence d’historique Git local.

Pour confronter les 3 437 lignes de chaque référence à son classeur source, depuis ce dossier dans une copie contenant les trois révisions, exécuter les commandes suivantes.

```sh
avant=$(mktemp)
for revision in 531993f6 3cb5eeb0 7cb8debf
do
    git show "$revision:docs/cqc-reprise/2026-12-14/registre/CQC-Animations-20261214.xlsx" > "$avant"
    python3 -B registre.py --verifier-avant "$avant"
done
rm -- "$avant"
```

Cette édition utilise Python 3.12.14, Pillow 13.0.0, XlsxWriter 3.2.9, openpyxl 3.1.5 et Node.js 24.22.3. Les 151 fichiers de métadonnées distantes et les 553 PNG distants du relevé Versus représentent 1 402 379 382 octets avant décompression des images. Les objets Git disponibles localement et conformes aux empreintes évitent autant de téléchargements.
