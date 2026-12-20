# Ressac · Les otages de la Big Shell

[Voir les entrées et les retraits en 16 secondes](selection.mp4) · [Consulter les animations dans Excel](../registre/CQC-Animations-20261214.xlsx) · [Télécharger le bilan interactif](Progression.html)

## Du choix au duel

Dans le Versus, cherchez **Ames** ou **Johnson**, puis changez de combattant pour observer l’entrée et le retrait. Richard Ames s’arrête à couvert et marque deux battements de pouls. James Johnson attend un instant derrière sa garde avant de finir son avancée. Les entrées durent respectivement 1,925 et 1,9 seconde. Le choix rapide et l’option de réduction des mouvements restent disponibles.

Les 382 profils combinent leurs gestes avec 13 trajectoires. Lorsque la pose change, le moteur recale le corps sur l’axe du portrait au repos et les appuis sur le sol. Il conserve l’échelle de la tenue. Le déplacement prévu par la chorégraphie s’ajoute à cette correction. Le dessin du lit de l’épilogue reste visible pendant la sélection. La version debout reste réservée au combat.

## Mesures à 1 440 × 900

Le contrôle mesure les pixels opaques des deux côtés après avoir soustrait le déplacement volontaire. Chaque vue correspond à une tenue dans un sens. Une pose est comptée une seule fois dans cette vue même si elle revient plusieurs fois.

| Lot | Vues avec gestes | Poses de sélection distinctes affichées | Décalage horizontal moyen à la taille | Écart maximal au sol |
| --- | ---: | ---: | ---: | ---: |
| Sillage avant correction | 20 / 24 | 40 / 60 | 25,15 px | 1 px |
| Sillage après correction | 24 / 24 | 56 / 60 | 1,27 px | 1 px |
| Ressac | 24 / 24 | 48 / 48 | 1,10 px | 1 px |

La pose accroupie du Navy SEAL Furry mesure 391 px de large et la marche de Scott Dolph Metal Gear 378 px. Dans un cadre de 358 px, ces deux poses gardent le repos dans les deux sens pour éviter une coupure ou un changement d’échelle. Elles restent disponibles en combat. Le plus grand écart à la taille atteint 11 px dans Sillage et 16 px sur le quadrupède de Johnson.

Les 764 portraits d’origine et 278 vues de tenues contrôlés au repos tiennent dans leur cadre, pieds au sol. Après prise en compte de leur stature, 333 des 340 profils humains restent à ±10 % de la référence. Les sept autres sont réduits pour loger leur silhouette entière. Le cadrage J1 et J2 a aussi été vérifié sur 374 vues de 17 tenues à onze résolutions.

## Douze créations avec leurs gestes

![Les six tenues de Richard Ames et les six du président James Johnson en combat](tenues.jpg)

Les deux profils passent chacun de 2 à **8 apparences animées sur 8**. Chaque tenue conserve son dessin de repos et gagne six poses que les commandes combinent selon leur préparation, leur phase active et leur reprise. Les deux styles Rétro suivent les dessins du vestiaire, avec un trait plus fin pour Ames et des pixels plus marqués pour Johnson.

Les douze duels croisent chaque famille de tenues en inversant les côtés. Les dix commandes de chaque combattant donnent **240 exécutions** et **1 608 contrôles** de la pose affichée. Les deux sens cumulent 11 688 images de simulation. Le test des gestes de présentation et de match couvre 240 séquences, puis les mêmes 240 avec les mouvements réduits.

| Apparences avec gestes | Avant | Après | Au repos seulement |
| --- | ---: | ---: | ---: |
| Origine | 382 | 382 / 382 | 0 |
| Créations OC | 814 | 826 / 2 643 | 1 817 |
| Officielles ou adaptées | 169 | 169 / 415 | 246 |
| Total | 1 365 | 1 377 / 3 440 | 2 063 |

Le total inclut les machines articulées. **109 profils sur 382** ont des gestes pour toutes leurs apparences. Le [rapprochement avec les candidatures de décembre](rapprochement.md) identifie les tenues officielles déjà recensées et trois correspondances à vérifier pour Peace Walker.

## Vérification depuis la racine du dépôt

Les contrôles de rendu utilisent Chromium. La dernière commande vérifie le classeur avec openpyxl.

```sh
D=docs/cqc-reprise/2026-12-14
node "$D/ressac/appuis.mjs"
node "$D/ressac/planches.mjs"
node "$D/ressac/versus.mjs"
node "$D/ressac/duels.mjs"
node "$D/ressac/gestes.mjs"
node "$D/sillage/parcours.mjs"
node "$D/sillage/cadrage.mjs"
node "$D/sillage/rapide.mjs"
node "$D/prisme/stature.mjs"
python "$D/ressac/rapprochement.py" --check
```
