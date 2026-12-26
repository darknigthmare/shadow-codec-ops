import {auditGestures} from '../controle-tenues/gestes.mjs';
import {groups} from './choix.mjs';

await auditGestures({catalog:'CQC_ESCALE_ACTIONS',expected:48,opponentOffset:24,
  crouchOnUtility:['archive__chris_survive','npc53__chloe_dubois_survive'],
  stages:groups.flatMap(([,,,stage,,looks])=>looks.map(()=>stage))});
