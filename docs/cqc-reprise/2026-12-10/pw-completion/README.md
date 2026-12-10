# Peace Walker — continuation du vestiaire

Base : `main` au commit `e3335fe1e6640b09ee376da84163b6d8ae64adff`, après les PR 31 et 32. Cette passe reprend les 26 tenues encore absentes du catalogue jouable pour `core__snake_pw` : Big Boss/Naked Snake, 39 ans, 1974, Peace Walker PSP 2010. Les incarnations MGS3, Venom et Old Snake restent distinctes.

## Production et revue artistique

Les quatre groupes ont produit 26 nouvelles gauches et une nouvelle droite Naked. Deux premiers essais ont été remplacés pour corriger la prise du fusil ; leurs fichiers natifs sont conservés hors jeu. Les 29 demandes ont produit une image, sans refus pendant cette passe. Les anciennes sources droites restent intactes dans leurs archives.

La [revue indépendante](qa/art-review.json) distingue :

- 11 paires `approved` / `accepted_closest` : White, Auscam, Tree Bark, DPM, Comrade, Guns & Jungle, Black, Yellow, Khaki, Swim Trunks et Naked.
- 15 candidatures `hold` : Miller Uniform et trois tee-shirts sans attribution à Snake corroborée ; Leaf, Tiger Stripe, Choco Chip, Squares et les sept motifs du groupe C sans preuve visuelle PW assez précise.

Les captures et textures PSP ont permis de confirmer la teinte tan de Khaki et l’Auscam porté par Snake. La bandoulière de l’ancienne Naked était inversée : ses deux vues ont été redessinées. Les notices Konami et les textures extraites sont référencées dans les dossiers des groupes et [root-references](root-references/).

Les 52 géométries proposées ont été mesurées indépendamment : silhouette, deux appuis, stature et axe des pieds. Chaque sens possède son propre dessin ; l’œil couvert et les accessoires restent du même côté anatomique. La signature artistique limite les admissions aux 11 paires corroborées. Les dimensions natives et les réserves de fidélité figurent dans chaque reçu ; les poses sont statiques.

## Contrôle et reprise

Le nouveau registre est séparé des registres antérieurs. Ses options restent absentes tant que les deux SHA et leur géométrie ne sont pas signés. Les 11 admissions portent le catalogue à 534 options standard, ou 541 avec Parallaxe ; les 523/530 anciennes options sont conservées.

Le bouton Vestiaire réunit désormais les options directes déjà admises et les descripteurs natifs : les 25 choix PW y sont accessibles. Les descripteurs conservent leur priorité et leur vérification cryptographique. Les équipements directs attendent le décodage des deux sens, respectent l’annulation et protègent les images réellement choisies en cache. Le dialogue Core affiche le nom du personnage.

Deux lignes CSS corrigent le chevauchement du HUD sur les combattants du duel mobile. Les coordonnées du monde, le moteur et la caméra sont inchangés. Quatre configurations duel/2v2 et desktop/mobile ont été contrôlées avec mouvement et pause/reprise.

Les [912 tests](recovery/checks.json), le build et les [parcours compilés](compiled/entries.json) passent. L’[aperçu mobile du Vestiaire](compiled/mobile-wardrobe.json), les parcours [Core](qa/post-wardrobe-fix/final-ui-qa.json) et [Versus](qa-versus/wardrobe-after-fix-report.json) ont été contrôlés réellement. Les premières preuves et les reprises après correction restent distinctes. Le [suivi Excel](tracking/CQC_SUIVI_PW_20261210.xlsx) contient 15 onglets et conserve toutes les réserves.

- [Sélection des 26 demandes](input/selection.json)
- [Groupe A](group-a/handoff.json), [groupe B](group-b/handoff.json), [groupe C](group-c/handoff.json), [groupe D](group-d/handoff.json)
- [Revue des motifs du groupe C](group-c/source-research.json)
- [Générateur du suivi cumulatif](tracking/build_tracking.py), qui conserve le précédent gel
- [Reconstitution du manifeste](recovery/reconcile-runtime.mjs), avec le manifeste antérieur compressé et son SHA attendu

L’option P43 `pw-ut-n425g-white` reste conservée ; son attribution historique à Snake demande une confirmation indépendante. Ce doute de provenance ne constitue pas une preuve que l’option serait impossible dans le jeu d’origine.
