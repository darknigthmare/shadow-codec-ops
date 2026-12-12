# CQC · Train de fret et combats VEILBREAK

Cette mise à jour part de la fusion de la PR 35, commit `6bf0ea5ad853b07d6b14e2f1a8777ed0d0f782ce`. Le [classeur de suivi](tracking/CQC_SUIVI_AMBIANCES_20261212.xlsx) conserve les 25 feuilles du lot précédent et ajoute le bilan, les illustrations et les effets. Les [72 lignes du suivi](tracking/ajouts-20261212.csv) incluent des groupes et deux variantes hors jeu.

## Depuis Shadow Ops

Ouvrir **CQC Versus → Extras → VEILBREAK → Versus**. Les deux adversaires se font face devant le terrain sélectionné. Les flèches permettent de parcourir les vingt secteurs. Les dix portraits sont aussi visibles dans les dossiers. Le menu Pause affiche les techniques de chaque côté. Le réglage sonore persiste entre deux combats.

![Sélection de Latch et Breakwater dans le module de Shadow Ops](qa/shadow.jpg)

- Chaque secteur a son animation, par exemple des reflets, des précipitations ou des éclairages. Le mode de réduction des mouvements et la pause agissent sur les effets. Les vingt fonds peints restent à séparer en plans natifs.
- Les effets visuels distinguent les impacts, les gardes et les déplacements. Trois [effets de vol](projectiles/README.md) complètent les 40 fiches illustrées de l’arsenal. Les trois concepts d’objets physiques restent ouverts. Le suivi conserve les refus antérieurs.
- Le jeu synthétise 26 sons de combat avec Web Audio et limite la polyphonie à douze voix. La validation couvre les signaux et le comportement du mixeur. Une écoute sur plusieurs appareils reste à faire.
- Les [dix portraits](portraits/admission.json) partent des sprites des agents. Les PNG et les WebP mesurent 1 254 × 1 254. La [revue](portraits/review.json) décrit les détails interprétés et les essais de cadrage.
- Les corrections portent aussi sur la hauteur des machines accroupies, le chargement du combat, le résultat en local et les commandes mobiles.

![Entraînement contre Stilt-04 dans le navigateur mobile simulé](qa/touch-844x390.png)

## Train de fret

Dans **Versus**, choisir **Commencer**, chercher « Train de fret » et sélectionner **AC!D 2**. Le [décor](train/README.md) comprend six plans de 1 672 × 941, dont trois défilent à des vitesses distinctes. Le toit reste fixe sous les pieds. La pause arrête le défilement dans Core et Versus. Les commandes en paysage encadrent la zone de combat et la touche Pause laisse le chronomètre visible.

![Combat par équipes sur le train, avec relais et assistance](qa/versus-duo-844.jpg)

Les décors et portraits sont des adaptations illustrées. La fidélité absolue 1:1 et la résolution UHD native ne sont pas certifiées. Les 2 159 demandes de dessins de costumes du précédent inventaire restent au [suivi](tracking/README.md).

## Vérification

Les [résultats](qa/verification.json) distinguent les 725 tests Vitest et les 259 tests Node des parcours Chromium. Les contrôles du manifeste ont retrouvé les 3 518 chemins d’origine et 24 nouveaux fichiers. Les 499 références externes sont inchangées. Le contrôle porte sur l’inventaire et les fichiers locaux. Il ne garantit pas la disponibilité permanente de ces URL.

La compilation locale a utilisé TypeScript et Vite. Pour économiser l’espace disque, les ressources immuables de `public/cqc/assets` ont été liées physiquement dans `dist` et le reste de `public` a été copié avant Vite. Le contrôle PWA et la vérification des 3 542 fichiers CQC dans les deux répertoires ont réussi. La configuration de compilation du dépôt reste inchangée.

Après une compilation ordinaire, lancer les vérifications navigateur avec Chromium installé pour Playwright, ou définir `CQC_BROWSER_PATH` vers un exécutable local.

```sh
CQC_TEST_DIST=1 npm run cqc:originals:browser
CQC_TEST_DIST=1 npm run cqc:versus:browser
```

- [Portail](qa/portal.json) et [entrée depuis Shadow Ops](qa/shadow.json). Deux des quatorze scénarios du portail simulent des messages de progression. Ils ne comptent pas comme des victoires jouées.
- [Entraînement et duel local](qa/compact.json) sur cinq formats simulés. Le duel au clavier utilise une horloge accélérée.
- [Effets de vol](qa/flights.json) contrôlés dans douze actions du moteur et [commandes Versus](qa/versus-touch.json) contrôlées dans huit configurations, solo et équipe. Ce dernier parcours dessert les fichiers locaux et bloque les requêtes distantes.
- Les essais de référence Core et Versus conservés avec le train ont toléré les erreurs de certificat des miniatures distantes dans leur seul contexte de test. Aucun réglage de sécurité du jeu n’a changé.
