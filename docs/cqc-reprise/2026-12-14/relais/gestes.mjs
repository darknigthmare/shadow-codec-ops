import {auditGestures} from '../controle-tenues/gestes.mjs';
import {groups} from './choix.mjs';

// Facing the next row here and the opposite row in duels.mjs covers
// all six pairings of the four fighters, in every costume column.
await auditGestures({catalog:'CQC_RELAIS_ACTIONS',expected:32,opponentOffset:8,
  crouchOnUtility:['archive__raiden_vr','core__snake_mg2'],
  stages:groups.flatMap(([,,,stage,,looks])=>looks.map(()=>stage))});
