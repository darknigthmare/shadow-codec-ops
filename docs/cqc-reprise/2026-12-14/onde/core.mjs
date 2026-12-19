import {auditCore} from '../controle-tenues/core.mjs';

// Pin source geometry and the rest of the wardrobe at e21c711c.
const cases=[
  ['core__venus',[
    'cyborg','dite-archive','oc-furry-archive',
    'official--link-battle-white','official--link-battle-color-b','oc-metalgear-archive',
    'zombie-archive'
  ],'749203be8b96be2f7bc33fc4fa888b323c692ac81b5fa8312011ec34b458c9b2'],
  ['core__amanda_pw',[
    'cyborg','official--injured-recovery','dite-archive',
    'oc-furry-archive','oc-metalgear-archive','zombie-archive'
  ],'3f27e85479a74abf1877f65b034cfc58b44eb7c6dbecbd93cc1b218a1b70013f'],
  ['core__snake_mpo',[
    'oc-cyborg-archive','oc-furry-archive','oc-metalgear-archive',
    'oc-tuxedo-archive','official--epilogue-uniform','zombie-archive'
  ],'84adb6340c9af0fca736b154d917225199e4fcfc74ba5b2bbcf24702c1eac45a'],
  ['core__raging_raven',[
    'cyborg','survive','zombie',
    'retro','furry','metalgear'
  ],'62a92f4ce7a6502fbd7b1fc1a8b23038728c188470da50119d31d9344a58f3b0'],
  ['core__screaming_mantis',[
    'cyborg','survive','zombie',
    'retro','furry','metalgear'
  ],'a4b94c836b5856a39ee6a46a70bbdbd1b8f109d730d0e93bc0b9faaffa5fd1eb'],
  ['core__snake_gb',[
    'oc-retro-collection','cyborg','dite-archive',
    'oc-furry-archive','oc-metalgear-archive','zombie-archive'
  ],'4ad9e3bf65fc83aa6d9a8e508b5aa26e15ab73cf3b843af28f43eef9581a1ac6'],
  ['core__fear',[
    'oc-survive-collection','cyborg','oc-survive-archive',
    'oc-furry-archive','oc-metalgear-archive','zombie-archive'
  ],'dae1f43d7f3a30574f70d985a975317e926c05585107e9d375022c4ebbb7d599'],
  ['core__cunningham',[
    'oc-cyborg-archive','oc-survive-archive','oc-furry-archive',
    'oc-metalgear-archive','oc-metalgear-collection','oc-retro-archive',
    'zombie-archive'
  ],'8da16e48196d89f5831f7fcb9ccef169018f748a2cb8979416379247e74610ec'],
  ['core__fox',[
    'official--canon-bras','zombie','survive',
    'furry','official--palette-rouge-bleu','metalgear',
    'official--visiere-ouverte'
  ],'89cb97d9c110ea852df40d3e1b681cb80ab5230183c44b730135e0b742d5afef'],
  ['core__venom',[
    'battle-dress','official--blast-arm','leather-jacket',
    'official--chicken-hat','parasite-suit','survive',
    'official--naked-snake-fatigues','official--naked-snake-fatigues-naked','official--scarf-fatigues',
    'golden-tiger','official--hand-of-jehuty','official--lil-chick-hat',
    'olive-drab-scarf','official--hospital-patient','official--rocket-arm',
    'official--naked-snake-sneaking-suit','sneaking-suit','splitter',
    'official--stun-arm','sv-sneaking-suit','furry',
    'official--tuxedo','metalgear','wetwork'
  ],'3a888bac5460bbcd18ffc0291576d2b4657e917485160519ddba44a03de6e1a0'],
];

await auditCore({cases,catalog:'CQC_ONDE_ACTIONS',restFiles:85,commands:1988,
  techniques:[444,445,446,447,448,449,450]});
