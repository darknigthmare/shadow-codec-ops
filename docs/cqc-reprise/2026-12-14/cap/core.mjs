import {auditCore} from '../controle-tenues/core.mjs';

// Pin source geometry and the rest of the wardrobe at c4d54c62.
const cases=[
  ['core__johnny_mgs4',[
    'official--wedding-suit','survive','zombie',
    'official--unmasked','furry','metalgear'
  ],'8bbc34a70a1d6ffe3841d852d8ea85abae743aac77df54c5ddfa1f276168e13f'],
  ['core__raiden_mgs4',[
    'zombie','furry','official--outer-haven-damaged',
    'metalgear','official--closed-visor','official--epilogue-human-shell'
  ],'43dc407070a3ccb6496b61148e9b5ae6dd35bb12576f91db21cc7ae8b2f27770'],
  ['core__snake_acid',[
    'furry','survive','zombie',
    'official--link-battle-red','official--original-archives','metalgear'
  ],'18ec74bb149007350ab54c05e1d384e6fd74d3ea72988ccf08ffc774a87e0862'],
  ['core__solidus',[
    'official--cape-avant-blessure','dite-archive','oc-furry-archive',
    'oc-metalgear-archive','official--duel-sans-tentacules','zombie-archive'
  ],'bc6afa8c6b431a312097ea81b762746595767823d9c8fdf063c7793d0e4cd3cd'],
  ['core__quiet',[
    'official--arrival-cloak','official--hospital-assassin','zombie',
    'official--gray-xof','official--blood','official--gold',
    'official--silver','official--sniper-wolf','metalgear'
  ],'803bf045d1ae8e5921d86f6713c85a06827fa50ce285f14ad6c9b3f56492e6bb'],
];

await auditCore({cases,catalog:'CQC_CAP_ACTIONS',restFiles:35,commands:840});
