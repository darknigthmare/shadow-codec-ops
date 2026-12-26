import {auditGestures} from '../controle-tenues/gestes.mjs';
import {groups} from './choix.mjs';

await auditGestures({catalog:'CQC_ESSAIM_ACTIONS',expected:126,opponentOffset:60,
  crouchOnUtility:['pass19__gekko_missile_mgs4', 'completion__mk3_mgs4', 'pass19__fenrir_mgr', 'core__khamsin', 'npc53__arthropod_pod_pw', 'npc53__mammal_pod_pw', 'npc53__tj_ai_mgs4', 'npc53__tr_ai_mgs4', 'npc53__jd_ai_mgs4', 'pass40__raiden_r00'],
  stages:groups.flatMap(([,,,stage,,looks])=>looks.map(()=>stage))});
