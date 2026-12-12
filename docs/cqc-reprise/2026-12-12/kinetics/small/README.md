# VEILBREAK · huit machines de 0,7 m

Le module `small-machines.js` dessine les huit PNG déjà admis. Il réutilise leurs pixels sous forme de pièces rigides détourées par Canvas et ajoute articulations, témoins, rotors et repères de mouvement. Les points sont mesurés dans les PNG avant suppression des marges transparentes. Le moteur de combat conserve le cadrage, le sens, la position et la collision.

- Le trépied et la sonde reposent sur deux pieds pendant le pas du troisième. Le rampeur alterne ses diagonales. Le déplacement signé compense celui du châssis pendant chaque appui. Les semelles restent horizontales.
- Les roues et chenilles conservent leur orientation à l’arrêt. Les patins du drone se rétractent pour rouler. Le convoyeur balaie son portique.
- Les deux rotors tournent en sens opposés sous leurs moyeux. La tête de la sentinelle pivote sur la couronne sans déplacer sa base.
- Les capteurs passent à l’ambre pendant la préparation, au bleu en garde et au rouge en réaction aux impacts. Les mouvements réduits et le K.O. arrêtent les cycles.

## Vérification

Depuis la racine du dépôt, exécuter `node --test scripts/test-cqc-veilbreak-small-20261212.mjs` pour contrôler les sources, les deux orientations du moteur, les réactions et la compensation de déplacement des semelles.

La commande suivante régénère les preuves navigateur. Elle nécessite Playwright et Chromium.

```sh
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/kinetics/small/probe.mjs
```

[Planche de contrôle](contact.png) à hauteur du jeu, environ 90 px hors zoom. Les colonnes présentent l’original, le déplacement, le retour, la préparation, la garde et l’impact. La sentinelle reste sur son socle dans les colonnes de mouvement.

[Mesures](contact.json) par identifiant. Le tableau `changedPixels` compare les cinq rendus à leur original dans l’ordre des colonnes. Les 37 positions par machine couvrent le déplacement dans les deux sens. Aucun débordement sous la ligne du sol ou sur les bords du canevas de contrôle, aucune dérive au K.O. ou en mouvements réduits. Le tiers inférieur de la sentinelle reste fixe. Il s’agit d’un contrôle isolé du rendu et de son registre sur les sources du jeu.
