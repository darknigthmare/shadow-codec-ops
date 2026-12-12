# PNG du vestiaire hébergés sur GitHub

Les [274 PNG vérifiés à distance](checks.json) complètent les [280 empreintes déjà contrôlées dans Git](../../../field/archive/matches.csv). Les 554 empreintes distinctes du relevé initial ont désormais une source vérifiée. Le jeu reste dépendant de GitHub pour ses téléchargements. Ces contrôles ne créent aucune tenue et ne changent aucun choix dans le jeu.

| Contrôle | Résultat |
| --- | ---: |
| Métadonnées prioritaires auxquelles il manquait une seule référence de page | 55 |
| PNG distincts correspondants vérifiés en premier | 51 |
| Total des PNG vérifiés à distance, priorité incluse | 274 |
| Octets contrôlés en mémoire | 509 508 687 |
| Révisions GitHub immuables | 18 |
| Tailles, empreintes SHA-256, réponses HTTP 200, CORS et décodages RGBA valides | 274 |
| Dimensions conformes aux registres du jeu | 274 |

Ces PNG concernent 132 tenues distinctes réparties sur 71 identifiants. Elles représentent 132 accès Versus et 41 Core, différents des [56 aperçus précédemment vérifiés](../previews.json). Les 274 fichiers restent absents du cache Git examiné. Le statut `NEEDS_EXTERNAL_PNG` du [relevé antérieur](../next.csv) décrit toujours cette dépendance locale.

## Essai de combat

[Deux duels locaux sous Chromium](fight.json), un dans chaque moteur, ont atteint la phase de combat. Venom en châssis cybernétique occupe le premier emplacement, orienté vers la droite. Snake en camouflage Marais occupe le second emplacement, orienté vers la gauche. Dans chaque moteur, le contrôle vérifie les identifiants, les costumes et le rattachement de leurs sprites actifs au rendu. Les deux options correspondent à `core__venom:cyborg` et `core__snake:mgs3-camo-swamp`.

Les deux métadonnées et les deux PNG distants de cet échantillon ont été lus depuis les révisions immuables du dépôt. Un troisième PNG provient des objets Git locaux. Le navigateur a reçu ces octets après vérification par interception des cinq URL exactes. Seules ces deux tenues ont été testées en combat pendant ce contrôle. La disponibilité permanente du serveur, la production Vercel et les autres combinaisons de duels ne sont pas couvertes.

## Reproduction

Le contrôle des reçus ne demande aucun accès réseau. Depuis ce dossier, lancer les commandes suivantes.

```sh
python3 scan.py
node --test test.mjs
```

La commande complète utilise Python 3, Pillow, curl, Git, Node, Chromium et Playwright. Elle lit les 274 URL publiques une fois chacune en mémoire, par groupes de trois lectures simultanées au maximum. Elle conserve les reçus partiels et s’arrête en cas de réponse HTTP 403 ou 429. Les deux PNG témoins sont transmis directement au test de combat en mémoire. Aucun fichier image n’est écrit.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
python3 scan.py --read --combat
node --test test.mjs
```

Pour rejouer uniquement les deux combats avec les reçus disponibles, la commande suivante relit les deux métadonnées et les deux PNG témoins sur GitHub. Le chargement automatique d’objets Git manquants reste désactivé.

```sh
CQC_BROWSER_PATH=/usr/bin/chromium node fight.mjs --sample
```
