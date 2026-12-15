# CQC · Les neuf profils les plus avancés ont leurs poses de combat

[Registre Excel](../registre/CQC-Animations-20261214.xlsx) · [Bilan interactif](Progression.html) · [Données](progression.json) · [Sources Rising](../rising/README.md)

Les neuf incarnations passent de **49 à 97 tenues avec gestes sur 97** depuis [Rising](https://github.com/darknigthmare/shadow-codec-ops/commit/1dbf17e9c829cddaf352a0f38c685ccb2b747f49). Ce sont les neuf premiers profils incomplets par taux de couverture. Les 48 tenues ajoutées comprennent 40 créations et huit tenues classées officielles ou adaptées. Les sept tenues déjà animées dans Rising conservent toutes leurs vues de combat distinctes, y compris le bras d’origine de Sam dans le DLC.

![Les 55 tenues du parcours Rising et Élan dans le moteur Versus](tenues.jpg)

## Gestes et incarnations

| Incarnation | Après Rising | Après Élan | Planches | Intention |
| --- | ---: | ---: | --- | --- |
| Jetstream Sam · Revengeance | 6/11 | 11/11 | 154–159 | Marquer une pause pour défier l’adversaire. La posture du DLC reste séparée. |
| EVA · MGS3 | 4/9 | 9/9 | 160–164 | Lever la jambe pour un coup de pied haut et revenir sur un appui bas. |
| Fortune · MGS2 | 4/9 | 9/9 | 165–169 | Garder la position pendant la déviation et se dégager ensuite. |
| Liquid Ocelot · MGS4 | 4/9 | 9/9 | 170–174 | Avancer en garde de boxeur, comme pour le duel d’Outer Haven. |
| Otacon · MGS4 | 4/9 | 9/9 | 175–179 | Observer puis revenir aux commandes du Mk. II. |
| Vamp · MGS4 | 4/9 | 9/9 | 180–184 | Alterner appuis bas et bonds. Le long manteau accompagne la rotation. |
| Monsoon · Revengeance | 3/7 | 7/7 | 185–188 | Jouer sur les changements brusques d’appui et les arrêts. |
| Paz · Peace Walker | 5/12 | 12/12 | 189–195 | Observer, reculer et reprendre son souffle. Les cinq techniques spéciales restent défensives. |
| Raiden · Revengeance | 15/22 | 22/22 | 148–153, 196–202 | Distinguer la course, la parade et le passage en mode Ripper. |

Le [registre](../registre/README.md) compare aussi les changements cumulés depuis [Front](../front/README.md). Les **55 tenues** de cette comparaison comprennent les sept de Rising. Elles portent le total de 879 à 934 sur 3 440, dont 908 avec gestes du corps et 26 animées par pièces. Les 34 profils entièrement couverts regroupent 386 apparences. Les 2 506 autres apparences encore limitées au repos sont recensées dans la feuille **À animer**.

## Ce qui se voit en jeu

Les 48 nouvelles planches transparentes de 1 536 × 1 024 pixels contiennent 288 dessins. Chaque tenue possède six poses hors repos, pour le pas, la garde, la flexion, l’attaque, l’impact et le K.-O. Elles sont réfléchies pour le sens opposé. Les 14 planches de Rising ajoutent 84 dessins indépendants dans les deux directions. Il y a donc **372 dessins hors repos sur 62 planches** dans la comparaison cumulée. Les 82 vues de repos conservent leurs sources et leurs rectangles.

Les 55 tenues enchaînent trois dessins distincts pour la préparation, le temps fort et la récupération de chacune des cinq techniques spéciales du Versus. Le rythme vient des durées du jeu. Si le navigateur saute l’unique instant actif d’une technique brève, le moteur présente la pose une fois avant de reprendre la séquence. Un impact ou un K.-O. l’interrompt. Une parade sans contact ne déclenche plus de geste de riposte. Ces changements visuels préservent les durées et les règles du combat.

Le masque du repos de Paz en tenue Dité exclut une marge de 28 pixels de la planche. Ses bottes rejoignent désormais la ligne du sol. Le chapeau de Raiden Mariachi et la garde de la tenue Desperado ont été pris en compte pour stabiliser leur taille.

Les 100 % indiquent que chaque tenue du profil dispose des poses suivies. Les gestes réemploient ces dessins. Ils ne constituent pas une animation intégrale image par image. Les créations et adaptations sont des interprétations pour le duel 2D.

## Vérifications reproductibles

Depuis la racine du dépôt, avec les dépendances du projet et Chromium disponibles, définir `CQC_BROWSER_PATH` si nécessaire.

```sh
node --test scripts/test-cqc-cimes-20261214.mjs scripts/test-cqc-terrain-actions-20261214.mjs scripts/test-cqc-vestiaire-20261214.mjs scripts/test-cqc-rising-stage-completion-20261214.mjs
node docs/cqc-reprise/2026-12-14/elan/planches.mjs
node docs/cqc-reprise/2026-12-14/elan/core.mjs
node docs/cqc-reprise/2026-12-14/elan/versus.mjs
node scripts/check-cqc-rising-browser-20261214.mjs
npm run cqc:check
```

Pour reproduire la planche, renseigner `CQC_ELAN_SHEET` avec le chemin de sortie JPEG avant de lancer le contrôle Versus. Le contrôle Core couvre les 43 tenues des sept incarnations de son effectif. Les 12 tenues d’Otacon et de Paz appartiennent au Versus.

### Résultats sous Chromium 156

| Parcours | Contrôles |
| --- | --- |
| Sélection et combat Versus | 110 aperçus et 110 premiers affichages, 131 fichiers contrôlés par SHA-256, 340 vérifications du cache entre les tenues d’un même profil. |
| Commandes Versus | 1 100 phases actives et 1 100 temps de préparation ou de récupération. Les 93 techniques à un seul instant actif ont été testées des deux côtés, y compris avec interruption. |
| Core | 602 rendus distincts dont 42 poses de gauche propres à Rising. 1 010 commandes évaluées sur 3 030 phases, avec sept duels entre tenues du même personnage. L’écart maximal d’appui et de stature est d’un pixel. |
| Décors Rising | Les [trois stages](../rising/README.md) ont été vérifiés sous neuf cadrages. Les 17 PNG de Rising ont été reçus sans erreur. |
| Entrées en combat des archives zombie | [333 premiers affichages](../../2026-12-12/undead/browser/combat.json) sans image absente ni débordement. |

Le manifeste conserve les 4 921 chemins de Rising et les 499 références externes. Les 48 planches supplémentaires portent le nombre de fichiers locaux à 4 969.
