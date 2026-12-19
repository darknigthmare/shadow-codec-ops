# Salon d’essayage · Saut et sprint

Dans **Mouvements**, l’onglet **Saut** suit la trajectoire verticale du combat. Les vignettes et les flèches du clavier permettent de s’arrêter sur les cinq dessins. Lecture reprend à la pose choisie. La lecture ralentie fonctionne à la moitié ou au quart de la vitesse normale. Sur les écrans très courts, la légende apparaît au-dessus du décor et le bouton « Pas à pas » reste accessible.

Sur une boucle de 40 instants à 60 Hz, la flexion occupe les instants 0 à 2, la montée 3 à 12, le sommet 13 à 21, la descente 22 à 33, la réception 34 à 37 et le retour en flexion 38 et 39. La position des pieds reprend la hauteur de simulation `max(0, 12.6 t − 0.36 t (t + 1))` rapportée à une stature de 170 unités, plus le repli des jambes. Le cadrage reste fixe du début à la fin du saut.

**Sprint** s’ouvre sur le dessin de pleine course. En lecture, la flexion dure trois instants, la course quatre et la reprise quatre. Cette dernière réemploie le dessin de reprise du geste léger de la tenue concernée. Le personnage reste centré pour l’inspection.

Le rythme du salon est indépendant du combat. La simulation, les déplacements et les collisions en arène restent sous le contrôle du moteur. Si la feuille complémentaire manque, Saut reste utilisable avec les dessins de montée, de sommet et de réception. Dans ce cas, Sprint affiche son indisponibilité et la tenue peut toujours être examinée dans les autres onglets.

## Vérification

Depuis ce dossier, avec les dépendances du projet et Chromium installé.

```sh
node test.mjs
node test.mjs --fallback
node checks.mjs
```

Le parcours Chromium ouvre chaque tenue depuis le menu. Il contrôle les vignettes et leurs légendes puis échantillonne une boucle complète de Switchback. La vérification utilise les rectangles et les transformations réellement soumis au canevas. Une horloge de test fournit 41 horodatages à la lecture pour inclure la première image du cycle suivant. La seconde commande simule une panne de chargement des planches complémentaires. Les contrôles de taille couvrent 11 formats, du 320 × 480 au 1366 × 768.

Les relevés [complet](checks.json) et [avec planches complémentaires indisponibles](fallback.json) sont renouvelés par l’option `--write` des deux premiers scripts. Le dernier script relit les contrôles et compare les empreintes des fichiers du salon sans navigateur. Les décomptes de vignettes portent sur les apparitions à l’écran. La flexion est commune aux deux onglets et la reprise existait déjà. Chaque tenue reçoit donc six dessins nouveaux.
