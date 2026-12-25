import {auditGestures} from '../controle-tenues/gestes.mjs';
import {stages,leftFacing} from './choix.mjs';

await auditGestures({catalog:'CQC_BASTION_ACTIONS',expected:27,stages,leftFacing,
  crouchOnUtility:['archive__captain']});
