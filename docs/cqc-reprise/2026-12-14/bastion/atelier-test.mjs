import {testWorkshop} from '../controle-tenues/atelier-test.mjs';

const uid='archive__captain';
await testWorkshop({
  actors:1,outfits:27,leftViews:0,complete:true,
  variants:[[uid,'CAPTAIN'],[uid,'CAPTAIN']],duel:[uid,uid],
  families:[['Archives',5],['Peintures',6],['Équipement',5],['Invités',6],['Créations',5]]
});
