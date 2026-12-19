import {auditCore} from '../controle-tenues/core.mjs';

// Pin the choices, all other outfits and both idle views at 2c1d2022.
const cases=[
  ['core__viper',[
    'cyborg','oc-furry-archive','oc-metalgear-archive',
    'zombie-archive'
  ],'d5f5740db21229f746fa55654e6f438cb5a11f7ba174e8f6e66146a3bd5da67c'],
  ['core__mistral',[
    'official--two-arm-configuration','oc-survive-archive','oc-furry-archive',
    'zombie-archive'
  ],'07c880416224e048d4bcbe21730360bbcde285dc3f2e761e97939e473bac0bdd'],
  ['core__ocelot',[
    'oc-furry-archive','oc-metalgear-archive','oc-retro-archive',
    'zombie-archive'
  ],'4e61f6472e07b09fa8f0bba19114ef5a451d1df44f2e8c6fe49f3689619beb29'],
  ['core__ocelot_mgsv',[
    'zombie','retro','furry',
    'metalgear'
  ],'807775cefaf503ccfd46189bf534d1004cf4b43d2e5ef3dde4d30ede40c24827'],
  ['core__end',[
    'cyborg','oc-survive-archive','oc-furry-archive',
    'oc-metalgear-archive'
  ],'a5e61c8aabc8a687466db3fb923fec020ede40fc1435e539872959e93c3a43eb'],
  ['core__volgin',[
    'cyborg','oc-survive-archive','oc-furry-archive',
    'oc-metalgear-archive'
  ],'7c5d7a17b5a133be5ae4a693776af99cf5aa2acd5e5adadf8652fe37e6ea3259'],
  ['core__kaz_pw',[
    'dite-archive','oc-furry-archive','official--swimsuit',
    'oc-metalgear-archive','zombie-archive'
  ],'9fb18bd8a0dccf4f756fadfe7efb815874186a0fbd0e815e36c4248c0b5e78e9'],
  ['core__liquid',[
    'metalgear','survive','zombie',
    'official--manteau-ouvert','furry'
  ],'c871ee8e4f43e707305d2a02a2816e20a5c0eaa56db720e44c51f8d3cfe2f9d2'],
  ['core__meryl_mgs4',[
    'survive','official--wedding-dress','retro',
    'furry','metalgear'
  ],'c23a980fba69738ef564e54931c175ad04060bd790b29ca01d9c75dd3e27d71a'],
  ['core__teliko',[
    'official--link-battle-red-camo','oc-furry-archive','oc-metalgear-archive',
    'official--original-archives','zombie-archive'
  ],'35a5add3d27807a1d2127aef8fac11fb06e95dfcc6bc4ffc8975fcfe8d5cfef5'],
  ['core__boss',[
    'cyborg','zombie','survive',
    'mgs3-boss-poncho-rokovoj','furry'
  ],'ccf6e472172b72cb3817599a656862e2d753aac1066f62af52b5dcd9188e5363']
];

await auditCore({cases,catalog:'CQC_FRONT_ACTIONS',restFiles:58,commands:1182});
