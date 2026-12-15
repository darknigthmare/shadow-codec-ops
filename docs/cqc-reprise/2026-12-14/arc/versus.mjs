import {auditVersus} from '../controle-tenues/versus.mjs';
import {groups} from './choix.mjs';

const appearances=[
  ["core__fox_mg2","oc-cyborg-archive",222,"assets/wardrobe-archive/oc-033.png",[4,4,512,512]],
  ["core__fox_mg2","dite-archive",222,"assets/dite-archive/p01.png",[431,729,407,493]],
  ["core__fox_mg2","oc-furry-archive",222,"assets/wardrobe-archive/oc-033.png",[520,4,512,512]],
  ["core__fox_mg2","oc-metalgear-archive",222,"assets/wardrobe-archive/oc-033.png",[1036,4,512,512]],
  ["core__fox_mg2","zombie-archive",222,"assets/zombie-archive/p08.png",[525,999,241,491]],
  ["archive__holly_white","oc-cyborg-archive",212,"assets/wardrobe-archive/oc-053.png",[4,997,190,492]],
  ["archive__holly_white","oc-survive-archive",212,"assets/wardrobe-archive/oc-053.png",[711,4,213,493]],
  ["archive__holly_white","oc-furry-archive",212,"assets/wardrobe-archive/oc-047.png",[265,1023,211,504]],
  ["archive__holly_white","oc-metalgear-archive",212,"assets/wardrobe-archive/oc-050.png",[906,506,390,496]],
  ["archive__holly_white","zombie-archive",212,"assets/zombie-archive/p08.png",[1208,4,207,493]],
  ["core__raikov_mgs3","cyborg",215,"assets/cyborg20-20261210/core__raikov_mgs3/right.png",[238,5,543,1519],"assets/cyborg20-20261210/core__raikov_mgs3/left.png",[238,7,528,1522]],
  ["core__raikov_mgs3","dite-archive",215,"assets/dite-archive/p01.png",[1281,4,222,498]],
  ["core__raikov_mgs3","oc-furry-archive",215,"assets/wardrobe-archive/oc-035.png",[1036,4,512,512]],
  ["core__raikov_mgs3","oc-metalgear-archive",215,"assets/wardrobe-archive/oc-004.png",[4,4,1254,1254]],
  ["core__raikov_mgs3","zombie-archive",215,"assets/zombie-archive/p05.png",[210,4,192,505]],
  ["core__leone","oc-survive-archive",260,"assets/wardrobe-archive/oc-060.png",[863,492,296,483]],
  ["core__leone","oc-furry-archive",260,"assets/wardrobe-archive/oc-056.png",[4,4,353,488]],
  ["core__leone","oc-metalgear-archive",260,"assets/wardrobe-archive/oc-055.png",[533,498,462,489]],
  ["core__leone","oc-retro-archive",260,"assets/wardrobe-archive/oc-062.png",[1172,974,276,480]],
  ["core__leone","zombie-archive",260,"assets/zombie-archive/p09.png",[924,4,288,489]],
  ["roster50__zero_mgs3","cyborg",204,"assets/cyborg20-20261210/roster50__zero_mgs3/right.png",[213,5,571,1509],"assets/cyborg20-20261210/roster50__zero_mgs3/left.png",[212,13,564,1507]],
  ["roster50__zero_mgs3","oc-survive-archive",204,"assets/wardrobe-archive/oc-054.png",[1339,4,224,491]],
  ["roster50__zero_mgs3","oc-furry-archive",204,"assets/wardrobe-archive/oc-050.png",[339,1007,248,496]],
  ["roster50__zero_mgs3","oc-metalgear-archive",204,"assets/wardrobe-archive/oc-073.png",[4,4,369,461]],
  ["roster50__zero_mgs3","zombie-archive",204,"assets/zombie-archive/p07.png",[353,505,224,495]],
  ["roster50__meiling_mgs4","oc-cyborg-archive",210,"assets/wardrobe-archive/oc-041.png",[520,1036,512,512]],
  ["roster50__meiling_mgs4","oc-survive-archive",210,"assets/wardrobe-archive/oc-042.png",[520,4,512,512]],
  ["roster50__meiling_mgs4","oc-furry-archive",210,"assets/wardrobe-archive/oc-041.png",[1036,1036,512,512]],
  ["roster50__meiling_mgs4","oc-metalgear-archive",210,"assets/wardrobe-archive/oc-042.png",[4,4,512,512]],
  ["roster50__meiling_mgs4","zombie-archive",210,"assets/zombie-archive/p05.png",[1352,4,167,502]]
];

await auditVersus({appearances,groups,catalog:'CQC_ARC_ACTIONS',first:266,files:53,cells:32,output:process.env.CQC_ARC_SHEET});
