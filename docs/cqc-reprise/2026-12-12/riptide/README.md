# VEILBREAK · Coup bas et pas glissé

[Essayer le mouvement](menu/low-1366.jpg) · [Voir le glissé](menu/specialDown-1366.jpg) · [Écouter les gestes](audio/gestures.mp3) · [Classeur de suivi](tracking/CQC-Veilbreak-riptide-20261212.xlsx)

## Revoir chaque geste

Depuis **Équipe → Mouvements**, choisir **Coup bas**, puis **Pas à pas** ou les flèches ← et →. Les trois dessins correspondent à la préparation, à la frappe et à la reprise. La durée de chacune des phases suit celle du geste dans le jeu. Avec Switchback, le bouton **Glissé** permet aussi de vérifier le passage sous la barrière. Quitter avec Échap conserve la tenue précédente.

![Coup bas de Switchback dans le salon](menu/low-1366.jpg)

Les dix agents ont huit tenues chacun. Les [88 planches originales](low/report.json) réunissent 240 dessins de coups bas et 24 pour le pas glissé. Chaque planche transparente contient trois dessins et mesure entre 2 098 et 2 206 pixels de large. L’échelle de référence reste celle du personnage debout. La hauteur de la zone de contact suit les règles du geste. L’ombre suit les chaussures en appui et l’effet de frappe accompagne le pied qui avance. Les [1 056 rendus de contrôle](ground/contacts.json) couvrent 103 poses sur un appui et 161 sur les deux pieds. Le glissé ne produit aucun effet d’impact.

- [Les dessins en arène](low/qa.json) et [les appuis au sol](ground/contacts.jpg) sont contrôlés dans les deux orientations. À la [limite de l’arène](low/boundary.jpg), les talons en appui conservent au moins 7,66 unités de marge. Un pan de manteau, un bras en extension ou le pied levé de Morrow-6 en tenue Revenant peuvent sortir du cadre. La limite du terrain reste fixe pour éviter de déplacer le personnage quand sa silhouette s’élargit.
- Les [160 blocages](effects/probe.json) vérifiés sur la chaussée des douanes, à deux distances par tenue, montrent que [l’effet d’impact](effects/contacts-1.webp) recouvre à la fois le pied et la garde. [Onze sons](audio/README.md) différencient les gestes. Le son d’un geste commence une seule fois.
- [Le salon](menu/proof.json) est testé sur huit formats. Le [salon hors ligne](menu/portable.json) utilise les mêmes planches et les vingt décors. Le contrôle automatique sert les octets du ZIP hors réseau dans Chromium. L’ouverture directe en `file://` est bloquée sur le poste de contrôle.

## Lire les manœuvres des géantes

La [fiche interactive](qa/guide.py) s’utilise hors ligne. Sélectionnez une géante puis son niveau de vie pour voir la manœuvre, la riposte de Blind Ledger et les dégâts observés dans les deux réglages d’animation. La capture de chaque adversaire montre le repère en première phase. Les mesures de chaque phase proviennent des duels.

Le losange ambré est attaché à l’articulation ou au collecteur, indépendamment des plaques qui tombent. Les techniques du menu pause indiquent la manœuvre à surveiller. Le premier coup de la bonne hauteur reçu hors garde pendant la récupération bénéficie du bonus. La récupération ne commence qu’après la fin de la phase active.

| Géante et repère | Réponse | Au départ · +10 % | Dès 67 % de vie · +15 % | Dès 34 % de vie · +20 % |
| --- | --- | --- | --- | --- |
| [STILT-04 · genou avant](arena/vb_boss_stilt_04-window.jpg) | Coup bas | Pas d’inspection | Pince de portique | Cycle de maintenance |
| [Drydock Goliath · vérin](arena/vb_boss_drydock_goliath-window.jpg) | Coup bas | Charge de découplage | Pince de forme sèche | Cycle de maintenance |
| [Custodian K8 · collecteur](arena/vb_boss_custodian_k8-window.jpg) | Coup haut ou médian | Percuteur de reprise | Pince d’actif | Cycle de maintenance |

![Marqueur au genou avant de STILT-04](arena/vb_boss_stilt_04-window.jpg)

Le bonus s’ajoute à celui d’une éventuelle rupture de coque. La récupération de K8 en phase finale avec coque ouverte donne ainsi +38 % sur un coup haut ou médian. Le moteur arrondit les pourcentages entiers après multiplication, afin que 390 × 115 % donne 449 points. La guérison complète au dojo rétablit la première phase.

Les [essais en duel](arena/README.md) couvrent les neuf ouvertures avec et sans animations réduites. La [comparaison avec la série précédente](qa/balance.json) porte sur les mêmes 1 200 parties et 400 paires d’adversaires. Le nombre de victoires des agents reste à 758 mais six paires présentent un résultat différent. Les 47 bonus obtenus par l’IA se répartissent entre K8 (41), Goliath (4) et STILT (2). Cette asymétrie mérite un essai humain avant de modifier les durées des ouvertures.

## Résultats de la vérification

Le [classeur](tracking/README.md) reprend les 88 feuilles de l’édition précédente et en ajoute dix. Sa galerie donne accès aux 48 médias du lot et à 115 médias antérieurs. Cette passe anime les tenues existantes de VEILBREAK. Les 2 154 demandes historiques de costumes CQC restent ouvertes.

Le [bilan des tests](qa/checks.json) regroupe 1 226 tests automatisés. Les essais Chromium sur la version compilée couvrent [40 adversaires](qa/frames.json), [le Versus tactile](qa/versus-touch.json), le portail et les trente scènes finales. Les formats de téléphone sont émulés. Les tests de performance sur des téléphones physiques restent à faire.

Le manifeste conserve les 4 173 chemins de `81a8962c`, avec 88 PNG et le module de lecture en plus, soit 4 262 fichiers. Les 499 références externes sont inchangées. Pour limiter l’espace disque local, les ressources statiques ont été préparées dans `dist` par liens physiques avant la compilation Vite. La validation d’intégrité a ensuite relu tous les fichiers livrés. Les réglages de compilation Vercel restent inchangés.

## Reproduire les contrôles

Depuis la racine du dépôt avec Node, Python, Chromium et Playwright disponibles, les commandes suivantes contrôlent le jeu et créent deux versions du salon. La page autonome présente dix tenues et trois décors. Le ZIP complet se décompresse avant d’ouvrir `index.html`. Il faut conserver le répertoire `originals` à côté de la page.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
D=docs/cqc-reprise/2026-12-12
npm run cqc:originals:check
CQC_RECORD_MATRIX=1 node --test --test-name-pattern="sample every agent" scripts/test-cqc-veilbreak-bouts-20261212.mjs
python3 "$D/riptide/qa/guide.py" /tmp/VEILBREAK-Guide.html
node "$D/riptide/qa/test-guide.cjs" /tmp/VEILBREAK-Guide.html
node "$D/riptide/low/test.mjs"
node "$D/surge/menu/test.mjs" --low
python3 "$D/surge/menu/standalone.py" --low /tmp/VEILBREAK-Riptide.html
node "$D/surge/menu/check-standalone.cjs" --low /tmp/VEILBREAK-Riptide.html
python3 "$D/breakwater/menu/export.py" --low /tmp/VEILBREAK-Riptide.zip
node "$D/breakwater/menu/portable.mjs" --low /tmp/VEILBREAK-Riptide.zip
npm run cqc:check
```
