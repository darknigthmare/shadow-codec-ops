import {auditVersus} from '../controle-tenues/versus.mjs';
import {groups} from './choix.mjs';

// Pin the original rest drawings independently of the action catalog.
const appearances=[
  ['core__shotmaker','oc-cyborg-archive',222,'assets/wardrobe-archive/oc-059.png',[617,982,319,484]],
  ['core__shotmaker','oc-survive-archive',222,'assets/wardrobe-archive/oc-058.png',[766,4,334,486]],
  ['core__shotmaker','oc-furry-archive',222,'assets/wardrobe-archive/oc-053.png',[914,997,392,491]],
  ['core__shotmaker','oc-metalgear-archive',222,'assets/wardrobe-archive/oc-066.png',[763,962,510,473]],
  ['core__shotmaker','oc-tuxedo-archive',222,'assets/wardrobe-archive/oc-051.png',[4,503,327,495]],
  ['core__shotmaker','zombie-archive',222,'assets/zombie-archive/p07.png',[245,4,346,496]],
  ['core__machinegun_kid','oc-cyborg-archive',222,'assets/wardrobe-archive/oc-033.png',[1036,1036,512,512]],
  ['core__machinegun_kid','dite-archive',222,'assets/dite-archive/p01.png',[1107,729,371,492]],
  ['core__machinegun_kid','oc-furry-archive',222,'assets/wardrobe-archive/oc-034.png',[4,4,512,512]],
  ['core__machinegun_kid','oc-metalgear-archive',222,'assets/wardrobe-archive/oc-034.png',[520,4,512,512]],
  ['core__machinegun_kid','oc-tuxedo-archive',222,'assets/wardrobe-archive/oc-034.png',[1036,4,512,512]],
  ['core__machinegun_kid','zombie-archive',222,'assets/zombie-archive/p05.png',[4,513,342,503]],
  ['core__firetrooper','oc-cyborg-archive',230,'assets/wardrobe-archive/oc-032.png',[1036,520,512,512]],
  ['core__firetrooper','dite-archive',230,'assets/dite-archive/p02.png',[467,4,329,484]],
  ['core__firetrooper','oc-furry-archive',230,'assets/wardrobe-archive/oc-032.png',[4,1036,512,512]],
  ['core__firetrooper','oc-metalgear-archive',230,'assets/wardrobe-archive/oc-032.png',[520,1036,512,512]],
  ['core__firetrooper','oc-retro-archive',230,'assets/wardrobe-archive/oc-032.png',[1036,1036,512,512]],
  ['core__firetrooper','zombie-archive',230,'assets/zombie-archive/p08.png',[183,999,338,491]],
  ['core__dirtyduck','oc-cyborg-archive',218,'assets/wardrobe-archive/oc-032.png',[520,4,512,512]],
  ['core__dirtyduck','dite-archive',218,'assets/dite-archive/p01.png',[712,4,304,501]],
  ['core__dirtyduck','oc-furry-archive',218,'assets/wardrobe-archive/oc-032.png',[1036,4,512,512]],
  ['core__dirtyduck','oc-metalgear-archive',218,'assets/wardrobe-archive/oc-032.png',[4,520,512,512]],
  ['core__dirtyduck','oc-tuxedo-archive',218,'assets/wardrobe-archive/oc-032.png',[520,520,512,512]],
  ['core__dirtyduck','zombie-archive',218,'assets/zombie-archive/p04.png',[441,4,309,509]]
];

await auditVersus({appearances,groups,catalog:'CQC_BALISE_ACTIONS',first:646,files:38,cells:24,
  output:process.env.CQC_BALISE_SHEET});
