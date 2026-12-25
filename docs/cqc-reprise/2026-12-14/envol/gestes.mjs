import {auditGestures} from '../controle-tenues/gestes.mjs';

await auditGestures({catalog:'CQC_ENVOL_ACTIONS',expected:105,crouchOnUtility:[
  'core__crying_wolf','npc53__elsie_frances_acid',
  'roster51__pliskin_mgs2','archive__screaming_beauty'
]});
