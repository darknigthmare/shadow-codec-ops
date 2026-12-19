# VEILBREAK · Suivi Riptide du 12 décembre 2026

Le [classeur cumulatif](CQC-Veilbreak-riptide-20261212.xlsx) s’ouvre sur **Bilan Riptide**. Les neuf nouvelles tables détaillent les gestes bas des agents et les phases des trois géantes. Les 88 feuilles du [suivi précédent](../../surge/tracking/CQC-Veilbreak-defense-20261212.xlsx) gardent leur contenu XML et leurs relations à l’identique. Le [reçu de relecture](readback.json) donne les empreintes des sources, les nombres de lignes et les contrôles des médias.

Les [88 planches](../low/README.md) ajoutent 240 dessins de coups bas et 24 dessins de glissade. Sur ces 264 poses, 103 présentent un seul appui et 161 en présentent deux. Les [deux cas les plus proches du bord](../low/boundary.jpg) conservent 7,66 et 8,97 unités de marge au talon. Les vêtements ou les bras peuvent dépasser du cadre. Sur les 160 blocages mesurés, l’éclat de garde recouvre les deux silhouettes dès sa première image. Les huit glissades sont sans impact.

## Lire les preuves

| Feuille | Portée des données |
| --- | --- |
| Gestes bas par tenue | Une ligne par planche. Les huit tenues de Switchback ont une seconde ligne pour le pas glissé. Chaque geste est identifié par la tenue et la commande. Les colonnes groupées donnent les sources et les empreintes des PNG. |
| Poses des gestes bas | La préparation, l’action et le retour sont mesurés séparément. Le pivot horizontal est exprimé dans les pixels de la découpe et le décalage en fraction de hauteur du combattant. La marge au talon est calculée pour une hauteur debout de 230 unités et une limite de déplacement à 112 unités du bord. Les [deux marges les plus faibles](../low/boundary.json) ont été contrôlées dans le jeu. Le point de contact concerne la pose active du coup bas. Aucun contact n’est attribué au pas glissé. |
| Ombres des gestes bas | Les positions, profondeurs et rayons sont indiqués en millièmes de la hauteur debout. Les opacités sont en pourcentage. Les [mesures des appuis](../ground/contacts.json) couvrent les deux orientations à deux hauteurs de personnage. |
| Contacts bas | La [sonde visuelle](../effects/probe.json) isole le premier dessin de l’effet sur le combattant et sur la garde de son adversaire. Les deux distances sont comptées séparément. Une valeur nulle indique que la mesure ne détecte pas de recouvrement à cette image. |
| Salon des gestes bas | Le [salon d’essayage](../menu/proof.json) est testé en mode tactile sur huit formats d’écran. Le [salon portable](../menu/portable.json) fait l’objet d’un relevé distinct. |
| Sons des gestes bas | Les [onze mesures audio](../audio/audit.json) sont issues du dojo. Le repère dans [l’extrait](../audio/gestures.mp3) est exprimé en secondes. Un duel local avec deux Switchback contrôle en plus le départ simultané du même geste. |
| Phases des géantes | Deux manches par combat, en [mode normal](../arena/arena.json) et avec les [mouvements réduits](../arena/collisions.json). Un changement de phase provoqué par un contact laisse cet impact dans la phase précédente. Les points de vie affichés correspondent à l’entrée dans la phase. |
| Ouvertures des géantes | Trois [essais complémentaires](../arena/openings.json) et leur [version à mouvements réduits](../arena/openings-reduced.json) isolent les neuf ouvertures, une par géante et par phase. Les colonnes groupées indiquent l’action de la géante, le libellé du repère et la réponse de Blind Ledger. Ces essais ne sont pas ajoutés aux totaux des duels. |
| Galerie Riptide | **Fichier** ouvre la pièce de contrôle dans le dépôt local. **GitHub** cible la révision indiquée, sous réserve de sa publication et des droits de lecture. La rubrique **Archives** remet à jour les chemins relatifs des médias précédents depuis le nouveau classeur. |

Les liens locaux des feuilles historiques restent relatifs aux dossiers de leurs classeurs d’origine. Utiliser **Galerie Riptide** depuis ce nouveau classeur pour retrouver les mêmes fichiers. La relecture vérifie les empreintes des médias et les adresses inscrites, sans accès réseau.

Les mesures décrivent les conditions des essais automatisés. Elles ne constituent ni un avis artistique ni une validation d’équilibrage entre joueurs. Les nouvelles poses n’entraînent aucune clôture parmi les 2 154 demandes historiques de costumes.

## Régénérer

Exécuter les commandes depuis la racine du dépôt avec Python 3.10 ou plus récent, openpyxl et Pillow. Conserver les anciens suivis dont les styles sont réutilisés.

```sh
python3 docs/cqc-reprise/2026-12-12/riptide/tracking/build.py
python3 docs/cqc-reprise/2026-12-12/riptide/tracking/build.py --revision codex/cqc-atmosphere-20261212 --write
```

La commande sans option effectue tous les contrôles en mémoire. L’option `--write` enregistre le classeur et le reçu après relecture. L’option séparée `--draft` permet une répétition en mémoire pendant les admissions. Les [planches admises](../low/report.json), les [essais des poses](../low/qa.json), le [catalogue](../../../../../public/cqc/data/veilbreak-content.json) et les tableaux chargés en jeu doivent concorder pour l’édition finale.
