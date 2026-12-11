# Raccord des vingt châssis cybernétiques

Cette passe ajoute des costumes inventés à vingt identités existantes, sans nouveau personnage et sans remplacer un corps Original. Le contrat artistique utilise `kind: original-design`. La fondation native reconnaît ce type de création sous `provenance.kind: original-character-costume` ; le contrat demeure dans `authoredKind`, avec `originalDesign: true` et `canonicalAppearanceAttested: false`. Les références canoniques établissent l'identité, l'âge et les asymétries, pas l'existence officielle de ces nouveaux corps.

Chaque costume admis utilise l'ID `cyborg`, la famille `cyborg`, une pose statique native et deux dessins indépendants. Le compilateur exige une décision indépendante pour chacune des vingt demandes, les sources et mesures signées, les empreintes des candidats et des références. Le supplément indépendant `qa/cyborg-policy-review.json` atteste aussi la reconstruction mécanique complète, la direction artistique MGR et au moins deux codes personnels de chaque corps, reliés aux deux SHA de la paire et au SHA du rapport d'art. Ses assertions sont transportées vers `costumeConcept` et les trois indicateurs de revue natifs requis, sans modifier la policy protégée. Un handoff producteur seul ne rend rien sélectionnable. Les paires retenues restent bloquées ; aucune option de remplacement n'est fabriquée.

Les deux inclusions du registrar suivent le registrar Beauty & Beast dans `core-v032.html` et `unified-versus-v055.html`. Les autres écrans continuent d'utiliser le moteur Versus commun. La garde-robe native, ses préchargements et l'interdiction de lancer un corps incomplet sont conservés.

| Entrée | Raccord | Périmètre |
| --- | --- | --- |
| Core | Adaptateur natif `CQC_PASS17_CORE_COSTUMES.applyActors` | Les dix-huit UID `core__` existants ; Zero et Sigint conservent leurs UID `roster50__` et ne sont pas ajoutés au roster Core. |
| Versus et entraînement | Choix explicite ou mémorisé par UID et côté, via l'entrée réelle `prepareExternalPass10` | Les vingt identités existantes, uniquement pour les paires approuvées. |
| Académie, Arcade et Opérations | Le Versus embarqué consomme le choix du même UID et côté | Pas de nouveau sélecteur de costumes dans chaque écran de parcours. |
| Chroniques | Le contrôleur de sélection partagé consomme le choix mémorisé | Les récits et règles existants ne sont pas réécrits. |
| Relais 2v2 | La réserve garde sa propre tenue mémorisée valide | Les quatre corps passent les groupes de préparation existants ; une tenue invalide revient à Original. |
| Enregistrement, relecture et revanche | Les tenues de réserve figées restent dans `reserveCostumes` | Une ancienne métadonnée absente ou invalide utilise Original, sans emprunter les préférences actuelles. |

Le garde historique de Fear reste dans le suivi d'origine. La nouvelle tentative est explicitement autorisée par la demande de réessayer les refusés, sous le même UID et la même famille. Elle exige une nouvelle paire et une décision indépendante ; elle n'efface pas le refus précédent et n'utilise aucun alias pour changer l'identité.

Le rendu conserve la hauteur corporelle de référence de chaque UID. Les bornes corporelles, le pivot d'appui et l'axe horizontal proviennent des mesures signées, sans prendre les armes ou appendices pour la stature. Les directions ne sont pas des miroirs, les octets restent natifs, et aucune animation nouvelle ni définition 4K n'est déduite d'un agrandissement.

Les copies publiques sont préparées dans des fichiers neufs puis remplacées par `rename` : un ancien inode éventuellement partagé avec une vue de compilation n'est jamais tronqué. Les fixtures de corruption vérifient le montage avant d'utiliser des hardlinks privés ; leurs mutations portent seulement sur le JSON ou sur la suppression du lien privé, jamais sur les octets d'art partagés.

Les tests Node exercent les fondations, registrars, renderer et fonctions réelles d'entrée, ainsi que les échecs de validation et d'atomicité. Ils distinguent le transport de PNG simulé pour la disponibilité des véritables parcours navigateur, qui doivent être consignés séparément. Le catalogue antérieur de 542/549 options et les 380/381 profils restent des ensembles à conserver, auxquels s'ajoutent seulement les paires effectivement admises.

Une exception de métadonnée Original est documentée dans `original-jonathan-origin-fix.json` : le pivot horizontal de Jonathan MPO était ancré au pied gauche dans les alias droite idle/jump. Les deux seules valeurs sont corrigées vers le datum corporel108.5 relatif (151.5natif), confirmé indépendamment par le rendu réel. PNG, pivot vertical, hauteur, autres poses, direction gauche et nouveau châssis restent inchangés. Cela ne recertifie pas le dessin Original. La correction respecte les mouvements existants ; les autres décalages estimés par alpha sont des observations non certifiées, pas des défauts démontrés.
