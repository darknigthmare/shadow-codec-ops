import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

await testWorkshop({
  actors:2,outfits:12,leftViews:4,expanded:true,
  variants:[['core__fox','GRAY FOX'],['archive__raiden_rising_proto','RAIDEN · Prototype']],
  duel:['core__fox','archive__raiden_rising_proto']
});
