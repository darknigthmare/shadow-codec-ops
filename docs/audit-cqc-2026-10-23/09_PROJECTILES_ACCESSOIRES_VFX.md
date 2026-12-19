# 09 — Projectiles, accessoires et VFX : inventaire technique initial

Source : fichiers de production de la branche CQC, lus le 16 décembre 2026. Présence déclarée dans le code, non test navigateur effectué dans cette passe.

| ID | Élément | Opus / propriétaire | État | Source |
|---|---|---|---|---|
| stone-bust | Buste en pierre | MGS1 / Psycho Mantis | Atlas natif déclaré | cqc-pass4-projectile-art.js |
| portrait-frame-front | Tableau face | MGS1 / Psycho Mantis | Atlas natif déclaré | cqc-pass4-projectile-art.js |
| portrait-frame-back | Tableau dos | MGS1 / Psycho Mantis | Atlas natif déclaré | cqc-pass4-projectile-art.js |
| shuriken | Étoile quatre pointes | MG2 / Black Color | 8 images déclarées | cqc-pass9-projectile-catalog.js |
| m1-cannon | Obus M1 | MGS1 | Émission balistique raccordée, flash procédural | cqc-pass36-vehicle-weapons.js |
| harrier-cannon | Tir Harrier | MGS2 | Émission balistique raccordée, flash procédural | cqc-pass36-vehicle-weapons.js |
| rifle-tracer | Trace de balle | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| stinger-missile | Missile / roquette | Arsenal | Effet partagé entre deux catégories | cqc-pass18-arsenal-vfx.js |
| acid-card | Carte | AC!D / Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| hf-blue-slash | Entaille HF bleue | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| guard-impact | Impact de garde/parade | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| explosion | Destruction | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| metal-hit | Impact métallique | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| cqc-impact | Impact joueur | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| fire-projectile | Effet RAY | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| heavy-rail | Rayon lourd | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| steel-slash | Balayage | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |
| dust-plume | Poussière | Arsenal | Effet partagé | cqc-pass18-arsenal-vfx.js |

## Lacunes et limites

- M1 : distinguer la présence du canon raccordé de la couverture de toutes ses armes.
- Harrier : rails de missiles et articulations non admis par le helper Pass36 ; vérifier les autres modules avant de conclure à une absence globale.
- Arsenal : les catégories rocket et missile partagent stinger-missile ; vérifier chaque incarnation avant de certifier la fidélité.
- Mantis : trois objets distincts, pas trois animations intégrales indépendantes.
- Black Color : huit images, fidélité absolue non certifiée par le catalogue.

## Contrat d'inventaire à étendre

UID, opus, édition, propriétaire, source, sprite objet, sprite vol, impact, traînée, audio, animation, intégration, état de vérification. Distinguer effet procédural, sprite natif et réemploi. Ne pas compter une famille générique comme une couverture exhaustive des variantes officielles.
