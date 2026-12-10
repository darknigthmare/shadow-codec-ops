# Vérification Versus et Vestiaire PW

Les reçus finaux sont `browser-report.json` et `wardrobe-after-fix-report.json`, tous deux **PASS**. Leurs empreintes de sources distinguent les sélections initiales, le correctif d'alias et les vérifications ciblées après correction du HUD mobile et du Vestiaire.

- 22 sélections réelles à deux slots : les 11 tenues sur chaque largeur, 1440 et 390 px. Les 22 PNG utilisés ont été récupérés dans le navigateur, digérés et comparés aux SHA, rectangles, pivots, appuis et statures de la revue artistique indépendante. Les appels Canvas observés utilisent les sources des deux orientations sans réflexion horizontale.
- Quatre combats desktop initiaux puis deux contrôles ciblés après correction, desktop et mobile. Déplacement, attaques et changement de face proviennent des touches réelles. Le déplacement existant de Psycho Mantis permet le croisement ; aucune position ni aucun état de combat n'a été injecté. Le retour passe par Échap puis le bouton de sélection du menu pause.
- Le dernier combat mobile a son canvas entre y342,3 et y561,7, sous le HUD y46–166. La capture a été ouverte et inspectée : les combattants sont visibles. Les grands portraits latéraux de sélection sont intentionnellement masqués à 390 px ; les contrôles de costume mobiles sont ceux réellement utilisés.
- Quatre parcours du vrai bouton **Vestiaire**, J1/J2 sur les deux largeurs : les 11 nouvelles tenues et les six de la passe précédente sont présentes, les 15 réserves absentes. Auscam affiche réellement sa droite pour J1 et sa gauche pour J2 ; le bouton Équiper met à jour le modèle sélectionné.

`wardrobe-report.json` et les captures `vestiaire-1440.png` / `vestiaire-390.png` documentent le défaut avant correction. Le premier combat mobile sans suffixe `layout-fixed` documente également le HUD qui cachait le personnage avant correction.

Les reçus `first-scenario-attempt.json` et `command-retest-attempt.json` conservent les essais de mise au point du harnais : le saut normal PW ne franchit pas le seuil vertical de séparation existant ; une direction relâchée avant le tick lançait le spécial neutre de Mantis. Ces délais ne sont pas déclarés comme des défauts des costumes. Une capture temporaire remplacée est explicitement marquée indisponible dans le premier reçu ; son ancien hash ne représente pas une capture courante.

Aucune erreur JavaScript, requête échouée, réponse HTTP en erreur ou exception TLS n'est présente dans les parcours finaux. Les contrôles 2v2 sont consignés par le reviewer dans son propre reçu. Ces essais n'attestent ni toutes les animations, ni une campagne entièrement gagnée, ni un replay complet, ni les gestes tactiles sur un appareil physique.
