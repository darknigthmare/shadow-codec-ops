# CQC 0.56 — deux pages HTML originales

Cette branche conserve les deux pages autonomes originales, avec leurs images intégrées, sans modifier leurs octets.

| Fichier | Octets | Blocs |
|---|---:|---:|
| JOUER_CQC_v0.56.html | 260 407 176 | 32 |
| ALBUM_354_RECITS_ILLUSTRES_v0.56.html | 255 786 704 | 31 |

Total : **516 193 880 octets**, répartis en **63 blocs** de 8 MiB maximum. Chaque page contient 487 images sous forme d’URL data:.

## Restaurer les pages

Utiliser Python 3.9 ou une version ultérieure, sans dépendance supplémentaire :

~~~sh
python3 restore.py --output-dir restored
~~~

Les deux fichiers HTML sont créés dans le dossier choisi. Ouvrir ensuite les fichiers restaurés dans un navigateur. Le script contrôle chaque bloc, puis la taille, les empreintes SHA256/SHA1, l’identité Git et le CRC32 du fichier complet. Il refuse d’écraser une destination existante.

Pour contrôler l’archive sans créer une autre copie des HTML :

~~~sh
python3 restore.py --verify-only
~~~

Pour restaurer une seule page :

~~~sh
python3 restore.py --file JOUER_CQC_v0.56.html --output-dir restored
~~~

Les manifestes individuels se trouvent dans le dossier manifests. Le manifeste général est MANIFEST.json.

## État de vérification

**Conservation complète et relecture réseau indépendante réussie.** Les 63 blocs ont été relus depuis GitHub et chaque octet a été comparé aux deux HTML originaux. Les tailles, SHA256, SHA1, identités Git et CRC32 des deux fichiers complets ont été confirmés.

Commit de contenu relu : f9d7e1f140aebc2fa1b4211288c42206cd599916.

Les manifestes général et individuels portent complete=true et remote_verified=true. La preuve détaillée publique est REMOTE-VERIFICATION.json. Le script de restauration a également été vérifié sur une restitution exacte, le refus d’écrasement et la détection d’un bloc corrompu.

Cette branche est une conservation d’originaux. Les déploiements Git sont désactivés dans vercel.json.
