# CQC — illustrations originales v0.56, volume 03

Cette branche d'archive conserve le ZIP original `CQC_Illustrations_Originales_v0.56_03.zip` sans modification, recompression ni transformation des images.

| Original | Octets | SHA-256 |
| --- | ---: | --- |
| `CQC_Illustrations_Originales_v0.56_03.zip` | 418208513 | `25d7744bc4999f4c33d42dca917fc1c3f4a5c2a1c0df81d2b8a198ea4c08754d` |

## Contenu

Le ZIP contient 215 membres : 208 images PNG, 4 fichiers JSON et 3 documents Markdown du projet CQC. `MEMBERS.json` contient leurs tailles, SHA-256, SHA-1, identités Git et CRC32. L'original est conservé en 50 blocs binaires ordonnés d'au plus 8 Mio.

## État de vérification

Le ZIP original a été relu intégralement par API GitHub au commit de contenu fixé : **418 208 513 octets et 50 blocs** correspondent à la source octet pour octet. Les **215 membres** ont passé leurs contrôles de taille, SHA-256, SHA-1, identité Git et CRC32. Le manifeste indique `complete: true` et `remote_verified: true`. `VERIFICATION.json` documente la relecture du commit de contenu `37057e58d0a8a69a7c3a07c3a12170a8cdf5ebc0`. Tous les blocs restent inchangés lors de l'ajout de cette preuve.

## Vérifier et restaurer

Télécharger la branche complète, puis utiliser Python 3 :

```bash
git clone --single-branch --branch archive/gpt-cqc-illustrations-v056-03-original-20261211 https://github.com/darknigthmare/shadow-codec-ops.git cqc-illustrations03
cd cqc-illustrations03
python3 restore_archives.py --verify-only
python3 restore_archives.py --output-dir /chemin/vers/un/dossier/existant
```

La vérification seule parcourt les blocs et tous les membres du ZIP sans créer un autre ZIP. La restauration refuse d'écraser un fichier existant et contrôle le fichier complet avant publication locale. Aucun membre n'est extrait ou exécuté. Le déploiement Git est désactivé sur cette branche.
