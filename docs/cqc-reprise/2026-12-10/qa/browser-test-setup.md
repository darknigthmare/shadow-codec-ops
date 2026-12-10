# Test navigateur VEILBREAK

Depuis un checkout neuf, installer les dépendances verrouillées puis lancer les tests sans navigateur :

```sh
npm ci
npm run cqc:originals:check
```

Le portail se vérifie séparément. Installer son navigateur à la demande, puis lancer la commande explicite :

```sh
npx playwright install chromium
npm run cqc:originals:browser
```

Le test importe la dépendance `playwright` du projet. `CQC_PLAYWRIGHT_MODULE` permet de choisir un autre module compatible, par exemple un chemin absolu vers `playwright/index.mjs`. Pour utiliser un navigateur déjà installé, indiquer son exécutable avec `CQC_BROWSER_PATH` :

```sh
CQC_BROWSER_PATH=/usr/bin/chromium npm run cqc:originals:browser
```

Chaque exécution écrit ses captures et son rapport dans un nouveau dossier temporaire créé sous `os.tmpdir()`. Son chemin est indiqué dans la sortie du test. Les preuves versionnées du 10 décembre ne sont donc pas réécrites. Pour conserver les résultats dans un emplacement choisi, définir `CQC_BROWSER_EVIDENCE` vers un dossier de sortie distinct :

```sh
CQC_BROWSER_EVIDENCE=/tmp/cqc-browser-validation npm run cqc:originals:browser
```
