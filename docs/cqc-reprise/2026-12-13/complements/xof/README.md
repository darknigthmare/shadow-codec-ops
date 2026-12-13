# XOF · Hôpital de Chypre

Dans **Versus**, rechercher « XOF ». L’opérateur de 1975 reste rattaché à **Ground Zeroes**. L’unité de 1984 rejoint **The Phantom Pain** sous l’identifiant indépendant `archive__xof_hospital_1984`. Les deux peuvent s’affronter et gardent des emplacements de costumes distincts. Dans le Codex, ouvrir **The Phantom Pain** puis sélectionner **XOF — Hôpital 1984**.

[Voir le duel de contrôle](duel.jpg)

La ligne P50 `completion44__xof_trooper_44__alt__hospital_raid` renvoie à une incarnation séparée. Le [PNG d’origine du projet](https://github.com/darknigthmare/shadow-codec-ops/blob/c7e053d23055b65456700aba4abd68070d2c6077/docs/cqc-reprise/pass50/static-poses/catalogue/assets/source-pages/325d1f22246b7ca211762b413fac0196bf40be9bd463de523e2238eba4f56e8f.png) est conservé octet pour octet, avec le rectangle P50 de 567 × 1 459 pixels et le même point d’appui. Le dessin regarde vers la droite. Le moteur le retourne à gauche. La taille de présentation reprend l’échelle standard du jeu. La fidélité exacte à l’œuvre de référence et les mouvements dessinés séparément pour chaque direction restent à vérifier.

Les règles de combat utilisent les temporisations du profil soldat de la période TPP. Les commandes, effets et quatre conclusions ont des identifiants propres au combattant. Cette passe couvre le Versus et son entrée dans le Codex.

Depuis la racine du dépôt avec Node.js, sharp, Playwright et Chromium, exécuter la vérification suivante.

```sh
node docs/cqc-reprise/2026-12-13/complements/xof/browser.mjs
```

Le test vérifie les empreintes du PNG et de l’objet Git, les contours visibles, les deux sens du premier rendu du duel, les deux dossiers et la sélection de la fiche. L’option `--capture` actualise l’aperçu en cours de duel.
