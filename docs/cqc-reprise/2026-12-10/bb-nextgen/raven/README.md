# Raging Raven et Raging Beauty — poses statiques Nouvelle génération

Deux UID distincts restent conservés : `core__raging_raven` et `archive__raging_beauty`. Le choix `mgs4-nextgen` redessine la même apparence canonique MGS4 PS3 de2008 dans une pose statique native ; ce n’est pas une nouvelle tenue officielle. Les originaux, animations et autres costumes ne sont pas modifiés.

Les quatre finales proposées figurent dans `handoff.json` : armure droite/gauche v1, Beauty droite v3 et gauche v2. Les deux orientations sont des dessins indépendants ; le lance-grenades reste tenu par la main droite anatomique. Trois essais Beauty antérieurs restent conservés, sans usage runtime. La QA art indépendante a demandé puis vérifié le remplacement des grosses semelles et cuffs inventés par les pieds intégrés fins de la combinaison.

`calls.json` conserve les7 appels image_gen, prompts, références, sorties natives, SHA et corrections. Aucun refus de modèle n’est survenu. Les PNG livrés sont des copies identiques aux fichiers `exec-*` du générateur ; aucune retouche bitmap, aucun miroir et aucun agrandissement artificiel.

`references/index.json` recense les références originales réellement vues : six captures ciblées du longplay PS3, deux captures de transition complémentaires, le rendu officiel Konami et les quatre anciennes feuilles à titre de continuité. Les captures sont décodées ponctuellement depuis la vidéo distante, sans téléchargement de la vidéo entière, modification des couleurs ou cadrage.

`geometry.json` et le script de mesure en lecture seule documentent dimensions, SHA, rect, pivots, axe du corps, stature et deux appuis. La stature exclut ailes, tuyau supérieur et boucle haute de queue de cheval. L’armure présente un idle en léger vol stationnaire avec ancrage virtuel ; la Beauty garde une stature humaine et deux semelles projetées. Les hauteurs d’affichage245/225 sont conservées.

Limites : apparence `closest_supported`, sans certification1:1 absolue, ni revendication UHD4K. Détails masqués, fins marquages, coutures et couleurs non calibrées restent reconstruits. Les PNG natifs comportent de faibles résidus alpha≤8 hors du contour principal ; une correction image_gen n’a pas entièrement retiré ce résidu. Le rect mesuré utilise le contour alpha>8 avec2px de marge, sans modifier le PNG. La QA de rendu doit vérifier sa visibilité en jeu avant publication.
