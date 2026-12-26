import {testWorkshop} from '../controle-tenues/atelier-test.mjs';
import {groups} from './choix.mjs';

const actors=['pass19__gekko_mgr', 'pass19__gekko_missile_mgs4', 'pass19__gekko_suicide_mgs4', 'pass19__dwarf_gekko_trenchcoat_mgs4', 'completion__mk3_mgs4', 'pass19__mastiff_mgr', 'pass19__raptor_mgr', 'pass19__fenrir_mgr', 'pass19__hammerhead_mgr', 'pass19__slider_mgr', 'core__khamsin', 'npc53__arthropod_pod_pw', 'npc53__avian_pod_pw', 'npc53__mammal_pod_pw', 'npc53__reptile_pod_pw', 'npc53__al_ai_mgs4', 'npc53__gw_ai_mgs4', 'npc53__jd_ai_mgs4', 'npc53__tj_ai_mgs4', 'npc53__tr_ai_mgs4', 'pass40__raiden_r00'];
await testWorkshop({
  actors:21,outfits:126,leftViews:3,complete:true,
  variants:actors.map((uid,i)=>[uid,groups[i][0]]),
  duel:actors.slice(0,2)
});
