# Shadow Codec Ops — Bible générale du jeu

**Version documentaire 1.0 — 13 décembre 2026**  
**Dépôt :** `darknigthmare/shadow-codec-ops` — référence principale : `main`.

Cette bible rassemble le concept principal, les systèmes de progression et les règles de liaison entre modes. Le dépôt possède déjà une bible spécialisée **CQC Versus Legacy**, retrouvée sur la branche `codex/cqc-p61-missing-static-sources-20261125` ; elle reste la référence du jeu de combat et n’est pas remplacée ici. Le README, les contrats Side Ops et les documents CQC décrivent des états et livraisons datés : cette synthèse n’atteste pas une nouvelle exécution des parcours ni une fidélité visuelle certifiée. [S1][S2][S3][S4]

## 1. Concept

**Shadow Codec Ops est une anthologie tactique qui relie infiltration et action 2D, communications Codec, entraînement VR et découverte d’archives dans une progression commune.** Le joueur choisit un contexte d’opération, comprend une situation grâce au renseignement, agit sur le terrain, puis retrouve les conséquences dans le débriefing et les dossiers débloqués. [S1]

L’identité repose sur les univers, époques et incarnations Metal Gear référencés par le projet. Les opérations originales sont des simulations ou adaptations explicitement identifiées. Une présentation inspirée d’un jeu précis ne transforme pas automatiquement une mission créée pour Shadow en mission officielle de cet opus.

Les échanges retrouvés de juillet 2026 rattachent bien ce dépôt aux Side Ops, au Codec et aux VR Missions. Ceux de novembre confirment l’exigence de fidélité par opus, la complétion des références et la séparation entre sources artistiques et intégration jouable. Cette bible reprend ces intentions lorsqu’elles sont corroborées par les documents du dépôt.

## 2. Piliers

1. **Renseignement utile.** Le Codec, les signaux, les cassettes et les dossiers apportent contexte, pistes et progression liés aux missions.
2. **Infiltration lisible.** Observation, posture, lignes de vue, bruit, couverts et dernières positions connues donnent au joueur des décisions compréhensibles.
3. **Fidélité située.** Une incarnation possède une édition, une époque, un équipement et des sources cohérents ; les adaptations gardent leur statut.
4. **Progression reliée.** Réussites, ranks, renseignements et déblocages alimentent une campagne dont les récompenses ne se répètent pas accidentellement.
5. **Modes à fonction claire.** Les outils de création, l’expérience principale et CQC conservent leurs usages et leur persistance propres. [S1][S2][S3]

## 3. Architecture de l’expérience

| Surface | Rôle dans le projet | Limite de conception |
| --- | --- | --- |
| Campaign Ops | Relier opérations, contacts, VR, cassettes et Lore | Les prérequis du graphe restent distincts du sélecteur libre. |
| Side Ops | Infiltration/action latérale, objectifs, boss et extraction | Une adaptation 2D ne revendique pas toute la géométrie des jeux d’origine. |
| Codec Simulator | Appels, sujets, mémoire, contexte et signaux | Fréquences documentées et canaux de simulation restent identifiés. |
| VR Missions | Défis courts, maîtrise, records et récompenses locales | Les règles de chaque catégorie restent explicites. |
| Tape Archive / iDroid et Lore | Consultation, découverte, transcriptions, notes | Une illustration ou lecture simulée n’est pas une preuve d’audio intégral. |
| CQC Versus Legacy | Jeu de combat autonome également intégré | Ses règles, sa bible et ses sauvegardes gardent leur périmètre. |
| Atelier | Studio, Director, Mission Builder, Campaign Builder | L’édition ne doit pas intercepter une commande de jeu. |

Cette organisation reformule les modules documentés ; elle ne prétend pas que chaque recommandation de navigation est déjà appliquée. [S1][S3][S5]

## 4. Boucle principale

La boucle de campagne est :

**Choisir une opération disponible → lire le briefing → préparer l’opérateur → explorer et agir → remplir les objectifs → extraire → lire le résultat → utiliser les déblocages.**

Le Codec accompagne le contexte et les événements. L’exploration peut révéler renseignements, accès et secrets. Le résultat distingue réussite obligatoire et maîtrise facultative. Le joueur peut ensuite poursuivre le graphe, rejouer une mission pour améliorer son rank ou consulter les nouvelles archives. [S1][S2]

Le noyau Side Ops documente déplacement, saut, accroupissement, SOCOM, munitions, vie, ration, chaff et CQC non létal. Gardes, caméras, projecteurs, keycards, portes, boss et extraction donnent une structure matérielle à l’objectif. Dock Infiltration et Tanker Hold Sabotage restent des opérations nommées du projet ; l’anthologie élargit ce socle avec des théâtres par époque. [S1]

L’échec mène à un résultat et à une reprise selon les règles de la mission. Les récompenses d’une première réussite sont attribuées une fois, même si les scènes de résultat ou de narration sont rouvertes.

## 5. Infiltration, alerte et combat

Le système distingue **NORMAL, SUSPICION, ALERT, EVASION, CAUTION et MISSION FAILED**. La suspicion indique sa cause : garde, caméra, projecteur, bruit, tir ou CQC observé. L’alerte persistante peut amener des renforts ; le score de furtivité et le résultat rendent ces conséquences visibles. [S1]

Les gardes du runtime partagé patrouillent, enquêtent, cherchent, visent, tirent, rechargent ou sont neutralisés. Orientation, hauteur, posture et obstacles influencent la détection. La dernière position connue et un bruit récent orientent la recherche ; une alerte globale ne révèle pas automatiquement un joueur caché. Les obstacles pertinents bloquent aussi les tirs. [S2]

Le combat conserve des occasions de réponse : préparation annoncée, chargeur fini, récupération et possibilité de rompre une ligne de vue. Les boss documentés suivent acquisition, préparation, attaque et récupération, avec phases liées à leur état. Ces règles fournissent une base tactique 2D ; elles ne certifient pas une reproduction exhaustive des IA originales.

Chaque interaction doit garder un contrat clair : portée, cible, coût, moment d’impact, effet et retour visuel/sonore. Un objet dessiné comme couverture doit avoir une relation cohérente avec collision et visibilité. Une animation d’attaque doit correspondre à la fenêtre d’effet. [S2][S5]

## 6. Missions et level design

Le contrat Tactical Anthology décrit douze théâtres, chacun avec reconnaissance et assaut, soit 24 opérations de base. Le README et la feuille de route mentionnent ensuite des ajouts Peace Walker. Ces nombres sont des périmètres documentaires successifs, pas une mesure de durée ni un inventaire exhaustif actualisé par cette bible. [S1][S2][S6]

Les théâtres de base relient approche, accès, surveillance, rencontre et extraction. Les reconnaissances demandent notamment deux renseignements sur trois ; les assauts en demandent un et exigent la neutralisation du boss. La carte d’accès précède la porte verrouillée. Les variantes VR imposent leurs trois nœuds. Les défis facultatifs — absence d’alerte, toutes les caches, rapidité, non-létalité ou absence de dégâts — ne bloquent pas une extraction autrement valide. [S2]

Le cahier de refonte du 9 septembre formule une cible plus approfondie : véritables sous-zones connectées, voies d’accès distinctes, raccourcis, élévations plausibles et interactions qui changent les choix. Son parcours de référence Shadow Moses et sa durée de découverte envisagée sont des propositions de travail, pas des niveaux ou durées revalidés ici. [S5]

Les props doivent annoncer leur fonction : décor, obstacle, couverture, passage, interaction, danger, destruction ou objectif. Leur époque, ancrage, collision et états restent cohérents. Les scénarios ne gagnent pas en diversité par un simple changement de couleur ou de points de vie.

## 7. Codec, signaux et identité des époques

Le Codec dispose de contextes de jeu, chapitre, mission et personnage. Ils règlent la disponibilité des contacts, les fréquences partagées et les sujets. Appels entrants, priorités, acceptation, refus, mémoire, historique et conversations déjà entendues participent à une communication persistante. [S1]

Le joueur peut chercher des signaux, isoler une porteuse, décoder un message et conserver des notes ou renseignements. Les familles documentées comprennent codeword, séquences de fréquences, checksum et clés de contexte. Les interceptions peuvent ouvrir de nouveaux contacts ou échanges.

Les présentations MSX, MGS1, MGS2, MGS3, MGS4, Peace Walker et MGSV ont leurs règles visuelles et fonctionnelles. Radio, Codec vidéo, dossiers MSF, iDroid et cassettes conservent leurs différences. Une fréquence inventée ne doit pas être présentée comme canonique ; un dialogue original cohérent avec le lore reste étiqueté comme tel. [S1][S5]

Un appel ne suspend pas universellement le jeu : le contrat des opérations de l’anthologie précise des transmissions non bloquantes. La pause manuelle et les appels réellement bloquants doivent donc être distingués dans les commandes et les indications. [S2]

## 8. Campagne, progression et économie

Le README décrit une campagne intégrée **Legacy Signal**, reliant Shadow Moses, le Tanker et un chapitre final à doctrine exclusive. Campaign Ops utilise prérequis, conditions combinées, ranks minimums, nœuds facultatifs, branches et fins. Briefings, débriefings, événements, variables persistantes et galerie des conclusions donnent une continuité à ce graphe. [S1]

Les ressources documentées sont Command Points, Intel, Supplies et Credits, auxquelles s’ajoutent XP, niveau opérateur, badges et performances. Les premières améliorations permanentes portent sur les ressources de départ telles que munitions SOCOM, ration ou chaff. Les coûts et récompenses exacts restent dans les données de campagne.

La progression relie des déblocages de contacts, tapes, VR, missions et Lore. Une récompense et la mutation narrative associée sont validées au même événement de réussite ; leur représentation ensuite rejouée n’applique pas de nouveau l’effet. New Game+ et les fins découvertes suivent les règles de sauvegarde existantes. [S1]

La rejouabilité recherchée vient de l’approche tactique, de la maîtrise et de décisions différentes. Les seuils de challenge chronométré ne doivent pas servir à annoncer artificiellement une durée de campagne.

## 9. VR, archives et création

Les VR Missions couvrent Time Attack, No Alert, Weapon Training, CQC, Surveillance et Boss Challenge. Les résultats suivent temps, précision, échecs, rank et records locaux ; certains déblocages de cassettes et badges dépendent réellement de ces réussites. La sélection, le lancement jouable et l’évaluation doivent former un parcours complet. [S1]

Tape Archive propose catégories, progression, favoris, notes et transcriptions. La base Lore relie personnages, organisations, lieux, missions, objets et systèmes, avec recherche et distinction entre canon, simulation, gameplay et contenu custom.

Les outils locaux permettent d’écrire des conversations, des séquences à embranchements, des missions et des campagnes exportables. Leur intérêt est de produire et tester du contenu cohérent. Un champ d’éditeur, une entrée de catalogue ou une prévisualisation ne suffit pas à compter une mission livrée. [S1][S5]

## 10. CQC Versus Legacy et sa bible existante

CQC est accessible dans Shadow et directement via sa distribution autonome. Le document d’intégration décrit un même runtime de duels, entraînement, chroniques, arcade, opérations et autres parcours conservés, avec chargement lors de l’ouverture du module. [S3]

Sa bible spécialisée couvre identité des incarnations, règles, movesets, roster, routes narratives, associations de sources, arènes, boss et critères d’admission. **« La ligne effacée »** y figure comme proposition de campagne CQC distincte de Legacy Signal et des histoires individuelles. Ses chapitres et plans écrits ne sont pas assimilés automatiquement à des scènes jouables. Les continuations plus récentes gardent leurs propres preuves et limites. [S4]

Le catalogue Atlas de `main` renvoie explicitement à la branche contenant cette bible. Le lien doit rester visible tant que les documents ne sont pas réunis dans la même branche. Cette synthèse ne fusionne aucune branche et ne réécrit pas les données CQC.

Les sauvegardes CQC restent isolées de Shadow. Les vues embarquée et indépendante sur la même origine partagent leur progression CQC ; le changement d’origine utilise l’export/import prévu. Les ressources CQC mises en cache à la demande ne constituent pas une installation hors ligne complète de toutes ses scènes. [S3]

## 11. Direction visuelle, son et fidélité

Le projet cherche des identités reconnaissables par édition : silhouettes, tenues, armes, interfaces, palettes, lieux et comportement. Les créations originales ou adaptations gardent une provenance explicite. La cible de fidélité 1:1 retrouvée dans les demandes de l’utilisateur n’est pas une certification automatique obtenue par comptage d’images. [S4][S5]

La composition 2D doit séparer décor lointain, architecture, monde jouable, props et avant-plan. Les éléments du gameplay restent dans le même référentiel que les collisions ; la profondeur décorative ne doit pas déplacer un objet interactif par rapport à son point d’effet. Le cahier de refonte fournit des critères de raccord et de comparaison, à appliquer au périmètre réellement modifié. [S5]

Pour le son, distinguer média disponible, lecture simulée, transcription, synthèse éventuelle et mixage entendu. Les appels doivent rester intelligibles, les priorités sonores cohérentes et les volumes accessibles. Le contrôle d’un fichier ou du build ne remplace pas l’écoute en situation.

## 12. Interface, accessibilité et sauvegardes

La cible du cahier de refonte privilégie Continuer, Nouvelle partie, Codec et Missions, avec archives, options et outils à des places compréhensibles. Le HUD expose vie, équipement, alerte et objectif utile ; les détails peuvent rester contextuels. Cette intention conserve tous les outils tout en clarifiant l’entrée dans le jeu. [S5]

Le README documente remappage clavier, support manette, HUD tactile, mouvements et flashs réduits, contraste, texte agrandi et navigation au clavier. Leur couverture doit être vérifiée par mode et par état : une option globale n’établit pas à elle seule une recette de tous les modules. [S1]

Les trois slots de campagne et les slots Codec conservent leurs usages. Import/export, migration des anciennes données et gestion des erreurs doivent protéger les identités, branches, performances et récompenses. Un résultat de mission, une narration ou une reprise ne doit pas attribuer deux fois un même gain.

## 13. Plan de travail et validation

Cette bible retient l’ordre de travail du cahier existant, sans recréer un calendrier de production :

| Chantier | Résultat attendu | Preuve utile |
| --- | --- | --- |
| Source de vérité | Version et artefact précisément identifiés | Commit, manifeste, données et limites de validation. |
| Entrée de jeu | Lancement et reprise accessibles | Parcours menu → mission → pause → retour au jeu. |
| Tranche Side Ops | Infiltration, accès, conséquence, boss et extraction cohérents | Partie réelle avec collisions, alertes et checkpoints observés. |
| Codec par édition | États et commandes raccordés à leur référence | Comparaisons d’attente, appel, mémoire, dialogue et fin. |
| Progression commune | Récompenses et branches persistantes | Reprise, répétition, import et anciennes sauvegardes. |
| CQC | Continuité avec sa bible propre | Admission par mode, personnage, scène et transition. |
| Livraison | Disponibilité réelle des packs et médias | Parcours en ligne/hors ligne sur les plateformes annoncées. |

Les tests automatiques, la compilation, la qualité artistique, le confort de contrôle et la durée sont des validations différentes. Une fonctionnalité est complète avec ses données, assets, états, entrées, conséquences et parcours effectivement vérifiés. Cette rédaction n’a réexécuté aucun des résultats historiques cités par les sources.

## 14. Références et hiérarchie documentaire

- **[S1]** [README](../README.md) — modules, concept, progression, commandes et états historiques.
- **[S2]** [Side Ops — Tactical Anthology](SIDEOPS_TACTICAL_ANTHOLOGY.md) — objectifs, IA, couverts, progression et portée des simulations.
- **[S3]** [Intégration CQC](CQC_INTEGRATION.md) — périmètre autonome/embarqué, sauvegardes et cache.
- **[S4]** [Bible CQC Versus Legacy existante](https://github.com/darknigthmare/shadow-codec-ops/blob/codex/cqc-p61-missing-static-sources-20261125/docs/cqc-bible/README.md) — branche spécialisée ; [Atlas présent dans main](../public/cqc/data/cqc-p63-source-atlas.json).
- **[S5]** Cahier antérieur retrouvé **REFONTE_SHADOW_CODEC_OPS_CODEX.md**, daté du 9 septembre 2026 : audit et cibles de refonte fondés sur l’état de septembre, à relire avant de traiter ses constats comme actuels.
- **[S6]** [Feuille de route](../PROJECT_ROADMAP.md) et [exigences de fidélité](../UNIVERSE_FIDELITY_REQUIREMENTS.md).
- Historique retrouvé : suivi du dépôt en juillet 2026, puis demandes de complétion Bible/Atlas et fidélité par opus des 25–27 novembre 2026. Aucune conversation brute n’est reproduite.

Les données et contrats détaillés restent les références d’exécution. Les inventaires datés doivent conserver leur date ; chaque évolution actualise le périmètre concerné sans convertir une proposition, un asset de consultation ou un ancien test en preuve d’achèvement.

