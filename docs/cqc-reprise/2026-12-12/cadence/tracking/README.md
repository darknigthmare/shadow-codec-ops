# VEILBREAK · Suivi Cadence du 12 décembre 2026

Le [classeur cumulatif](CQC-Veilbreak-cadence-20261212.xlsx) s’ouvre sur **Bilan Cadence**. Il ajoute un bilan et neuf tables aux 98 feuilles de [Riptide](../../riptide/tracking/CQC-Veilbreak-riptide-20261212.xlsx). La relecture compare le XML des feuilles historiques et leurs relations à l’octet près. Le [reçu](readback.json) donne les empreintes des fichiers consultés et les décomptes de la passe.

Les **20 planches inédites** apportent 240 dessins aux 80 tenues déjà jouables. Le catalogue passe de 789 à 809 images natives. Les dix agents ont désormais une illustration de provocation et de victoire, déclinée selon la tenue. Les 2 154 demandes historiques de costumes conservent leur état antérieur.

## Lire les tables

| Feuille | Données et limites |
| --- | --- |
| Attitudes par tenue | Les quatre premières tenues d’un agent occupent sa première planche. Les quatre suivantes sont dans la seconde. Les trois mesures de visibilité proviennent des miniatures réelles du [salon](../selection/attitudes.json). |
| Découpes des attitudes | Les [rectangles natifs](../actors/atlas.json) sont comparés au registre du jeu. La marge mesure la distance au bord du PNG entier. Le pivot est exprimé dans les pixels du rectangle. |
| Signaux de manche | Le [mixeur](../audio/README.md) produit 67 formes d’onde, dont une famille commune aux machines. Les repères marquent les 16 exemples présents dans [l’extrait](../audio/cadence.mp3). |
| Duels sonores | Les [deux essais](../audio/duels.json) de Blind Ledger se jouent avec des entrées scriptées et un chronomètre court. Le [contrôle dans le client](../audio/controls.json) vérifie séparément le clavier, le tactile, une manette simulée et la coupure du son. |
| Décisions de manche | Le [relevé du moteur](../draw/draw.json) distingue les séquences de scores, les fins de chronomètre, le double K.-O. et les résultats du portail. Les [deux parties dans le navigateur](../draw/browser.json) vérifient les égalités sur deux manches en 1v1 et 2v2. |
| Scènes après victoire | Les [60 lectures](../finale/probe.json) concernent 30 illustrations existantes, chacune présentée contre un agent puis contre une machine. Les cinq mesures par lecture suivent le dessin des effets. |
| Contrôles des écrans | Chaque largeur et hauteur est comptée une fois par écran testé. Les annonces, le sélecteur, le salon, les [commandes de combat](../actors/browser.json) et la finale disposent de contrôles différents. |
| Gestes et commandes | Les durées des provocations suivent le contrôleur à 60 images par seconde. Les [sauts et ruées](../mobility/README.md) réutilisent des dessins du jeu. Les illustrations de saut dédiées restent ouvertes pour les dix agents. |
| Galerie Cadence | La galerie réunit les 20 PNG natifs, les captures de contrôle et l’extrait audio. Les liens **Fichier** supposent la structure locale du dépôt. Les liens **GitHub** nécessitent la révision indiquée et les droits de lecture. |

Les liens des feuilles précédentes restent relatifs aux dossiers des anciens classeurs. Pour retrouver leurs médias depuis cette version, utiliser la rubrique **Archives** de **Galerie Cadence**. Les adresses GitHub sont contrôlées dans le classeur sans demande réseau.

## Régénérer

Exécuter depuis la racine du dépôt avec Python 3.10 ou plus récent, openpyxl et Pillow. Conserver les anciens suivis dont les styles sont réutilisés.

```sh
python3 docs/cqc-reprise/2026-12-12/cadence/tracking/build.py
python3 docs/cqc-reprise/2026-12-12/cadence/tracking/build.py --revision codex/cqc-atmosphere-20261212 --write
```

La commande sans option effectue la relecture stricte en mémoire. L’option `--write` enregistre ensuite une seule édition et son reçu. Le mode de travail `--draft` autorise les essais avant la toute dernière mesure des duels sonores et ne peut pas écrire le classeur.
