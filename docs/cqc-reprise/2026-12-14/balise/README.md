# Balise · Les gardiens d’Outer Heaven

[Les 24 tenues en combat](tenues.jpg) · [Registre Excel](../registre/CQC-Animations-20261214.xlsx) · [Bilan à ouvrir hors ligne](Progression.html)

Choisissez le circuit **Metal Gear** sur MSX ou retrouvez les quatre gardiens du côté d’Outer Heaven dans le Versus. Changez de personnage pour voir son arrivée et son retrait. Les changements rapides restent interruptibles. Le mouvement réduit et le zoom conservent le portrait au repos.

| Combattant | Salle du circuit MSX | Entrée | Tenue propre à cette série |
| --- | --- | --- | --- |
| Shotmaker | Détention | Il bloque la porte en deux appuis et se met en garde. | Smoking |
| Machinegun Kid | Poste de tir | Il freine en deux pas brefs et absorbe le recul de la rafale. | Smoking |
| Fire Trooper | Galerie thermique | Son propulseur l’aide à franchir le seuil avant qu’il reprenne son équilibre. | Rétro |
| Dirty Duck | Bloc des captifs | Il dépasse sa marque puis revient à couvert au rythme du boomerang. | Smoking |

Shotmaker était affecté au poste de tir, sans salle prévue pour Machinegun Kid. Le circuit associe maintenant chacun à la salle correspondante. Le choix reste propre à l’édition MSX. Les versions Metal Gear et Zombie gardent leur démarche mécanique ou hésitante.

## Des tenues aux commandes

Chaque profil passe de deux à huit apparences avec gestes. Les cinq autres familles communes sont le châssis cybernétique, Dité, Furry, Metal Gear et Zombie. Le vestiaire garde les 24 dessins de repos issus des 14 fichiers d’origine. Les 24 nouvelles planches de 1 536 × 1 024 pixels réunissent 144 poses. Chaque planche propose la marche, la garde, la position accroupie, l’attaque, l’impact et la mise au sol. Le jeu inverse les poses pour l’autre orientation.

Les [40 commandes des quatre profils](../registre/commandes-balise.csv) combinent trois poses distinctes, de la préparation à la reprise. La crosse des deux tireurs utilise le dessin d’attaque. La percée thermique et le bond de recul utilisent le pas. Les fenêtres de contact, les dégâts et les collisions gardent les valeurs du moteur.

![Les 24 tenues dans les quatre salles](tenues.jpg)

## Avancement du Versus

| Apparences avec gestes ou pièces mobiles | Après Ressac | Après Balise | Au repos seulement |
| --- | ---: | ---: | ---: |
| Origine | 382 | 382 / 382 | 0 |
| Créations OC | 826 | 850 / 2 643 | 1 793 |
| Officielles ou adaptées | 169 | 169 / 415 | 246 |
| Total | 1 377 | 1 401 / 3 440 | 2 039 |

113 des 382 profils ont des gestes pour toutes leurs tenues. Le groupe de 23 profils à deux tenues animées sur huit passe à 19 profils. Les 114 tenues restantes de ce groupe figurent dans le bilan interactif.

## Cadrage en mouvement

[Voir les entrées et les retraits des 24 tenues](selection.mp4)

Le contrôle rejoue les choix de J1 et J2 et mesure les silhouettes en retirant le déplacement voulu. Chaque combinaison de pose, tenue et orientation est comptée une seule fois, même si le dessin revient plusieurs fois.

| Écran | Poses de sélection affichées | Écart horizontal moyen à la taille | Écart maximal au sol |
| --- | ---: | ---: | ---: |
| 1 280 × 720 | 120 / 120 | 1,10 px | 1 px |
| 1 440 × 900 | 118 / 120 | 1,64 px | 1 px |

La garde du Metal Gear de Dirty Duck mesure 370 pixels dans un cadre de 358 pixels à 1 440 × 900. Le jeu garde le dessin de repos dans les deux sens pendant cette garde pour préserver l’échelle et le canon. À 1 280 × 720, le cadre est proportionnellement plus large et la garde s’affiche. Les 144 poses sont disponibles en combat. Le Zombie de Machinegun Kid a un torse plus squelettique que sur son portrait au repos.

## Contrôles dans le moteur

Le circuit MSX a été testé avec les quatre affectations. Les 24 duels joués sur leurs scènes couvrent les 480 commandes dans les deux sens, soit 3 156 vérifications dont 756 en phase active. Les 480 séquences de présentation et de match ont été rejouées avec et sans réduction des mouvements. La galerie a été vérifiée hors ligne à 320, 390, 768 et 1 280 pixels de large.

Depuis la racine du dépôt avec Chromium disponible, lancer les vérifications suivantes.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/balise/planches.mjs"
node "$D/balise/versus.mjs"
node "$D/balise/duels.mjs"
node "$D/balise/gestes.mjs"
node "$D/ressac/appuis.mjs"
node "$D/ressac/appuis.mjs" --hd
node "$D/sillage/parcours.mjs"
node "$D/sillage/rapide.mjs"
node "$D/prisme/stature.mjs"
npm run cqc:stages:check
npm run cqc:systems:check
```
