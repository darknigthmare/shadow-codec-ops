# VEILBREAK · Effectif et attitudes

Dans l’effectif, activez le duo pour inverser les deux agents avec ⇄. Dans la préparation du combat, touchez un combattant ou sélectionnez son nom au clavier. Choisissez la tête d’équipe ou la réserve, puis son portrait. ⇄ inverse les rôles. Les flèches et les touches Début et Fin parcourent les portraits. « Confirmer » applique les choix et Échap les annule. Les tenues de J1 et J2 restent indépendantes, y compris si les deux équipes choisissent le même agent. Le menu « Adversaire » conserve les unités et les boss.

La relève utilise les poses de marche de la tenue et la présentation d’un costume utilise sa garde. Les pieds restent alignés sur le point d’appui du portrait en pied. La transition dure au plus 485 ms. Les demandes de planches sont différées de 70 ms pendant le défilement. Une planche tardive ou absente laisse place au visuel fixe. Un changement plus récent prend toujours priorité. Le mode économie de données et les préférences de réduction des mouvements évitent ces demandes supplémentaires. Les unités non jouables conservent leurs illustrations fixes.

Dans « Mouvements », « Attitudes » ouvre chaque tenue en arrêt sur image. Les flèches, « Pas à pas » et les vignettes parcourent Provocation, Victoire et Défaite. La lecture optionnelle laisse 1,4 seconde par image à vitesse normale. Sur écran très court, la légende passe sur le décor et « Pas à pas » reste accessible.

## Contrôles locaux

Depuis ce dossier, avec les dépendances du projet et Chromium installé, exécuter les vérifications suivantes.

```sh
node test.mjs
node attitudes.mjs
node timer.mjs
```

- [Sélection et arrivée en 2 contre 2](checks.json). La mesure des poses précharge les planches et ralentit l’horloge d’affichage du menu au quart de sa vitesse pour observer les images sous forte charge. Le réseau et le combat conservent leur vitesse normale. Le parcours provoque indépendamment des erreurs de chargement et une réponse tardive. Les formats du sélecteur sont vérifiés en tactile et au clavier.
- [Attitudes](attitudes.json). Les 80 costumes passent dans le salon. Les nombres de pixels visibles sont mesurés dans les vignettes du navigateur et les trois rendus de chaque costume sont comparés. Neuf formats contrôlés, dont [320 × 520](attitudes-320.jpg), [568 × 272](attitudes-568.jpg) et [1366 × 768](attitudes-1366.jpg).
- Le test de finale vérifie le gestionnaire réel avec une horloge simulée. La pause de trente secondes et une reprise tardive conservent la scène. Un client disparu ou figé libère l’écran. Un ancien délai ne peut pas interrompre le combat suivant.

L’option `--write` des deux premiers scripts renouvelle les relevés et les captures JPEG. `node test.mjs --realtime` rétablit la vitesse normale du menu pour les mesures sur un poste disponible.
