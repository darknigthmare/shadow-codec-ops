# Delta · Les trois temps d’une technique

[Comparer les costumes](tenues.jpg) · [Explorer les profils et le reste à animer](Progression.html) · [Télécharger le registre Excel](../registre/CQC-Animations-20261214.xlsx)

## Dans le jeu

En Versus, ouvrir la pause puis **Techniques** ou appuyer sur **F1**. Dans la colonne de J1 ou de J2, choisir **Voir les trois poses** sous une technique spéciale. Chaque dessin indique combien d’images dure le départ, l’action ou le retour. Les trois poses gardent la même échelle. Une action d’une seule image reste visible aussi longtemps que le panneau est ouvert.

Le bouton est disponible pour les tenues chargées dont la technique possède trois dessins distincts. Les images viennent du combattant actif. Ouvrir le panneau ne change ni sa tenue ni le temps écoulé. **Masquer les poses** referme le détail. **F2** ouvre les finishers. Les deux colonnes restent indépendantes.

![Campbell dans MGS4 et Portable Ops. Départ, action et retour de la première technique dans la pause.](pause.jpg)

## Dans l’atelier hors ligne

Depuis la racine du dépôt avec Chromium et les dépendances du projet, exécuter la première commande puis ouvrir le fichier HTML obtenu. La seconde commande vérifie le fichier sans réseau. La variable `CQC_BROWSER_PATH` permet d’indiquer le chemin de Chromium.

```sh
node docs/cqc-reprise/2026-12-14/delta/atelier.mjs /tmp/CQC-Delta-Atelier.html
node docs/cqc-reprise/2026-12-14/delta/atelier-test.mjs /tmp/CQC-Delta-Atelier.html
```

- **Gestes** donne accès à dix séquences, de la sélection au geste final.
- **Techniques** compare les cinq commandes spéciales. Cliquer sur le nom d’une technique pour s’arrêter sur sa première image active. Le combattant qui finit en premier retrouve sa posture de repos pendant que l’autre termine son mouvement.
- **Pose fixe** permet de vérifier les appuis. **Inverser** échange les côtés et choisit le décor de J1. Les flèches avancent ou reculent d’une image.

Essayer les trois Campbell en châssis puis en Dité. Le prisonnier de San Hieronymo avance prudemment, le colonel de Zanzibar Land salue, l’observateur de l’ONU s’appuie sur sa canne. Les trois ont leur propre fiche et leur propre sélection. Le décor sert à la comparaison. Il ne situe pas un affrontement dans le récit officiel.

## Les seize profils

Chaque ligne conserve les trois apparences déjà animées à la révision `18fea19f` et ajoute les poses des cinq autres. Ces créations OC s’appuient sur les tenues du projet. Les techniques ont des durées et un enchaînement propres au combattant. Plusieurs techniques réutilisent les mêmes dessins.

| Incarnation | Planches | Moteurs | Repère |
| --- | --- | --- | --- |
| Naomi Hunter · MGS1 | 296–300 | Versus | Elle examine à courte distance et replie le bras. |
| Nastasha Romanenko · MGS1 | 301–305 | Versus | La paume en avant interrompt le mouvement. |
| Null · Portable Ops | 306–310 | Versus et Core | Il passe de la garde à la flexion dès la sélection. |
| Olga ninja · MGS2 | 311–315 | Versus et Core | La posture se referme pour le camouflage. |
| Otacon · MGS2 | 316–320 | Versus | Il se met à couvert puis se décale. |
| Para-Medic · MGS3 | 321–325 | Versus | Elle s’approche à nouveau après sa garde. |
| Pyro Bison · Ghost Babel | 326–330 | Versus et Core | Il abaisse son centre de gravité avant de repartir. |
| Python · Portable Ops | 331–335 | Versus et Core | Le refroidissement suspend son avancée. |
| Roy Campbell · Portable Ops | 336–340 | Versus et Core | Il se relève et rassemble ses appuis. |
| Roy Campbell · Metal Gear 2 | 341–345 | Versus | Le salut ponctue le pas. |
| Roy Campbell · MGS4 | 346–350 | Versus | Il prend du recul et présente la paume. |
| SIGINT · MGS3 | 351–355 | Versus | Il se baisse pour l’essai puis retrouve sa garde. |
| Skull Face · MGSV | 356–360 | Versus | L’arrêt entre deux ordres marque sa présence. |
| Slasher Hawk · Ghost Babel | 361–365 | Versus et Core | Il accompagne le retour de son faucon. |
| The Fury · MGS3 | 366–370 | Versus et Core | Il fléchit avant l’élan et se redresse. |
| Zadornov · Peace Walker | 371–375 | Versus | Un arrêt apparent précède le second départ. |

Les 80 planches de 1 536 × 1 024 contiennent 480 dessins de marche, garde, flexion, attaque, réaction et chute. Les actions utilisent un reflet pour l’autre direction. Les châssis de Pyro Bison, Campbell de Portable Ops, SIGINT, Slasher Hawk et The Fury conservent leur dessin de repos distinct à gauche. Les incarnations et les costumes ne sont pas fusionnés.

La couverture du Versus atteint **1 107 apparences sur 3 440**, dont 1 081 pourvues de poses du corps et 26 animées par assemblage. Les 67 profils complets réunissent 665 tenues. Les 2 333 choix encore au repos restent recensés. Un profil complet a les poses prévues sur chaque tenue. Ce taux ne mesure ni la fluidité des transitions ni la fidélité à une image de référence.

## Vérifications

```sh
node --test scripts/test-cqc-cimes-20261214.mjs
node docs/cqc-reprise/2026-12-14/delta/planches.mjs
node docs/cqc-reprise/2026-12-14/delta/versus.mjs
node docs/cqc-reprise/2026-12-14/delta/core.mjs
node docs/cqc-reprise/2026-12-14/delta/gestes.mjs
node docs/cqc-reprise/2026-12-14/delta/pause.mjs
npm run cqc:check
```

### Résultats sur Chromium 156

| Contrôle | Résultat |
| --- | --- |
| Planches | 480 cellules, 33 059 756 pixels visibles, 2 px de marge minimale au seuil alpha de 64. |
| Versus | 80 tenues, 560 dessins orientés vers la droite dont les 80 repos, 5 autres repos orientés vers la gauche. Les 160 aperçus et 1 600 transitions passent dans les deux orientations. |
| Déroulement d’un match | 80 duels. Les deux combattants affichent leur première pose, puis les 1 600 gestes et leurs 1 600 versions à mouvement réduit passent le contrôle. |
| Core | 35 tenues de 7 combattants, 70 repos et 420 actions testées. Les 840 commandes couvrent 2 520 phases. Écart maximal en hauteur de 2 px, au sol de 1 px. |
| Pause | 3 duels. Pour chacun, les dix techniques donnent 30 dessins aux durées et orientations attendues. Contrôle à 320, 390, 844 et 1 280 px, perte de focus, reprise, passage aux finishers et indisponibilité d’un aperçu. |
| Atelier | 800 séquences de gestes et 400 techniques, 7 poses fixes par tenue et les 5 autres repos à gauche, sans connexion. |

Chaque geste du lot doit utiliser au moins deux dessins distincts dans sa version normale et un seul en mouvement réduit. Ce contrôle a fait ressortir la garde répétée de Null en sélection. Sa deuxième pose est désormais la flexion, pour ses cinq tenues du lot.

Le contrôle Core a révélé que les super attaques basses de Pyro Bison, Python et The Fury conservaient une attitude debout. Les quinze tenues concernées passent en flexion pendant ce mouvement. Le choix de la pose est local à Core.

**Limite visuelle.** Sur les variantes de Campbell dans MGS4, la canne passe parfois d’une main à l’autre entre marche et garde. Les mesures de cadrage et d’appui ne contrôlent pas la continuité des accessoires.
