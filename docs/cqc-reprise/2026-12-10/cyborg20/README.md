# Lot de vingt châssis cybernétiques

Base : main `0ccfc081108b2d2844f9b9302fa187fe056c58e1`, après les huit présentations Beauty & Beast. Le suivi source est `../bb-nextgen/tracking/reconciliation.json` : 542 options standard, 549 avec Parallaxe, 380/381 profils. Les vingt couples UID/famille choisis sont réellement absents, y compris des options chargées à la demande.

Cette passe produit des costumes originaux inventés, inspirés du langage mécanique de Revengeance. Chaque corps conserve les signes distinctifs de son incarnation d'origine : visage, âge, proportions, couleurs et asymétries. Les artistes doivent dessiner un vrai châssis avec joints, actionneurs et tendons artificiels ; une recoloration métallique des vêtements ne suffit pas. Ces costumes ne sont pas présentés comme des tenues officielles.

Le contrat et les vingt identités exactes sont dans [input/selection.json](input/selection.json). Quatre producteurs prennent cinq personnages chacun et dessinent une pose statique indépendante dans chaque sens. Les PNG restent natifs et transparents, sans miroir ni agrandissement artificiel. La stature affichée, l'axe anatomique et les appuis au sol doivent rester cohérents avec les autres costumes. Les anciens sprites et animations sont conservés.

La cellule historique de The Fear conserve sa trace de refus. La demande explicite de l'utilisateur de réessayer les refusés permet une nouvelle tentative au même UID et dans la même famille ; elle ne permet ni de masquer l'identité, ni de transformer un refus en admission, ni d'effacer l'historique. Une paire nouvelle reste soumise à la même revue indépendante que les autres.

Étapes de livraison :

1. Références canoniques archivées et inspection de chaque dessin natif.
2. Revue indépendante de l'identité, du vrai châssis, des deux orientations et des mesures corporelles.
3. Admission des seules paires approuvées dans les moteurs existants, sans changer les règles de combat.
4. Inventaires frais, contrôles de sélection et de combat, suivi Excel cumulatif et conservation des feuilles antérieures.
5. Vérifications de compilation et d'intégrité, commit, PR puis publication autorisée.

Les vingt paires ont été dessinées, examinées indépendamment et admises : quarante PNG statiques natifs, sans miroir ni agrandissement. Le catalogue atteint 562 options standard et 569 avec Parallaxe ; les 542/549 précédentes sont conservées. Les profils restent 380/381. Dix-huit UID sont disponibles dans Core ; Zero et Sigint conservent leurs profils de soutien existants dans le Versus partagé. Aucun personnage ni costume officiel supplémentaire n'est créé.

| Groupe | Personnages et incarnations |
| --- | --- |
| a | The Fear, The End, The Fury, Volgin, Raikov — MGS3 PS2 |
| b | Vamp et Fatman — MGS2 ; Amanda — Peace Walker ; Big Boss — Ground Zeroes ; Jonathan — Portable Ops |
| c | Snake, Slasher Hawk, Marionette Owl, Pyro Bison, Black Arts Viper — Ghost Babel |
| d | Snake et Venus — AC!D 2 ; Campbell jeune — Portable Ops ; Major Zero et Sigint — MGS3 PS2 |

L'[avis d'art](qa/art-review.json) et son [supplément indépendant cyborg](qa/cyborg-policy-review.json) attestent les propriétés mécaniques et les codes personnels de chaque paire. Les anciennes policies restent intactes. Les références et limites de Jonathan PSP et de l'équipement GZ sont explicites. Les dimensions varient selon les sorties natives ; aucune définition UHD 4K, identité graphique absolue 1:1 ni animation nouvelle n'est certifiée. Les anciens dessins Original gardent leur statut de preuve antérieur.

La comparaison en combat réel a révélé un ancrage hérité incorrect de Jonathan Original. Seules les deux valeurs X du même frame droit, alias idle/jump, passent de 0.079051 à 0.428854 ; ce point correspond au datum natif 151,5 px déjà employé par la prévisualisation. Les PNG, pivot vertical, stature, autres poses, marche, direction gauche, châssis cyborg et règles de combat restent inchangés. Le [reçu de correction](admission/original-jonathan-origin-fix.json) documente l'intervention ; la [reprise navigateur](qa-browser/jonathan-pivot-fix-browser.json) confirme l'arrêt et le retour de marche sans décalage majeur. Les autres poses Original ne sont pas recertifiées.

La validation rassemble 725 tests Vitest et 230 tests natifs, soit 955 réussites. Les 55 cas ciblés de l'audit et les 25 cas de la revue indépendante sont inclus dans ce total, pas additionnés comme de nouveaux tests. La QA source couvre 152 sélections et équipements, quatre combats clavier sur ordinateur/mobile, et une reprise réelle de Jonathan après correction. Les routes compilées Shadow Ops et CQC sont vérifiées séparément. Les seules observations de réseau admises sont l'absence d'une icône favicon implicitement demandée et le réglage TLS des contextes QA privés pour les anciennes images publiques GitHub ; les erreurs JS, les assets CQC et les SHA natifs restent contrôlés strictement.

Le [bilan des vérifications](recovery/checks.json), la [revue du code](code-review/review.json) et les preuves dans `qa-browser/` et `compiled/` donnent les périmètres précis. Le suivi cumulatif conserve les vingt feuilles précédentes du classeur et ajoute cinq feuilles de châssis. Les vingt demandes de famille cyborg passent en couverture native confirmée : 2 179 → 2 159 manquants. Les 3 369 archives, les 17 admissions PW, les huit styles BB et les 97 preuves Original provisoires restent distincts et conservés. Le projet entier n'est pas déclaré terminé.

Les lacunes du monde sont suivies séparément dans [world-follow-up.md](world-follow-up.md). Leur inventaire n'est pas une admission de nouveaux stages ou de rigs.
