# Chroniques · lancement d’un duel sous charge

Le chapitre reste enregistré avant le combat jusqu’à la confirmation du moteur. Le bouton **Retour au chapitre**, Échap ou B à la manette permettent d’interrompre l’attente sans dépenser de reprise. Quand le duel est en cours, Échap retrouve son rôle de pause.

## Comparaison dans Chromium

Le contrôle démarre le premier duel de l’histoire du soldat XOF de 1984 contre Ishmael. Il retarde de 13,5 s la réponse du document Versus. Les images, le moteur et ses confirmations proviennent du jeu local. Les mesures incluent le délai imposé et varient avec la charge de la machine.

| Version de Chroniques | Temps observé | Envois de la commande de départ | Duels démarrés | Résultat |
| --- | ---: | ---: | ---: | --- |
| `7cb8debf` | 12,709 s | 0 | 0 | Interruption avant la réponse |
| Correctif | 52,110 s | 1 | 1 | Duel en cours, pose XOF chargée |

Ce relevé porte sur la tolérance à l’attente. Le changement évite une interruption prématurée sans accélérer le réseau ou le décodage des images.

## Cas couverts

- Double confirmation du lancement, puis pause, reprise et sortie du combat. Le point de reprise initial est conservé.
- Annulation par Échap avant la réception du document. Son arrivée tardive ne déclenche aucun combat.
- Annulation par le bouton pendant le chargement de la pose XOF. Sa réception tardive laisse le moteur à l’arrêt.
- Nouvelle tentative dans le moteur chargé, avec trois demandes supplémentaires de disponibilité. Une seule ouverture du document couvre les deux annulations et cette nouvelle tentative. Sur les deux commandes de départ reçues, seule la dernière aboutit.
- Rechargement de la fenêtre puis reprise au même duel, avec les mêmes règles et les trois reprises intactes.
- Document volontairement bloqué une minute, retour au chapitre puis nouvelle tentative réussie.
- Le texte d’attente et le bouton de retour tiennent dans la vue à 320 × 568, 844 × 390 et 1 280 × 800 pixels.

## Délais et protections

Un message après huit secondes rappelle que l’attente peut être interrompue. Chroniques accorde au maximum une minute par étape, pour l’ouverture du moteur, la confirmation de la demande puis le chargement du duel. Versus conserve son propre délai de 30 s pour ses ressources graphiques. Si le document ou la confirmation reste indisponible, la tentative suivante recharge le moteur. Une annulation volontaire conserve le document déjà chargé ou en cours de réception.

Chaque tentative possède un identifiant unique. Le récit ne valide que les réponses du moteur correspondant à la demande active. Des réponses répétées de disponibilité ne relancent pas le duel. Les commandes de chargement de Versus restent inactives derrière le panneau de Chroniques.

## Reproduire

Depuis la racine du dépôt avec Playwright et Chromium installés, lancer les commandes suivantes. La comparaison facultative `--baseline` exige la présence locale du commit `7cb8debf`. Elle remplace uniquement le JavaScript et la feuille de styles de Chroniques dans l’onglet du test.

```sh
TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/relief/chroniques.mjs --baseline
TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/relief/chroniques.mjs
TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-13/story/navigation.mjs
```
