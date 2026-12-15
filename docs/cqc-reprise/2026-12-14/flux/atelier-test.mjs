import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

await testWorkshop({
  actors:4,outfits:20,leftViews:0,
  variants:[['completion__dwarf_gekko_mgs4','DWARF GEKKO'],['completion__mk2_mgs4','MK. II']],
  duel:['core__bloody_brad','archive__raiden_rising_proto']
});
