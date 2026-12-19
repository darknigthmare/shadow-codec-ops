# 14 — Boss, phases, destruction et modules séparés

Extraction des fiches historiques P41. Les objectifs d'animation ne sont pas des livraisons. Vérifier les modules récents avant clôture.

## TX-55 METAL GEAR — tx55

- **Opus :** METAL GEAR
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** tx55_mg1_msx1987
- **Scène :** outer_heaven
- **Silhouette :** Châssis MSX2 stationnaire, deux jambes lourdes, bassin et module supérieur ; garder silhouette et implantation de la salle, sans armement imaginé.
- **Locomotion :** Le combat source ne nécessite pas une marche de géant. Repos mécanique fixe ; vibrations de mise sous tension et destruction uniquement si attestées.
- **Attaques à animer :** Animer les caméras et leurs projectiles séparément du TX-55 ; pose, clignotement et explosion des charges aux pieds. La petite animation du joueur doit respecter le contact au pied visé.
- **Phases et destruction :** Séquence d’explosifs et ordre des pieds, échec d’une mauvaise séquence, explosion puis évacuation. Éviter une transformation humanoïde ou un cockpit final inventé.
- **Écart :** Le dossier actuel demande tirs aux deux jambes puis CONTRÔLE. Cela constitue une règle CQC adaptée ; la fidélité au combat original demande un mode explosifs/caméras distinct.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 17

## METAL GEAR D — metalgeard

- **Opus :** METAL GEAR 2
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** mgd_mg2_msx2
- **Scène :** p18_mg2_zanzibar_land_forteresse
- **Silhouette :** Bipède MG2 MSX2 : corps blindé compact, cockpit/face et jambes articulées. Les membres sont des jambes, pas des trains de roulement.
- **Locomotion :** Lever un pied après transfert de poids au pied porteur ; cuisse, genou et cheville gardent leur longueur. Conserver une trajectoire et un rythme issus de captures MG2.
- **Attaques à animer :** Fenêtre de vulnérabilité des jambes aux grenades, recul léger du châssis lors des armes réellement visibles. Dessiner chaque projectile depuis la pièce émettrice, puis impact distinct.
- **Phases et destruction :** Affaissement, fumée et état détruit qui prépare la scène Gray Fox ; ne pas remplacer la destruction de D par un duel cockpit si non sourcé.
- **Écart :** Résumé du dossier « trains de roulement » et cockpit comme verrou final ne décrivent pas exactement la rencontre MSX2. Le stage zanzibar montre déjà un hangar après destruction, tandis que le pont Arsenal emploie une forteresse générique.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 23

## METAL GEAR REX — rex

- **Opus :** MGS1
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** rex_mgs1_ps1
- **Scène :** mgs1_rex_hangar
- **Silhouette :** REX MGS1 intact : radôme latéral et railgun asymétriques, tête/cockpit, bassin, cuisses, jambes et pieds mécaniques. Ne jamais inverser les équipements par simple miroir.
- **Locomotion :** Repos lourd par corrections de vérins ; marche avec au moins un pied planté, transfert du bassin et pose du talon/semelle. Rotation de tête bornée par la mécanique visible.
- **Attaques à animer :** Distinguer canon, missiles et laser de leur télégraphe au recul ; les points de sortie suivent la pièce. Radôme reçoit impact, fissure puis casse ; cockpit reste protégé avant sa vraie ouverture.
- **Phases et destruction :** Phase radôme, intervention Gray Fox, changement de visibilité/cockpit, phase Liquid puis destruction. L’épave et la scène de combat humain au sommet nécessitent états séparés.
- **Écart :** Rig et hangar dédiés existent. Les minutages, silhouettes extrêmes, scènes Gray Fox et la transition vers le duel humain doivent être comparés à une capture PS1 ; les pools HP CQC ne certifient pas l’ordre narratif.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 16

## HARRIER II — harrier

- **Opus :** MGS2
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** harrier_mgs2_ps2_2001
- **Scène :** p18_mgs2_passerelle_harrier
- **Silhouette :** AV-8B Harrier II de MGS2 : fuselage, ailes, cockpit, dérive, empennage, buses et armements distincts selon visibilité native.
- **Locomotion :** Passage rapide puis vol stationnaire : roulis/tangage limités à la caméra admise ; poussée et panache alignés avec les buses. Ne pas faire onduler la cellule comme un être vivant.
- **Attaques à animer :** Séparer passe de mitraillage, lancement de missiles et évènements de bombardement attestés ; télégraphier l’entrée hors champ et suivre la trajectoire. Jets et tirs ne changent pas de côté avec une rotation arbitraire du sprite.
- **Phases et destruction :** Impacts localisés, fumée persistante puis chute/cinématique et reprise de contrôle ; combat assisté par Snake et ravitaillement distincts du décor.
- **Écart :** Stage passerelle propre présent et raccordé. Les buses/empennages ont un traitement dédié, mais les pièces cachées et profils opposés doivent être référencés ; un verrou de visée CQC reste une règle adaptée.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 12

## MASS-PRODUCED METAL GEAR RAY — raymass

- **Opus :** MGS2
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** ray_mgs2_arsenal
- **Scène :** p18_mgs2_arsenal_gear_plateforme_ray
- **Silhouette :** RAY de série MGS2 sans fusion avec le prototype piloté ou RAY Rising : ailes-bras, tête à masque ouvrant, jambes et emplacements de missiles propres à la série.
- **Locomotion :** Bassin abaissé avant saut, poussée, arc aérien, réception avec amorti ; marche et rotation de groupe gardent l’appui visible. Chaque RAY a sa position et son ordre.
- **Attaques à animer :** Réaction d’un genou touché, ouverture de bouche/masque puis tir hydraulique ; missiles et mitraillage restent attachés aux bons ports. Avertissement avant passage hors champ.
- **Phases et destruction :** Cycle genou→tête et remplacement d’une unité. Relever le nombre d’adversaires selon difficulté ; trois vagues du dossier CQC ne sont pas la preuve du nombre source dans toutes versions.
- **Écart :** Le combat Arsenal est disponible ; différencier les unités simultanées et les difficultés, et ne pas utiliser le squelette MGS2 pour le RAY MGS4 privé ou le RAY Rising.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 14

## SHAGOHOD — shagohod

- **Opus :** MGS3
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** shagohod_mgs3_ps2_2004
- **Scène :** p18_mgs3_pont_shagohod
- **Silhouette :** Shagohod MGS3 : module avant, deux vis de propulsion, assemblage arrière chenillé, cabine et Volgin. Les vis ne sont pas des chenilles.
- **Locomotion :** Rotation hélicoïdale des vis liée à la translation ; arrière maintenu rigide tant qu’attaché. Décrire poursuite, arrêt et patinage séparément avec poussée et fumée.
- **Attaques à animer :** Acquisition, armement, tir puis recul ; impulsion d’arrêt par impact sur vis, reprise de motricité. En phase Volgin, décharge et éclairage suivent son contact avec la machine.
- **Phases et destruction :** Poursuite piste, pont, séparation de module puis Volgin exposé : événements distincts. L’arrière translucide actuel est une présentation CQC, pas une destruction démontrée à l’identique.
- **Écart :** La fiche dit encore « deux chenilles » bien que les cibles soient VIS G/D. Les pièces sont articulées mais les séquences piste→pont et la destruction réelle nécessitent une spécification continue.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 23

## METAL GEAR RAXA — raxa

- **Opus :** PORTABLE OPS
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** raxa_mpo_psp2006
- **Scène :** mpo_raxa_test_hangar
- **Silhouette :** Prototype RAXA de Portable Ops : centre compact, quatre appuis articulés, panneaux/ports d’armes et propulsion. Conserver orientation des jambes vues de la caméra choisie.
- **Locomotion :** Appui quadrupède, flexion coordonnée puis sustentation ; durant le vol, ombre au sol séparée et jambes repliées selon référence, pas téléportation au-dessus du sol.
- **Attaques à animer :** Ouverture des compartiments missile, éjection et fermeture forment une séquence ; protéger les surfaces fermées et rendre lisible la fenêtre ouverte. Tirs/propulseurs à leurs ancrages.
- **Phases et destruction :** Dommages aux jambes puis séquence aérienne et attaques par ouvertures ; chute/atterrissage final doit réutiliser les vrais points d’appui.
- **Écart :** Le dossier actuel simplifie quatre appuis puis noyau ; il ne clôture pas les phases aériennes et les ports de missiles. Le hangar spécifique existe et doit être gardé.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 17

## ICBMG / METAL GEAR BIC — bic

- **Opus :** PORTABLE OPS
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** icbmg_mpo_psp2006
- **Scène :** p18_mpo_silo_lancement_icbmg
- **Silhouette :** ICBMG de Portable Ops : véhicule de lancement et structure déployée de fin, silhouette distincte de RAXA malgré la parenté du projet.
- **Locomotion :** Rester attaché à la mise en scène du silo : déplacement sur rails/élévation et ouverture de dispositifs uniquement s’ils sont visibles dans la séquence source.
- **Attaques à animer :** Compte à rebours, armement du lancement, tirs extérieurs et réaction structurelle selon la cinématique. Toute cible « pince » proposée au joueur est explicitement une mécanique originale.
- **Phases et destruction :** Activation, lancement contrarié et résolution de Gene/FOX : séquences cinématiques à distinguer d’un duel jouable imaginaire contre l’ICBMG.
- **Écart :** Les quatre cibles et le compte à rebours Arsenal forment une simulation CQC. Ne pas la présenter comme le combat de boss original de Portable Ops.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 9

## PUPA — pupa

- **Opus :** PEACE WALKER
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** pupa_pw_psp2010
- **Scène :** p18_pw_pupa_operation
- **Silhouette :** Pupa : coque basse blindée sur chenilles, équipements électriques, tourelle/armes et pod IA identifiable.
- **Locomotion :** Déplacement sur bandes de roulement, pivot différentiel puis charge ; suspendre le châssis avec une amplitude sobre et animer les chenilles selon la distance parcourue.
- **Attaques à animer :** Charge électrique, déploiement des éléments et propagation du courant : préparer des sprites de charge, émission, maintien et extinction. Les trajectoires suivent les points au sol du vrai combat.
- **Phases et destruction :** Endommager mobilité/équipements, ouvrir accès au pod, destruction puis extraction des cartes IA ; normal, Type II et Custom sont des variantes séparées.
- **Écart :** Deux électrodes puis mémoire est un contrat de cibles CQC. Comparer aux différents états de Pupa, y compris charge et phase de récupération IA, avant de valider la fidélité.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 19

## CHRYSALIS — chrysalis

- **Opus :** PEACE WALKER
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** chrysalis_pw_psp2010
- **Scène :** p18_pw_chrysalis_operation
- **Silhouette :** Chrysalis : appareil volant à trois rotors carénés, corps central, radar, armement et pod IA ; drones Kidnapper comme unités séparées.
- **Locomotion :** Rotor dans son plan de perspective, maintien d’altitude avec petites corrections, déplacement latéral puis inclinaison avant accélération. Ombre et distance au sol cohérentes.
- **Attaques à animer :** Visée, railgun/missiles et lancement/récupération des drones selon mission ; suivre le radar réel plutôt qu’inventer une invisibilité totale. Pales ne pivotent pas à plat dans le plan écran.
- **Phases et destruction :** Changer d’état offensif/défensif selon la variante, gérer rotor endommagé et chute sans glissement ; pod et collecte IA après défaite.
- **Écart :** Le bouton radar de quatre secondes appartient au CQC actuel. Rester explicite sur cette adaptation et vérifier les points faibles réels ainsi que les drones.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 14

## COCOON — cocoon

- **Opus :** PEACE WALKER
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** cocoon_pw_psp2010
- **Scène :** p18_pw_cocoon_operation
- **Silhouette :** Cocoon : forteresse terrestre, volumineuse coque blindée, trains chenillés, niveaux accessibles, armements et pod supérieur.
- **Locomotion :** Translation très lourde avec bandes de chenilles animées ; coque demeure rigide, vibrations d’armes isolées. Échelle suffisamment grande pour différencier pied de joueur, accès et plateforme.
- **Attaques à animer :** Artillerie, mitraillage et attaques de proximité à relever séparément ; ouvrir/fermer équipements seulement d’après référence. L’escalade du joueur et ses contacts ne doivent pas se fondre dans un tir abstrait sur quatre plaques.
- **Phases et destruction :** Dommages aux systèmes, accès à la structure, phase de pod et collecte IA. Distinguer normal, Type II, Custom et les phases de fumée/incapacitation.
- **Écart :** La vue de mine à ciel ouvert existe ; le combat actuel à quatre plaques ne représente pas à lui seul la circulation/verticalité du boss.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 24

## PEACE WALKER / BASILISK — peacewalker

- **Opus :** PEACE WALKER
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** peacewalker_pw_psp2010
- **Scène :** p18_pw_peace_walker_operation
- **Silhouette :** Peace Walker/Basilisk final : quadrupède, pod/capteurs et groupe d’armes de cette phase ; ne pas renommer le premier bipède.
- **Locomotion :** Marche quadrupède avec séquence d’appui lisible, changement d’axe et pose de lancement ; les quatre pieds gardent leur rôle même si CQC n’expose que deux pools de jambes.
- **Attaques à animer :** Préparation des armes, attaques et interruption du lancement nucléaire ; charge sonore/visuelle avant mouvement, projectile à son tube. Enregistrer séparément coups sur pod et jambes.
- **Phases et destruction :** Combat final, compte à rebours, interruption, fausse transmission puis résolution finale du récit ; l’immersion finale n’est pas une animation idle.
- **Écart :** L’action I au terminal est une règle CQC adaptée. Le nombre de membres visuels, les groupes HP et la chronologie doivent être documentés indépendamment.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 17

## METAL GEAR ZEKE — zeke

- **Opus :** PEACE WALKER
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** zeke_pw_psp2010
- **Scène :** mother_base
- **Silhouette :** ZEKE standard : bipède personnalisable, tête/pod, railgun dorsal, banque de missiles, équipements récupérés. Le duel de Paz utilise son propre assemblage.
- **Locomotion :** Appuis articulés, pas latéral, impulsion propulsée et réception sur le pont ; tenir compte de la hauteur des obstacles et du bord réel de Mother Base.
- **Attaques à animer :** Charge railgun, alignement du tube, tir/recul ; ouverture des trappes missile puis salve et fermeture. Chaque module retiré modifie ce que l’on dessine et les attaques autorisées.
- **Phases et destruction :** Duel piloté par Paz, dommages et chute/épilogue ; essais de machine personnalisée séparés. Ne pas décrire le boss de Paz comme une IA autonome générique.
- **Écart :** Le pont mother_base existe et représente déjà le duel ZEKE. Railgun et missiles ont des travaux de pièces dédiés ; valider la séquence complète et toutes configurations revendiquées, sans déclarer ce stage absent.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 22

## METAL GEAR GANDER — gander

- **Opus :** GHOST BABEL
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** gander_ghost_gbc2000
- **Scène :** p18_ghost_galuade_cellule_gander
- **Silhouette :** GANDER Ghost Babel : jambes, centre, canons jumeaux et modules latéraux. Identifier l’émetteur de flammes sur le corps ; ne pas déplacer ce jet dans la bouche.
- **Locomotion :** Masse stable dans la salle, déplacement et retrait des appuis conformes au combat GBC ; lors d’une posture basse, ne pas allonger artificiellement les segments.
- **Attaques à animer :** Ouverture/fermeture des modules, railguns et projectiles suivent leur rythme source ; flammes et déplacements des drones sont des sprites autonomes. Préparer angles visibles des tourelles.
- **Phases et destruction :** Les trois phases originales sont à décomposer avec leurs changements de silhouette et cibles. Maintenir débris/dégâts d’une phase à la suivante.
- **Écart :** Qualification interne explicite : la présentation ne met pas en œuvre les trois phases canoniques ; deux phases et les pools HP existants demeurent. Le marqueur latéral de feu actuel est une adaptation, pas un placement GBC certifié.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 27

## METAL GEAR SAHELANTHROPUS — sahel

- **Opus :** MGSV
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** sahelanthropus_mgsv2015
- **Scène :** p18_tpp_afghanistan_sahelanthropus_canyon
- **Silhouette :** Sahelanthropus TPP : grand bipède, tête/capteurs, bras, jambes, coque, armements et dispositif de fouet/lame propre à l’incarnation.
- **Locomotion :** Marche lourde, course/ruée et saut selon séquence ; pied planté sert d’origine de poids, bassin et bras compensent sans tordre les panneaux. Caméra et ombre adaptées à sa taille réelle relative au joueur.
- **Attaques à animer :** Chaque famille d’attaque réclame télégraphe propre : missiles/recherche, railgun et attaque par arme flexible, archaea. Séparer effets de particules, géométrie de collision et sprite de la machine.
- **Phases et destruction :** Traque et final doivent rester distincts ; vulnérabilités et effets de destruction persistent. Apparition du Third Child dans la fenêtre narrative n’est pas un point faible permanent inventé.
- **Écart :** Le rig et canyon existent ; les quatre cibles Arsenal et les animations procédurales ne prouvent ni chaque arme ni la chronologie mission31/50. Mesurer chaque difficulté revendiquée.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 21

## RAY — UNMANNED — ray_mgR

- **Opus :** REVENGEANCE
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** ray_unmanned_mgr2013
- **Scène :** p18_mgr_abkhazie_cour_desperado
- **Silhouette :** RAY non piloté Rising : silhouette et armes finales 2013, équipement de plasma/lames propre à Rising ; aucun jet hydraulique MGS2 substitué.
- **Locomotion :** Pose, déplacement par jambes et bond du prologue, interaction avec route/train. Animation sur plusieurs plans et destruction des appuis doivent garder des arcs lisibles.
- **Attaques à animer :** Lames aux bras, plasma, piétinement et missiles selon séquence ; distinguer attaque libre, parade et séquence de découpe où caméra/collisions changent.
- **Phases et destruction :** Démembrement et franchissement du train en plusieurs événements, pas un seul écran genoux→tête. Le prompt de riposte CQC est une adaptation contrôlée.
- **Écart :** Le modèle existe ; le stage Arsenal branché est Abkhazie R01, alors que la rencontre iconique R00 se déroule en Afrique. Créer ce site et ses phases avant déclaration 1:1.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 12

## GRAD — grad

- **Opus :** REVENGEANCE
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** grad_mgr2013
- **Scène :** p18_mgr_world_marshal_esplanade
- **Silhouette :** GRAD : configuration repliée/tourelle puis robot blindé mobile, plaques/boucliers latéraux, canon et articulations.
- **Locomotion :** Déploiement des membres depuis la configuration défensive ; pas pesants, ancrage des pieds et protection frontale. Conserver variante et nombre d’unités selon la rencontre.
- **Attaques à animer :** Canon et missiles depuis les armes, plaques en défense, charge/coup de proximité ; électrocution EMP et durée d’étourdissement doivent être séparées du moteur de sprites.
- **Phases et destruction :** Bouclier endommagé, centre exposé puis effondrement et découpe. Séparer rencontre de Guadalajara et réemplois ultérieurs.
- **Écart :** Rig présent. La scène Arsenal World Marshal est une simulation réutilisée ; manque un rattachement exact Guadalajara pour la rencontre d’origine. Le délai EMP6,5s est une valeur CQC.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 12

## METAL GEAR EXCELSUS — excelsus

- **Opus :** REVENGEANCE
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** excelsus_mgr2013
- **Scène :** pakistan_wreck
- **Silhouette :** EXCELSUS : plateforme à six membres de support visibles, coque gigantesque et deux lames. Ne pas réduire l’anatomie à quatre jambes car le jeu CQC possède quatre groupes HP.
- **Locomotion :** Déplacement par transfert sur plusieurs appuis ; pied solidaire du tibia, coque lourde et course des lames indépendante. Définir emprise hors écran sans changer l’échelle pendant le contact.
- **Attaques à animer :** Lame préparée en hauteur, descente, balayage/contact puis retrait ; jambes frappant au sol et vagues de Gekkos séparées. Découpe contrôlée en séquences distinctes.
- **Phases et destruction :** État complet, appuis/lames neutralisés, coque détruite puis épave servant au duel Armstrong. L’épave existante n’est pas le décor initial de toutes les phases.
- **Écart :** Le code documente six pieds dessinés pour quatre pools de support : c’est une simplification de gameplay connue, pas une absence de deux sprites. Vérifier transition base intacte→cratère→épave.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 24

## KODOQUE — kodoque

- **Opus :** AC!D
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** kodoque_acid_psp2004
- **Scène :** lobito
- **Silhouette :** KODOQUE AC!D : coque, bras/plastrons protecteurs et émetteurs ; l’intérieur jouable avec Teliko constitue un espace distinct de la silhouette externe.
- **Locomotion :** Pivot et déplacement issus des cases source à traduire en poses ; ce passage en temps réel est une adaptation explicite. Les éléments rigides gardent leurs proportions.
- **Attaques à animer :** Ouverture de protections, charge des émetteurs et tir ; animation de coût/énergie séparée de l’armement. Aucun tir à travers une plaque fermée sans règle annoncée.
- **Phases et destruction :** Alterner actions extérieur/intérieur et états endommagés. Version prototype récupérée d’AC!D2 fait une autre fiche, pas une recoloration arbitraire.
- **Écart :** Deux émetteurs+noyau et COST présents ; le lieu lobito général ne clôture pas la salle FAR ni le rôle intérieur de Teliko. Compléter la vraie structure du combat à deux protagonistes.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 23

## CHAIOTH HA QADESH — chaioth

- **Opus :** AC!D 2
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** chaioth_acid2_psp2005
- **Scène :** saintlogic
- **Silhouette :** Chaioth Ha Qadesh AC!D2 : corps, bras/mains et appendices/articulations, arme centrale ; préserver la silhouette singulière, pas un simple REX remaquillé.
- **Locomotion :** Positions et déplacements à référencer par phase ; ouvrir/fermer les doigts avec leur véritable pivot et gérer masques sans trou visible dans les poses extrêmes.
- **Attaques à animer :** Préparation des articulations/armes, charge, tir et retour, effets de cartes hors squelette. Projeter les attaques de la grille avec une convention CQC documentée.
- **Phases et destruction :** Découper destruction des parties puis affrontement du corps complet, avec transition de scène si la source en comporte. Les couleurs/énergie suivent le même état entre phases.
- **Écart :** Le rig possède déjà des articulations et masques de doigts ; le résumé joints/railgun/noyau reste un abrégé. Faire relever les phases d’AC!D2 et le nom réel de chaque organe.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 23

## ARSENAL GEAR — GW CORE — arsenal_gear

- **Opus :** MGS2
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** arsenal_gear_mgs2_ps2_2001
- **Scène :** arsenal_corridor
- **Silhouette :** Arsenal Gear : coque immense de forteresse sous-marine ; sections et superstructure rigides. GW est un système informatique, pas un organe de monstre humanoïde.
- **Locomotion :** Déplacement du navire et roulis de l’ensemble uniquement à l’échelle du plan ; aucune flexion de coque. Intérieur jouable dans un autre référentiel.
- **Attaques à animer :** Événements externes, collisions et déplacements de navire documentés séparément ; trois relais à détruire et noyau ne sont pas un boss original à reproduire.
- **Phases et destruction :** Intérieurs, rencontre RAY, progression narrative et apparition à Manhattan ont des géographies différentes ; la destruction de relais ne doit pas remplacer le récit source.
- **Écart :** La machine existe mais le dossier « GW CORE » est une rencontre de simulation créée pour CQC, affichée dans le corridor. Le labelliser et compléter lieux réels si objectif canonique.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 10

## OUTER HAVEN — SOP CORE — outer_haven

- **Opus :** MGS4
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** outer_haven_mgs4_ps3_2008
- **Scène :** outer_haven
- **Silhouette :** Outer Haven : sous-marin/forteresse MGS4, coque et structures rigides. Le système SOP/GW n’est pas un robot à articulations.
- **Locomotion :** Mouvement d’ensemble limité et parallaxe cohérente ; relier ombre/eau à la coque sans déformation. Les scènes intérieures n’utilisent pas la même échelle.
- **Attaques à animer :** Pour une simulation, annoncer clairement relais et cœur comme règles originales. Pour une reproduction, animer événements attestés, systèmes d’accès et séquence narrative du navire.
- **Phases et destruction :** Débarquement, couloir micro-ondes, serveurs et duel au sommet sont quatre étapes distinctes. Des relais détruits dans une vue externe ne prouvent aucune de ces scènes.
- **Écart :** Le dossier « SOP CORE » est inventé et raccordé au sommet Liquid. Conserver son statut simulation ; produire micro-ondes/serveurs avec leur vrai contexte.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 11

## BATTLE GEAR — FIELD TRIAL — battle_gear

- **Opus :** MGSV
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** battle_gear_mgsv2015
- **Scène :** mother_base_platform
- **Silhouette :** Battle Gear TPP : prototype lourd développé par Diamond Dogs, châssis et canon distincts des Metal Gear bipèdes.
- **Locomotion :** Animations d’atelier documentées puis démonstrations de terrain marquées originales. Ne pas affirmer une locomotion jouable canonique absente du produit final.
- **Attaques à animer :** Le tir de railgun et les cibles techniques peuvent servir de concept CQC ; chaque cycle préparation→tir→recul doit porter son statut de proposition.
- **Phases et destruction :** Inspection atelier, mise en service narrative/dispatch et simulation d’essai séparées ; destruction du cockpit n’est pas un combat officiel livré.
- **Écart :** Le nom FIELD TRIAL est déjà honnête. Compléter sources d’atelier et silhouette, conserver cette rencontre dans les créations CQC et pas la liste de boss originaux.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 16

## D-WALKER — COMBAT TEST — dwalker

- **Opus :** MGSV
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** dwalker_mgsv2015
- **Scène :** mother_base_platform
- **Silhouette :** D-Walker TPP : petit walker pilotable, selle/poste de pilotage, jambes, roues/roulettes et modules sélectionnables.
- **Locomotion :** Marche, passage rapide sur roues, arrêt, montée/descente du pilote ; ancrer mains/pieds du pilote sur le même rig. Pas d’échelle de Metal Gear géant.
- **Attaques à animer :** Chaque équipement possède posture et origine de tir propres ; bras de mêlée/manipulation selon configuration. Déploiement des éléments sans étirement de sprite.
- **Phases et destruction :** Équipement et pilote déterminent la silhouette ; destruction/immobilisation et sortie du pilote séparées. Essai technique CQC à garder identifié.
- **Écart :** Deux directions admises et dossier d’essai présents. Les modules complets, transitions de mobilité et pilote nécessitent une matrice d’animations ; le noyau IA n’est pas un boss canonique.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 12

## WALKER GEAR COLUMN — walker_column

- **Opus :** MGSV
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** walker_gear_mgsv2015
- **Scène :** afghan_ruins
- **Silhouette :** Walker Gear TPP : unité bipède légère à poste ouvert, pilote visible et armement frontal. Trois unités d’une colonne ne sont pas trois espèces de boss.
- **Locomotion :** Pas courts, bassin suspendu, pivot et arrêt ; les pieds prennent le sol avant transfert. Le pilote garde ses prises et réagit aux impacts.
- **Attaques à animer :** Mitraillage de l’armement monté, tir de variante et réaction à l’éjection/extraction du pilote ; laisser la machine vide si le pilote est sorti.
- **Phases et destruction :** Unités successives en mode CQC, châssis intact/endommagé/vide puis détruit. Vérifier variantes XOF, armements et patrouilles séparément.
- **Écart :** Rigs deux faces présents ; trois vagues constituent une composition CQC. Fidélité à vérifier sur pilote, extraction, changement d’arme et posture d’une unité.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 13

## METAL GEAR Mk.II — mk2

- **Opus :** MGS4
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** mk2_mgs4_ps3_2008
- **Scène :** outer_haven
- **Silhouette :** Metal Gear Mk.II MGS4 : petit robot d’Otacon, écran/optique, deux jambes/roues, manipulateur et câble électrique.
- **Locomotion :** Marche/roulage, transition d’appuis et arrêt ; échelle près de la cheville d’un humain à mesurer sur image source, pas géant de duel.
- **Attaques à animer :** Déployer câble, contact, arc d’étourdissement puis rétraction ; caméra et manipulateur orientés vers cible. Camouflage comme couche dédiée sans effacer collision.
- **Phases et destruction :** Reconnaissance, objet ramassé, contrôle distant interrompu et panne ; aucune phase de boss hostile officielle à inventer sous label canonique.
- **Écart :** Essai technique disponible, deux faces chargées. Le stage réel Nomad n’est pas fourni par le sommet Outer Haven choisi dans le pont actuel.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 15

## METAL GEAR Mk.III — mk3

- **Opus :** MGS4
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** mk3_mgs4_ps3_2008
- **Scène :** outer_haven
- **Silhouette :** Metal Gear Mk.III MGS4 : modèle distinct du Mk.II, couleur/équipement/antennes selon source ; conserver tailles et pièces qui diffèrent.
- **Locomotion :** Déplacement et bras comme un robot léger, avec les proportions exactes du Mk.III. Les animations partagées peuvent être une base seulement si les ancrages correspondent.
- **Attaques à animer :** Interactions techniques, caméra et équipement attesté ; toute fonction « jammer » du dossier exige confirmation par la source, pas assimilation automatique à une arme de boss.
- **Phases et destruction :** Reconnaissance et vulnérabilité narrative propres à Mk.III ; simuler défaite technique sans inventer un affrontement canonique Snake contre Otacon.
- **Écart :** Deux faces et dossier existants. Contrôler les labels JAMMER/AI ainsi que le contexte de scène choisi ; statut d’exercice à garder visible.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 15

## GEKKO ASSAULT — gekko

- **Opus :** MGS4
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** gekko_mgs4_ps3_2008
- **Scène :** middle_east
- **Silhouette :** Gekko MGS4 : tête/coque mécanique et longues jambes organiques à musculature visible ; ne pas recouvrir les membres de charnières métalliques inventées.
- **Locomotion :** Charge du poids sur jambe, flexion biologique, balancement de coque puis pose ; saut et atterrissage avec amorti. Les cris sont des événements audio associés à poses.
- **Attaques à animer :** Coup de pied, mitraillage et arme de variante selon source. Traînée de jambe/sang organique séparée des étincelles de coque ; préparer attaques de suicide uniquement pour ce modèle.
- **Phases et destruction :** Dommage organique, chute, redressement éventuel, neutralisation/découpe. Versions suicide, missile et MGR demeurent trois identités propres.
- **Écart :** Gekko de base et variantes deux faces existent ; certaines vieilles notes left-only sont périmées. Vérifier plutôt la séparation organique/mécanique et les armes de chaque variante.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 10

## DWARF GEKKO SWARM — dwarf_swarm

- **Opus :** MGS4
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** dwarf_gekko_mgs4_ps3_2008
- **Scène :** outer_haven
- **Silhouette :** Dwarf Gekko : sphère centrale et trois bras préhensiles par unité ; groupe distinct des assemblages trenchcoat et humanoïde.
- **Locomotion :** Roulement puis pose sur mains, grimpe et saut ; rotation de la sphère ne doit pas détacher arbitrairement les bras. Garder le nombre d’unités réel de chaque composition.
- **Attaques à animer :** Saisie, tir/impulsion et rassemblement selon source ; les bras se plient autour de leurs pivots, pas comme jambes humaines. Chaque robot a sa collision.
- **Phases et destruction :** Destruction unitaire puis renouvellement de vague. Trenchcoat = trois robots et humanoïde MGR = deux ; ces ensembles ne possèdent pas un corps humain caché.
- **Écart :** Le dossier à quatre groupes est CQC ; formes composites et faces sont déjà dans les64rigs. Compléter le déplacement autonome par unité et leur désassemblage.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 11

## HIND D — hind_d

- **Opus :** MGS1
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** hind_d_mgs1_ps1_1998
- **Scène :** shadow_heliport
- **Silhouette :** Hind D de Liquid MGS1 : cockpit double, fuselage, ailes courtes, pods, rotor principal et rotor anticouple.
- **Locomotion :** Stationnaire, translation et passe latérale avec pivot de la cellule limité par les vues disponibles. Rotor principal en perspective, rotor arrière dans son plan vertical ; air/snowwash distinct.
- **Attaques à animer :** Passes, mitraillage et roquettes depuis les vrais équipements ; annonce de l’arrivée par position/son. Feux de bouche, fumée et réactions d’impact ne masquent pas la cible au mauvais moment.
- **Phases et destruction :** Baisse d’altitude, fumée, retrait temporaire et chute finale ; phase de destruction doit conserver rotor/cellule et sens de gravité.
- **Écart :** Rig présent, mais pont scénique actuel sur héliport au lieu du toit Communications Tower. Les phases de rotor admises sont limitées et la visée doit être vérifiée sur cette perspective.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 11

## M1 TANK — m1tank

- **Opus :** MGS1
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** m1_mgs1_ps1_1998
- **Scène :** shadow_heliport
- **Silhouette :** M1 de Vulcan Raven MGS1 : coque, deux chenilles, tourelle, canon et trappe avec opérateur ; distinguer blindé de MG1 et chars PW.
- **Locomotion :** Rotation des bandes et roues liée à vitesse, braquage différentiel, suspension de caisse et rotation de tourelle autour de son axe vertical réel.
- **Attaques à animer :** Alignement canon, recul axial, retour et fumée ; mitrailleur/trappe, grenade introduite et réaction équipage sont des animations propres.
- **Phases et destruction :** La rencontre source cible l’équipage/grenades et ses dispositifs ; la destruction chenilles→tourelle est une simplification CQC. Gérer trappe ouverte/fermée et fumée persistante.
- **Écart :** Les chenilles du rig sont actuellement rigides selon qualification. Stage actuel héliport à remplacer par canyon pour le mode fidèle ; ne pas annoncer que le char entier est absent.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 8

## ARMORED BULLDOZER — bulldozer

- **Opus :** METAL GEAR
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** bulldozer_mg1_msx1987
- **Scène :** outer_heaven
- **Silhouette :** Bulldozer blindé MSX : caisse, bandes chenillées et lame frontale avec vérins. Pas de pilote/fonction d’arme non visible inventés.
- **Locomotion :** Avance dans le couloir et pression de la lame, chenilles cyclées avec vitesse. Si la lame se lève, vérins et charnières gardent longueur et axe.
- **Attaques à animer :** Attaque par progression/écrasement, réaction aux armes source et blocage ; impact au contact de lame, pas explosion de bouche de canon.
- **Phases et destruction :** Arrêt, destruction et dégagement du passage ; préserver largeur/longueur de salle dans l’adaptation 2D.
- **Écart :** Chenilles encore rigides. Ancien texte SHADOW MOSES—BLAST FURNACE du DATA est obsolète ; pont runtime le remplace déjà par SIMULATION—OUTER HEAVEN. Nettoyage de métadonnée, pas nouveau bug visuel prouvé.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 7

## PEACE WALKER — PREMIÈRE BATAILLE — peacewalker_biped

- **Opus :** PEACE WALKER
- **Statut historique :** PRESENT_DOSSIER_ARSENAL
- **Rig :** peacewalker_biped_pw_psp2010
- **Scène :** p18_pw_cocoon_operation
- **Silhouette :** Premier Peace Walker bipède : deux appuis porteurs, membres avant repliés, capteur sphérique et pod cylindrique. Ne pas attribuer arbitrairement un nom Mammal/Reptile au cylindre visible.
- **Locomotion :** Transfert de poids entre deux jambes, pied levé annoncé, pose lourde et amorti ; appui planté conservé lors de l’orientation du châssis.
- **Attaques à animer :** Lance-flammes arrière : préparation, ignition à la buse, jet continu, extinction ; stomp : compression, levée, descente, impact et récupération. Mines S, missiles et hurlement à relever avant ajout.
- **Phases et destruction :** Première bataille autonome puis fuite/transition et présence de l’hélicoptère de Coldman à documenter. Ne pas la convertir en transformation de la bataille finale.
- **Écart :** Le rig25 pièces et deux attaques existent. Qualification du code : caméra inverse, mines S, missiles, hurlement, poursuite, hélicoptère et géographie complète restent non admis. Pont de scène réutilise la mine Cocoon.
- **Collision et échelle :** Mesurer taille relative machine/joueur/sol dans une capture de cette édition. Les HP, rayons, secondes et groupes de pièces ci-dessus sont des paramètres CQC, pas des mesures canoniques. Donner une hurtbox par cible visible, une collision de corps distincte, et désactiver la hitbox d’une arme détruite uniquement si sa règle l’exige.
- **Animations à valider :** Intro et activation ; attente ; début/maintien/fin de déplacement ; annonce d’attaque ; attaque active ; récupération ; impact faible/lourd ; composant détérioré ; transition de phase ; défaite ; état d’épave ; sortie. Chaque clip comporte source/version/timecodes, contacts, armes, FX, son, collisions et conditions d’interruption.
- **Nombre de pièces :** 25

## RAY Liquid Ocelot MGS4 — ray_mgs4_ps3_2008

- **Statut historique :** PRESENT_MODULE_PRIVE_HORS_64
- **Code :** public/cqc/src/cqc-pass33-ray-mgs4.js
- **Édition :** MGS4 PS3 2008 — Port Area
- **Existant :** Caméra native gauche, parties segmentées par polygones, mâchoire et supports internes, articulations et contacts de pieds. Aucun raster MGS2 ou Rising substitué.
- **Animation cible :** Station lourde ; transferts et pas avec appuis IK ; tête/mâchoire orientée vers cible ; jet hydraulique émis par la bouche ; contact de mêlée et récupération ; impacts et défaite du duel contre REX. Relever chaque séquence dans le combat PS3.
- **Écart :** Face opposée indépendante, volumes cachés/extrêmes et chronologie1:1 non certifiés. Missiles/canons ont des ancrages de surface, pas toutes les ouvertures/éjections admises. Support interne du cou reconstruit et timing CQC adapté.

## Port Area — duel REX/RAY MGS4 — mgs4_shadow_moses_port_area

- **Statut historique :** PRESENT_MODULE_PRIVE_HORS_124
- **Code :** public/cqc/src/cqc-pass33-shadow-moses-duel-stage.js
- **Édition :** MGS4 PS3 2008 — Acte4
- **Existant :** Trois plans : mer/ciel(.04), quai/sol(1), architecture métallique(.2). Sol568 en unités CQC ; captures de référence aux secondes33810/33830 du longplay PS3 cité dans le code.
- **Animation cible :** Mer et atmosphère séparées du quai rigide ; poussière/impacts liés aux pieds des deux machines ; mouvement des structures uniquement attesté. Décor supportant largeur du duel sans étirer les volumes.
- **Écart :** Reconstruction peinte et projection2D déclarées non certifiées ; météo désactivée par défaut, pas absence de stage. Vérifier alignement en mouvement et états endommagés avec vrais assets.

## REX piloté MGS4 — rex_mgs4_ps3_2008

- **Statut historique :** PRESENT_DANS_64_A_NE_PAS_REDUPLIQUER
- **Code :** public/cqc/src/cqc-pass31-rex-mgs4.js
- **Édition :** MGS4 PS3 2008 — REX endommagé
- **Existant :** Caméra native droite ; cockpit déjà ouvert avec Old Snake, radôme déjà cassé, railgun absent. Rig21pièces ; le duel privé l’emploie avec RAY dédié.
- **Animation cible :** Activation depuis hangar, locomotion et poussée, mêlée de machine et tirs attestés, défense, impacts, écrasement et fin de duel. Ne jamais restaurer le radôme ou railgun de MGS1 par erreur.
- **Écart :** Caméra inverse et silhouettes extrêmes non admises ; trappes/éjection missiles à relever ; volumes hydrauliques cachés interprétés. L’échelle de présentation n’est pas une mesure canonique.

## Khamsin — exosquelette et pilote — khamsin_mech

- **Statut historique :** PRESENT_COMBATTANT_ET_RIGS_DEUX_FACES
- **Code :** public/cqc/src/cqc-machine-parts-catalog-v1.js ; public/cqc/src/cqc-pass18-machine-bridge.js
- **Édition :** Revengeance — Blade Wolf DLC
- **Existant :** Rigs khamsin_mgr2013_left/right, combattant core__khamsin et arène dédiée Abkhazie.
- **Animation cible :** Poids du châssis et jambes mécaniques, anticipation de hache, souffle des réacteurs, balayage, impact au sol, exposition du pilote et attaque finale de Blade Wolf ; mains du pilote liées à commandes.
- **Écart :** Ne pas le lister absent du roster. À vérifier : mode boss reproduisant taille, déplacement, faiblesse/arrière et séquence DLC entière, au-delà de son adaptation jouable.

## Cunningham — plateforme volante — cunningham_platform

- **Statut historique :** PRESENT_RIG_ET_COMBATTANT
- **Code :** public/cqc/src/cqc-pass34-vehicle-articulation.js ; public/cqc/src/cqc-pass18-machine-bridge.js
- **Édition :** Portable Ops — ascenseur silo
- **Existant :** Rig cunningham_hover_platform_mpo2006 frontal et scène ascenseur du silo.
- **Animation cible :** Cunningham vise depuis plateforme, translations de hover, maintien d’altitude, tir et réaction moteur ; le déplacement du monte-charge reste indépendant du hover.
- **Écart :** Profil inverse/arrière et propulsion cachée non admis. Le signal source1px de la sonde documentaire n’est pas une panne asset à rapporter.

