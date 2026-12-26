import {testWorkshop} from '../controle-tenues/atelier-test.mjs';
import {groups} from './choix.mjs';

const actors=['archive__chris_survive', 'archive__dan_survive', 'archive__miranda_survive', 'archive__nicholas_survive', 'archive__goodluck', 'npc53__enrique_survive', 'npc53__joseph_gruen_survive', 'npc53__chloe_dubois_survive'];
await testWorkshop({
  actors:8,outfits:48,leftViews:0,complete:true,
  variants:actors.map((uid,i)=>[uid,groups[i][0]]),
  duel:actors.slice(0,2)
});
