# Salon d’essayage

Sur l’écran [Équipe](effectif-1366.jpg), le bouton **Mouvements** ouvre le salon pour l’agent affiché. Sur [petit écran](effectif-320.jpg), on le reconnaît au triangle doré. À deux, sélectionner **Première ligne** ou **Réserve** avant d’ouvrir le salon.

Le salon utilise les planches et les coordonnées du combat. Il joue la marche selon la longueur du pas et la vitesse de l’agent. Le geste léger respecte les temps de préparation, de contact et de reprise. Un clic sur la vignette choisit la pose et arrête le défilement. Les flèches du clavier permettent de passer à la pose voisine. Sur écran très court, le bouton **Pas à pas** remplace les vignettes.

**Équiper la tenue** enregistre uniquement le choix de l’agent affiché. Fermer par la croix ou par Échap laisse le choix précédent intact. Le test retarde une image, en rend une autre indisponible, puis vérifie la reprise. Un chargement tardif ne peut pas écraser la tenue choisie entre-temps. Avec la réduction des mouvements activée, la lecture démarre uniquement sur demande.

[Marche sur ordinateur](marche-1366.jpg) · [Geste sur téléphone](geste-390.jpg) · [Paysage compact](marche-568.jpg) · [Vérifications du portail](proof.json)

## Version autonome

![Salon hors ligne](salon.jpg)

Extraire tout le ZIP et ouvrir `index.html`. Le dossier `originals` reste à côté de la page. Deux sélecteurs remplacent l’équipement et le retour au portail. Ils permettent de changer d’agent et de décor. Les vingt fonds sont fixes dans cette vue. La visionneuse est silencieuse et indépendante des sauvegardes.

Depuis la racine du dépôt, ces commandes relancent les essais. L’option `--write` enregistre les mesures et les captures dans ce dossier.

```sh
d=docs/cqc-reprise/2026-12-12/breakwater/menu
export CQC_BROWSER_PATH=/usr/bin/chromium
node "$d/test.mjs"
python3 "$d/export.py" /tmp/VEILBREAK-Salon.zip
node "$d/portable.mjs" /tmp/VEILBREAK-Salon.zip
```

Le contrôle [hors ligne](portable.json) utilise Chromium sans accès réseau. Playwright sert chaque fichier demandé depuis le ZIP via une interception locale. Le test couvre les 190 images, les deux mouvements et les changements de décor. L’ouverture directe en `file:` reste à vérifier sur l’appareil final. Les formats tactiles sont émulés.
