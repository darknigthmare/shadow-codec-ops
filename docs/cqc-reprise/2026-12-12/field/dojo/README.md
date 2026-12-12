# Séquences du mannequin · dojo VEILBREAK

[Commandes sur ordinateur](bureau.jpg) · [Panneau tactile](mobile.jpg) · [Prise en cours](prise.jpg) · [Retour au dojo](dojo.jpg) · [Relevé Chromium](probe.json)

1. Dans l’entraînement, ouvrir **Séquence** avec le bouton ou la touche **M**.
2. Choisir **Enregistrer** ou appuyer sur **R**. Les commandes de J1 pilotent alors J2. Le premier geste lance le chrono. Le mannequin enregistre aussi les temps morts entre deux actions.
3. Toucher **■ REC** pour arrêter et relire le détail des commandes. Au clavier, **R** termine la prise et **M** ouvre le relevé. La prise s’arrête automatiquement après 10 secondes de simulation.
4. Choisir le mode de lecture et le délai, puis **Lire** ou **P**. J1 reprend ses commandes. Pendant la lecture, **P** l’arrête.

| Lecture | Comportement |
|---|---|
| Une fois | J2 rejoue la prise après le délai, puis reprend le comportement choisi dans Cible. |
| En boucle | Le délai est appliqué avant chaque passage. |
| Riposte | J2 garde et attend un coup bloqué ou subi. La première image où il peut agir lance la réponse, avec le délai choisi. Un nouveau coup pendant le délai le relance. |

Les directions enregistrées sont relatives au regard de J2. La même avance reste une avance après un changement de côté. Le relevé regroupe les commandes identiques avec leur première image et leur durée à 60 images de simulation par seconde.

La pause suspend la prise, la lecture et le délai. **Réinitialiser** remet les combattants à leur position initiale en conservant la dernière prise terminée. **Effacer** supprime la séquence. La prise reste en mémoire pendant cette séance, sans écriture dans les sauvegardes. Une nouvelle séance ou la sortie du dojo l’efface.

Le moteur reçoit les mêmes commandes à chaque passage. Le résultat varie si la position, les ressources, les réserves, la garde ou les interruptions diffèrent. Les restrictions de déplacement et de garde de chaque machine restent applicables.

## Vérification

Depuis la racine du dépôt, avec Node, Playwright et Chromium.

```sh
node --test scripts/test-cqc-veilbreak-dojo-20261212.mjs scripts/test-cqc-veilbreak-bouts-20261212.mjs scripts/test-cqc-p74-veilbreak-controller.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-12/field/dojo/probe.mjs
CQC_BROWSER_PATH=/usr/bin/chromium node scripts/test-cqc-veilbreak-compact-20261212.mjs
```

Le test du moteur compare deux états complets après 160 images issues de la même situation initiale. Il contrôle aussi la limite de durée, les entrées copiées, les directions relatives, le délai de boucle et le premier instant disponible après une garde. La sonde navigateur utilise le clavier et le tactile simulé dans Chromium. Elle vérifie la prise, la pause, le retour aux positions initiales, le déclenchement d’une riposte après blocage, l’effacement et l’absence du panneau en duel local et contre le CPU.
