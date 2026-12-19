# VEILBREAK · Les finales de Nacre

Le lecteur autonome permet de choisir un agent, l’une de ses trois séquences et le type d’adversaire. La version humaine présente le rival du récit de cet agent. La version machine présente STILT-04. Les deux utilisent la même illustration d’origine. Le jeu adapte les effets, les signaux sonores, le portrait et le verdict.

Depuis la racine du dépôt, ces commandes produisent puis vérifient le lecteur dans un dossier existant.

```sh
DIR=docs/cqc-reprise/2026-12-12/cadence/cinema
node "$DIR/build.mjs" /tmp/VEILBREAK-Finales.html
node "$DIR/test.mjs" /tmp/VEILBREAK-Finales.html
```

Le test utilise Chromium et Playwright. La variable `CQC_BROWSER_PATH` permet de choisir le binaire du navigateur. Ajouter `--write` à la commande de test pour renouveler `probe.json` et les deux captures. Le lecteur livré se suffit à lui-même. Il doit être ouvert dans un navigateur autorisant JavaScript.

Les modules de lecture et de son ainsi que le style des finales sont repris sans modification. Le contrôle compare les 41 WebP intégrés aux fichiers du jeu octet par octet. La politique de Chromium de cet environnement bloque l’ouverture directe des adresses `file://`. Le test charge donc le contenu exact du HTML avec `page.setContent` dans un navigateur déconnecté et surveille toutes les requêtes. Il pilote les horodatages du rendu pour vérifier les trois temps des 60 lectures. Les mesures audio comptent les déclenchements réels des sources Web Audio. Les dispositions mobiles sont vérifiées dans des fenêtres Chromium redimensionnées.
