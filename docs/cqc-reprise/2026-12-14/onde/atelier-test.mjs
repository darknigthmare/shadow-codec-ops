import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

await testWorkshop({
  actors:14,outfits:106,leftViews:32,
  variants:[['core__snake_mpo','SNAKE · Portable Ops'],['core__snake_gb','SNAKE · Ghost Babel']],
  duel:['core__venus','core__fox']
});
