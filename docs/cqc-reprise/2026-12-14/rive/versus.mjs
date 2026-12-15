import {groups} from './choix.mjs';
import {auditVersus} from '../controle-tenues/versus.mjs';

const appearances=[
  ["archive__big_mama","oc-cyborg-archive",220,"assets/wardrobe-archive/oc-060.png",[428,980,189,483]],
  ["archive__big_mama","oc-survive-archive",220,"assets/wardrobe-archive/oc-060.png",[218,980,206,483]],
  ["archive__big_mama","oc-furry-archive",220,"assets/wardrobe-archive/oc-053.png",[4,4,260,493]],
  ["archive__big_mama","oc-metalgear-archive",220,"assets/wardrobe-archive/oc-058.png",[842,984,401,485]],
  ["archive__big_mama","zombie-archive",220,"assets/zombie-archive/p08.png",[217,4,195,494]],
  ["core__chris_jenner","oc-cyborg-archive",230,"assets/wardrobe-archive/oc-031.png",[4,1036,512,512]],
  ["core__chris_jenner","dite-archive",230,"assets/dite-archive/p01.png",[214,729,213,494]],
  ["core__chris_jenner","oc-furry-archive",230,"assets/wardrobe-archive/oc-023.png",[1036,541,512,523]],
  ["core__chris_jenner","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-031.png",[520,1036,512,512]],
  ["core__chris_jenner","zombie-archive",230,"assets/zombie-archive/p06.png",[302,1013,199,499]],
  ["archive__drebin","oc-cyborg-archive",220,"assets/wardrobe-archive/oc-026.png",[4,520,512,512]],
  ["archive__drebin","oc-survive-archive",220,"assets/wardrobe-archive/oc-026.png",[4,1036,512,512]],
  ["archive__drebin","oc-furry-archive",220,"assets/wardrobe-archive/oc-026.png",[520,520,512,512]],
  ["archive__drebin","oc-metalgear-archive",220,"assets/wardrobe-archive/oc-026.png",[1036,520,512,512]],
  ["archive__drebin","zombie-archive",220,"assets/zombie-archive/p03.png",[405,876,215,512]],
  ["core__ed_mgs4","oc-cyborg-archive",225,"assets/wardrobe-archive/oc-064.png",[395,967,331,477]],
  ["core__ed_mgs4","oc-survive-archive",225,"assets/wardrobe-archive/oc-063.png",[724,971,337,478]],
  ["core__ed_mgs4","oc-furry-archive",225,"assets/wardrobe-archive/oc-009.png",[4,4,671,1013]],
  ["core__ed_mgs4","oc-metalgear-archive",225,"assets/wardrobe-archive/oc-066.png",[201,483,469,474]],
  ["core__ed_mgs4","zombie-archive",225,"assets/zombie-archive/p10.png",[942,4,332,484]],
  ["roster50__emma_mgs2","oc-cyborg-archive",220,"assets/wardrobe-archive/oc-040.png",[1036,1036,512,512]],
  ["roster50__emma_mgs2","oc-survive-archive",220,"assets/wardrobe-archive/oc-041.png",[1036,4,512,512]],
  ["roster50__emma_mgs2","oc-furry-archive",220,"assets/wardrobe-archive/oc-041.png",[4,4,512,512]],
  ["roster50__emma_mgs2","oc-metalgear-archive",220,"assets/wardrobe-archive/oc-041.png",[520,4,512,512]],
  ["roster50__emma_mgs2","zombie-archive",220,"assets/zombie-archive/p05.png",[4,4,202,505]],
  ["core__gene","dite-archive",230,"assets/dite-archive/p02.png",[517,498,282,470]],
  ["core__gene","oc-furry-archive",230,"assets/wardrobe-archive/oc-033.png",[4,520,512,512]],
  ["core__gene","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-033.png",[520,520,512,512]],
  ["core__gene","oc-retro-archive",230,"assets/wardrobe-archive/oc-033.png",[1036,520,512,512]],
  ["core__gene","zombie-archive",230,"assets/zombie-archive/p07.png",[595,4,247,496]]
];

await auditVersus({appearances,groups,catalog:'CQC_RIVE_ACTIONS',first:236,files:51,cells:30,output:process.env.CQC_RIVE_SHEET});
