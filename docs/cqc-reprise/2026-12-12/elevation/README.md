# VEILBREAK · Élévation

[Salon](menu/jump-1366.jpg) · [Sprint](menu/sprint-1366.jpg) · [Duel animé](arena/duel.webp) · [Goliath](arena/giant.webp) · [Comparateur](studio/duel.jpg) · [Classeur](tracking/CQC-Veilbreak-elevation-20261212.xlsx)

## Essayer les mouvements

Dans **Équipe → Mouvements**, choisir un agent, sa tenue et **Saut**. Les flèches permettent de passer d’une pose à l’autre. « Lecture » suit la courbe du saut à partir de la pose choisie. **Sprint** montre la flexion, la foulée puis le retour en garde. Le [salon](menu/README.md) conserve le choix de tenue de chaque joueur.

En duel, utiliser **W** pour le saut de J1 ou **↑** pour celui de J2. Pour la ruée, appuyer sur **Maj gauche** avec J1 ou sur **la touche décimale du pavé numérique** avec J2. Le personnage se regroupe en montant, replie les jambes au sommet puis les déploie avant de se poser. En mouvement, la marche reprend dès le premier pas après le contact. Un coup reçu interrompt la séquence aérienne. L’affichage suit la vitesse verticale, le retour au sol et les changements d’équipier du moteur.

Les [dessins de saut](actors/atlas.json) et [dessins complémentaires](actors/impulse.json) couvrent les dix agents jouables et leurs huit tenues. Les **40 PNG** apportent **480 dessins**. Chaque planche regroupe quatre tenues en colonnes et trois poses en rangées. Le registre conserve les dimensions natives et le même rapport entre largeur et hauteur à l’affichage. La mesure de l’axe tient compte du tronc en vol et des appuis au sol. J2 utilise le miroir du dessin de J1. Le nombre de dessins ne compte pas les orientations une seconde fois.

| Geste | Nouveaux dessins par tenue | Réemploi |
| --- | ---: | --- |
| Saut | 5 | La flexion précède le départ et termine la réception |
| Ruée | 1 | La flexion amorce la foulée. La reprise vient du geste léger |
| Total | 6 | Les deux onglets montrent huit vignettes par tenue |

Les tenues rétro conservent les codes de couleur de leurs références. Le traitement de certains dessins reste illustré. Les planches natives ne sont pas en UHD par sprite. La course continue a encore besoin d’un cycle complet. Les gestes offensifs restants, les chorégraphies finales dessinées image par image et les mécanismes de plusieurs machines restent à développer.

## Son au lancement

La [première annonce](audio/README.md) peut démarrer au premier pas du combat quand une véritable interaction a lancé le duel. L’entrée en combat ne déclenche aucun nouveau son si le joueur a coupé les effets ou choisi le silence. Si le navigateur refuse l’activation ou si le chargement est trop tardif, le jeu ne rejoue pas l’annonce après son instant prévu.

## Comparer deux tenues hors ligne

Extraire l’archive complète, puis ouvrir **index.html**. Choisir deux agents, deux costumes, une vitesse et « Lecture ». « Permuter » inverse les deux côtés. Les flèches et la barre de temps permettent de vérifier chaque instant. Le comparateur est muet et présente le sprint en arrêt sur image. Ses deux combattants partagent la courbe de saut du jeu. Le sol, la caméra et le décor y restent fixes.

Le ZIP inclut les 40 nouvelles planches, le décor et le [classeur de 114 feuilles](tracking/README.md). Les liens vers les 200 médias plus anciens supposent les fichiers correspondants du dépôt. Les 108 feuilles précédentes sont conservées à l’octet près. Aucune des [2 154 demandes historiques de costumes CQC](archive/README.md) n’est déduite des dessins de VEILBREAK.

## Vérifier

Le [bilan des tests](qa/checks.json) distingue les simulations, les observations en navigateur et les contrôles du paquet compilé. Les [13 essais d’arène](arena/report.json) portent sur les dix agents avec onze tenues, l’orientation des deux camps, la caméra fixe, les mouvements réduits et une image indisponible. Les contrôles de rendu du [salon](menu/checks.json) et du [comparateur](studio/check.json) couvrent les 80 tenues. Le [contrôle de secours](menu/fallback.json) force l’absence des 20 feuilles complémentaires. Les [duels contre les géantes](giants/README.md) suivent le son, les plaques et les ouvertures sur deux manches. Les [40 rencontres](qa/bouts.json) et [1 200 simulations](qa/matrix.json) sont comparées aux relevés Cadence avec les mêmes tirages.

Depuis la racine du dépôt, ces commandes contrôlent les fichiers sources et produisent une nouvelle archive. Utiliser un chemin de sortie libre. La mesure requiert Python, Pillow, NumPy et SciPy. L’essai hors ligne intercepte les lectures locales dans Chromium et sert les octets du ZIP, sans serveur distant.

```sh
D=docs/cqc-reprise/2026-12-12/elevation
export CQC_BROWSER_PATH=/usr/bin/chromium
python3 "$D/actors/measure.py"
python3 "$D/studio/pack.py" /tmp/VEILBREAK-Elevation.zip
node "$D/studio/check.mjs" /tmp/VEILBREAK-Elevation.zip
npm run cqc:originals:check
CQC_RECORD_MATRIX=1 node --test --test-name-pattern="sample every agent" scripts/test-cqc-veilbreak-bouts-20261212.mjs
```

La compilation locale réemploie les fichiers publics statiques par liens physiques pour limiter l’espace temporaire. Le contrôle final relit les empreintes des fichiers compilés. Le manifeste conserve les 4 287 fichiers précédents et les 499 références externes. Le registre de mouvement et les 40 planches portent le total à 4 328 fichiers.

La commande `node docs/cqc-reprise/2026-12-12/elevation/qa/verify.mjs` compare les reçus de cette édition aux résultats de Cadence. Elle vérifie également les empreintes des fichiers mesurés.
