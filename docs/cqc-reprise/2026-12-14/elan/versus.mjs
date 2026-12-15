import {auditVersus} from '../controle-tenues/versus.mjs';

// Pin approved source rectangles separately from the action catalogue.
const appearances=[
  ["core__sam","cyborg",220,"assets/lot4-20261203/original-b/core__sam--cyborg.png",[266,2,406,879],"assets/lot4-20261203/original-b/core__sam--cyborg-left.png",[1041,4,436,874]],
  ["core__sam","metalgear",220,"assets/lot4-20261203/original-b/core__sam--metalgear.png",[24,9,697,864],"assets/lot4-20261203/original-b/core__sam--metalgear-left.png",[941,9,722,863]],
  ["core__sam","zombie",220,"assets/lot4-20261203/original-b/core__sam--zombie.png",[71,0,591,887],"assets/lot4-20261203/original-b/core__sam--zombie-left.png",[1112,0,579,887]],
  ["core__sam","survive",220,"assets/lot4-20261203/original-b/core__sam--survive.png",[176,1,518,883],"assets/lot4-20261203/original-b/core__sam--survive-left.png",[1078,1,519,881]],
  ["core__sam","official--dlc-original-right-arm",220,"assets/wardrobe-archive/of-009.png",[540,4,771,1484]],
  ["core__sam","furry",220,"assets/lot4-20261203/original-b/core__sam--furry.png",[85,3,598,871],"assets/lot4-20261203/original-b/core__sam--furry-left.png",[1154,3,537,871]],
  ["core__eva_mgs3","cyborg",226,"assets/missing-20261203/original-b/core__eva_mgs3--cyborg.png",[228,14,494,860],"assets/missing-20261203/original-b/core__eva_mgs3--cyborg.png",[1049,14,495,860]],
  ["core__eva_mgs3","zombie",226,"assets/missing-20261203/original-b/core__eva_mgs3--zombie.png",[103,10,516,1003],"assets/missing-20261203/original-b/core__eva_mgs3--zombie-left.png",[915,11,516,1001]],
  ["core__eva_mgs3","metalgear",226,"assets/missing-20261203/original-b/core__eva_mgs3--metalgear.png",[250,5,488,869],"assets/missing-20261203/original-b/core__eva_mgs3--metalgear.png",[1037,5,488,869]],
  ["core__eva_mgs3","furry",226,"assets/lot4-20261203/original-a/core__eva_mgs3--furry.png",[147,2,458,1013],"assets/lot4-20261203/original-a/core__eva_mgs3--furry-left.png",[876,4,487,1012]],
  ["core__eva_mgs3","survive",226,"assets/lot4-20261203/original-a/core__eva_mgs3--survive.png",[130,8,499,1112],"assets/lot4-20261203/original-a/core__eva_mgs3--survive-left.png",[763,12,532,1107]],
  ["core__fortune","survive",230,"assets/missing-20261203/original-a/core__fortune--survive.png",[109,5,593,1018],"assets/missing-20261203/original-a/core__fortune--survive-left.png",[832,6,595,1015]],
  ["core__fortune","zombie",230,"assets/lot4-20261203/original-b/core__fortune--zombie.png",[65,0,701,886],"assets/lot4-20261203/original-b/core__fortune--zombie-left.png",[981,0,727,882]],
  ["core__fortune","retro",230,"assets/lot4-20261203/original-b/core__fortune--retro.png",[83,3,706,874],"assets/lot4-20261203/original-b/core__fortune--retro-left.png",[987,4,687,874]],
  ["core__fortune","furry",230,"assets/missing-20261203/original-a/core__fortune--furry.png",[10,12,711,992],"assets/missing-20261203/original-a/core__fortune--furry.png",[813,12,711,992]],
  ["core__fortune","metalgear",230,"assets/missing-20261203/original-a/core__fortune--metalgear.png",[117,9,634,862],"assets/missing-20261203/original-a/core__fortune--metalgear.png",[960,8,685,862]],
  ["core__liquid_ocelot","official--final-duel",230,"assets/wardrobe-archive/of-020.png",[4,4,466,1231]],
  ["core__liquid_ocelot","oc-survive-archive",230,"assets/wardrobe-archive/oc-052.png",[232,4,216,495]],
  ["core__liquid_ocelot","oc-furry-archive",230,"assets/wardrobe-archive/oc-049.png",[743,1014,269,499]],
  ["core__liquid_ocelot","oc-retro-archive",230,"assets/wardrobe-archive/oc-054.png",[718,499,199,491]],
  ["core__liquid_ocelot","zombie-archive",230,"assets/zombie-archive/p08.png",[4,502,205,493]],
  ["roster50__otacon_mgs4","oc-cyborg-archive",220,"assets/wardrobe-archive/oc-042.png",[4,1036,512,512]],
  ["roster50__otacon_mgs4","oc-furry-archive",220,"assets/wardrobe-archive/oc-042.png",[520,1036,512,512]],
  ["roster50__otacon_mgs4","oc-metalgear-archive",220,"assets/wardrobe-archive/oc-042.png",[1036,1036,512,512]],
  ["roster50__otacon_mgs4","official--nomad-casual",220,"assets/wardrobe-archive/of-011.png",[1129,4,426,1464]],
  ["roster50__otacon_mgs4","zombie-archive",220,"assets/zombie-archive/p06.png",[382,4,183,501]],
  ["core__vamp_mgs4","official--long-coat",230,"assets/wardrobe-archive/of-003.png",[540,4,588,1516]],
  ["core__vamp_mgs4","survive",230,"assets/lot4-20261203/original-a/core__vamp_mgs4--survive.png",[182,8,460,997],"assets/lot4-20261203/original-a/core__vamp_mgs4--survive-left.png",[881,8,473,993]],
  ["core__vamp_mgs4","retro",230,"assets/lot4-20261203/original-a/core__vamp_mgs4--retro.png",[196,15,436,994],"assets/lot4-20261203/original-a/core__vamp_mgs4--retro-left.png",[901,15,450,991]],
  ["core__vamp_mgs4","furry",230,"assets/lot4-20261203/original-a/core__vamp_mgs4--furry.png",[112,10,501,1002],"assets/lot4-20261203/original-a/core__vamp_mgs4--furry-left.png",[902,11,527,999]],
  ["core__vamp_mgs4","metalgear",230,"assets/lot4-20261203/original-a/core__vamp_mgs4--metalgear.png",[114,11,537,992],"assets/lot4-20261203/original-a/core__vamp_mgs4--metalgear.png",[842,10,580,993]],
  ["core__monsoon","oc-furry-archive",220,"assets/wardrobe-archive/oc-050.png",[203,4,412,497]],
  ["core__monsoon","oc-metalgear-archive",220,"assets/wardrobe-archive/oc-070.png",[4,4,536,467]],
  ["core__monsoon","oc-tuxedo-archive",220,"assets/wardrobe-archive/oc-054.png",[4,4,350,491]],
  ["core__monsoon","zombie-archive",220,"assets/zombie-archive/p07.png",[4,505,345,495]],
  ["archive__paz","oc-cyborg-archive",205,"assets/wardrobe-archive/oc-028.png",[1036,1036,512,512]],
  ["archive__paz","official--nage-pacifique-adaptation",205,"assets/wardrobe-archive/nage-pacifique.png",[0,0,1024,1536]],
  ["archive__paz","oc-survive-archive",205,"assets/wardrobe-archive/oc-029.png",[520,4,512,512]],
  ["archive__paz","oc-furry-archive",205,"assets/wardrobe-archive/oc-046.png",[1400,520,163,509]],
  ["archive__paz","oc-metalgear-archive",205,"assets/wardrobe-archive/oc-029.png",[4,4,512,512]],
  ["archive__paz","official--pilote-zeke-adaptation",205,"assets/wardrobe-archive/pilote-zeke.png",[0,0,1024,1536]],
  ["archive__paz","zombie-archive",205,"assets/zombie-archive/p07.png",[1060,4,160,496]],
  ["core__raiden","official--business-suit",220,"assets/wardrobe-archive/of-001.png",[4,4,1024,1536]],
  ["core__raiden","mgr-custom-body-blue",220,"assets/lot4-20261203/official/raiden-blue.png",[237,4,403,994],"assets/lot4-20261203/official/raiden-blue-left.png",[887,5,394,991]],
  ["core__raiden","mgr-custom-body-desperado",220,"assets/lot4-20261203/official/raiden-desperado.png",[237,2,390,999],"assets/lot4-20261203/official/raiden-desperado-left.png",[924,4,387,991]],
  ["core__raiden","mgr-custom-body-red",220,"assets/lot4-20261203/official/raiden-red.png",[243,5,393,991],"assets/lot4-20261203/official/raiden-red-left.png",[895,5,383,987]],
  ["core__raiden","zombie",220,"assets/lot4-20261203/original-b/core__raiden--zombie.png",[195,6,432,1010],"assets/lot4-20261203/original-b/core__raiden--zombie.png",[911,6,426,1010]],
  ["core__raiden","survive",220,"assets/lot4-20261203/original-b/core__raiden--survive.png",[131,0,385,1013],"assets/lot4-20261203/original-b/core__raiden--survive-left.png",[1007,1,395,1013]],
  ["core__raiden","official--infinite-wig-a",220,"assets/wardrobe-archive/of-042.png",[412,4,402,947]],
  ["core__raiden","official--infinite-wig-b",220,"assets/wardrobe-archive/of-042.png",[818,4,402,947]],
  ["core__raiden","mgr-mariachi-uniform",220,"assets/lot4-20261203/official/raiden-mariachi.png",[243,5,399,991],"assets/lot4-20261203/official/raiden-mariachi-left.png",[882,7,413,990]],
  ["core__raiden","official--blade-mode-wig",220,"assets/wardrobe-archive/of-042.png",[4,4,404,948]],
  ["core__raiden","furry",220,"assets/lot4-20261203/original-b/core__raiden--furry.png",[86,3,489,1014],"assets/lot4-20261203/original-b/core__raiden--furry-left.png",[965,4,486,1012]],
  ["core__raiden","metalgear",220,"assets/lot4-20261203/original-b/core__raiden--metalgear.png",[23,8,767,864],"assets/lot4-20261203/original-b/core__raiden--metalgear-left.png",[993,8,761,864]],
  ["core__raiden","official--epilogue-suit",220,"assets/wardrobe-archive/of-010.png",[498,4,521,1476]]
];

const groups=[
  ['SAM', 'Rising', 'Badlands', 'p18_mgr_badlands_duel_sam', '#9ed0ca', [
    ['Châssis', 'walk', 1], ['Metal Gear', 'guard', 1], ['Zombie', 'attack', 1], ['Dité', 'crouch', -1], ['Bras d’origine', 'guard', -1], ['Furry', 'attack', -1]]],
  ['EVA', 'Solid 3', 'Groznyj Grad', 'p18_mgs3_groznyj_grad_caserne', '#ceb2e4', [
    ['Châssis', 'guard', 1], ['Zombie', 'attack', 1], ['Metal Gear', 'crouch', 1], ['Furry', 'guard', -1], ['Dité', 'attack', -1]]],
  ['FORTUNE', 'Solid 2', 'Big Shell', 'p18_mgs2_strut_a_quai', '#d6c685', [
    ['Dité', 'attack', 1], ['Zombie', 'crouch', 1], ['Rétro', 'guard', 1], ['Furry', 'attack', -1], ['Metal Gear', 'walk', -1]]],
  ['LIQUID OCELOT', 'Solid 4', 'Outer Haven', 'outer_haven', '#96d2ed', [
    ['Duel final', 'crouch', 1], ['Dité', 'guard', 1], ['Furry', 'attack', 1], ['Rétro', 'walk', -1], ['Zombie', 'guard', -1]]],
  ['OTACON', 'Solid 4', 'Laboratoire', 'p18_mgs4_laboratoire_naomi', '#9ed0ca', [
    ['Châssis', 'guard', 1], ['Furry', 'attack', 1], ['Metal Gear', 'walk', 1], ['Nomad', 'guard', -1], ['Zombie', 'attack', -1]]],
  ['VAMP', 'Solid 4', 'Shadow Moses', 'p18_mgs4_shadow_moses_ruines', '#ceb2e4', [
    ['Manteau long', 'attack', 1], ['Dité', 'walk', 1], ['Rétro', 'guard', 1], ['Furry', 'attack', -1], ['Metal Gear', 'crouch', -1]]],
  ['MONSOON', 'Rising', 'Denver', 'p18_mgr_denver_avenue', '#d6c685', [
    ['Furry', 'walk', 1], ['Metal Gear', 'guard', 1], ['Smoking', 'attack', -1], ['Zombie', 'crouch', -1]]],
  ['PAZ', 'Peace Walker', 'Mother Base', 'mother_base', '#96d2ed', [
    ['Châssis', 'guard', 1], ['Nage Pacifique', 'attack', 1], ['Dité', 'crouch', 1], ['Furry', 'guard', 1], ['Metal Gear', 'attack', -1], ['Pilote ZEKE', 'walk', -1], ['Zombie', 'guard', -1]]],
  ['RAIDEN', 'Rising', 'Desperado', 'p18_mgr_abkhazie_cour_desperado', '#9ed0ca', [
    ['Costume de ville', 'attack', 1], ['Bleu', 'crouch', 1], ['Desperado', 'guard', 1], ['Rouge', 'attack', -1], ['Zombie', 'walk', -1], ['Dité', 'guard', -1]]],
  ['RAIDEN', 'Rising', 'World Marshal', 'p18_mgr_world_marshal_esplanade', '#ceb2e4', [
    ['Perruque A', 'crouch', 1], ['Perruque B', 'guard', 1], ['Mariachi', 'attack', 1], ['Mode lame', 'walk', 1], ['Furry', 'guard', -1], ['Metal Gear', 'attack', -1], ['Épilogue', 'crouch', -1]]]
];

await auditVersus({
  appearances,groups,catalog:'CQC_ELAN_ACTIONS',first:148,files:131,cells:82,
  output:process.env.CQC_ELAN_SHEET
});
