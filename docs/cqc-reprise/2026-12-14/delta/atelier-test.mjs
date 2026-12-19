import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

await testWorkshop({
  actors:16,outfits:80,leftViews:5,
  variants:[['roster50__campbell_mg2','CAMPBELL · MG2'],['roster50__campbell_mgs4','CAMPBELL · MGS4']],
  duel:['roster50__naomi_mgs1','core__null_mpo']
});
