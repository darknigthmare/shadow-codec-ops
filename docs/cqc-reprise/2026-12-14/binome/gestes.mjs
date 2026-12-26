import {auditGestures} from '../controle-tenues/gestes.mjs';
import {groups} from './choix.mjs';

await auditGestures({catalog:'CQC_BINOME_ACTIONS',expected:18,opponentOffset:9,
  crouchOnUtility:['archive__ddog'],
  stages:groups.flatMap(([,,,stage,,looks])=>looks.map(()=>stage))});
