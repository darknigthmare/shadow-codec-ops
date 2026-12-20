import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

const ninja='core__ninja_mg2',wolf='core__crying_wolf';
await testWorkshop({
  actors:15,outfits:105,leftViews:20,complete:true,
  variants:[[ninja,'BLACK NINJA'],[wolf,'CRYING WOLF']],
  duel:[ninja,wolf]
});
