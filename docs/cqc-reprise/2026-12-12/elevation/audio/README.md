# Première annonce de manche

Le premier geste du joueur se produit dans le portail. Jusque-là, les écouteurs du combat arrivaient après ce geste, lors du chargement de la nouvelle fenêtre. Le premier essai sous Chromium a laissé le contexte audio inactif pendant toute l’entrée.

Le portail envoie maintenant un seul booléen `launchSound` avec le lancement de la rencontre. Il vaut vrai si le navigateur a authentifié le geste de départ, si l’activation utilisateur est encore en cours et si la page est visible, sans économie de données. À la fin du récit, le geste retenu est celui du bouton « Entrer en combat ». L’intention ne contient aucun événement, identifiant de périphérique ou historique des entrées.

Le combat vérifie le parent, l’origine, le jeton de rencontre, l’activation utilisateur et l’économie de données. Il sollicite ensuite le mixeur existant. Le navigateur conserve sa décision finale. Le mode muet et les volumes restent prioritaires. Si le navigateur refuse ou tarde à autoriser la lecture, le jeu continue et la première annonce expire lorsqu’il reste 40 pas ou moins avant le début de la manche.

## Résultats sous Chromium

Les [onze lancements](browser.json) utilisent des contextes de navigation distincts et une horloge normale. Dans chaque contexte, les fichiers proviennent du dépôt local. Le test relève les vrais démarrages de sources Web Audio et vérifie que les échantillons sont non silencieux. Il ne mesure pas la sortie physique des haut-parleurs.

- La souris, le clavier, un écran tactile émulé, le passage du récit au combat, le mode Boss Rush et le chemin Extras de CQC produisent chacun une entrée au premier pas et un signal « ENGAGEZ » au centième.
- En mode muet ou à volume nul, aucun contexte d’effets sonores n’est ouvert.
- Un clic de script et une connexion en économie de données simulée laissent le contexte fermé. Une vraie touche après « ENGAGEZ » l’active sans rejouer l’entrée ni le signal de départ.
- Les préférences sonores du joueur sont conservées. Aucune requête externe n’a été observée.

Le test de relecture vérifie les empreintes des modules du portail et du mixeur ainsi que celle du seul gestionnaire de démarrage de `battle.js`. Les autres parties du rendu peuvent évoluer séparément. La première commande régénère les observations. La seconde les vérifie hors ligne.

```sh
cd docs/cqc-reprise/2026-12-12/elevation/audio
CQC_BROWSER_PATH=/usr/bin/chromium node browser.mjs --write
node --test test.mjs
```
