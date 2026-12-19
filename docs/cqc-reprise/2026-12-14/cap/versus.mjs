import {auditVersus} from '../controle-tenues/versus.mjs';

const appearances=[
  ["core__johnny_mgs4","official--wedding-suit",230,"assets/wardrobe-archive/of-027.png",[4,4,768,1024]],
  ["core__johnny_mgs4","survive",230,"assets/lot4-20261203/original-a/core__johnny_mgs4--survive.png",[168,9,464,1003],"assets/lot4-20261203/original-a/core__johnny_mgs4--survive-left.png",[860,10,493,1002]],
  ["core__johnny_mgs4","zombie",230,"assets/lot4-20261203/original-a/core__johnny_mgs4--zombie.png",[27,8,581,1126],"assets/lot4-20261203/original-a/core__johnny_mgs4--zombie-left.png",[746,8,602,1121]],
  ["core__johnny_mgs4","official--unmasked",230,"assets/wardrobe-archive/of-026.png",[776,4,768,1024]],
  ["core__johnny_mgs4","furry",230,"assets/lot4-20261203/original-a/core__johnny_mgs4--furry.png",[185,9,451,996],"assets/lot4-20261203/original-a/core__johnny_mgs4--furry.png",[896,9,456,996]],
  ["core__johnny_mgs4","metalgear",230,"assets/lot4-20261203/original-a/core__johnny_mgs4--metalgear.png",[75,11,637,985],"assets/lot4-20261203/original-a/core__johnny_mgs4--metalgear-left.png",[821,9,636,986]],
  ["core__raiden_mgs4","zombie",230,"assets/lot3-20261203/original-a/core__raiden_mgs4--zombie.png",[176,11,444,996],"assets/lot3-20261203/original-a/core__raiden_mgs4--zombie-left.png",[901,11,475,1000]],
  ["core__raiden_mgs4","furry",230,"assets/lot3-20261203/original-a/core__raiden_mgs4--furry.png",[214,20,335,989],"assets/lot3-20261203/original-a/core__raiden_mgs4--furry.png",[985,21,340,988]],
  ["core__raiden_mgs4","official--outer-haven-damaged",230,"assets/wardrobe-archive/of-014.png",[4,4,587,1435]],
  ["core__raiden_mgs4","metalgear",230,"assets/lot3-20261203/original-a/core__raiden_mgs4--metalgear.png",[102,22,563,970],"assets/lot3-20261203/original-a/core__raiden_mgs4--metalgear.png",[871,22,563,970]],
  ["core__raiden_mgs4","official--closed-visor",230,"assets/wardrobe-archive/of-016.png",[444,4,591,1332]],
  ["core__raiden_mgs4","official--epilogue-human-shell",230,"assets/wardrobe-archive/of-035.png",[4,4,1483,989]],
  ["core__snake_acid","furry",230,"assets/lot4-20261203/original-c/core__snake_acid--furry.png",[79,4,528,1010],"assets/lot4-20261203/original-c/core__snake_acid--furry.png",[889,5,563,1009]],
  ["core__snake_acid","survive",230,"assets/lot4-20261203/original-c/core__snake_acid--survive.png",[148,8,447,1009],"assets/lot4-20261203/original-c/core__snake_acid--survive.png",[938,9,444,1008]],
  ["core__snake_acid","zombie",230,"assets/lot4-20261203/original-c/core__snake_acid--zombie.png",[147,1,456,1018],"assets/lot4-20261203/original-c/core__snake_acid--zombie-left.png",[908,3,471,1017]],
  ["core__snake_acid","official--link-battle-red",230,"assets/wardrobe-archive/of-018.png",[407,4,546,1250]],
  ["core__snake_acid","official--original-archives",230,"assets/wardrobe-archive/portraits-001.png",[1081,4,486,1239]],
  ["core__snake_acid","metalgear",230,"assets/lot4-20261203/original-c/core__snake_acid--metalgear.png",[66,10,606,988],"assets/lot4-20261203/original-c/core__snake_acid--metalgear.png",[854,8,620,990]],
  ["core__solidus","official--cape-avant-blessure",240,"assets/wardrobe-archive/of-027.png",[776,4,768,1024]],
  ["core__solidus","dite-archive",240,"assets/dite-archive/p02.png",[4,982,453,466]],
  ["core__solidus","oc-furry-archive",240,"assets/wardrobe-archive/oc-047.png",[4,514,474,505]],
  ["core__solidus","oc-metalgear-archive",240,"assets/wardrobe-archive/oc-070.png",[351,475,609,465]],
  ["core__solidus","official--duel-sans-tentacules",240,"assets/wardrobe-archive/of-028.png",[4,4,768,1024]],
  ["core__solidus","zombie-archive",240,"assets/zombie-archive/p06.png",[909,4,444,500]],
  ["core__quiet","official--arrival-cloak",230,"assets/wardrobe-archive/complement-005.png",[940,4,415,973]],
  ["core__quiet","official--hospital-assassin",230,"assets/wardrobe-archive/of-004.png",[593,4,519,1515]],
  ["core__quiet","zombie",230,"assets/lot3-20261203/original-b/core__quiet--zombie.png",[160,8,495,1006],"assets/lot3-20261203/original-b/core__quiet--zombie.png",[878,8,495,1005]],
  ["core__quiet","official--gray-xof",230,"assets/wardrobe-archive/of-049.png",[1226,731,221,706]],
  ["core__quiet","official--blood",230,"assets/wardrobe-archive/of-051.png",[1356,4,212,690]],
  ["core__quiet","official--gold",230,"assets/wardrobe-archive/of-050.png",[902,708,213,695]],
  ["core__quiet","official--silver",230,"assets/wardrobe-archive/of-050.png",[1119,708,215,692]],
  ["core__quiet","official--sniper-wolf",230,"assets/wardrobe-archive/of-016.png",[4,4,436,1359]],
  ["core__quiet","metalgear",230,"assets/lot3-20261203/original-b/core__quiet--metalgear.png",[80,16,746,849],"assets/lot3-20261203/original-b/core__quiet--metalgear.png",[948,15,746,848]]
];

const groups=[
  ['JOHNNY', 'Solid 4', 'Outer Haven', 'outer_haven', '#abcac7', [
    ['Mariage','guard',1],['Dité','walk',1],['Zombie','crouch',1],['Sans masque','attack',-1],['Furry','walk',-1],['Metal Gear','guard',-1]]],
  ['RAIDEN', 'Solid 4', 'Shadow Moses', 'p18_mgs4_shadow_moses_ruines', '#e4d4b4', [
    ['Zombie','walk',1],['Furry','guard',1],['Outer Haven','crouch',1],['Metal Gear','attack',-1],['Visière fermée','guard',-1],['Épilogue','walk',-1]]],
  ['SNAKE', 'AC!D', 'Lobito', 'p18_acid_lobito_passerelle', '#d9a2a1', [
    ['Furry','walk',1],['Dité','attack',1],['Zombie','guard',1],['Link Battle','crouch',-1],['Archives','walk',-1],['Metal Gear','guard',-1]]],
  ['SOLIDUS', 'Solid 2', 'Federal Hall', 'federal_hall_rooftop', '#cdbb9d', [
    ['Cape','walk',1],['Dité','guard',1],['Furry','crouch',1],['Metal Gear','guard',-1],['Duel final','attack',-1],['Zombie','walk',-1]]],
  ['QUIET', 'Solid V', 'Afghanistan', 'p18_tpp_afghanistan_ruines_daabe_shifap', '#a6d798', [
    ['Cape d’arrivée','walk',1],['Hôpital','guard',1],['Zombie','walk',1],['XOF grise','attack',-1],['Sang','crouch',-1]]],
  ['QUIET', 'Solid V', 'Mother Base', 'mother_base', '#b8e3f1', [
    ['Or','guard',1],['Argent','walk',1],['Sniper Wolf','crouch',-1],['Metal Gear','attack',-1]]]
];

await auditVersus({appearances,groups,catalog:'CQC_CAP_ACTIONS',first:203,files:69,cells:46,output:process.env.CQC_CAP_SHEET});
