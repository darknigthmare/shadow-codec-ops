import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

const scout='completion44__diamond_dogs_scout_44',armored='completion44__armored_wanderer_44';
await testWorkshop({
  actors:9,outfits:50,leftViews:0,complete:true,
  variants:[[scout,'SCOUT DD'],[armored,'ARMORED WANDERER']],
  duel:[scout,armored]
});
