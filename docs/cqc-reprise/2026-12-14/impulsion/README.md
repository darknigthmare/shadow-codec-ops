# Impulsion · Gestes de combat

[Registre Excel](../registre/CQC-Animations-20261214.xlsx) · [Comparaison avec les dix commandes précédentes de chaque tenue](../registre/commandes-bf053264.csv) · [Contrôle des phases](../registre/contacts.py)

Parallaxe reprend sa garde après avoir déposé son leurre. Il se baisse pour le rappeler, repart après le scan et vérifie les trajectoires dans son optique après son super. Les quatre commandes gardaient auparavant la pose de l’effet jusqu’au retour au repos. Le comparatif interactif montre les deux versions de chaque geste dans les deux sens.

## Ce qui a changé

Une commande est comptée une seule fois par tenue. Elle passe le seuil si chaque sens montre au moins trois dessins distincts du repos sur l’ensemble de la préparation, de l’action et du retour. Les pixels transparents et les reflets ne créent pas un dessin supplémentaire. Certaines commandes utilisent quatre dessins. Plusieurs techniques peuvent partager un appui.

| Famille | Tenues améliorées | Commandes améliorées |
| --- | ---: | ---: |
| Origine | 334 | 1 437 |
| Rétro | 95 | 896 |
| Officielle ou adaptée | 68 | 567 |
| Tenue de soirée | 100 | 484 |
| Châssis cybernétique | 29 | 252 |
| Zombie | 11 | 107 |
| Dité | 12 | 98 |
| Metal Gear | 10 | 87 |
| Nouvelle génération | 13 | 79 |
| Furry | 5 | 46 |
| Autre création | 1 | 10 |
| **350 profils concernés** | **678** | **4 063** |

Les 703 apparences étudiées ici passent de 2 967 à 7 030 commandes au seuil. Les 27 110 commandes des [planches précédentes](../rythmes/README.md) le conservent. Les 26 apparences animées uniquement par pièces font l’objet d’un suivi distinct dans **Pièces**. Les totaux portent sur le nombre de dessins de combat effectivement sélectionnés. Ils ne mesurent ni la quantité d’illustrations originales ni la qualité de chaque animation.

### Variété des gestes

Le [détail par tenue](variete.csv) compare les dix commandes des 703 apparences étudiées. En comptant par tenue les ordres de poses distincts dans les trois phases, hors repos et sans tenir compte de la durée, on passe de 4 756 à 5 013. Il y a 234 hausses, 464 égalités et cinq baisses d’une unité. Ces cinq cas sont Meryl MGS4 Zombie, Olga MGS2 Châssis, Quiet Furry, Snake AC!D en soirée et The End Zombie. Chacun conserve dix séquences distinctes si on prend aussi en compte les durées.

Le classeur mesure séparément les « jeux de poses ». Il groupe les mêmes dessins même quand ils apparaissent dans un ordre différent. Cet indicateur augmente pour 158 tenues et baisse d’une unité pour 14. Chaque commande conserve tous les dessins hors repos qu’elle montrait auparavant.

### Choix des poses

Le moteur examine les images jouées à 60 Hz. Il réutilise d’abord un dessin de la technique que la durée du mouvement ne laissait pas voir. À défaut, il choisit un appui dans la tenue et le sens en cours, selon le geste du combattant, le type d’arme et la commande. Il conserve les dessins uniques des phases extérieures. Les mains, les armes et les projectiles conservent leur point de départ au contact.

- Sam, masque fermé, fait un pas puis tient sa concentration. La provocation ne déclenche aucun coup de lame.
- Johnny lève son arme pendant les 15 dernières images de sa préparation de 39 images. Les tirs annoncés et les rafales continuent de prendre leurs coordonnées sur les dessins vérifiés.
- Dans les arènes étendues, la caméra tient compte des poses affichées. Les murs, les points de départ et le plafond continuent d’utiliser les dimensions de simulation.
- Si le rendu omet l’unique image active entre deux affichages, le moteur peut la montrer au premier retour. Cette correction est liée à l’attaque en cours. Elle n’émet aucun projectile et s’efface en cas de coup reçu, de mise au sol ou de relevé.

### Contrôles

La référence est [bf053264](https://github.com/darknigthmare/shadow-codec-ops/commit/bf05326441471e9dbc1fa4b0bcd11eeb7b0603d9). Le contrôle porte sur 14 060 séquences directionnelles et leurs 694 452 images de simulation. Il vérifie la durée de chacune des trois phases et les dessins actifs. Les 5 949 séquences déjà au seuil sont comparées en entier, y compris les 15 cas où un seul côté était au seuil.

Pour six utilitaires, le repos apparaissait au moment de l’effet. Le dessin de travail d’origine est désormais tenu pendant cette image dans chaque sens. Les six tenues concernées sont Ocelot MGS1 et Solid en Metal Gear, Mantis TTS en châssis, le double trépied en trench et les versions d’origine de Mastiff et Slider.

[Duels dans Chromium](duels.mjs) couvre douze tenues sur un écran tactile de 390 × 844. Les 48 commandes jouées de chaque côté passent de 14 à 96 séquences au seuil sur 96. Le contrôle observe 4 752 images, dont 452 images actives identiques à la référence, 96 retours au repos et deux rafales différées de Meryl. Une seconde série de huit duels contrôle 1 108 images pour les six utilitaires recalés, la provocation de Sam et une recharge de référence.

[Essai à cadence réduite](cadence.mjs) compare les six visées de Johnny, Quiet, Volgin et The End et la grenade de Chris dans les deux sens. Sur 28 lancements, les 14 paires de trajectoires correspondent, y compris quand le rendu saute le tir. L’essai vérifie également 580 traits de visée et les 28 retours au repos.

Les contrôles des visées P47 et P48 appliquent les styles de combat au profil de référence avant de le comparer au profil joué. Le manifeste conserve les 499 références externes dans le même ordre. Seule l’empreinte du script propriétaire change dans les 43 entrées concernées. Les contrôles rejettent le mélange des versions et toute modification des adresses.

## Reproduire

Depuis la racine du dépôt, avec Chromium, Playwright et les [dépendances du registre](../registre/README.md). Le comparatif autonome embarque les rendus de Parallaxe obtenus avec le moteur de référence et le moteur actuel.

```sh
node --test scripts/test-cqc-impulsion-20261227.mjs
cd docs/cqc-reprise/2026-12-14
node impulsion/duels.mjs
node impulsion/cadence.mjs
node impulsion/apercu.mjs /tmp/Parallaxe-Impulsion.html
cd registre
bash reproduire.sh --check
python3 -B comparaison.py --rythmes
python3 -B comparaison.py
```
