# Les styles de combat de CQC

[Registre Excel des techniques](registres/CQC-Techniques-20261213.xlsx) · [Vestiaire](../dossiers/README.md) · [Chroniques](../story/README.md)

## Jouer une signature

Dans **Versus**, choisir une incarnation puis ouvrir **Techniques** sur sa fiche ou dans le menu de pause. La loupe en bas de chaque portrait agrandit le costume de ce côté. Une seconde pression rétablit le cadrage complet. Les deux joueurs ont chacun leurs commandes. Le dojo permet de reprendre la signature ou de travailler une autre suite. Quand on part de la fiche du deuxième joueur, le personnage passe sous les commandes du premier joueur dans l’exercice.

1. Porter le premier coup à courte distance. Un coup gardé ne compte pas.
2. Dès que le coup touche, saisir la commande suivante. La fenêtre se ferme pendant la récupération du premier coup. Les créneaux exacts figurent dans la feuille **Liaisons** du classeur.
3. Toucher le même adversaire une deuxième fois. Le bonus s’active pour le combattant qui réussit la suite. Il redevient disponible après 180 images de simulation, soit 3 secondes à 60 images par seconde. Les mouvements restent utilisables entre deux bonus.

| Incarnation | Signature | Commandes par défaut de J1 | Effet |
| --- | --- | --- | --- |
| Meryl à Shadow Moses | Premier feu | J → K | Ajoute 10 points de jauge tactique |
| Solid Snake à Shadow Moses | Intrus de Shadow Moses | J → K | Raccourcit la récupération du second coup et les délais des spéciaux |
| Psycho Mantis | Écho des pensées | J → ↓ + J | Révèle la cible et augmente de 12 % le prochain impact sur la cible marquée |
| Raiden de Revengeance | Cycle électrolytique | J → K | Rend un cinquième de la réserve |
| Paz de Peace Walker | La paix de façade | ↓ + J → J | Rend 18 points de garde |
| Frostbite | Front de givre | J → ↓ + J | Ralentit la marche de la cible pendant 1,5 seconde |

Le choix du costume conserve les techniques et les capacités de l’incarnation. Les signatures sont des créations de jeu inspirées du rôle de chaque personnage. Les personnages peuvent partager une séquence de touches ou un des 14 effets. Les spéciaux déjà propres à une incarnation conservent leurs conditions d’utilisation. Les noms et les effets ne prétendent pas reproduire un répertoire officiel.

## Portée des contrôles

- **Versus** propose 381 profils dans sa sélection habituelle. Le paramètre `?original=parallaxe` donne accès au 382ᵉ. Les 3 820 commandes ont été déclenchées des deux côtés. Les 2 058 attaques de mêlée à dégâts positifs ont touché à courte distance. Le contrôle des attaques à distance vérifie leur activation. Le test distingue les profils par les paramètres des dix commandes, la ressource, la suite et son effet, indépendamment des noms.
- **Défense**. Les 795 suites passent sur une cible neutre à courte portée dans les deux sens. En appliquant la garde après le premier impact et en déclenchant la suite dès que possible, Solid Snake, ou Meryl contre Solid Snake, peut bloquer 44 suites dont 11 signatures. Les [44 résultats](registres/garde.json) sont indiqués dans le classeur. La distance, le moment de la commande et le gabarit de l’adversaire peuvent changer ce résultat. Aucune garantie pour toutes les confrontations.
- **Académie** conserve les identifiants de progression de ses 380 profils et ajoute huit épreuves pour XOF à Chypre en 1984. 290 certifications demandent la signature. Le contrôle relit les 3 048 fiches et joue une certification de Meryl jusqu’à la sauvegarde et au rechargement.
- **Core** conserve son propre moteur et ses 95 combattants. Le répertoire affiche leurs commandes, y compris après réaffectation des touches. Le contrôle compare 1 154 lignes, dont les postures AC!D.
- **Vestiaire**. Les trois [dessins de terrain](terrain.json) s’inspirent des planches fournies avec la passe 38. Dans Versus, chercher **Sauvetage en mer** ou **Pilote d’essai** pour Paz de Peace Walker et **Évasion virtuelle** pour Raiden VR. Chaque création OC utilise une pose fixe orientée à droite et son reflet à gauche. Les 2 114 options précédentes restent liées. Les trois demandes officielles sans pose et les quatre adaptations du registre précédent restent ouvertes.
- **Chroniques**. [La ville sur la table et Les coutures du retour](../story/README.md) apportent douze tableaux pour Volgin Δ et Naked Snake Δ. Le test simule les résultats de combat pour atteindre les épilogues.

## Reproduire les contrôles

Depuis la racine du dépôt avec Node.js, Playwright, Chromium, Python, xlsxwriter et openpyxl. Adapter le chemin du navigateur si nécessaire.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
export CHROMIUM_PATH="$CQC_BROWSER_PATH"
D=docs/cqc-reprise/2026-12-13
npm run cqc:systems:check
node "$D/techniques/duels.mjs"
node "$D/techniques/menus.mjs"
node "$D/techniques/academy.mjs"
node "$D/techniques/core.mjs"
node "$D/wardrobe/browser/review.mjs" --terrain
node "$D/story/audit.mjs"
node "$D/story/browser.mjs"
python -B "$D/techniques/registres/controle.py"
```

Pour reconstruire le classeur après modification du jeu, lancer `python -B "$D/techniques/registres/registre.py"` avant le contrôle. Les commandes du classeur sont les touches par défaut. Les écrans du jeu tiennent compte des réglages locaux.
