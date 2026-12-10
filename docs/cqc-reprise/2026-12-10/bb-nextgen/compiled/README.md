# Contrôle de la compilation — entrées CQC

**PASS : quatre parcours et huit aperçus équipés.** Les deux routes `/?module=cqc` et `/cqc/` ont chacune été ouvertes depuis la compilation servie sur HTTP8340, en 1440 × 1000 puis en 390 × 844. La navigation utilise les vrais boutons Versus et de lancement du front. Le contrôleur de sélection existant choisit uniquement les identités : Raging Raven J1 et Raging Beauty J2.

Chaque parcours ouvre les deux vestiaires visibles, choisit `Nouvelle génération`, vérifie l’aperçu puis clique réellement sur **Équiper**. L’aperçu ne modifie pas le choix avant ce clic. Les sources `drawImage` après la sélection correspondent exclusivement au PNG approuvé du bon UID et du bon sens : droit pour J1, gauche pour J2. Les SHA256 reçus par HTTP et les rectangles source correspondent au rapport d’art signé ; aucun facteur de miroir négatif ni image de remplacement n’est observé dans ces aperçus. Les deux contrôles de costume visibles affichent ensuite `mgs4-nextgen`.

Les catalogues chargent 8 admissions B&B, 11 Peace Walker, 6 réconciliées et 128 du lot 4. Les 380 profils et l’union standard de 542 variantes sont présents. Les 614 entrées stockées dans le catalogue brut ne constituent pas le décompte des variantes jouables de ce périmètre. Aucun débordement horizontal n’est constaté aux trois niveaux de document, ni exception JavaScript ni réponse HTTP en échec.

Les quatre captures jointes ont été inspectées visuellement : dialogue, aperçu entier et boutons Annuler/Équiper visibles, y compris dans l’entrée Shadow Ops mobile. Le navigateur privé est fermé. Le [rapport des parcours](built-entries.json), le [contrôle des fichiers compilés](input-integrity.json) et le [reçu signé](receipt.json) conservent les mesures.

Le premier essai s’est arrêté avant l’application : le serveur préexistant répondait sans contenu et a été relancé par son propriétaire. Deux assertions du script privé ont ensuite été corrigées : le compteur utilisait la somme du catalogue brut ; l’observateur d’images commençait avant le clic réel et pouvait inclure l’option initiale légitime du dialogue. Les journaux bruts restent conservés. Le parcours complet final passe les quatre cas.

Ce contrôle porte sur la compilation locale et le vestiaire visible. Il ne remplace pas une vérification de production, n’affirme pas une victoire de campagne et ne certifie ni les animations, ni une fidélité absolue 1:1, ni une résolution native UHD. Aucun portrait masqué sur mobile n’est utilisé comme assertion d’affichage.
