# Admission des tenues Peace Walker

Cette passe ajoute **11 tenues officielles** à `core__snake_pw`, avec une pose native dans chaque direction. Les 15 autres propositions restent explicitement bloquées faute de preuve suffisante du motif ou de son attribution à Big Boss. Leurs dessins sont conservés hors du répertoire public dans les emplacements du reçu `held-relocations.json` ; ils ne sont ni sélectionnables ni préchargés.

Le registre `public/cqc/src/cqc-pw-completion-costumes-20261210.js` est inclus dans Core et Versus immédiatement après le registre précédent. L’API `CQC_PW_COMPLETION_COSTUMES_20261210` expose `requested:26`, `approved:11`, `accepted:11`, `blocked:15` et `pending:[]` après installation native. Les six tenues PW précédentes et les autres options restent intactes : 523 → 534 paires en configuration standard, 530 → 541 avec Parallaxe.

Les admissions portent sur White, Auscam, Tree Bark, DPM, Comrade, Guns & Jungle, Black, Yellow, Khaki, Swim Trunks et Naked. Leur incarnation reste celle de Peace Walker sur PSP en 1974. La nouvelle vue droite de Naked corrige la bandoulière de la proposition historique ; cette source historique n’est pas écrasée.

Chaque paire correspond aux SHA et à la géométrie du rapport indépendant `../qa/art-review.json`. Les vues opposées sont distinctes et ne sont pas obtenues par miroir. Les alias droits possèdent chacun leur propre chemin pour conserver les mesures de stature des différents cadres d’un atlas partagé. L’installation reprend la hauteur du corps natif et conserve le centre des appuis et le sol dans les aperçus.

La recherche d’un costume déjà admis exige le même UID, une provenance canonique et le même nom de tenue normalisé. Un ID occupé par une autre tenue reste en attente sans écraser l’option existante. Les clés de planification et les décisions HOLD ne créent aucune option de combat.

Les preuves locales sont :

- `approved-options.json` : les onze descripteurs compilés.
- `reviewed-bindings.json` : les vingt-deux vues, leurs SHA et leurs cadres signés.
- `held-relocations.json` : la conservation des quinze dessins exclus du runtime.
- `registration-readback.json` : le gel, les SHA des sources et les résultats de vérification.
- `wardrobe-ui-fix-readback.json` : le raccord du bouton Vestiaire aux options natives déjà admises, sans modification de la vérification cryptographique des tenues chargées à la demande.
- `wardrobe-label-readback.json` : le complément final qui affiche le nom du profil exact lorsque Core fournit seulement l’UID, avec « Opérateur » comme dernier recours.

`node --test scripts/test-pw-completion-costumes-20261210.mjs` passe **10/10 tests** : validation native réelle, non-régression des options, géométrie, stature, sélection, collisions, idempotence, conservation des archives et propagation des échecs de décodage dans les deux sens. Le double de transport ne remplace pas la QA de décodage dans un navigateur.

Le dialogue Vestiaire présente désormais les 25 choix PW disponibles : quatre descripteurs chargés à la demande et 21 options natives directes, dont les six tenues PW précédentes et les onze de cette passe. `node --test scripts/test-native-wardrobe-direct-options-20261210.mjs` passe **8/8 tests** ; les choix directs respectent le décodage, l’annulation, la sélection existante et la rétention des images choisies. Les quinze propositions bloquées restent exclues.

Le verdict artistique est `accepted_closest`. Cette admission ne certifie ni une fidélité absolue 1:1, ni une définition UHD native. Elle couvre des poses statiques ; les animations restent un travail distinct.
