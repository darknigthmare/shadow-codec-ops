# VEILBREAK · Appuis des coups bas

Le lot couvre les trois dessins du coup bas de chaque tenue et les trois dessins de l’esquive basse de Switchback. La planche `contacts.jpg` montre les dix agents et une ligne supplémentaire pour l’esquive. Les trois vues entières de chaque ligne conservent le même cadrage. Les détails voisins agrandissent les semelles.

## Calcul

Dans Chromium, `measure.mjs` charge les planches admises par `battle-low.js` et lit la transparence au bas des silhouettes. Le calcul tient compte de la hauteur debout, du pivot et du décalage horizontal de chaque dessin. Il rassemble les crans d’une semelle et cherche la séparation entre deux bottes proches sur les poses fléchies. Une ombre est admise seulement si des pixels suffisamment opaques existent au voisinage de son centre.

La préparation comporte deux appuis. Pendant l’extension, seule la chaussure d’appui au pivot reçoit une ombre, y compris si l’autre frôle le sol. Le retour peut comporter un ou deux appuis selon le dessin. Switchback conserve les deux appuis pendant son esquive. Quand les deux semelles se superposent visuellement, la séparation est estimée à partir du milieu de leur zone commune.

Les coordonnées, le rayon et l’opacité sont inscrits dans la table `low` de `battle-ground.js`. Les distances y sont exprimées en millièmes de la hauteur debout. Le client les applique dans le repère du personnage avant de dessiner la pose. Il ne relit aucun pixel pendant le combat.

## Vérification

Depuis la racine du dépôt, ces commandes relisent les mesures sans modifier les fichiers et testent les trois familles d’appuis.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
node docs/cqc-reprise/2026-12-12/riptide/ground/admit.mjs
node --test docs/cqc-reprise/2026-12-12/breakwater/ground/test.mjs docs/cqc-reprise/2026-12-12/surge/ground/test.mjs docs/cqc-reprise/2026-12-12/riptide/ground/test.mjs
```

Le contrôle Chromium vérifie 264 poses à deux hauteurs et dans les deux orientations, soit 1 056 rendus consignés dans `contacts.json`. Les tests Node examinent le cadrage du moteur, la correspondance avec les phases réelles du geste, les changements d’échelle, le mouvement réduit et la restauration du contexte.

L’option `--inspect` examine un lot incomplet en lecture seule. L’option `--write` reconstruit uniquement la table des coups bas et les deux preuves après vérification des 88 planches.
