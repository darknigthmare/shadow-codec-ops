# CQC Versus Legacy v0.56 — Archive originale

Cette branche conserve intégralement `CQC_Versus_Legacy_v0.56.zip`, sans modifier les octets du ZIP. Elle contient les sources, images, documents et historiques présents dans cette édition du jeu.

- Taille exacte du ZIP : **399446912 octets**.
- SHA-256 : `7a34ed2ad2613e93a4f0225b3c039fa345f3a16bb2afda3204e8c2ef9d3e093b`.
- Membres ZIP : **1322**, total décompressé : **604915590 octets**.
- Découpage de transport : **48 blocs**, chacun de 8 Mio au maximum.

## Restaurer et contrôler

```bash
git clone --depth 1 --single-branch --branch archive/chatgpt-cqc-versus-legacy-v056-20261211 https://github.com/darknigthmare/shadow-codec-ops.git cqc-v056-archive
cd cqc-v056-archive
python3 restore.py
```

Le script recrée le ZIP original, contrôle tous les blocs, les empreintes globales puis les CRC et empreintes des 1 322 membres. Il refuse d'écraser un fichier existant. Python 3 et sa bibliothèque standard suffisent.

Pour effectuer les mêmes contrôles sans écrire une seconde copie du ZIP :

```bash
python3 restore.py --verify-only
```

Après restauration, extraire le ZIP puis ouvrir `cqc-versus-v056/index.html`, conformément à la notice du jeu. Les notices et limites de l'édition d'origine sont conservées dans l'archive.

## Fichiers de contrôle

`MANIFEST.json` décrit le ZIP et chaque bloc avec sa position, sa taille, ses empreintes SHA-256/SHA-1 et son identité de blob Git. `MEMBERS.json` contient le nom, les tailles, les CRC et les empreintes de chacun des membres. `SHA256SUMS` fournit une liste de contrôle pour les fichiers publics de cette branche.

Cette branche est une sauvegarde indépendante du code courant. Elle ne contient aucun workflow de déploiement ; sa configuration Vercel désactive les déploiements Git.

## Relecture indépendante terminée

La sauvegarde complète a été relue depuis GitHub dans un dépôt neuf. Les 399 446 912 octets du ZIP, les 48 blocs et les 1 322 membres ont été contrôlés intégralement. `MANIFEST.json` indique `complete: true` et `remote_verified: true`. `VERIFICATION.json` conserve les empreintes, la méthode et le commit de données vérifié : `2cfa6cda597f10e63a5d7755a2452d72069a2136`.
