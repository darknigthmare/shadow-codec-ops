# Plaques mobiles des trois géantes

[Le premier essai](before.json) a reproduit l’erreur `idle is not defined` de STILT-04 dès l’image zéro, avant tout appel à la simulation des plaques. Les [mesures après correction](arena.json) suivent ensuite les trois adversaires depuis le menu Versus jusqu’au bilan et au retour au menu.

L’essai passe par le portail, l’iframe, le moteur et le rendu Canvas du jeu, avec des fichiers locaux servis par interception Playwright. Le banc de test envoie les commandes clavier A, D et J à Latch. Le deuxième joueur local reste immobile. Seule l’horloge de la boucle est accélérée. Le banc ne modifie ni les points de vie, ni les positions, ni les règles. Les essais ne couvrent pas le comportement de l’IA.

## Mesures

À chaque pas, le banc appelle la vraie fonction `VeilbreakPanels.advance` puis observe `snapshot`. Il vérifie la séparation des deux plaques, la chute, le contact, le rebond, le repos et la remise à zéro à la manche suivante. Lorsque les deux plaques sont au sol, J1 recule puis repart vers son adversaire. Un second échantillonnage de la même scène avec `snapshot(state, true)` vérifie également que le mode réduit donne immédiatement la position de repos finale. Ce contrôle ne change pas la préférence du navigateur.

Pour vérifier les images réellement affichées, le banc observe les appels à `drawImage` effectués par le rendu des débris et compare le centre du rectangle source transformé à sa position calculée. Le seuil de 0,001 px tient compte de l’arrondi des transformations Canvas. Les plaques en vol et au sol passent devant les pieds de la géante. L’agent au premier plan peut les masquer. Chaque plaque au repos présente au moins deux points d’appui.

| Adversaire et capture | Pas simulés | Dessins de plaques contrôlés | Détachements sur les deux manches | Dérive au repos |
| --- | ---: | ---: | ---: | ---: |
| [STILT-04](vb_boss_stilt_04.jpg) | 4 426 | 482 | 4 | 0 |
| [DRYDOCK GOLIATH](vb_boss_drydock_goliath.jpg) | 4 811 | 482 | 4 | 0 |
| [CUSTODIAN K8](vb_boss_custodian_k8.jpg) | 4 537 | 472 | 4 | 0 |

Les six plaques distinctes se détachent dans chacune des deux manches. Les douze atterrissages présentent deux points d’appui et restent immobiles pendant au moins 704 pas de simulation. Le plus grand écart entre la position attendue et le centre dessiné est inférieur à 0,00006 px. Le compteur audio enregistre 24 sons de séparation et de contact. Latch remporte les trois rencontres 2–0, sans progression de campagne.

## Reproduire

Depuis la racine du dépôt, ces commandes relancent les combats sous Chromium et contrôlent les reçus enregistrés. Sans `--write`, les nouveaux résultats sont écrits dans `/tmp/vb-tide/arena/`. Le dossier `public` est utilisé par défaut. La variable `CQC_TEST_DIST=1` permet d’essayer la version compilée dans `dist`.

```sh
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/tide/arena/browser.mjs --write
node --test docs/cqc-reprise/2026-12-12/tide/arena/test.mjs
```
