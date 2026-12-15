import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

await testWorkshop({
  actors:20,outfits:120,leftViews:0,complete:true,
  variants:[['roster50__rose_mgs2','ROSE · Solid 2'],['roster50__rose_mgs4','ROSE · Solid 4']],
  duel:['roster50__granin_mgs3','roster50__sokolov_mgs3']
});
