# VEILBREAK · Impacts de garde

La [planche de contrôle](guard.webp) montre Latch en Brèche saline face à Breakwater en Revenant sur la chaussée des douanes. Les colonnes correspondent au contact, puis à 2, 4 et 6 pas de simulation. Le [relevé Chromium](probe.json) couvre les séquences entières.

La garde basse situe désormais le contact au niveau du genou replié. Le point remonte de 12,19 pixels dans ce duel. La taille des éclats dépend de la place disponible au-dessus des pieds. Le recul conserve la position de départ du contact. Aucune valeur de dégât ni collision ne change.

| Situation | Dessins distincts | Ordonnée du contact | Dernier pixel visible en bas | Sol |
| --- | ---: | ---: | ---: | ---: |
| Garde haute | 6 | 384 | 450 | 568 |
| Garde basse | 6 | 513,145 | 564 | 568 |
| Rupture basse | 8 | 513,145 | 565 | 568 |

L’essai automatique place chacun des dix agents des deux côtés de la scène. Dans Chromium, les vingt tenues Brèche saline et Revenant sont aussi chargées une par une par le module de défense. Pour chacune, le test dessine les deux gardes dans le repère du jeu et compte les pixels de l’effet qui recouvrent la silhouette dès le premier dessin. Le champ `overlap` reste positif dans les quarante cas. Le champ `offset` indique l’écart horizontal du centre de l’effet au bord avant de la silhouette à cette hauteur. Cet écart varie avec les gants, les avant-bras et l’épaisseur des costumes.

Le contrôle visuel porte sur un duel à taille humaine dans Chromium. L’action basse emprunte temporairement la pose accroupie libre. La caméra des combats de géants ne grossit plus les effets bas des agents. Les contacts sur les coques des machines conservent leur repère habituel.

## Reproduire le contrôle

La première commande vérifie les repères sans navigateur. La seconde teste les dessins dans Chromium, y compris le réglage de réduction des mouvements. La dernière renouvelle la planche et le relevé.

```sh
node --test docs/cqc-reprise/2026-12-12/surge/effects/test.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node --test docs/cqc-reprise/2026-12-12/surge/effects/test.mjs
node docs/cqc-reprise/2026-12-12/surge/effects/test.mjs --write
```
