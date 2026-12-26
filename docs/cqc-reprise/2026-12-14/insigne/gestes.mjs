import {auditGestures} from '../controle-tenues/gestes.mjs';
import {leftFacing,crouchOnUtility} from './commandes.mjs';
await auditGestures({leftFacing,catalog:'CQC_INSIGNE_ACTIONS',expected:202,crouchOnUtility});
