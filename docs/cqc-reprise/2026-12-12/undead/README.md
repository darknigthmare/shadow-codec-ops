# CQC · Tenues zombies

[Galerie](gallery/vestiaire.jpg) · [Duel Versus](browser/versus-fight.jpg) · [Meryl MGS1 face à Meryl MGS4](browser/core-related.jpg) · [Classeur](tracking/CQC-Zombies-20261212.xlsx) · [Vérifications](checks.json)

## Choisir une tenue

Dans la sélection de combattants, ouvrir **Vestiaire** pour J1 ou J2, choisir **Zombie**, puis **Équiper**. On peut aussi passer par le sélecteur de costume. Les huit créatures déjà infectées gardent leur apparence d’origine. Les deux joueurs mémorisent leurs choix séparément, pour chaque incarnation.

| Mode | Nouvelles tenues | Transferts depuis Versus | Tenues déjà proposées | Créatures déjà infectées | Effectif couvert |
| --- | ---: | ---: | ---: | ---: | ---: |
| Versus avec Parallaxe | 333 | — | 40 | 8 | 381 |
| Core | 58 | 11 | 26 | 0 | 95 |

Les 58 tenues de Core sont incluses dans les 333 ajouts de Versus. Les 11 transferts concernent des combattants qui avaient déjà le choix dans Versus. Les [1 821 demandes restantes](tracking/queue.csv) relèvent des autres familles. La file de départ reste intacte.

## Dessins du projet

Les [19 planches](art/proof.json) réunissent 332 dessins distincts retrouvés sur 330 pages d’archives P50. Les deux fiches du Général Eguabon dans Ghost Babel partagent une pose. Leurs identifiants restent distincts. Chaque pose correspond à la même incarnation que sa fiche. Les rectangles sont recopiés à résolution native, sans redimensionnement. Chaque planche est redécodée pour comparer les quatre canaux aux pixels des sources.

La pose de droite sert aussi à gauche par réflexion. Les détails asymétriques suivent ce reflet. Dans Core, [six transferts](art/core-proof.json) suivent cette convention et cinq réemploient leurs deux vues d’origine. Les animations des costumes préexistants sont conservées. Les nouveaux choix sont des poses fixes utilisées par le moteur de combat. Ils ne constituent pas une série dessinée pour chaque mouvement.

- Le masque de D-Dog écarte le bord d’un autre costume. La case de Psycho Mantis dans The Twin Snakes remonte de six pixels pour préserver le haut de la tête. Le point d’appui au sol est inchangé.
- Pour Fatman, la découpe isolée de la pose droite suffit à cette présentation statique. La réserve relative aux autres images de sa planche subsiste.
- Dans Core, les masques de Vamp, Venom et Snake MGS2 évitent les fragments de la rangée inférieure entre leurs appuis.
- Fenrir conserve sa physique. Son assemblage articulé cède la place au dessin uniquement lorsque la tenue Zombie est choisie. Le [contrôle de l’Original](browser/fenrir-original.json) retrouve les mêmes pixels, les mêmes pièces et le même déroulement qu’avant. La [source historique](../kinetics/archive/fenrir-p50-bridge.txt) reste épinglée séparément.

## Parcourir la galerie

Extraire toute l’archive, ouvrir **index.html**, rechercher un nom ou un épisode, puis choisir une silhouette. Les flèches du clavier changent de page ou de tenue. Le bouton de vue permet de comparer les orientations. La galerie montre les 344 ajouts et transferts de cette passe, à hauteur comparable. Le [classeur](tracking/README.md) couvre aussi les choix antérieurs.

## Vérifications

Les [essais Chromium](browser/README.md) couvrent les 804 aperçus et les premières images des 333 duels Versus. Le contrôle Core lance 69 duels et vérifie chaque nouvel équipement dans les deux camps. Ces mesures portent sur le choix, le chargement et l’entrée en combat. Les 573 anciens choix de Versus et les 381 de Core restent proposés. La disponibilité des anciens médias distants n’a pas été réévaluée.

Depuis la racine du dépôt, ces commandes relisent les preuves et rejouent les essais. La création de la galerie utilise Python 3. La vérification du classeur utilise openpyxl et XlsxWriter. Les parcours en navigateur requièrent Playwright et Chromium.

```sh
D=docs/cqc-reprise/2026-12-12/undead
export CQC_BROWSER_PATH=/usr/bin/chromium
node "$D/verify.mjs"
python3 "$D/tracking/build.py"
CQC_ZOMBIE_BROWSER=1 npm run cqc:costumes:check
node "$D/browser/check.mjs"
node "$D/browser/combat.mjs"
python3 "$D/gallery/bundle.py" /tmp/CQC-Zombies.zip
node "$D/gallery/check.mjs" /tmp/CQC-Zombies.zip
```

Le contrôle indépendant des pixels demande Node.js avec sharp et les objets historiques de P50. Dans un clone partiel, définir un répertoire temporaire vide pour chaque lecture des objets manquants. Ajouter `--write` pour reconstruire les planches et les registres correspondants. L’archive hors ligne et le jeu utilisent directement les planches incluses.

```sh
ZOMBIE_GIT_CACHE="$(mktemp -d)" node "$D/art/pack.cjs"
ZOMBIE_GIT_CACHE="$(mktemp -d)" node "$D/art/pack.cjs" --core
```
