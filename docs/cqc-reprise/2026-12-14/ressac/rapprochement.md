# Tenues citées dans l’audit de décembre

[Consulter les 212 tenues](rapprochement.csv) · [Ouvrir le registre](../registre/CQC-Animations-20261214.xlsx)

Les **194 références** du [fichier 37](../../../audit-cqc-2026-10-23/37_CANDIDATS_A_VALIDER.csv) proposent **212 couples distincts de personnage et de tenue**. Les 212 figurent dans la feuille *Tenues*. Depuis le [relevé historique](../registre/avant-531993f6.csv), 53 ont acquis plusieurs poses, 24 en avaient déjà et 135 restent au repos. Les 135 figurent déjà dans la feuille *À animer*, catégorie OF. Chaque tenue conserve son statut de candidate à la vérification visuelle.

## Où concentrer les dessins

| Incarnation | Tenues fixes citées dans le fichier 37 | Toutes les tenues officielles ou adaptées encore fixes |
| --- | ---: | ---: |
| Naked Snake · Delta · `archive__naked_delta` | 61 | 68 |
| Old Snake · MGS4 · `core__old_snake` | 33 | 41 |
| Snake · Peace Walker · `core__snake_pw` | 30 | 32 |
| Trois profils réunis | 124 sur 135 | 141 sur 246 |

Ces trois profils réunissent **57,32 %** des tenues officielles ou adaptées encore au repos. Les nombres de la première colonne sont inclus dans la seconde.

## Une divergence de personnage

La cible **C-0220** concerne les tee-shirts promotionnels de Peace Walker. Le [fichier 35](../../../audit-cqc-2026-10-23/35_COSTUMES_CANDIDATS_UID.csv) indique le soldat MSF `completion44__msf_soldier_44`. Le fichier 37 cite trois tenues de `core__snake_pw`, dont une avec plusieurs poses et deux au repos. Le CSV signale cet écart et conserve les deux UID. Les 209 autres lignes, avec UID concordants, comptent 76 tenues à poses multiples et 133 au repos.

Le rapprochement utilise l’UID de la proposition explicite du fichier 37 ou celui de la cible du fichier 35 quand seul le nom de l’épisode est donné. Il exige ensuite l’identifiant exact de tenue dans les deux registres. Un alias ne valide ni le visuel, ni l’édition, ni les variantes demandées.

## Reproduire le relevé

Depuis la racine du dépôt avec Python et openpyxl, lancer la vérification en lecture seule. Retirer `--check` pour régénérer le CSV.

```sh
python docs/cqc-reprise/2026-12-14/ressac/rapprochement.py --check
```
