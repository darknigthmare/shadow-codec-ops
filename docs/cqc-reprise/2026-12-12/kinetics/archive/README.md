# Contrôle des tenues déjà fournies

La [file de départ](../../scale/archive/queue.csv) contient 2 155 demandes. [La nouvelle file](queue.csv) en conserve 2 154, dont 2 150 avec une pose droite recensée. Le rapprochement clôt une seule demande de couverture par la tenue d’origine. Il n’ajoute aucune option au vestiaire.

## Fenrir

Pour `pass19__fenrir_mgr`, le bilan P47 indiquait que son châssis d’origine couvrait déjà la famille cyborg. P50 rattache les deux familles cyborg et nouvelle génération au même Original de MGR. [La preuve](covered.json) relie trois atlas et cinq modules du moteur à leurs empreintes aux deux commits. La [pose P50 archivée](fenrir-p50-original.png) provient du dépôt du projet et sert uniquement à contrôler le rendu.

Dans [Chromium](fenrir-runtime.json), le cadrage neutre de droite sur 1 024 × 1 024 pixels avec 32 pixels de marge donne 0 pixel RGBA différent du fichier P50 décodé. Les deux vues utilisent 18 pièces chacune avec des sources ou des découpes distinctes. Le combat local montre 24 dessins natifs sur douze images avec les deux orientations, sans attente de chargement ni erreur JavaScript. Cette vérification couvre le modèle d’origine du jeu. Elle ne certifie pas son échelle officielle ou sa fidélité absolue.

## Dessins en attente

- Les [24 priorités](priority.json) couvrent dix pages de poses droites. Les vues opposées restent à valider pour les 24. Les anciennes corrections de Campbell MGS1 Rétro, Rose MGS2 Rétro et Stillman MGS2 Gala portent une réserve explicite. Les trois dossiers sont isolés dans la file et leurs poses P50 conservées.
- [Six autres variantes](held-sources.json) disposent de seize références de sources P45 sans admission dans Versus, Core ou Support. La vérification conserve leurs références historiques et leurs empreintes. Elle n’a pas téléchargé les seize fichiers.
- La comparaison avec les matrices P45 et P47 couvre les 2 155 identifiants et familles. Elle ne prouve pas l’absence d’autres documents privés. Les 2 150 poses droites ont un chemin et un identifiant de blob dans le commit P50. Une référence dans un arbre Git ne vérifie pas à elle seule le contenu visuel.

## Vérification

Depuis la racine du dépôt, exécuter `node --test scripts/test-cqc-archive-kinetics-20261212.mjs` pour contrôler les données locales. Avec Playwright, Chromium et les arbres Git historiques présents localement, les commandes suivantes reproduisent les reçus. Définir `CQC_BROWSER_PATH` si nécessaire.

```sh
cd docs/cqc-reprise/2026-12-12/kinetics/archive
node probe-fenrir.mjs > fenrir-runtime.json
python3 verify.py
```
