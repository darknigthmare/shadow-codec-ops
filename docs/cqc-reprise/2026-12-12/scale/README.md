# VEILBREAK · À hauteur de machine

Ce lot prolonge le [premier volet de la PR 36](https://github.com/darknigthmare/shadow-codec-ops/commit/f25812ce3dbf71b85f62853615fc043bed7fa9fd). Le [classeur de suivi](tracking/CQC_SUIVI_ECHELLE_20261212.xlsx) s’ouvre sur le bilan actuel et conserve les 28 feuilles précédentes.

## Comparer les tailles en jeu

Depuis le portail CQC, ouvrir **Extras → VEILBREAK → Entraînement**. Choisir la cible et son secteur. Pour tester la stabilité du cadre, laisser la cible immobile et courir jusqu’au contact. Les captures suivantes proviennent du jeu compilé.

| Secteur | Adversaire | Taille déclarée | Rapport avec l’agent |
| --- | --- | ---: | ---: |
| [02 · Portique](qa/02-boss.jpg) | STILT-04 | 6,20 m | 3,48 × |
| [15 · Forme sèche du complexe K8](qa/15-boss.jpg) | Drydock Goliath | 12,00 m | 6,74 × |
| [20 · Barge](qa/20-boss.jpg) | Custodian K8 | 8,00 m | 4,49 × |

Les dix agents n’ont pas de taille individuelle dans leurs fiches. Le jeu prend **1,78 m** comme référence commune. La hauteur visible des 40 adversaires suit leur fiche, y compris les huit machines de 70 cm. Le calcul conserve le rapport largeur sur hauteur du dessin détouré. Le point d’appui de chaque machine exclut les éléments en porte-à-faux de la zone de contact. Un repère sous les pieds et une lumière discrète détachent l’agent du décor. Quand le zoom descend sous 50 %, un [repère J1 ou J2](qa/goliath-mobile.jpg) suit le joueur et laisse la place au nom de la technique pendant une attaque.

Le cadre est calculé pour toute l’équipe au début de la manche. Les relais, la marche, la garde et les changements de phase ne déplacent pas la caméra. Le déplacement propre d’une machine mobile et son recul restent possibles. L’étincelle reste au point de contact initial. Les autres modes CQC gardent leurs propres règles spatiales.

## Tenues, lumière et décor

Les [dix tenues d’extraction](extraction/README.md) et les [dix tenues après le contrat](slot3/README.md) complètent les tenues de service. Le choix reste associé à l’agent et à son côté. Les appuis et les limites visibles déterminent la taille des silhouettes de [préparation](qa/duo.jpg). Les tenues sont des poses fixes. Les portraits de dossier restent ceux des agents.

Les [20 secteurs](tracking/plans.csv) disposent chacun de cinq fichiers distincts. Chaque dossier de secteur contient son placement et des captures aux deux extrêmes et au repos. Les dossiers de la chaussée et de la cale sèche s’appellent respectivement `nacre` et `drydock`. La hauteur du sol est fixée à 568 sur un canevas de 1 280 × 720. La parallaxe dépend de l’horloge du combat. Elle s’arrête en pause et respecte la préférence de réduction des mouvements. Les lumières tiennent compte du déplacement de leur plan. Si un chargement de plan échoue, le fond complet prend le relais.

Les [trois blasons](emblems/README.md) illustrent les fiches. Ils sont distincts des effets en vol et des concepts d’objets qui restent sans illustration. Le total de 243 images comptabilise les 120 précédentes, les 20 tenues, les 100 plans et les trois blasons. Il exclut les duplications d’encodage.

## Rythme des combats

La première simulation produisait 69 fins au temps sur 82 manches. Dix adversaires ne touchaient jamais Latch. Quand l’IA attend une décision, un combattant mobile et libre poursuit désormais son approche si la distance de combat dépasse 129 unités. Les attaques, la défense, les esquives et les restrictions de déplacement conservent la priorité.

La [seconde simulation](qa/bouts.json) reprend les mêmes 40 rencontres indépendantes, une graine par adversaire, en difficulté normale avec l’IA aux deux commandes. Chaque duel va à son terme et les deux côtés infligent des dégâts. Latch en gagne 14, les adversaires 26. Les 95 manches se terminent avant le chrono. Ces essais couvrent un agent et une configuration par duel. L’équilibrage avec des joueurs reste à vérifier.

### Contrôle étendu aux dix agents

La [matrice de campagne](qa/matrix.json) couvre les 400 combinaisons avec trois suites de graines identiques entre agents. Le contrôle lance chaque rencontre directement. La progression, les sauvegardes et les fins de campagne ont leurs propres tests.

Avant ce dernier réglage, l’IA de Blind Ledger s’arrêtait entre deux portées. Elle perdait ses 120 duels et n’utilisait jamais l’attaque légère. Pour cet agent, le seuil de fin d’approche reprend maintenant la portée de son attaque légère, soit 78 unités. Ses possibilités de repli, les coûts, les dégâts et les commandes humaines ne changent pas. Les cinq adversaires du test de régression incluent le Patrouilleur de quai, Gatekeeper Vey, Rail Warden, Goliath et Custodian K8.

Sur les 1 200 [duels simulés](qa/comparison.json), les deux côtés infligent des dégâts dans chaque rencontre. Les 2 849 manches vont à leur terme avant le chrono. Blind Ledger atteint la portée voulue dans les 120 essais et gagne 89 duels. Les résultats des 1 080 autres duels restent identiques. Les écarts entre Switchback (36 victoires sur 120) et Redline (111 sur 120) méritent des essais manuels. La patrouille du quai et Dr Suture ont perdu chacun leurs 30 simulations.

## Reprises du catalogue CQC

Les [deux paires zombie P48](archive/README.md) de The End et Volgin sont récupérées dans l’historique. La présentation de leurs actions spéciales est réparée. Les [tenues rétro P21](p21/README.md) du Mk. II et du Gekko nain fonctionnent avec les articulations actuelles. Neuf éléments du Mk. II conservent la finition P30. Les choix distincts passent de 562 à 566 dans le Versus standard, ou de 569 à 573 avec Parallaxe.

Les [2 155 demandes restantes](tracking/demandes.csv) concernent le catalogue CQC historique. Les 20 tenues VEILBREAK appartiennent à un catalogue séparé. Pour VEILBREAK, les pièces articulées et les points faibles, les cycles complets, 60 illustrations narratives, 30 neutralisations cinématiques, la musique et les effets dessinés restent à poursuivre. La hauteur affichée suit les valeurs du projet. Les illustrations ne sont certifiées ni à l’identique pixel par pixel ni en UHD native.

## Reproduire les contrôles

Le [relevé de validation](qa/validation.json) détaille les suites et la fabrication du paquet. Le [relevé Chromium](qa/frames.json) donne la hauteur mesurée de chaque silhouette et le nombre de plans dans les 40 rencontres. Le [contrôle des appuis](qa/support.json) échantillonne les 20 arènes à quatre instants et en mouvement réduit. Sur la ligne de combat, l’opacité minimale du sol est de 250 sur 255 et l’opacité maximale du premier plan de 1 sur 255. Les écrans tactiles et les tailles de fenêtre sont simulés. Le [dialogue compact](qa/duo-568.jpg) tient dans l’espace disponible après déduction de la barre du portail.

```sh
npm run qa
CQC_RECORD_MATRIX=1 node --test --test-name-pattern="sample every agent" scripts/test-cqc-veilbreak-bouts-20261212.mjs
CQC_TEST_DIST=1 node docs/cqc-reprise/2026-12-12/scale/qa/check-support.mjs
CQC_TEST_DIST=1 npm run cqc:frames:browser
CQC_TEST_DIST=1 npm run cqc:originals:browser
CQC_TEST_DIST=1 npm run cqc:versus:browser
python3 docs/cqc-reprise/2026-12-12/scale/tracking/build_tracking.py
```

Selon l’installation de Playwright, définir `CQC_BROWSER_PATH` vers Chromium et `CQC_BROWSER_EVIDENCE` vers un dossier local de captures. Pour limiter les écritures sur le volume local, la compilation de vérification a lié physiquement les ressources statiques immuables avant d’exécuter Vite. La configuration du dépôt et celle de Vercel restent inchangées.
