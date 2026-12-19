# Coque et appuis des géantes de VEILBREAK

Les [trois duels enregistrés](arena.json) ont atteint leur bilan après six manches et 177 impacts. Blind Ledger a ouvert la coque en premier pendant chaque première manche, puis a visé les appuis en priorité pendant la seconde. Chaque géante a commencé la deuxième manche avec ses deux jauges à 100 % et ses coefficients d’origine. Les douze détachements se sont produits avant le K.-O., alors que l’adversaire avait encore entre 2 951 et 6 096 points de vie.

## Effet des ruptures

Les colonnes de dégâts comparent des impacts hors garde en début d’enchaînement. La marche est mesurée en unités du monde par pas de simulation, avec la même commande de J2 sur un trajet dégagé.

| Adversaire | Coup haut, coque intacte → ouverte | Coup bas avant et après | Marche, appuis intacts → rompus |
| --- | ---: | ---: | ---: |
| STILT-04 | 520 → 603 (+16 %) | 390 | 3,608 → 2,81424 (−22 %) |
| Drydock Goliath | 520 → 593 (+14 %) | 390 | 3,52 → 2,8864 (−18 %) |
| Custodian K8 | 520 → 614 (+18 %) | 390 | 3,608 → 2,8864 (−20 %) |

La coque seule n’a pas modifié la vitesse. Les appuis seuls n’ont pas modifié les dégâts. Le test recalcule chaque perte de vie à partir de la technique d’origine, du rang dans l’enchaînement, de l’exposition avant l’impact et des points de vie restants. Le coup qui ouvre la coque inflige les dégâts habituels. Chaque plaque est restée immobile sur deux points d’appui après son rebond, même lors du recul de J1. Le rapport enregistre également 24 signaux audio de rupture et de contact.

## Captures

| Adversaire | Coque ouverte seule | Deux ruptures | Nouvelle manche | Appuis seuls |
| --- | --- | --- | --- | --- |
| STILT-04 | [Combat](vb_boss_stilt_04-1-1.jpg) | [Combat](vb_boss_stilt_04-1-2.jpg) | [Réinitialisation](vb_boss_stilt_04-2-0.jpg) | [Combat](vb_boss_stilt_04-2-1.jpg) |
| Drydock Goliath | [Combat](vb_boss_drydock_goliath-1-1.jpg) | [Combat](vb_boss_drydock_goliath-1-2.jpg) | [Réinitialisation](vb_boss_drydock_goliath-2-0.jpg) | [Combat](vb_boss_drydock_goliath-2-1.jpg) |
| Custodian K8 | [Combat](vb_boss_custodian_k8-1-1.jpg) | [Combat](vb_boss_custodian_k8-1-2.jpg) | [Réinitialisation](vb_boss_custodian_k8-2-0.jpg) | [Combat](vb_boss_custodian_k8-2-1.jpg) |

Les [mesures tactiles](mobile.json) couvrent le menu Pause, la rubrique Techniques, la reprise et les jauges dans six formats de 320 × 520 à 1 366 × 768. Les pourcentages, bonus et malus des trois profils ont également été mesurés dans les combats à [320 × 520](vb_boss_stilt_04-1-2-320.jpg) et [568 × 272](vb_boss_stilt_04-1-2-568.jpg). La distance minimale entre libellé et valeur dépasse 5,71 px sur les 30 configurations de combat. Aucun débordement constaté. La notice peut se parcourir par défilement dans la modale [sur les écrans très courts](tech-568.jpg).

## Méthode et reproduction

Chromium charge les fichiers locaux à travers le portail et son iframe avec Playwright. Des événements clavier pilotent les deux joueurs. J2 marche pour les mesures et ne riposte pas. Seule l’horloge de rendu est accélérée et brièvement arrêtée pour les contrôles de taille. Le banc observe les fonctions d’origine de `VeilbreakPanels`, l’instantané public du combat et les transformations Canvas, sans écrire dans l’état du jeu ni injecter de pertes de vie. Le contrôle de mouvement réduit échantillonne la même chute avec `snapshot(state,true)`. Ces essais ne mesurent pas la difficulté de l’IA.

Pour vérifier les reçus sans navigateur, utiliser la dernière commande seule. Les deux premières régénèrent les mesures et les captures. Depuis la racine du dépôt, la variable `CQC_TEST_DIST=1` permet aussi d’essayer la version compilée dans `dist`.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
node docs/cqc-reprise/2026-12-12/breakwater/arena/mobile.mjs --write
node docs/cqc-reprise/2026-12-12/breakwater/arena/browser.mjs --write
node --test docs/cqc-reprise/2026-12-12/breakwater/arena/test.mjs
```
