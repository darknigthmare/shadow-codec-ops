# Déroulement des combats et points faibles des trois géantes

Les six duels témoins comprennent [trois combats en animation normale](arena.json) et [trois combats en mouvement réduit](collisions.json). Chaque adversaire perd ses deux plaques pendant chacune des deux manches. J2 se déplace sans lancer de technique. Aucune exposition temporaire ne doit être accordée dans ces conditions.

Les [trois séquences complémentaires](openings.json) font intervenir les techniques de J2. Elles sont [rejouées en mouvement réduit](openings-reduced.json). Les commandes de Blind Ledger visent les appuis de STILT et Goliath ou la coque de K8 dès que le repère s’allume. J1 utilise les attaques lourdes entre les essais pour atteindre les seuils de vie suivants. Chaque séquence s’arrête après la troisième riposte, avant le K.-O.

| Géante et repère à l’écran | Cible | Phase 1, +10 % | Phase 2, +15 % | Phase 3, +20 % |
| --- | --- | ---: | ---: | ---: |
| [STILT-04](vb_boss_stilt_04-window.jpg) | Genou avant | 429 | 449 | 468 |
| [Drydock Goliath](vb_boss_drydock_goliath-window.jpg) | Vérin | 429 | 449 | 468 |
| [Custodian K8](vb_boss_custodian_k8-window.jpg) | Collecteur central | 352 | 368 | 442 |

Les dix-huit ouvertures donnent les mêmes résultats dans les deux réglages. Les valeurs du tableau sont les pertes de vie relevées sur des coups isolés. Le coup bas de 390 points à +15 % vaut 448,5 avant arrondi, soit 449 points. Pour K8, le dernier coup porte sur une coque déjà ouverte. Le bonus permanent de 18 points de pourcentage et les 20 points temporaires donnent 138 % de 320, soit 442 après arrondi.

## Vérifications

- Le banc intercepte les appels de dessin des annonces de manche et relève le texte effectivement peint. Il vérifie l’identité du vainqueur, la transition de la manche gagnée à la victoire et les compteurs d’annonces du mixeur. Le clic réel de lancement est le seul geste avant « ENGAGEZ ». Les six duels exigent deux annonces d’entrée, deux annonces de victoire et une sortie. Les six ripostes exigent une entrée sans annonce de victoire. Le test relève la manche, le temps restant et l’état du contexte Web Audio dès que le mixeur déclenche chaque entrée. Le compteur ne doit augmenter qu’une fois par manche, avant les 40 derniers pas de l’introduction. Les [essais de démarrage à froid](../audio/) couvrent aussi les refus et les modes silencieux.
- Le banc vérifie que les deux planches de saut et d’élan de Blind Ledger sont chargées par le jeu, dans sa tenue de service. Ces duels mesurent les actions au sol. Les [essais de mobilité](../arena/) couvrent les sauts eux-mêmes.
- La séquence de fin est enregistrée dans le portail à la première image où le dialogue est ouvert. L’essai utilise son bouton de poursuite, puis vérifie le bilan et le retour au menu. Les [contrôles des égalités](../../cadence/draw/) couvrent séparément les matchs nuls et l’absence de victoire en cas de score identique.

- Chaque entrée en phase suit la perte de vie qui fait passer la géante à 67 % ou à 34 % de ses points de vie ou moins. Le contrôle vérifie les valeurs du catalogue, le texte du bandeau, les indications de la pause et le retour en phase initiale en deuxième manche.
- Les fenêtres s’ouvrent au premier pas de récupération. Le premier impact de la bonne hauteur consomme le bonus. Le contrôle rapproche le centre du losange effectivement dessiné par Canvas de la position de son attache et vérifie que le repère disparaît quand la fenêtre se ferme.
- Les [coups bas de Blind Ledger](stilt-low.jpg), en tenue de service, utilisent trois découpes de la planche d’origine. Le contrôle relève leur dessin à l’écran, la mise à l’échelle uniforme, l’alignement au sol et les sons du geste.
- Les [six formats tactiles](mobile.json) vont de 320 × 520 à 1366 × 768. Les deux formats les plus étroits sont aussi contrôlés au moment de l’ouverture, après chaque rupture et au changement de manche.
- Les [contrôles précédents de débris](../../surge/arena/) sont rejoués dans les six duels. Les 24 plaques se posent sur deux appuis. Les 12 déviations, dont six en garde, préservent les commandes, la vie et la garde. Les douze sons de déviation sont comptés séparément des 48 sons de rupture et de chute.
- Chaque duel suspend le temps pendant douze rafraîchissements au premier contact. Le banc compare les positions avant et après pause. Lorsque les animations sont réduites, les rebonds restent simulés et le dessin reste immobile.
- Les captures des deux plaques au sol sont consultables pour [STILT-04](vb_boss_stilt_04.jpg), [Goliath](vb_boss_drydock_goliath.jpg) et [K8](vb_boss_custodian_k8.jpg). La [déviation en garde](stilt-contact.jpg) est extraite du canevas de STILT juste avant la pause.

## Portée et reproduction

Le banc ouvre le portail sous Chromium. Playwright intercepte les requêtes vers localhost et les résout dans le dépôt. Le clavier est simulé et l’horloge de rendu accélérée. Les mesures de mise en page utilisent une horloge figée. Les points de vie, les positions et les règles restent sous le contrôle du moteur. Ces relevés concernent le mode Versus local à deux joueurs et la tenue de service de Blind Ledger.

Depuis la racine du dépôt, ces commandes régénèrent les relevés. La dernière vérifie aussi les empreintes des scripts et de la planche, sans ouvrir de navigateur.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
node docs/cqc-reprise/2026-12-12/elevation/giants/mobile.mjs --write
node docs/cqc-reprise/2026-12-12/elevation/giants/browser.mjs --write
node docs/cqc-reprise/2026-12-12/elevation/giants/browser.mjs --write --reduced
node docs/cqc-reprise/2026-12-12/elevation/giants/browser.mjs --write --openings
node docs/cqc-reprise/2026-12-12/elevation/giants/browser.mjs --write --openings --reduced
node --test docs/cqc-reprise/2026-12-12/elevation/giants/test.mjs
```
