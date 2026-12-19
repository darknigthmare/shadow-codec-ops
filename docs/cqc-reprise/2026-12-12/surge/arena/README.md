# Déviation des plaques en combat

Le [premier relevé sous Chromium](arena.json) et le [relevé avec animations réduites](collisions.json) couvrent chacun trois combats complets de deux manches, depuis le portail jusqu’au bilan et au retour au menu. Blind Ledger est piloté au clavier. Le second joueur déplace la géante pour vérifier sa vitesse. Les points de vie, les positions et les règles du jeu ne sont jamais modifiés par le banc de test.

| Géante | Plaque atteignant J1 | Réaction de la première manche | Réaction de la seconde manche |
| --- | --- | --- | --- |
| [STILT-04](vb_boss_stilt_04.jpg) | Coque | Garde | Contact direct |
| [Drydock Goliath](vb_boss_drydock_goliath.jpg) | Appuis | Garde | Contact direct |
| [Custodian K8](vb_boss_custodian_k8.jpg) | Appuis | Garde | Contact direct |

La [capture de STILT-04 au contact](stilt-contact.jpg) provient du canevas du jeu juste avant la pause. La première manche commence par des coups hauts et médians visant la coque. Dès que la plaque risque de céder, le joueur termine sur un coup léger puis lève la garde. La seconde manche commence par des coups bas et garde le joueur sur la trajectoire de la plaque sans lever sa garde.

## Contrôles effectués

- Les 24 plaques se détachent avant le K.-O. La plaque avant rencontre le premier joueur une seule fois par manche. L’autre plaque n’entre pas en contact avec le joueur. Les 12 déviations déclenchent 12 sons. Les 48 sons de séparation et de contact avec le sol sont comptés séparément.
- La position du point de contact est comparée aux limites du corps actif. Le contrôle vérifie la vitesse de retour à partir du mouvement relevé avant le contact, puis le déplacement mesuré au pas suivant. La garde renvoie la plaque à 78 % de la vitesse horizontale précédente et le contact direct à 32 %. Les déviations contrôlées ne retirent ni vie ni garde à J1. Chaque appel à la simulation des plaques conserve aussi la position, la vitesse, le délai de récupération et l’action en cours des deux joueurs.
- À la première déviation de chaque duel, une pression sur Échap suspend le combat. Les 12 rafraîchissements observés pendant chaque pause conservent les mêmes coordonnées et la même image de simulation. Une seconde pression reprend le combat. Les nouveaux tours repartent avec les jauges pleines et sans débris.
- En mouvement réduit, les collisions physiques ont toujours lieu. L’affichage conserve les coordonnées de repos prévues au moment de la libération. Les déviations modifient la position physique finale, tandis que le dessin ne glisse pas. Le contrôle compare les centres effectivement dessinés par Canvas aux coordonnées simulées et vérifie les deux appuis de chaque plaque posée.
- Les contrôles de dégâts, de vitesse, des deux ordres de rupture, des guides et des jauges sont repris de la [passe précédente](../../breakwater/arena/). Le [contrôle tactile](mobile.json) couvre six formats. Les duels contrôlent les valeurs intactes, endommagées et rompues dans les formats 320 × 520 et 568 × 272.

Le banc utilise des commandes clavier simulées et accélère l’horloge de rendu. L’horloge est aussi suspendue brièvement pendant chaque changement de taille. Les URL sont interceptées localement par Playwright. Ces mesures concernent le mode Versus local avec deux joueurs et ne couvrent pas les affrontements en équipe.

## Reproduire

Depuis la racine du dépôt, ces commandes régénèrent les relevés. La dernière vérifie seule les fichiers enregistrés, sans utiliser le navigateur.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
node docs/cqc-reprise/2026-12-12/surge/arena/mobile.mjs --write
node docs/cqc-reprise/2026-12-12/surge/arena/browser.mjs --write
node docs/cqc-reprise/2026-12-12/surge/arena/browser.mjs --write --reduced
node --test docs/cqc-reprise/2026-12-12/surge/arena/test.mjs
```
