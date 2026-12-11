# Groupe a — châssis cybernétiques originaux

Les cinq costumes inventés concernent les incarnations PS2 originales de The Fear, The End, The Fury, Volgin en uniforme et Raikov. Ils ne sont pas présentés comme des costumes officiels. Dix vues statiques indépendantes sont sélectionnées dans `handoff.json`, chacune en PNG RGBA natif 1024×1536.

Les références canoniques ont été archivées sans transformation et examinées. `references.json` conserve leurs URL, SHA256, dimensions et limites de provenance. Les sources anciennes PS2 établissent l'identité, la palette et les asymétries ; le châssis carbon/ceramic, ses tendons et ses actionneurs restent une création.

`generation-ledger.jsonl`, `prompts/` et `responses/` conservent les treize demandes et sorties. Les trois candidats écartés restent intacts : Fear gauche01 orienté à droite, End gauche01 avec mains de carabine inversées, Volgin droite01 regardant bas/front. Les correctifs sont de nouvelles sorties image_gen. `source-preservation.json` vérifie l'identité octet pour octet de chaque candidat et de son PNG natif original. Aucun miroir, redimensionnement, upscale ou changement de pixel externe.

`geometry.json` contient les rects alpha>8 avec marge2px, les pivots, les contacts de semelles mesurés alpha>128 et les annotations anatomiques. Pour l'affichage, utiliser `displayHeight / bodyHeight`, le bas de `previewStatureBounds` et `previewDatumX` ; les armes, le perroquet et les équipements dorsaux ne déterminent pas la stature corporelle. `qa-registered.html` affiche directement les PNG d'origine sur fonds clair/sombre, avec axe et sol communs. `qa-registered.png` est une capture de cette page, pas un sprite de remplacement.

Les tailles affichées de sélection sont préservées :230px pour Fear/End/Fury,235px pour Volgin,215px pour Raikov. Les détails fins des visages, cicatrices, insignes et assemblages cachés restent qualifiés dans le handoff. Aucune certification1:1 absolue ni4K.

Fear conserve son UID `core__fear` et sa famille `cyborg` explicitement dans chaque demande. Le nouvel essai avait été autorisé par l'utilisateur ; la garde historique est conservée, sans dissimulation d'identité. Aucun refus de génération n'a été reçu dans ce lot. Les autres erreurs et les correctifs sont archivés dans `errors-and-refusals.json`.

Aucun fichier public, code de registre, catalogue ou historique Git n'a été modifié par ce producteur. Le dossier auteur est figé et soumis à `world_gap_audit`. Le rapport indépendant attendu est `cyborg20/qa/art-review.json`, déjà référencé par chemin dans le handoff ; aucun SHA de ce rapport ne sera ajouté au dossier auteur après sa signature.
