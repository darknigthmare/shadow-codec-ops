import {auditVersus} from '../controle-tenues/versus.mjs';
import {groups} from './choix.mjs';

const appearances=[
  ["core__bloody_brad","oc-survive-archive",250,"assets/wardrobe-archive/oc-074.png",[519,927,335,455]],
  ["core__bloody_brad","oc-furry-archive",250,"assets/wardrobe-archive/oc-031.png",[520,520,512,512]],
  ["core__bloody_brad","oc-metalgear-archive",250,"assets/wardrobe-archive/oc-076.png",[4,907,617,441]],
  ["core__bloody_brad","oc-retro-archive",250,"assets/wardrobe-archive/oc-031.png",[1036,520,512,512]],
  ["core__bloody_brad","zombie-archive",250,"assets/zombie-archive/p10.png",[592,4,346,484]],
  ["completion__dwarf_gekko_mgs4","oc-survive-archive",133,"assets/wardrobe-archive/oc-072.png",[850,470,475,461]],
  ["completion__dwarf_gekko_mgs4","oc-furry-archive",133,"assets/wardrobe-archive/oc-072.png",[4,936,474,461]],
  ["completion__dwarf_gekko_mgs4","oc-metalgear-archive",133,"assets/wardrobe-archive/oc-073.png",[624,469,472,460]],
  ["completion__dwarf_gekko_mgs4","oc-tuxedo-archive",133,"assets/wardrobe-archive/oc-072.png",[518,4,474,462]],
  ["completion__dwarf_gekko_mgs4","zombie-archive",133,"assets/zombie-archive/p12.png",[865,4,474,461]],
  ["completion__mk2_mgs4","oc-survive-archive",155,"assets/wardrobe-archive/oc-073.png",[1013,4,267,461]],
  ["completion__mk2_mgs4","oc-furry-archive",155,"assets/wardrobe-archive/oc-054.png",[662,994,313,490]],
  ["completion__mk2_mgs4","oc-metalgear-archive",155,"assets/wardrobe-archive/oc-070.png",[1158,945,286,465]],
  ["completion__mk2_mgs4","oc-tuxedo-archive",155,"assets/wardrobe-archive/oc-073.png",[1284,4,268,460]],
  ["completion__mk2_mgs4","zombie-archive",155,"assets/zombie-archive/p11.png",[722,971,271,467]],
  ["archive__raiden_rising_proto","oc-survive-archive",226,"assets/wardrobe-archive/oc-052.png",[1317,1001,277,493]],
  ["archive__raiden_rising_proto","oc-furry-archive",226,"assets/wardrobe-archive/oc-047.png",[334,4,304,506]],
  ["archive__raiden_rising_proto","oc-metalgear-archive",226,"assets/wardrobe-archive/oc-054.png",[921,499,433,490]],
  ["archive__raiden_rising_proto","oc-tuxedo-archive",226,"assets/wardrobe-archive/oc-052.png",[1035,1001,278,493]],
  ["archive__raiden_rising_proto","zombie-archive",226,"assets/zombie-archive/p07.png",[396,1004,277,494]]
];

await auditVersus({appearances,groups,catalog:'CQC_FLUX_ACTIONS',first:482,files:38,cells:20,
  techniques:[497,498,499,500,501],output:process.env.CQC_FLUX_SHEET});
