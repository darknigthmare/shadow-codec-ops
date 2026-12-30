# Autres vies

Depuis Extras, ouvrir **Vestiaire** puis **Autres vies**. Sélectionner la mission ou chercher le nom d’un personnage, puis choisir l’âge. Le bouton **Voir l’original** compare au dessin de la même fiche. **Autres incarnations** ouvre la fiche d’origine d’un autre épisode, par exemple celle d’Eli depuis Liquid. Un lien partagé avec `origine=1` conserve ce mode de lecture. Les créations qui y sont proposées appartiennent uniquement à la fiche ouverte. **Essayer en Versus** équipe temporairement J1. Le choix précédent reste enregistré. La préparation du match permet aussi d’équiper chaque joueur séparément.

Exemples pour une instance locale du jeu

- [Meryl de Shadow Moses, enfant](../../../../public/cqc/modules/costume-ages.html?uid=core__meryl_mgs1&tenue=oc-child)
- [Meryl de Shadow Moses, âgée](../../../../public/cqc/modules/costume-ages.html?uid=core__meryl_mgs1&tenue=oc-elder)
- [Sunny, projection adulte](../../../../public/cqc/modules/costume-ages.html?uid=roster50__sunny_mgs4&tenue=oc-adult)
- [Khamsin et sa machine de concours](../../../../public/cqc/modules/costume-ages.html?uid=core__khamsin&tenue=oc-child)

Les tenues inventées sont signalées par « Création CQC ». Leurs mensurations et leur histoire relèvent de la direction artistique du jeu. Les personnages existants conservent leurs dessins et leurs fiches, y compris les différentes périodes d’une même vie.

## Recensement

Le [registre initial](registre.json) dénombre les 382 fiches pour les projections en jeune adulte et à l’âge adulte. Il contient 216 créations pour des adultes et 12 pour des jeunes.

Le [registre des générations](generations.json) traite l’enfance et l’âge avancé indépendamment. Il porte sur 321 fiches humaines. Les 61 autres couvrent 34 machines et IA, cinq animaux et 22 entités sans personne identifiable, dont neuf cartons.

| Âge | Stade déjà représenté, alias compris | Tenues jouables par épisode |
| --- | ---: | ---: |
| Enfance | 17 | 304 |
| Âge avancé | 63 | 258 |

Les deux âges ont été dessinés pour 241 profils. Les doublons sont écartés au moyen du champ `existing`. Il indique par exemple Eli pour Liquid Snake, Tretij pour Psycho Mantis et les incarnations tardives d’Ocelot pour Revolver Ocelot. `family` regroupe des identités pour cet inventaire. Le jeu reste indexé par la paire `uid` et `tenue`.

Chaque entrée documente sa décision. Une tenue dessinée possède un champ `design`, une tenue prête pour le combat un champ `gestes` dans ce dessin. Seules les séries complètes de poses peuvent être essayées. Les [planches initiales](planches.json) et les [planches des générations](planches-generations.json) indiquent les dimensions et les empreintes des fichiers WebP sans perte et de leurs sources.

## Dessins et simulation

Chaque série jouable comprend un repos, quatre temps de marche, un saut, une garde, une position basse, trois temps de frappe, un recul et une chute. La vue vers la gauche utilise le reflet des dessins vers la droite. Les techniques réutilisent ces poses selon la séquence de chaque commande. Les images d’une même planche peuvent être séparées par une coupe oblique. Les polygones de découpe des mouvements sont validés avant leur admission.

Les 790 créations sont jouables, soit 10 270 dessins de base. Les deux pilotes possèdent en plus une silhouette et douze poses à pied pour l’étude en galerie. Choisir le mouvement dans la liste pour l’observer image par image.

Les [gestes de tir et de lancer](tirs.json) ajoutent 874 dessins aux 528 tenues dotées de techniques à distance en Versus. Les 1 421 commandes sont vérifiées dans les deux orientations. Le repère d’émission est mesuré sur l’objet ou l’arme du dessin. Une seconde pose permet par exemple de distinguer un lancer d’un tir. Les commandes de mêlée et les autres tenues conservent leurs gestes.

Les [retouches de poses](reprises.json) remplacent 64 dessins dans 41 tenues. Elles concernent notamment la garde, les appuis et les chutes. Ce sont des corrections du cycle principal. Elles ne s’ajoutent pas au nombre de poses.

La taille affichée et les règles de collision sont indépendantes. La hauteur visible des personnages en fauteuil tient compte de la position assise. Pour Chris âgé et Huey enfant dans *Peace Walker*, la roue arrière sert de repère lorsque le buste se déplace. Les pilotes de Khamsin et de Big Boss dans *Snake’s Revenge* utilisent le gabarit de leur machine en combat. Le menu des poses donne accès aux pilotes à pied. La caméra des équipes tient compte des remplaçants géants dès la mise en place. Les parties de Core conservent leurs choix dans le replay.

## Vérification

Depuis la racine du dépôt, avec Node et Chromium pour les deux derniers contrôles. La variable `CQC_BROWSER_PATH` peut indiquer le chemin de Chromium.

```sh
node --test scripts/test-cqc-ages.mjs
node docs/cqc-reprise/2026-12-30/ages/check.mjs
node docs/cqc-reprise/2026-12-30/ages/equite.mjs
```

Le contrôle de galerie et de combat vérifie les appels de dessin dans les deux orientations, la correspondance des cellules, les essais et les lancements de duels. Le contrôle d’équité compare la simulation avec celle des apparences d’origine et relit un combat contre Gander après un changement de sauvegarde. Avec `--write`, chacun enregistre ses résultats après réussite dans [controle.json](controle.json) et [equite.json](equite.json). Les vérifications automatiques ne jugent ni la ressemblance ni tous les détails de continuité graphique.
