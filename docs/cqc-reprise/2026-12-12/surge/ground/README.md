# VEILBREAK · Appuis en défense

Les 80 tenues partagent les mêmes quatre états. La garde haute, l’accroupissement, la garde basse et le recul s’appuient chacun sur deux ombres de semelles. Le client lit des coordonnées précalculées dans `battle-ground.js`. Il conserve la hauteur debout comme référence, y compris pendant une flexion.

## Mesure et contrôle

Dans Chromium, `admit.mjs` charge les planches admises par `battle-defense.js` et mesure les pixels opaques au bas de chaque silhouette. Une bande étroite sépare les semelles du bas des manteaux. Son épaisseur varie selon les crans visibles et la différence de profondeur entre les pieds. La mesure doit retrouver un appui de chaque côté du pivot et une trace opaque à proximité de chaque centre. Un échec empêche la publication de la table.

Chaque appui définit le centre horizontal, la profondeur et le rayon en millièmes de la hauteur debout, suivis du pourcentage d’opacité. Le dessin utilise le repère du personnage avant la translation au coin supérieur gauche du sprite. Le retournement horizontal du personnage retourne également les ombres.

La vérification exécute quatre rendus par pose, avec deux hauteurs de personnage et les deux orientations. Elle vérifie la présence d’une ombre aux deux centres. Les tests Node examinent aussi la correspondance avec le cadrage de `VeilbreakPoses.draw`, la sélection en mouvement réduit et la restauration du contexte de dessin.

La planche `contacts.jpg` montre les dix agents et les huit familles de tenues. Elle juxtapose chaque pose et un agrandissement des appuis. `contacts.json` comptabilise tous les contrôles du lot.

## Reproduction depuis la racine du dépôt

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
node docs/cqc-reprise/2026-12-12/surge/ground/admit.mjs
node --test docs/cqc-reprise/2026-12-12/breakwater/ground/test.mjs docs/cqc-reprise/2026-12-12/surge/ground/test.mjs
```

L’option `--inspect` examine les planches disponibles pendant l’intégration. L’option `--write` renouvelle les coordonnées de défense et les deux preuves seulement après validation des 320 poses. Les mesures historiques du repos, des gestes et de la marche sont conservées.
