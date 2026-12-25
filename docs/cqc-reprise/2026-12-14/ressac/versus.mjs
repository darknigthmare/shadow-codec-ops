import {auditVersus} from '../controle-tenues/versus.mjs';
import {groups} from './choix.mjs';

// Pin the twelve historical idle cells, including the shared page for
// Ames's chassis and Johnson's machine.
const appearances=[
  ['roster50__ames_mgs2','oc-cyborg-archive',216,'assets/wardrobe-archive/oc-067.png',[668,4,194,473]],
  ['roster50__ames_mgs2','oc-survive-archive',216,'assets/wardrobe-archive/oc-066.png',[4,483,193,475]],
  ['roster50__ames_mgs2','oc-furry-archive',216,'assets/wardrobe-archive/oc-055.png',[501,4,217,490]],
  ['roster50__ames_mgs2','oc-metalgear-archive',216,'assets/wardrobe-archive/oc-055.png',[1136,4,297,489]],
  ['roster50__ames_mgs2','oc-retro-archive',216,'assets/wardrobe-archive/oc-066.png',[1391,483,178,474]],
  ['roster50__ames_mgs2','zombie-archive',216,'assets/zombie-archive/p10.png',[651,494,187,483]],
  ['roster50__johnson_mgs2','oc-cyborg-archive',215,'assets/wardrobe-archive/oc-051.png',[494,1002,230,495]],
  ['roster50__johnson_mgs2','oc-survive-archive',215,'assets/wardrobe-archive/oc-051.png',[961,1002,229,495]],
  ['roster50__johnson_mgs2','oc-furry-archive',215,'assets/wardrobe-archive/oc-051.png',[940,503,258,495]],
  ['roster50__johnson_mgs2','oc-metalgear-archive',215,'assets/wardrobe-archive/oc-067.png',[586,481,504,472]],
  ['roster50__johnson_mgs2','oc-retro-archive',215,'assets/wardrobe-archive/oc-052.png',[792,503,219,494]],
  ['roster50__johnson_mgs2','zombie-archive',215,'assets/zombie-archive/p08.png',[213,502,214,492]]
];

await auditVersus({appearances,groups,catalog:'CQC_RESSAC_ACTIONS',first:634,files:19,cells:12,
  output:process.env.CQC_RESSAC_SHEET});
