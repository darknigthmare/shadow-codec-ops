import {auditVersus} from '../controle-tenues/versus.mjs';
import {groups} from './choix.mjs';

// Exact idle cells from before Sillage. Dolph shares two pages across outfits.
const appearances=[
  ['completion44__navy_seal_44','oc-cyborg-archive',220,'assets/wardrobe-archive/oc-060.png',[306,4,284,484]],
  ['completion44__navy_seal_44','oc-survive-archive',220,'assets/wardrobe-archive/oc-059.png',[1247,982,300,484]],
  ['completion44__navy_seal_44','oc-furry-archive',220,'assets/wardrobe-archive/oc-052.png',[4,1001,383,493]],
  ['completion44__navy_seal_44','oc-metalgear-archive',220,'assets/wardrobe-archive/oc-069.png',[4,478,559,469]],
  ['completion44__navy_seal_44','oc-tuxedo-archive',220,'assets/wardrobe-archive/oc-050.png',[1025,4,299,497]],
  ['completion44__navy_seal_44','zombie-archive',220,'assets/zombie-archive/p06.png',[505,1013,297,498]],
  ['archive__scott_dolph','oc-cyborg-archive',220,'assets/wardrobe-archive/oc-051.png',[728,1002,229,495]],
  ['archive__scott_dolph','oc-survive-archive',220,'assets/wardrobe-archive/oc-051.png',[1202,503,253,495]],
  ['archive__scott_dolph','oc-furry-archive',220,'assets/wardrobe-archive/oc-046.png',[4,520,257,511]],
  ['archive__scott_dolph','oc-metalgear-archive',220,'assets/wardrobe-archive/oc-015.png',[4,4,847,972]],
  ['archive__scott_dolph','oc-tuxedo-archive',220,'assets/wardrobe-archive/oc-046.png',[1012,1035,221,508]],
  ['archive__scott_dolph','zombie-archive',220,'assets/zombie-archive/p04.png',[1012,4,225,509]]
];

await auditVersus({appearances,groups,catalog:'CQC_SILLAGE_ACTIONS',first:622,files:22,cells:12,
  output:process.env.CQC_SILLAGE_SHEET});
