# Lacunes du monde vérifiées au début du lot

Audit des sources du main `0ccfc081108b2d2844f9b9302fa187fe056c58e1`. Aucun P0/P1 de mouvement ou de raccord n'a été démontré par cette inspection. Les manques suivants restent ouverts ; les ressources consultatives ne sont pas des morceaux articulés ou des couches de stage automatiquement prêts.

| Priorité | Contenu à produire et vérifier | État confirmé |
| --- | --- | --- |
| 1 | ZEKE PW : vrai module missiles fermé/ouvert dans la caméra du rig, sockets, ciblage et détachement. | `public/cqc/src/cqc-pass27-machine-completion.js` conserve une cible missiles logique mais ses limites signalent l'absence de pod natif. Les boosters existants ne sont pas un silo. Railgun, cœur AI, HP et temporisations à préserver. |
| 2 | Mk. II/Mk. III : câble et manipulateur distincts. | `docs/cqc-reprise/pass28/NEXT_LOT.md` les demande. Les dix parties actuelles par vue couvrent locomotion, coque, écran et caméra. |
| 3 | REX MGS4 : incarnation et rig distincts du REX PS1/Twin Snakes. | Pas de définition REX MGS4 parmi les cinquante rigs de base ; ne pas réétiqueter une autre incarnation. |
| 4 | AC!D 2 Cargo Train : vrais plans de parallaxe, animation du train et transitions. | La source `stage:*` dans `public/cqc/data/cqc-p63-source-atlas.json` est un PNG RGB opaque unique, conservé avec `combatReady:false` et géométrie non validée. |
| 5 | Grenades RP et Jamming de Revengeance : revue canonique puis raccord à leur commande correspondante. | Deux PNG transparents 1254×1254 de l'atlas, SHA conformes, restent consultatifs. Leur identité et leur échelle ne sont pas encore approuvées. |

L'audit des scripts réels de Core compte 137 définitions de couches. Parmi les références d'atlas, 28 entrées `stage:*` n'ont aucune correspondance exacte de couche ; ce nombre ne désigne pas 28 stages prêts à jouer.

Le Wormhole Digger Survive reste également une image consultative sans articulation admise. Les trois projectiles optionnels VEILBREAK `vb_proj_pdw_round`, `vb_proj_drone_round` et `vb_proj_piledriver_round` gardent `asset:null` et leur historique de refus. Ils sont distincts des manques canoniques ci-dessus.
