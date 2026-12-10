# Raccord des présentations MGS4

Les huit demandes concernent huit UID déjà distincts. `mgs4-nextgen` est une nouvelle présentation peinte de leur apparence MGS4 PS3 de 2008, et non une nouvelle tenue officielle. Chaque admission conserve le corps Original et ses animations. Cette passe ajoute une pose statique dans chaque sens ; elle ne fournit aucune nouvelle animation.

Le registrar est inclus après celui de Peace Walker dans les deux moteurs qui possèdent le registre des costumes : `core-v032.html` et `unified-versus-v055.html`. Les écrans qui embarquent le Versus utilisent ce même moteur. Ils n’ont pas besoin d’un second catalogue divergent.

| Entrée | Raccord vérifié | Périmètre |
| --- | --- | --- |
| Core | `CQC_PASS17_CORE_COSTUMES.applyActors` applique le costume au seul acteur privé correspondant. | Les quatre Beast existent dans le roster Core. Les quatre Beauty restent leurs UID archive, exposés par Versus ; aucun personnage n’est ajouté à Core. |
| Versus, entraînement | L’entrée réelle `prepareExternalPass10` transporte `costumes[slot]` et les choix mémorisés pour cet UID. | Les huit UID gardent leur identité et leur taille de référence. |
| Académie, Arcade, Opérations | Ces écrans lancent le Versus embarqué. Quand leur configuration ne précise pas de costume, son contrôleur utilise le choix mémorisé du même UID et du même côté. | Le raccord du moteur est testé. Aucun nouveau sélecteur de costumes n’est ajouté aux écrans de parcours. |
| Chroniques | Le contrôleur de sélection réel du Versus consomme le choix mémorisé. Les huit UID ont déjà une fiche et un parcours dans `CQC55_DATA`. | Les règles narratives ne sont pas réécrites ; aucun costume d’une autre incarnation n’est utilisé. |
| 2v2 | La réserve suit désormais son propre choix mémorisé pour le côté de son équipe ; le titulaire conserve son choix. | Sans choix valide, Original. Les deux groupes de préparation, la vérification des quatre corps, l’annulation et la restauration restent identiques. |
| Replays 2v2 et revanche | `reserveCostumes` conserve les deux choix de réserve. La lecture normalise toujours deux cases : Original pour un ancien enregistrement sans ce champ, un champ mal formé ou une case absente. | Un changement ultérieur des préférences ne modifie pas l’apparence des réserves enregistrées. Les deux tenues de titulaire restent dans le champ existant `costumes`. |

Les suites `test-bb-nextgen-costumes-20261210.mjs` et `test-cqc-p74-tag-team.mjs` exercent les fonctions réellement chargées par les moteurs. Elles vérifient notamment le transport externe, le contrôleur Chroniques, les acteurs Core, l’enregistrement puis la relecture des tenues de réserve, les deux groupes de préparation de quatre acteurs, l’annulation et la restauration des réserves. Les tests de géométrie vérifient hauteur affichée, centre du corps et plan d’appui dans les deux sens ; les ailes, poupées, tentacules ou le railgun ne servent pas de taille corporelle.

Le rapport d’art signe séparément les bornes verticales de stature et le rectangle corporel `[x,y,largeur,hauteur]`. L’intégration fournit au moteur ses quatre bornes attendues en prenant les horizontales dans ce rectangle et les verticales dans les mesures signées. Les valeurs signées originales restent dans le reçu. Sur les quatre vues Mantis, le pivot désigne un pixel de botte situé un pixel avant la borne exclusive de stature ; cette différence mesurée est conservée. Le test contrôle que la compensation du rendu place l’arête corporelle au plan d’appui, plutôt que de déplacer arbitrairement le pivot.

Le gel `runtime-evidence.json` rapporte 48 tests réussis, aucune exclusion, huit admissions et seize fichiers natifs conservés. Il distingue explicitement les contrôles Node du décodage et des parcours réalisés dans le navigateur, consignés par l’agent de QA dans un autre rapport. Ces images gardent leur résolution native ; aucune certification UHD n’est déduite d’un agrandissement.

Ces preuves de raccord n’attestent ni une nouvelle interface de garde-robe dans chaque parcours, ni la fidélité des animations, ni une validation graphique absolue 1:1. Les verdicts d’art et leurs limites sont conservés séparément dans le rapport indépendant. Un candidat sans paire approuvée ne devient pas une option de combat.
