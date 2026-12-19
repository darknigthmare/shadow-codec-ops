# VEILBREAK · Gardes, reculs et plaques en vol

[Salon d’essayage](menu/defense-1366.jpg) · [Impacts bas](effects/guard.webp) · [Déviation contre STILT-04](arena/stilt-contact.jpg) · [Écouter les contacts](audio/contacts.mp3) · [Classeur de suivi](tracking/CQC-Veilbreak-defense-20261212.xlsx)

## Essayer les postures

Ouvrir **VEILBREAK → Mouvements → Défense**. Choisir une tenue, lancer la lecture ou utiliser les touches ← et →. La sélection est enregistrée uniquement avec **Équiper la tenue**. En relais, le remplaçant conserve son choix indépendamment du titulaire.

![La garde basse de Latch dans le salon](menu/defense-1366.jpg)

Les dix agents ont huit tenues chacun. Les 80 nouvelles planches transparentes fournissent chacune quatre postures distinctes. En combat, la garde est maintenue pendant la récupération d’un blocage et le recul s’affiche après un impact au sol. Le mode « animations réduites » conserve ces informations.

Les genoux fléchis sont dessinés dans le cadre debout. La hauteur du dessin baisse naturellement sans écraser sa largeur. Les dimensions de collision au sol sont conservées. Les [640 contacts aux pieds](ground/contacts.jpg) servent à positionner les ombres. Les éclats de garde basse restent au-dessus du sol.

| Contrôle | Résultat et preuve |
| --- | --- |
| Tenues en combat | [80 planches et 320 poses](defense/README.md) |
| Appuis dans les deux orientations | [1 280 rendus](ground/contacts.json) |
| Salon | [Trois modes sur huit formats](menu/proof.json), dont [320 × 520](menu/defense-320.jpg) et [568 × 272](menu/defense-568.jpg) |
| Version hors ligne | [10 agents, 320 poses et 20 décors](menu/portable.json) |
| Contacts de garde | [Contrôle visuel](effects/guard.webp) et [mesures](effects/probe.json) |

## Repousser une plaque

Dans un duel avec STILT-04, Drydock Goliath ou Custodian K8, approcher la machine après avoir endommagé ses protections. La trajectoire au détachement dépend de la géométrie du châssis. Garder au passage d’une plaque la renvoie plus vivement qu’un simple contact et produit un son distinct. Le contact ne retire ni vie ni garde et ne bloque aucune commande.

Le contour tournant de la pièce est testé six fois par image de simulation contre les adversaires présents et vivants. Une plaque ne peut rencontrer chaque adversaire qu’une fois et ne se déplace plus après son rebond au sol. Avec les animations réduites, le jeu place directement la pièce au repos à l’endroit prévu au détachement. Le contact est évalué pendant la chute et reste audible sans déplacement ultérieur du dessin.

![Au contact de STILT-04](arena/stilt-contact.jpg)

Les [six duels dans Chromium](arena/README.md) couvrent douze manches avec et sans animations réduites. Ils ont produit six déviations sur garde et six au corps, sans dérive au repos. Les [mesures audio](audio/README.md) couvrent les deux réponses de chaque plaque. Les [1 200 simulations de campagne](qa/matrix.json) conservent les mêmes résultats par agent et adversaire que la [série précédente](../breakwater/qa/matrix.json), avec 2 848 manches et aucune fin au chronomètre.

## Portée et limites

- La référence est la [révision 08e435a9](https://github.com/darknigthmare/shadow-codec-ops/commit/08e435a9f079316a608fd2d08ca5e4fc49798e35). Les 4 092 chemins déjà distribués sont conservés. Les 80 PNG et leur module portent le total à 4 173 fichiers. [Bilan des vérifications](qa/checks.json).
- Les planches natives mesurent entre 2 138 et 2 206 pixels de large pour quatre dessins. Le coin supérieur gauche de la source Rétro de Lockstep contient un petit carré hors des découpes. Il ne paraît ni en combat ni dans le salon.
- Quatre actions basses utilisent la pose accroupie en attendant leurs gestes spécifiques. Il s’agit du coup bas de Latch, de Rookglass et de Switchback, ainsi que de la spéciale basse de Switchback. La course, les sauts, les réceptions, les transitions détaillées et les points faibles propres aux phases restent à dessiner ou à développer.
- Cette passe couvre les personnages originaux de VEILBREAK. Les essais tactiles sont émulés et l’équilibre reste à confirmer en partie humaine.

## Salon à emporter

Le salon complet comprend les 80 tenues et 20 décors. Le contrôle automatique lit les octets du ZIP hors réseau dans Chromium, avec les chemins de ses entrées. L’ouverture directe en `file://` est bloquée dans cet environnement. L’aperçu autonome contient toutes ses images dans une page HTML. Il présente une tenue par agent, soit 40 postures dans trois décors. Les flèches autour du nom de la tenue y changent d’agent.

## Résultat de la compilation

Les 1 186 tests automatiques passent. Les contrôles de la distribution compilée couvrent [40 combats](qa/frames.json), [deux matchs Versus et huit configurations tactiles](qa/versus-touch.json), les 30 scènes de victoire, le portail et le menu compact. Le manifeste vérifié dans la distribution est identique à celui des sources. Pour limiter l’espace temporaire de compilation, les fichiers statiques de la distribution ont été préparés avec des liens physiques et la copie automatique du dossier public par Vite a été désactivée pour ce contrôle local. La configuration du projet ne change pas.

## Reproduire les vérifications

Depuis la racine du dépôt, avec Node, Chromium et Playwright disponibles, exécuter les commandes suivantes. Le ZIP autonome se décompresse avant d’ouvrir `index.html`. Il affiche uniquement les postures défensives et les décors, sans sauvegarde ni accès réseau.

```sh
export CQC_BROWSER_PATH=/usr/bin/chromium
D=docs/cqc-reprise/2026-12-12
npm run cqc:originals:check
node "$D/surge/defense/test.mjs"
node "$D/surge/menu/test.mjs"
python3 "$D/surge/menu/standalone.py" /tmp/VEILBREAK-Apercu.html
node "$D/surge/menu/check-standalone.cjs" /tmp/VEILBREAK-Apercu.html
python3 "$D/breakwater/menu/export.py" --defense /tmp/VEILBREAK-Defense.zip
node "$D/breakwater/menu/portable.mjs" --defense /tmp/VEILBREAK-Defense.zip
npm run cqc:check
```
