# VEILBREAK · Gardes et reculs

Les dix agents disposent chacun de huit tenues et de quatre postures dessinées par tenue. Chaque planche PNG transparente conserve les quatre dessins d’origine. Le jeu sélectionne directement le rectangle de la posture sans déformer le corps.

| Colonne | Posture | État du jeu |
| --- | --- | --- |
| 1 | Garde haute | `guard` |
| 2 | Accroupissement libre | `crouch` |
| 3 | Garde basse | `low-guard` |
| 4 | Recul à l’impact | `stagger` |

Au sol, le recul après un impact a priorité. Pendant la récupération d’un blocage, la garde haute ou basse reste visible même si le joueur relâche le bouton. Les postures restent lisibles avec la réduction des animations. Si une planche est indisponible ou a des dimensions inattendues, le jeu conserve le dessin de base de la tenue sélectionnée.

La hauteur debout sert de référence. Les silhouettes accroupies mesurent entre 56,4 % et 68 % de cette hauteur. Le milieu des appuis rejoint le pivot de la tenue et la ligne de sol reste fixe. Le module visuel conserve les zones de collision et les dégâts du moteur.

## Transition provisoire

En attendant des dessins d’action dédiés, les quatre gestes au sol marqués `lowProfile` utilisent la posture accroupie libre. Cela évite de réduire le dessin debout à la taille de la zone de collision. Les gestes concernés sont `low` pour Latch, Switchback et Rookglass, ainsi que `specialDown` pour Switchback. La transition est désactivée en l’air.

## Contrôles reproductibles

Depuis la racine du dépôt, avec Chromium disponible dans `/usr/bin/chromium` ou indiqué par `CQC_BROWSER_PATH`, exécuter les deux commandes suivantes.

```sh
node docs/cqc-reprise/2026-12-12/surge/defense/admit.mjs
node docs/cqc-reprise/2026-12-12/surge/defense/test.mjs
```

La première commande relit les PNG, mesure les silhouettes et contrôle les empreintes SHA-256, les découpes et les ancrages de l’atlas face à `report.json`. Chaque entrée de `cells` contient les coordonnées x et y, la largeur et la hauteur, le milieu des appuis dans le rectangle et le rapport de hauteur.

La seconde vérifie les priorités dans une machine virtuelle JavaScript puis teste les commandes et les tracés dans une arène locale Chromium. Les contrôles portent sur les deux sens, le changement de posture, les impacts, les quatre transitions au sol, la réduction des animations et le comportement si un PNG manque.

Utiliser `test.mjs --write` pour renouveler `qa.json` et les huit planches de comparaison. Pendant la production, `--pending` permet de limiter les rencontres aux planches nouvelles ou modifiées depuis le précédent contrôle, et `--quick` omet les captures.

[Service](service.jpg) · [Extraction](extraction.jpg) · [Après-contrat](after_contract.jpg) · [Gala](gala.jpg) · [Châssis](chassis.jpg) · [Rétro](retro.jpg) · [Dérive](derive.jpg) · [Revenant](revenant.jpg)
