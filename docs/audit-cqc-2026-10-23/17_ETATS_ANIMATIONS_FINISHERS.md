# 17 — Couverture des états d'animation et finishers

Source : `data/animation_summary.json` et chapitre 04, P41. Mesures historiques, à comparer au registre Sillage. Aucun nouveau contrôle de pixels.

| Groupe | Entrées à région unique (P41) |
|---|---:|
| hit | 347 |
| optic | 302 |
| parry | 303 |
| ko | 306 |
| idle | 302 |
| guard | 302 |
| crouch | 302 |
| deploy | 298 |
| shoot | 9 |
| reload | 299 |
| recover | 300 |
| roll | 290 |
| jump | 290 |
| charge | 276 |

## Routes mécaniques ou sans entrée corps native P41

- core__khamsin — route alternative à contrôler, pas absence de sprite déduite.
- archive__dwalker — route alternative à contrôler, pas absence de sprite déduite.
- archive__walker_gear — route alternative à contrôler, pas absence de sprite déduite.
- archive__virgil_at9 — route alternative à contrôler, pas absence de sprite déduite.
- completion__mk2_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- completion__mk3_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- completion__gekko_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- completion__dwarf_gekko_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- npc53__jd_ai_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- npc53__gw_ai_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- npc53__tj_ai_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- npc53__tr_ai_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- npc53__al_ai_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- npc53__reptile_pod_pw — route alternative à contrôler, pas absence de sprite déduite.
- npc53__avian_pod_pw — route alternative à contrôler, pas absence de sprite déduite.
- npc53__arthropod_pod_pw — route alternative à contrôler, pas absence de sprite déduite.
- npc53__mammal_pod_pw — route alternative à contrôler, pas absence de sprite déduite.
- pass19__gekko_suicide_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- pass19__gekko_missile_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- pass19__gekko_mgr — route alternative à contrôler, pas absence de sprite déduite.
- pass19__dwarf_gekko_trenchcoat_mgs4 — route alternative à contrôler, pas absence de sprite déduite.
- pass19__dwarf_gekko_humanoid_mgr — route alternative à contrôler, pas absence de sprite déduite.
- pass19__fenrir_mgr — route alternative à contrôler, pas absence de sprite déduite.
- pass19__hammerhead_mgr — route alternative à contrôler, pas absence de sprite déduite.

## États distincts à vérifier dans le moteur récent

- Course : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Dash : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Marche arrière : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Retournement : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Départ de saut : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Réception de saut : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Impact bloqué haut : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Impact bloqué bas : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Chute : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Relevé dédié : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Entrée de combat : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Victoire de manche : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Défaite de manche : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Victoire finale : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.
- Sortie : pas de groupe distinct dans le contrat P41 ; vérifier les ajouts récents et les rigs.

## Finishers

1520 fiches P41 (4 par acteur pour 380 acteurs), 3800 techniques. Ne pas extrapoler à 382 acteurs sans lire le registre récent. Pour chaque finisher : animation attaquant et victime, anticipation/contact/retour, points de contact, gabarits compatibles, variante machine/quadrupède/volant, version non létale si appropriée, caméra, VFX, SFX, retour au contrôle. Les fiches ne prouvent pas la présence des dessins.

## Priorités

Réconcilier les 24 routes alternatives, les 14 groupes à région unique, les 15 états sans groupe distinct et les fiches de finishers avec les sources actuelles. Ne pas remplacer un rig valide par une animation humanoïde générique.
