Le suivi du raccordement est gelé sur l’observation des registres du 10 décembre 2026 à 17 h 20 UTC. Il conserve les suivis précédents et distingue les variantes absentes du catalogue jouable des dessins historiques déjà produits.

Le [classeur](CQC_SUIVI_RACCORDEMENT_20261210.xlsx), le [JSON](reconciliation.json) et le [CSV](reconciliation.csv) rapprochent 3 048 cellules de familles originales, 3 369 lignes de poses historiques, les options actuelles et les sources récupérées. Le classeur contient 14 onglets.

Six tenues officielles Peace Walker sont maintenant jouables sous leurs identifiants `pw-*` : tuxedo, Sneaking Suit et Jungle Fatigues Navy Blue, Red, Green et Water. Elles ont chacune deux vues actuelles relues. Le registre standard passe de 517 à 523 options, et la route incluant Parallaxe de 524 à 530. Aucun ancien couple UID/costume n’a disparu. Le tuxedo officiel couvre aussi la famille de tenue de soirée prévue pour cette même incarnation ; son ancien dessin de gala inventé reste séparé. Les anciens cadres droits P50 et leur statut « review » restent des données historiques : les six admissions actuelles ont leurs propres dessins et preuves de chargement.

Le relevé P50 conserve 3 369 lignes : 382 Originals, 2 603 créations et 384 options officielles. Il sélectionne 3 335 sources de poses dans 1 279 PNG. Tous les cadres historiques sont orientés vers la droite. Un statut « review » ou une source vérifiée par empreinte ne constitue pas une admission au combat, une vue gauche, une animation, ni une certification de fidélité absolue.

Sur les 2 181 cellules de familles originales absentes du catalogue jouable après LOT4 :

- 2 173 ont un enregistrement de source dans P50, soit 2 166 cadres distincts dans 382 pages PNG ; les sept alias documentés ne sont pas de nouveaux dessins.
- Six conservent une garde historique.
- Deux sont signalées comme couvertes par leur Original cybernétique. Le SHA de Big Boss dans sa forme géante de Snake’s Revenge correspond au corps courant. La couverture historique de LQ-84 Fenrir reste à confirmer dans son composite natif actuel ; elle n’est pas déclarée comme une nouvelle admission.

Les 97 couvertures de style provisoires conservent leur état. Les 23 lignes officielles P50 encore sans source ne sont pas assimilées automatiquement à 23 nouvelles tenues distinctes : elles demandent des références et un rapprochement avec les options plus récentes. Le XOF de l’hôpital en 1984 reste une incarnation distincte du XOF de Ground Zeroes en 1975.

Les raccordements de consultation et du contenu original restent séparés du canon : Atlas avec 109 sources fixes, trois dossiers P71, et VEILBREAK accessible volontairement. VEILBREAK compte 107 PNG natifs, dont huit nouveaux éléments d’arsenal. Trois images de projectiles restent absentes après refus du service ; les états des objets restent ouverts hormis le piège armé et la plaque intacte. Aucune image de l’Atlas n’est comptée comme un nouveau stage ou rig canonique.

Le générateur `tools/build_tracking.py` demande le manifeste Web dérivé, le suivi LOT4, un instantané récent du registre et l’horodatage réel de l’observation. Il vérifie les deltas exacts et la correspondance des six identifiants historiques avec les six identifiants actuellement jouables. Les URL courantes immuables sont séparées de leurs anciennes adresses et de leurs commits d’origine, notamment pour les quatre sources Raiden P39 corrigées à SHA identique.

Les sources complètes P49/P50 restent au commit `c7e053d23055b65456700aba4abd68070d2c6077`. Les polygones de sélection complets restent dans leur manifeste immuable ; le suivi conserve cadres, pivots, dimensions et nombre de sommets sans dupliquer tous les contours. Aucune image n’est recadrée ou transformée par cet outil. Les pixels restent à leur définition native ; aucune certification UHD ou absolue 1:1 n’est déduite des noms de costumes ou des tailles de fichiers.
