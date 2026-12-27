# CQC Versus · Réglages de l’image

La roue du match propose les onglets **Duel** et **Image**. On retrouve les réglages d’image dans les options de CQC et en pause. Le Versus autonome et celui lancé depuis Shadow Ops chargent le même moteur. Core et Veilbreak ont leur propre rendu et restent inchangés.

**Classique** conserve le rendu initial et ne crée aucun contexte WebGL au démarrage. **Nouvelle génération** active les sept cases. Modifier une case donne un profil **Sur mesure**. Valider enregistre les préférences dans `cqc-optique-v1` et les transmet aux autres fenêtres de même origine. Annuler conserve le réglage précédent. En cas de stockage indisponible, les choix restent utilisables dans la fenêtre courante.

| Réglage | Fonction et limites |
| --- | --- |
| Éclairage du décor | Le moteur traite les couleurs peintes comme une base, les convertit en lumière linéaire et repère la source dominante à partir de 32 × 14 échantillons. Le point lumineux suit la parallaxe du plan éloigné. Les peintures intègrent déjà leur éclairage, on ne dispose donc pas d’un albédo physique indépendant. |
| Ombres projetées | Les silhouettes des acteurs alimentent une carte de profondeur de 640 × 284. La projection orthographique sur le sol tient compte de la hauteur des sauts. Le filtrage adoucit les bords. Les indications de visée et les textes restent en dehors de la carte. |
| Brume atmosphérique | L’atténuation dépend de la distance apparente à l’horizon, du temps et des couleurs mesurées. Les salles industrielles conservent leur teinte même lorsque la fiche du décor indique de la poussière. |
| Rayons de lumière | Sur WebGL2, treize échantillons du décor vers la source évaluent le passage de la lumière. Canvas utilise des faisceaux simplifiés. |
| Rendu filmique | Courbe de Hable normalisée sur le fond avant dessin des combattants, des premiers plans et de l’interface. Canvas utilise une table SVG et un éclaircissement des tons moyens sur les navigateurs dépourvus de filtres. |
| Particules d’impact | Éclats déterministes pour impacts, parades et explosions. Maximum de 128 par image. Le mouvement réduit les coupe et le réglage d’atténuation des flashes réduit leur nombre et leur intensité. |
| Regroupement GPU | Un appel instancié par image contenant des éclats visibles. Il faut activer les particules. Ce réglage porte sur leur coût de dessin. |

Les deux contextes WebGL2 peuvent revenir séparément au rendu Canvas et se rétablir sans relancer le combat. Les réglages restent locaux à l’affichage. La simulation et le format des rediffusions sont inchangés.

La diffusion sous-cutanée nécessiterait de distinguer peau, vêtement et métal puis d’estimer l’épaisseur de la matière. Les sprites actuels n’ont pas ces cartes. La prochaine étape serait un essai sur un seul corps articulé avec des masques peints pour chaque pièce.

## Vérification

Depuis la racine du dépôt avec Playwright et Chromium installés. Utiliser `CQC_BROWSER_PATH` si le navigateur se trouve ailleurs que dans `/usr/bin/chromium`.

```sh
node --test scripts/test-cqc-optique*.mjs
node docs/cqc-reprise/2026-12-27/optique/ombres.mjs
node docs/cqc-reprise/2026-12-27/optique/controle.mjs --all
node docs/cqc-reprise/2026-12-27/optique/controle.mjs --canvas --all
```

Sans `--all`, les quatre premières arènes servent de contrôle rapide. La variable facultative `CQC_CAPTURE` désigne un dossier existant qui recevra les huit captures WebP.

- 13 tests Node couvrent les préférences, la parallaxe, les buffers d’ombre, le repli et les éclats.
- 141 arènes sur 141 chargées, rendues puis comparées sous les deux profils dans Chromium avec WebGL2 logiciel et dans une fenêtre tactile de 844 × 390 sans WebGL. Le test vérifie les changements de pixels et la stabilité des données de combat. Seules quatre arènes ont fait l’objet d’une comparaison visuelle détaillée.
- Le retour à Classique redonne les pixels initiaux sur le duel témoin. Une frappe et une explosion produisent 38 éclats en un appel WebGL2. La perte puis la restauration des deux contextes ont été simulées.
- Sur la mire d’ombre, le bord commence à la ligne 568. Un saut de 120 pixels déplace l’ombre de 31 pixels. Le flash éclaire le corps et laisse son ombre intacte.
- Chaque essai chronomètre cinq dessins avec relecture synchrone d’un pixel. Sur ce serveur partagé sans carte graphique dédiée, les médianes de cette passe sont de 19 et 39 ms sur Canvas, de 69 et 229 ms sur SwiftShader pour Classique et Nouvelle génération respectivement. Les mesures incluent la synchronisation et la charge concurrente. Il reste à mesurer la fluidité sur GPU physique et téléphone avant de recommander le profil complet par défaut.
