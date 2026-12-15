import {auditCore} from '../controle-tenues/core.mjs';

// Pin the choices, all other outfits and both idle views at c4f24c4b.
const cases=[
  ['core__sam',[
    'cyborg','metalgear','zombie',
    'survive','official--dlc-original-right-arm','furry'
  ],'d09dcb55a8393787b65a9f17c40cbec12af7d0f09f64e5923cb3d93c01f49bac'],
  ['core__eva_mgs3',[
    'cyborg','zombie','metalgear',
    'furry','survive'
  ],'0dc6b01ef5d5c28bbc802b7086ccec95de69703b3874f7ea382f90449e68d355'],
  ['core__fortune',[
    'survive','zombie','retro',
    'furry','metalgear'
  ],'60ba0affca6607e26048854ed2d8018a141afc5713d329194b139708caff783e'],
  ['core__liquid_ocelot',[
    'official--final-duel','oc-survive-archive','oc-furry-archive',
    'oc-retro-archive','zombie-archive'
  ],'94455ce087e501dfc558336a7a1dfbc8274372c7fcb6e434e771cb73b091d692'],
  ['core__vamp_mgs4',[
    'official--long-coat','survive','retro',
    'furry','metalgear'
  ],'023eeeaa058d0a9e72f25c9fc0823f3e718eec04e87a464b8b69dd0d1d276ac4'],
  ['core__monsoon',[
    'oc-furry-archive','oc-metalgear-archive','oc-tuxedo-archive',
    'zombie-archive'
  ],'cf3796f7ca299780ba2a0020bd64abc0616fd4b377a30203ed042d32e35793c5'],
  ['core__raiden',[
    'official--business-suit','mgr-custom-body-blue','mgr-custom-body-desperado',
    'mgr-custom-body-red','zombie','survive',
    'official--infinite-wig-a','official--infinite-wig-b','mgr-mariachi-uniform',
    'official--blade-mode-wig','furry','metalgear',
    'official--epilogue-suit'
  ],'52e0a66fd696febda3260432204de0de66df7cd7951395103a8acacf003511da']
];

await auditCore({cases,catalog:['CQC_VESTIAIRE_ACTIONS','CQC_ELAN_ACTIONS'],restFiles:61,commands:1010,directional:7});
