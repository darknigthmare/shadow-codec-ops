# Parcours jouables du 14 décembre

Les six sélections ci-dessous reprennent les 381 identifiants du Versus standard. Le personnage optionnel de Parallaxe reste dans son mode dédié. Core conserve sa propre sélection et ses règles.

| Mode | Retrouver les entrées ajoutées |
| --- | --- |
| Académie | Dans Maîtrise, chercher « Hôpital 1984 ». L’école The Phantom Pain contient les huit nouvelles épreuves. Le total passe à 3 048. |
| Chroniques | Sélectionner XOF de 1984. Le prologue et la conclusion utilisent la pose de l’unité et le décor des ruines afghanes. Les 354 récits et les 27 parcours de simulation restent identifiés séparément. |
| Arcade | Le Hammerhead et XOF de 1984 ont chacun un parcours de huit combats. Les deux parcours de XOF dans Arcade et Chroniques partagent les mêmes huit adversaires de The Phantom Pain. |
| Opérations | Dans Survie, choisir XOF de 1984, le Hammerhead, le Raptor, Fenrir ou Raiden R-00. |
| Soutien | Dans le briefing d’une opération, choisir XOF de 1984 comme chef d’équipe. |
| Archives des finishers | Rechercher XOF de 1984 pour consulter ses quatre conclusions du Versus. |

La source de [l’unité de Chypre](../../2026-12-13/complements/xof/README.md) reste la pose P50 du projet, dessinée à droite et réfléchie à gauche. Elle reste indépendante de celle de Ground Zeroes en 1975. Les rencontres de simulation et les commandes de combat sont des adaptations du jeu. Les deux images du désert servent de fond d’attente pendant le chargement du décor animé. Les autres entrées proviennent des catalogues et assemblages déjà chargés par le Versus.

## Refaire le contrôle

Depuis la racine du dépôt avec Node, Playwright et Chromium, exécuter les deux commandes suivantes.

```sh
TMPDIR=/dev/shm node --test scripts/test-lot4-academy-native-roster-20261203.mjs scripts/test-lot4-system-links-20261203.mjs
TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/parcours/browser.mjs
```

Le contrôle Chromium compare les identifiants des six sélections avec ceux du moteur embarqué. Il lance les duels ajoutés, vérifie le chef d’équipe en Soutien et les quatre identifiants de finisher dans les Archives. Il s’arrête au démarrage des rencontres et ne mesure pas leur difficulté.

Le premier chargement de Chroniques dispose de 12 secondes pour joindre le moteur. Pendant les essais simultanés avec plusieurs navigateurs, le message « Connexion interrompue » est apparu une fois sur le parcours de Chypre. **Retour au chapitre** a conservé la progression. En relançant le même duel après le chargement du moteur, le profil de 1984 a démarré avec sa propre image. Le contrôle vérifie ce chemin de reprise si le délai est dépassé.
