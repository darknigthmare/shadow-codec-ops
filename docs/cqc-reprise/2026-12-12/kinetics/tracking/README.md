# Suivi de production CQC et VEILBREAK

[Ouvrir le classeur cumulatif](CQC-Veilbreak-suivi-20261212.xlsx) · [Contrôles de relecture](readback.json)

Le classeur s’ouvre sur **Bilan de production**. Ses liens mènent aux sept nouvelles feuilles et aux historiques de combat et d’échelle. Les 39 feuilles précédentes conservent leurs données, leurs formules et les références propres à chaque passe.

- **Scènes illustrées** rassemble les 60 passages et les remarques de contrôle. Les chemins partent de `public/cqc/`. Les illustrations restent dans le projet pour éviter de les dupliquer dans Excel.
- **Mouvements des machines** distingue trois modèles articulés et seize modèles avec des détails mobiles. **Pièces articulées** recense les 28 PNG distincts. Une même pièce peut servir sur plusieurs appuis.
- **Musique et épilogue** reprend les mesures de [Ligne de flottaison](../music/README.md) et signale [Ressac](../music/ending/README.md), qui se lance à la demande dans le dénouement.
- **Bilan des tenues** et **Tenues à examiner** suivent les [2 154 demandes historiques](../archive/queue.csv). La seule clôture concerne le châssis d’origine de Fenrir. Déplier les colonnes H à T pour consulter les codes, les empreintes, les identifiants et les liens d’archive.

## Reproduction

Utiliser Python 3, openpyxl 3.1.5 et le classeur de livraison à 39 feuilles `CQC-Suivi-et-combats-20261212.xlsx`. Sa somme SHA-256 est `f2fe04447756ea339ffde6912991beb138d7843191027315a80e404a83946fa6`.

Depuis la racine du dépôt, indiquer l’emplacement du fichier de départ.

```sh
python3 docs/cqc-reprise/2026-12-12/kinetics/tracking/build.py --base /chemin/vers/CQC-Suivi-et-combats-20261212.xlsx
```

Le script compare les fichiers XML et les relations des feuilles précédentes octet par octet. Il relit aussi les 2 154 couples personnage et famille, vérifie les empreintes des 60 scènes, les fichiers de pièces, les rapports audio et les liens internes ajoutés. Il écrit le classeur et le reçu dans le dossier du script.
