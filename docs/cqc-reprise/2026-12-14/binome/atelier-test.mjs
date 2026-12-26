import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

const dog='archive__ddog',snake='archive__snake_tts';
await testWorkshop({
  actors:2,outfits:18,leftViews:0,complete:true,
  variants:[[dog,'D-DOG'],[snake,'SOLID SNAKE']],
  duel:[dog,snake]
});
