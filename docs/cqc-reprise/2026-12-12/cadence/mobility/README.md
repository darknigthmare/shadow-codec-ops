# Mobilité des agents VEILBREAK

Les dix agents et leurs huit tenues réemploient leurs dessins de marche, de garde, de flexion et de préparation. Une impulsion, un genou levé, un regroupement au sommet et deux positions de descente suivent la vitesse verticale du moteur. À l’arrêt, la réception dure six ticks à 60 Hz. En déplacement, le contact dure un tick puis la marche reprend. Une ruée enchaîne le départ, la foulée et le freinage pendant onze ticks au maximum. Un obstacle ou une interruption coupe la séquence.

La planche [motion.webp](motion.webp) montre un exemple par agent et couvre les huit familles de tenues. Chaque colonne recentre horizontalement le personnage. Le saut conserve la hauteur de la simulation relative au trait de sol. Au sommet, les genoux remontent par translation du dessin entier. Les zones de contact restent celles du moteur. Il peut donc y avoir un écart visuel entre les jambes repliées et le bas de la zone de contact. Ce sont dix étapes illustrées par ligne, certaines réutilisant une même pose. Aucun nouveau dessin de saut ni de ruée n’est compté ici.

## Intégration

Appeler `VeilbreakMobility.advance(state,present)` à l’initialisation puis après chaque `VeilbreakWalk.advance`. L’appel `VeilbreakMobility.pose(p,art,{poses,walk,defense,low},reduced)` se place après les actions et avant la marche. La cellule conserve `phase` pour la correspondance des appuis. Son champ `mobility` vaut `rise`, `apex`, `fall`, `land` ou `dash`. Pour `tuck`, soustraire la fraction de hauteur indiquée à la position verticale avant de placer le dessin et l’étiquette. Les ombres au sol restent fixes. En mouvement réduit, en dehors du combat et en cas d’illustration indisponible, le module renvoie `null`.

## Vérification

Depuis ce dossier, lancer `node test.mjs` pour vérifier les 80 tenues des deux côtés avec les dimensions des PNG, les appuis, les interruptions et la comparaison finale avec le même match sans animation. Lancer `node browser.mjs` avec Chromium et Playwright pour dessiner les 100 étapes dans un canevas isolé avec les scripts du jeu. L’option `--write` renouvelle la planche. Ce contrôle du rendu utilise le moteur et les images du jeu, sans passer par le menu.

Lancer `node arena.mjs` pour ouvrir le client réel de combat en entraînement dans Chromium, avec Morrow-6 en Revenant de Nacre contre Redline en Gala de Nacre. Deux sessions de 60 ticks comparent les coordonnées, l’attaque légère et les zones de contact avec et sans mouvement réduit. L’option `--write` renouvelle [arena.webp](arena.webp). Les quatre images montrent la montée, le sommet, la réception et la foulée de la ruée.

Les poses de retour de balayage les plus décentrées sont remplacées par une flexion de la même tenue. Les tests vérifient que chaque dessin de mobilité reste à moins de 112 unités du centre du personnage de chaque côté, pour rester visible au bord de l’arène.
