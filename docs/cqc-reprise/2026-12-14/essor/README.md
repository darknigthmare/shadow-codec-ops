# Essor · Les créatures de Dité et l’éclaireur

[Voir les entrées et les retraits](selection.mp4) · [Comparer les 50 tenues](tenues.jpg) · [Filtrer la progression](Progression.html) · [Ouvrir le registre Excel](../registre/CQC-Animations-20261214.xlsx) · [Vérifier le cadrage](Cadrage.xlsx)

Dans **Versus**, changez de combattant pour voir le précédent se retirer et le suivant prendre sa place. Un nouveau choix interrompt le mouvement immédiatement. Changer uniquement la tenue garde la transition courte. La vidéo montre les 50 tenues par paires dans les cadres du sélecteur. Les châssis Metal Gear et les zombies conservent leurs démarches propres.

## Neuf profils terminés pour les gestes

Les huit créatures de *Survive* passent chacune de 1 à 6 tenues animées sur 6. Elles gagnent les gestes de leurs variantes Châssis, Furry, Metal Gear, Rétro et Smoking. Le Scout des Diamond Dogs passe de 3 à 13 tenues animées sur 13. Il gagne les gestes de six créations du projet (Châssis, Dité, Furry, Metal Gear, Smoking et Zombie) et de quatre tenues officielles ou adaptées (Battle Dress, Sneaking Suit et les deux versions de Casque et gilet).

Les six lieux ci-dessous sont les décors existants choisis pour les essais de combat.

| Combattant | Mouvement dans le cadre | Lieu de l’essai |
| --- | --- | --- |
| Armored Wanderer | Il engage l’épaule, plante son deuxième appui et dégage l’armure avant de reculer. | Camp de base |
| Big Mouth | Il retient son poids, projette la mâchoire vers l’avant puis se rétracte. | Fosse de cristaux |
| Crawler | Il se hisse vers l’adversaire en trois tractions, au ras du sol. | Zone de poussière |
| Frostbite | Sa silhouette traverse deux voiles de brume avant de prendre appui. | Terres désolées |
| Mortar | Il cale sa base, encaisse le recul puis libère ses appuis. | Camp de base |
| Tracker | Un petit saut précède le bond qui l’amène à portée. | Zone de poussière |
| Wanderer | Il traîne une jambe et retrouve son équilibre au dernier demi-pas. | Terres désolées |
| Wanderer Bomber | Trois impulsions de plus en plus brèves accélèrent sa course. | Fosse de cristaux |
| Diamond Dogs Scout | Il s’arrête à couvert, avance en position basse puis se retire derrière sa garde. | Piste de Nova Braga et ruines d’Aabe Shifap |

![Une posture en jeu de chacune des 50 tenues](tenues.jpg)

## Du dessin à la commande

Les [50 poses de repos](../registre/repos-6913eaea.csv) sont conservées. Chaque tenue reçoit une planche de 1 536 × 1 024 pixels avec six dessins distincts pour la marche, la garde, la flexion, l’attaque, l’impact et la mise au sol. Le jeu les retourne pour l’autre orientation. Les [90 commandes de référence](../registre/commandes-essor.csv) indiquent les poses et les durées des trois phases de chaque mouvement. Pour *Écrasement bas*, Armored Wanderer et Wanderer Bomber commencent en garde, frappent en position basse et reprennent appui en marchant.

| Apparences avec gestes ou pièces mobiles | Après Phare | Après Essor | Couverture | Au repos seulement |
| --- | ---: | ---: | ---: | ---: |
| Origine | 382 | 382 / 382 | 100 % | 0 |
| Créations du projet | 964 | 1 010 / 2 643 | 38,21 % | 1 633 |
| Officielles ou adaptées | 169 | 173 / 415 | 41,69 % | 242 |
| **Ensemble** | **1 515** | **1 565 / 3 440** | **45,49 %** | **1 875** |

141 profils sur 382 ont des gestes pour toutes leurs tenues. Ce décompte mesure la présence de gestes en jeu. Une pose peut servir dans plusieurs commandes. Le suivi ne mesure ni le nombre d’images intermédiaires dessinées pour chaque coup ni la fidélité aux animations d’origine.

## Appuis et taille en sélection

Le [classeur de cadrage](Cadrage.xlsx) présente les 50 tenues dans **Essor**, les 382 combattants de base dans **Origine** et les 3 440 apparences dans **Catalogue**. Quatre tenues communes au sélecteur rapide et au vestiaire chargé à la demande ne comptent qu’une fois. À 1 440 × 900, chaque cadre mesure 401 × 531 pixels. Les mesures retiennent les pixels d’opacité supérieure ou égale à 64 sur 255.

Le cadre réserve dès le repos la place nécessaire aux membres déployés de huit tenues. Pour contrôler le passage d’une pose à l’autre, on enlève le déplacement prévu par la chorégraphie, puis on compare l’appui et l’axe du corps au repos. Sur le Wanderer Metal Gear, le contrôle suit la coque au-dessus des deux jambes écartées. Chaque résolution couvre 380 passages sur 240 vues distinctes. Une pose peut revenir au retrait.

| Écran | Écart horizontal moyen sur 240 vues | Maximum horizontal | Maximum au sol |
| --- | ---: | ---: | ---: |
| 1 440 × 900 | 0,83 px | 6 px | 2 px |
| 1 280 × 720 | 0,62 px | 4 px | 1 px |

Au repos, les 50 tenues présentent exactement la même hauteur visible à gauche et à droite. Les 6 880 vues distinctes du catalogue restent à l’intérieur des cadres et à moins de huit pixels de la ligne de sol. Trois tenues, signalées dans le classeur, ont une différence de contour de plus de huit pixels entre leurs deux dessins au repos malgré la même stature de référence. Il s’agit du Double Tripod en manteau (12 px), de Solidus Rétro (15 px) et de Laughing Octopus Nouvelle génération (17 px).

Sur les 340 profils humains d’origine, 337 sont à moins de 10 % de l’échelle de Solid Snake. Le cadre limite l’envergure de Raging Raven et de Screaming Mantis ainsi que la hauteur de Big Boss dans *Snake’s Revenge*.

## Atelier hors ligne

Dans **Gestes**, sélectionnez une entrée, un retrait ou une réaction de fin de manche. Dans **Techniques**, cliquez sur le nom de la commande de J1 ou de J2 pour atteindre sa première image active. Utilisez les flèches du lecteur pour avancer ou reculer d’une image. Les deux adversaires partagent une échelle qui reste fixe pendant le geste. Big Mouth et Frostbite exigent plus de recul pour que les attaques les plus larges restent visibles. La planche JPEG, elle, emploie un zoom adapté à chaque ligne.

L’atelier montre les poses et leur chronologie. La vidéo montre les déplacements dans le menu. Les 50 matchs de contrôle en jeu couvrent 1 000 commandes sur les deux côtés, avec 6 720 contrôles de phase dont 1 720 pendant la phase active.

## Reproduire les vérifications

Depuis la racine du dépôt avec Chromium disponible, lancer les commandes suivantes. La dernière crée une galerie autonome dans un nouveau dossier.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/essor/planches.mjs"
node "$D/essor/versus.mjs"
node "$D/essor/duels.mjs"
node "$D/essor/gestes.mjs"
node "$D/ressac/appuis.mjs" --essor
node "$D/ressac/appuis.mjs" --essor --hd
node "$D/sillage/parcours.mjs"
node "$D/sillage/cadrage.mjs"
node "$D/sillage/rapide.mjs"
node "$D/prisme/stature.mjs"
node "$D/essor/atelier.mjs" /tmp/Essor.html
node "$D/essor/atelier-test.mjs" /tmp/Essor.html
node "$D/essor/galerie.mjs" /tmp/CQC-Essor
```

Le classeur de cadrage nécessite Python, XlsxWriter, openpyxl et les fichiers épinglés du [registre](../registre/README.md). Le contrôle utilise le chargeur du jeu avec un cache local dont les empreintes sont vérifiées. La disponibilité du réseau est indépendante de ces mesures.

```sh
D=docs/cqc-reprise/2026-12-14
export CQC_REGISTRE_CACHE=$(mktemp -d)
python3 -B "$D/registre/sources.py" "$CQC_REGISTRE_CACHE"
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/local.json" node "$D/prisme/stature.mjs" --costumes
CQC_STATURE_JSON="$CQC_REGISTRE_CACHE/vestiaire.json" node "$D/prisme/stature.mjs" --vestiaire
python3 -B "$D/phare/mesures.py" "$CQC_REGISTRE_CACHE/local.json" "$CQC_REGISTRE_CACHE/vestiaire.json" --essor
```
