import {auditVersus} from '../controle-tenues/versus.mjs';

// Pin approved source rectangles separately from the action catalogue.
const appearances=[
  ["core__viper","cyborg",230,"assets/cyborg20-20261210/core__viper/right.png",[188,33,627,1463],"assets/cyborg20-20261210/core__viper/left.png",[127,20,560,1669]],
  ["core__viper","oc-furry-archive",230,"assets/wardrobe-archive/oc-037.png",[4,4,512,512]],
  ["core__viper","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-037.png",[520,4,512,512]],
  ["core__viper","zombie-archive",230,"assets/zombie-archive/p07.png",[677,1004,261,494]],
  ["core__mistral","official--two-arm-configuration",220,"assets/wardrobe-archive/complement-007.png",[504,4,411,932]],
  ["core__mistral","oc-survive-archive",220,"assets/wardrobe-archive/oc-034.png",[520,520,512,512]],
  ["core__mistral","oc-furry-archive",220,"assets/wardrobe-archive/oc-034.png",[4,520,512,512]],
  ["core__mistral","zombie-archive",220,"assets/zombie-archive/p03.png",[4,876,397,512]],
  ["core__ocelot","oc-furry-archive",230,"assets/wardrobe-archive/oc-059.png",[609,4,291,485]],
  ["core__ocelot","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-055.png",[905,991,598,488]],
  ["core__ocelot","oc-retro-archive",230,"assets/wardrobe-archive/oc-071.png",[621,4,225,464]],
  ["core__ocelot","zombie-archive",230,"assets/zombie-archive/p10.png",[4,4,230,486]],
  ["core__ocelot_mgsv","zombie",230,"assets/lot4-20261203/original-c/core__ocelot_mgsv--zombie.png",[66,4,471,1014],"assets/lot4-20261203/original-c/core__ocelot_mgsv--zombie.png",[986,5,490,1013]],
  ["core__ocelot_mgsv","retro",230,"assets/lot4-20261203/original-c/core__ocelot_mgsv--retro.png",[113,17,406,856],"assets/lot4-20261203/original-c/core__ocelot_mgsv--retro-left.png",[1228,17,429,855]],
  ["core__ocelot_mgsv","furry",230,"assets/lot4-20261203/original-c/core__ocelot_mgsv--furry.png",[353,1,356,722],"assets/lot4-20261203/original-c/core__ocelot_mgsv--furry.png",[1464,2,354,721]],
  ["core__ocelot_mgsv","metalgear",230,"assets/lot4-20261203/original-c/core__ocelot_mgsv--metalgear.png",[101,53,577,781],"assets/lot4-20261203/original-c/core__ocelot_mgsv--metalgear.png",[1097,53,577,781]],
  ["core__end","cyborg",230,"assets/cyborg20-20261210/core__end/right.png",[18,10,979,1514],"assets/cyborg20-20261210/core__end/left.png",[28,21,946,1500]],
  ["core__end","oc-survive-archive",230,"assets/wardrobe-archive/oc-019.png",[4,4,486,824]],
  ["core__end","oc-furry-archive",230,"assets/wardrobe-archive/oc-019.png",[494,4,510,823]],
  ["core__end","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-018.png",[4,4,500,859]],
  ["core__volgin","cyborg",235,"assets/cyborg20-20261210/core__volgin/right.png",[128,65,721,1424],"assets/cyborg20-20261210/core__volgin/left.png",[156,44,722,1462]],
  ["core__volgin","oc-survive-archive",235,"assets/wardrobe-archive/oc-008.png",[520,4,512,1024]],
  ["core__volgin","oc-furry-archive",235,"assets/wardrobe-archive/oc-008.png",[4,4,512,1024]],
  ["core__volgin","oc-metalgear-archive",235,"assets/wardrobe-archive/oc-005.png",[4,4,1254,1254]],
  ["core__kaz_pw","dite-archive",220,"assets/dite-archive/p01.png",[1020,4,257,499]],
  ["core__kaz_pw","oc-furry-archive",220,"assets/wardrobe-archive/oc-033.png",[4,1036,512,512]],
  ["core__kaz_pw","official--swimsuit",220,"assets/wardrobe-archive/complement-007.png",[919,4,423,930]],
  ["core__kaz_pw","oc-metalgear-archive",220,"assets/wardrobe-archive/oc-033.png",[520,1036,512,512]],
  ["core__kaz_pw","zombie-archive",220,"assets/zombie-archive/p05.png",[320,1020,221,501]],
  ["core__liquid","metalgear",230,"assets/lot4-20261203/original-b/core__liquid--metalgear.png",[36,56,651,905],"assets/lot4-20261203/original-b/core__liquid--metalgear-left.png",[850,52,645,910]],
  ["core__liquid","survive",230,"assets/lot4-20261203/original-b/core__liquid--survive.png",[109,4,476,1014],"assets/lot4-20261203/original-b/core__liquid--survive-left.png",[921,5,509,1013]],
  ["core__liquid","zombie",230,"assets/lot4-20261203/original-b/core__liquid--zombie.png",[21,6,611,1010],"assets/lot4-20261203/original-b/core__liquid--zombie.png",[898,6,608,1010]],
  ["core__liquid","official--manteau-ouvert",230,"assets/wardrobe-archive/of-015.png",[4,4,568,1378]],
  ["core__liquid","furry",230,"assets/lot4-20261203/original-b/core__liquid--furry.png",[16,5,687,1014],"assets/lot4-20261203/original-b/core__liquid--furry-left.png",[811,11,708,1003]],
  ["core__meryl_mgs4","survive",230,"assets/missing-20261203/original-a/core__meryl_mgs4--survive.png",[200,8,506,1002],"assets/missing-20261203/original-a/core__meryl_mgs4--survive-left.png",[828,8,513,999]],
  ["core__meryl_mgs4","official--wedding-dress",230,"assets/wardrobe-archive/of-030.png",[4,4,1085,1012]],
  ["core__meryl_mgs4","retro",230,"assets/lot4-20261203/original-a/core__meryl_mgs4--retro.png",[209,14,387,986],"assets/lot4-20261203/original-a/core__meryl_mgs4--retro-left.png",[937,14,390,987]],
  ["core__meryl_mgs4","furry",230,"assets/missing-20261203/original-a/core__meryl_mgs4--furry.png",[37,4,621,1013],"assets/missing-20261203/original-a/core__meryl_mgs4--furry-left.png",[861,4,639,1012]],
  ["core__meryl_mgs4","metalgear",230,"assets/missing-20261203/original-a/core__meryl_mgs4--metalgear.png",[77,28,562,976],"assets/missing-20261203/original-a/core__meryl_mgs4--metalgear-left.png",[901,29,551,973]],
  ["core__teliko","official--link-battle-red-camo",230,"assets/wardrobe-archive/of-021.png",[1095,4,445,1212]],
  ["core__teliko","oc-furry-archive",230,"assets/wardrobe-archive/oc-010.png",[4,4,437,986]],
  ["core__teliko","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-010.png",[445,4,562,985]],
  ["core__teliko","official--original-archives",230,"assets/wardrobe-archive/portraits-001.png",[4,4,561,1519]],
  ["core__teliko","zombie-archive",230,"assets/zombie-archive/p02.png",[386,4,329,956]],
  ["core__boss","cyborg",220,"assets/lot4-20261203/original-b/core__boss--cyborg.png",[81,7,570,999],"assets/lot4-20261203/original-b/core__boss--cyborg-left.png",[887,9,573,996]],
  ["core__boss","zombie",220,"assets/lot4-20261203/original-b/core__boss--zombie.png",[87,9,584,1004],"assets/lot4-20261203/original-b/core__boss--zombie-left.png",[856,9,610,1004]],
  ["core__boss","survive",220,"assets/lot4-20261203/original-b/core__boss--survive.png",[185,3,559,884],"assets/lot4-20261203/original-b/core__boss--survive-left.png",[1038,6,562,876]],
  ["core__boss","mgs3-boss-poncho-rokovoj",220,"assets/missing-20261203/official-a/boss-poncho-rokovoj.png",[238,15,495,857],"assets/missing-20261203/official-a/boss-poncho-rokovoj-left.png",[1041,15,502,858]],
  ["core__boss","furry",220,"assets/lot4-20261203/original-b/core__boss--furry.png",[19,13,689,993],"assets/lot4-20261203/original-b/core__boss--furry-left.png",[825,16,695,988]]
];

const groups=[
  ['VIPER', 'Ghost Babel', 'Galuade', 'p18_ghost_galuade_hangar_gander', '#9ed0ca', [
    ['Châssis', 'walk', 1], ['Furry', 'guard', 1], ['Metal Gear', 'attack', -1], ['Zombie', 'crouch', -1]]],
  ['MISTRAL', 'Rising', 'Abkhazie', 'p18_mgr_abkhazie_installation_industrielle', '#ceb2e4', [
    ['Deux bras', 'guard', 1], ['Dité', 'attack', 1], ['Furry', 'crouch', -1], ['Zombie', 'guard', -1]]],
  ['OCELOT', 'Solid 3', 'Bolshaya Past', 'p18_mgs3_bolshaya_past_crevasse', '#d6c685', [
    ['Furry', 'attack', 1], ['Metal Gear', 'crouch', 1], ['Rétro', 'guard', -1], ['Zombie', 'walk', -1]]],
  ['OCELOT', 'Solid V', 'Mother Base', 'mother_base_platform', '#96d2ed', [
    ['Zombie', 'crouch', 1], ['Rétro', 'guard', 1], ['Furry', 'walk', -1], ['Metal Gear', 'guard', -1]]],
  ['THE END', 'Solid 3', 'Sokrovenno', 'sokrovenno', '#9ed0ca', [
    ['Châssis', 'guard', 1], ['Dité', 'walk', 1], ['Furry', 'guard', -1], ['Metal Gear', 'attack', -1]]],
  ['VOLGIN', 'Solid 3', 'Groznyj Grad', 'p18_mgs3_groznyj_grad_aire_de_combat_volgin', '#ceb2e4', [
    ['Châssis', 'walk', 1], ['Dité', 'guard', 1], ['Furry', 'attack', -1], ['Metal Gear', 'crouch', -1]]],
  ['KAZ', 'Peace Walker', 'Mother Base', 'mother_base', '#d6c685', [
    ['Dité', 'guard', 1], ['Furry', 'attack', 1], ['Maillot', 'crouch', -1], ['Metal Gear', 'guard', -1], ['Zombie', 'walk', -1]]],
  ['LIQUID', 'Solid 1', 'Sommet de REX', 'p18_mgs1_sommet_de_metal_gear_rex', '#96d2ed', [
    ['Metal Gear', 'attack', 1], ['Dité', 'crouch', 1], ['Zombie', 'guard', -1], ['Manteau ouvert', 'walk', -1], ['Furry', 'guard', -1]]],
  ['MERYL', 'Solid 4', 'Rat Patrol', 'p18_mgs4_rat_patrol_cour_exercice', '#9ed0ca', [
    ['Dité', 'crouch', 1], ['Robe de mariée', 'guard', 1], ['Rétro', 'walk', -1], ['Furry', 'guard', -1], ['Metal Gear', 'attack', -1]]],
  ['TELIKO', 'Ac!d', 'Lobito', 'p18_acid_lobito_passerelle', '#ceb2e4', [
    ['Link Battle', 'guard', 1], ['Furry', 'walk', 1], ['Metal Gear', 'guard', -1], ['Original · archives', 'attack', -1], ['Zombie', 'crouch', -1]]],
  ['THE BOSS', 'Solid 3', 'Rokovoj Bereg', 'flower_field', '#d6c685', [
    ['Châssis', 'walk', 1], ['Zombie', 'guard', 1], ['Dité', 'attack', -1], ['Poncho', 'crouch', -1], ['Furry', 'guard', -1]]]
];

await auditVersus({
  appearances,groups,catalog:'CQC_FRONT_ACTIONS',first:99,files:107,cells:69,
  output:process.env.CQC_FRONT_SHEET
});
