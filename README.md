# CQC — illustrations originales v0.56, volume 03

Cette branche d'archive conserve le ZIP original `CQC_Illustrations_Originales_v0.56_03.zip` sans modification, recompression ni transformation des images.

| Original | Octets | SHA-256 |
| --- | ---: | --- |
| `CQC_Illustrations_Originales_v0.56_03.zip` | 418208513 | `25d7744bc4999f4c33d42dca917fc1c3f4a5c2a1c0df81d2b8a198ea4c08754d` |

## Contenu

Le ZIP contient 215 membres : 208 images PNG, 4 fichiers JSON et 3 documents Markdown du projet CQC. `MEMBERS.json` contient leurs tailles, SHA-256, SHA-1, identités Git et CRC32. L'original est conservé en 50 blocs binaires ordonnés d'au plus 8 Mio.

## État de vérification

La vérification locale est terminée. La relecture réseau indépendante est en attente ; `complete` et `remote_verified` restent faux jusqu'à sa réussite.

## Vérifier et restaurer

Télécharger la branche complète, puis utiliser Python 3 :

```bash
git clone --single-branch --branch archive/gpt-cqc-illustrations-v056-03-original-20261211 https://github.com/darknigthmare/shadow-codec-ops.git cqc-illustrations03
cd cqc-illustrations03
python3 restore_archives.py --verify-only
python3 restore_archives.py --output-dir /chemin/vers/un/dossier/existant
```

La vérification seule parcourt les blocs et tous les membres du ZIP sans créer un autre ZIP. La restauration refuse d'écraser un fichier existant et contrôle le fichier complet avant publication locale. Aucun membre n'est extrait ou exécuté. Le déploiement Git est désactivé sur cette branche.
