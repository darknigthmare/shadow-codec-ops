import {auditGestures} from '../controle-tenues/gestes.mjs';

await auditGestures({catalog:'CQC_ESSOR_ACTIONS',expected:50,crouchOnUtility:[
  'pass19__crawler_survive','pass19__frostbite_survive','pass19__mortar_survive',
  'pass19__tracker_survive','completion44__diamond_dogs_scout_44'
]});
