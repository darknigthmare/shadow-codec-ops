# Extraction de Nacre

Les dix agents de VEILBREAK portent une veste de pluie gris bleu marquée de sel et des rubans orange. Chaque pose fixe est tournée vers la droite. Le visage est de profil, les épaules ouvertes comme sur les illustrations fournies. Certains accessoires tenus en main dans les dessins initiaux sont rangés ou absents pour laisser les mains libres. Les gabarits et les marqueurs d’identité ont été comparés visuellement aux dix sprites de référence.

Les dix PNG transparents du jeu sont les originaux générés. Les fichiers totalisent 13 197 041 octets. Aucun pixel d’alpha supérieur à 24 ne touche les bords. Aucun miroir, redimensionnement, recadrage ou réencodage n’a été appliqué. Il s’agit d’un dessin par tenue, sans animation ou seconde vue native. La définition UHD et une fidélité absolue ne sont pas certifiées.

Le fichier `admission.json` donne les références, les demandes de génération, les observations, les mesures et les empreintes des dix images et de leurs références. Pour reproduire les calculs avec Node et `pngjs` disponible dans l’environnement de vérification, exécuter depuis la racine du dépôt

```sh
node docs/cqc-reprise/2026-12-12/scale/extraction/check-pivots.cjs
```

Le pivot horizontal correspond à la moyenne des centres des deux semelles dans le cadre d’alpha supérieur à 24. Le contrôle utilise les 4 % inférieurs de la silhouette, arrondis au pixel supérieur. Il regroupe les colonnes d’alpha supérieur à 128 espacées de huit pixels vides au maximum et conserve les deux groupes de plus de vingt pixels de large. Les mesures situent les appuis du dessin et n’affectent aucune collision.
