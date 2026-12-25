import {auditDuels} from '../controle-tenues/duels.mjs';

// Each triplet records startup, contact and recovery in simulation time.
const rhythm={
  roster50__ames_mgs2:{
    light:'gac',heavy:'caw',low:'wcg',throw:'wag',utility:'cgw',
    special:'gaw',specialDown:'gcw',specialForward:'wag',specialBack:'cwg',super:'cag'
  },
  roster50__johnson_mgs2:{
    light:'wag',heavy:'gaw',low:'gcw',throw:'cag',utility:'wgc',
    special:'cag',specialDown:'cgw',specialForward:'awc',specialBack:'cwg',super:'wag'
  }
};

await auditDuels({catalog:'CQC_RESSAC_ACTIONS',rhythm,
  expected:{matches:12,commands:240,checks:1608,active:408}});
