# Revue des repères

La première mesure prenait le milieu de tous les pixels solides sur la dernière ligne de chaque semelle. Quatre semelles comportaient un intervalle transparent à cet endroit ; le pixel arrondi du milieu ne dépassait donc pas alpha128. La mesure finale choisit le pixel alpha>128 le plus proche de ce milieu sur la même ligne. Toutes les coordonnées Y, le sol, l'axe du bassin et les pivots restent identiques. Les PNG ne changent pas.

Pour Hawk, la stature initiale incluait les mèches isolées très hautes, à Y5 et Y9. À la demande de la revue indépendante, les repères finaux utilisent le sommet visuellement annoté de la masse crânienne principale : Y55 à droite et Y80 à gauche. Les `headMeasurementROI` et `headCoreAnnotation` enregistrent cette convention. Les mèches complètes restent dans le PNG et dans le rect global avec sa marge de trois pixels ; seuls `bodyHeight`, `bodyBounds` et le haut de `previewStatureBounds` excluent ces débordements. Sol et axe ne bougent pas.

Les captures navigateur avec grille native `geometry-hawk-*-head.png` et `geometry-pyro-*-head.png` documentent la distinction entre cheveux, tête et équipement dorsal. Ce sont des captures de contrôle ; aucun pixel des sources n'a été modifié.
