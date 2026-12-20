import {auditVersus} from '../controle-tenues/versus.mjs';
import {groups,leftFacing} from './choix.mjs';

// Pin the original rest drawings independently of the action catalog.
const appearances=[
  ['archive__captain','official--boxman-diamond-dogs',218,'assets/wardrobe-archive/of-041.png',[368,4,346,959]],
  ['archive__captain','oc-cyborg-archive',218,'assets/wardrobe-archive/oc-045.png',[1036,1036,455,512]],
  ['archive__captain','official--raiden-mgs4',218,'assets/wardrobe-archive/of-037.png',[450,4,346,989]],
  ['archive__captain','official--crocodile-cap',218,'assets/wardrobe-archive/of-053.png',[4,4,259,634]],
  ['archive__captain','official--cyborg-ninja-helmet',218,'assets/wardrobe-archive/of-039.png',[523,4,367,970]],
  ['archive__captain','official--divine-equine',218,'assets/wardrobe-archive/of-050.png',[1160,4,225,696]],
  ['archive__captain','official--tgs2017-female',218,'assets/p64/survive-captain-tgs2017-female.png',[0,0,1024,1536]],
  ['archive__captain','official--tgs2017-male',218,'assets/p64/survive-captain-tgs2017-male.png',[0,0,1024,1536]],
  ['archive__captain','official--black-facepaint',218,'assets/wardrobe-archive/of-049.png',[716,731,251,707]],
  ['archive__captain','official--oyama-facepaint',218,'assets/wardrobe-archive/of-054.png',[661,4,215,628]],
  ['archive__captain','official--splitter-facepaint',218,'assets/wardrobe-archive/of-049.png',[4,731,251,708]],
  ['archive__captain','official--woodland-facepaint',218,'assets/wardrobe-archive/of-049.png',[971,731,251,707]],
  ['archive__captain','official--zombie-facepaint',218,'assets/wardrobe-archive/of-049.png',[259,731,251,708]],
  ['archive__captain','official--green-facepaint',218,'assets/wardrobe-archive/of-056.png',[1063,4,223,615]],
  ['archive__captain','oc-furry-archive',218,'assets/wardrobe-archive/oc-025.png',[4,4,510,516]],
  ['archive__captain','oc-metalgear-archive',218,'assets/wardrobe-archive/oc-025.png',[338,524,590,512]],
  ['archive__captain','official--ocelot-unit-beret',218,'assets/wardrobe-archive/of-056.png',[1290,4,222,612]],
  ['archive__captain','official--ocelot-beret-balaclava',218,'assets/wardrobe-archive/of-056.png',[835,4,224,618]],
  ['archive__captain','official--pilot-goggles',218,'assets/wardrobe-archive/of-053.png',[1120,642,216,630]],
  ['archive__captain','official--pyramid-head',218,'assets/wardrobe-archive/of-047.png',[1104,4,273,745]],
  ['archive__captain','official--ricky',218,'assets/wardrobe-archive/of-051.png',[680,698,204,684]],
  ['archive__captain','official--ski-goggles',218,'assets/wardrobe-archive/of-053.png',[226,642,213,631]],
  ['archive__captain','official--snorkel',218,'assets/wardrobe-archive/of-051.png',[1290,698,214,654]],
  ['archive__captain','official--stogie-bear',218,'assets/wardrobe-archive/of-043.png',[1068,4,298,926]],
  ['archive__captain','oc-tuxedo-archive',218,'assets/wardrobe-archive/oc-046.png',[4,4,450,512]],
  ['archive__captain','official--visitor',218,'assets/wardrobe-archive/of-053.png',[940,4,204,632]],
  ['archive__captain','zombie-archive',218,'assets/zombie-archive/p04.png',[4,4,433,509]]
];

await auditVersus({appearances,groups,leftFacing,catalog:'CQC_BASTION_ACTIONS',first:939,files:44,cells:27,
  output:process.env.CQC_BASTION_SHEET});
