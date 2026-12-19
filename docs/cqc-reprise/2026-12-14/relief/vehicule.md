# Le premier véhicule

Roy Campbell, Portable Ops, `core__campbell_mpo`. Les trois scènes de l’introduction et les trois scènes de l’épilogue reprennent les textes de `CQC55_DATA.stories.core__campbell_mpo` dans `public/cqc/src/chronicles-data-v056.js`. Chacune dispose maintenant d’une peinture dédiée dans `public/cqc/assets/chroniques-vehicule/`. Les six entrées résolues par `chronicles-scene-links-v056.js` ont `fullScene: true` et `tile: 0`.

| Fichier et série | Panneau et lieu | Ancien décor | Moment représenté |
| --- | --- | --- | --- |
| 01.png · vehicule1 | La place près du volant · Cour des détenus | jungle:2 | Dans l’encadrement de la portière, Campbell tient la clé près de la banquette. Les lampes de la cour se reflètent sur le béton trempé. |
| 02.png · vehicule2 | Les premières conditions · Baraquement soviétique | jungle:1 | Face aux trois soldats, Campbell écoute. Le portrait des deux frères et la carte éclairés par la lampe annoncent les décisions à venir. |
| 03.png · vehicule3 | La route testée · Piste militaire reconstituée | desert:5 | En surplomb de la baie, Campbell trace les deux itinéraires. Les huit silhouettes de la simulation se répartissent sur les deux branches de la piste. |
| 04.png · vehicule4 | Le premier arrêt · Carrefour de San Hieronymo | endings-jungle58:2 | Vue depuis la piste. Un homme reprend sa liberté, sac sur l’épaule, sous le regard des passagers du camion arrêté. |
| 05.png · vehicule5 | Les passagers volontaires · Piste au petit matin | endings-desert58:5 | Depuis la benne, on voit le soldat hisser son frère à bord. Le second rescapé attend derrière eux au soleil levant. |
| 06.png · vehicule6 | La clé confiée · Camp provisoire | virtual:4 | Au premier plan, Campbell transmet la clé pendant le soin de sa jambe. Snake et les passagers qui descendent occupent les plans suivants. |

## Références du projet

Les deux dessins ont été consultés avant génération et comparés par taille et CRC32 aux entrées de l’archive utilisateur `CQC_Versus_Legacy_Pass38/`. Les chemins partent de `public/cqc/assets/`.

| Dessin | Plans | Octets | CRC32 décimal | SHA-256 |
| --- | --- | ---: | ---: | --- |
| `combat-sprites-pass16/core__campbell_mpo/right-v1.png` | 01 à 06 | 1 293 333 | 1006936061 | `87df51d95e99a43f87e9e34b7ca4f888b3374ba3850bc5cd3bb59246c021b3d2` |
| `combat-sprites/core__snake_mpo/a-right-v1.png` | 06 | 1 963 084 | 1336235846 | `fb56a647e16800bccd100874a02a765e15b9218561bbd631dfa1903e3bdaf845` |

## Contrôle visuel

Les six PNG originaux mesurent chacun 1 672 × 941 pixels. Leurs empreintes SHA-256 sont distinctes. La création des fichiers par lien physique conserve les pixels obtenus à la génération. Les tableaux interprètent le scénario du jeu et les dessins de cette période. Les décors, les figurants et la mise en scène sont propres au récit.

La clé en laiton au cordon rouge relie le premier et le dernier plan. Le portrait du baraquement trouve son écho dans les retrouvailles à bord. La première version des tableaux 05 et 06 inversait le côté du bandage. Les versions retenues corrigent cette incohérence. Dans le plan 05, la ridelle masque une jambe et le pantalon recouvre l’autre. Dans le plan 06, le cadrage s’arrête aux genoux de Campbell et met en valeur le passage de la clé.
