import {groups} from './choix.mjs';
import {auditDuels} from '../controle-tenues/duels.mjs';

// Each triplet records startup, contact and recovery in simulation time.
const rhythm={
  archive__chico_pw:{
    light:'caw',heavy:'wac',low:'gcw',throw:'wag',utility:'wgc',
    special:'gac',specialDown:'cgw',specialForward:'gwc',specialBack:'cwg',super:'cag'
  },
  pass19__dwarf_gekko_humanoid_mgr:{
    light:'wag',heavy:'gac',low:'wcg',throw:'caw',utility:'cgw',
    special:'gaw',specialDown:'acw',specialForward:'cag',specialBack:'gwc',super:'wac'
  },
  archive__eli:{
    light:'gac',heavy:'caw',low:'wca',throw:'wag',utility:'cgw',
    special:'cag',specialDown:'gcw',specialForward:'gaw',specialBack:'wgc',super:'wac'
  },
  core__owl:{
    light:'wac',heavy:'cag',low:'gcw',throw:'gaw',utility:'gca',
    special:'acg',specialDown:'wag',specialForward:'wcg',specialBack:'cwg',super:'gac'
  },
  oc__parallaxe:{
    light:'cag',heavy:'wac',low:'gca',throw:'wag',utility:'agw',
    special:'acw',specialDown:'wcg',specialForward:'gaw',specialBack:'gwc',super:'caw'
  },
  npc53__paz_gz:{
    light:'cag',heavy:'gac',low:'wca',throw:'wag',utility:'agc',
    special:'wgc',specialDown:'gcw',specialForward:'gwc',specialBack:'cwg',super:'cgw'
  },
  npc53__paz_phantom_tpp:{
    light:'gaw',heavy:'caw',low:'wcg',throw:'gac',utility:'cgw',
    special:'wag',specialDown:'gcw',specialForward:'cwg',specialBack:'wgc',super:'cag'
  },
  roster51__galvez_pw:{
    light:'wag',heavy:'gac',low:'gcw',throw:'caw',utility:'wcg',
    special:'cag',specialDown:'agw',specialForward:'wac',specialBack:'gwc',super:'gaw'
  },
  core__skull_armor:{
    light:'gac',heavy:'wag',low:'wca',throw:'cag',utility:'gcw',
    special:'gaw',specialDown:'cgw',specialForward:'wac',specialBack:'gwc',super:'caw'
  },
  roster50__sunny_mgr:{
    light:'wac',heavy:'gaw',low:'gca',throw:'cag',utility:'acw',
    special:'cgw',specialDown:'gcw',specialForward:'gwc',specialBack:'cwg',super:'wgc'
  },
  archive__tretij:{
    light:'caw',heavy:'wag',low:'wcg',throw:'wac',utility:'acw',
    special:'gac',specialDown:'gcw',specialForward:'cwg',specialBack:'cgw',super:'cag'
  }
};

// Keep both incarnations of Paz separate and resolve every arena through
// the same stage list as the Versus menu. No fallback to the default arena.
async function circuit(page){
  return page.evaluate(expected=>Object.fromEntries(expected.map(([uid,stageId])=>{
    const room=__CQC055Versus.stages.find(s=>s.id===stageId);
    if(!room)throw Error('Décor '+uid+' '+stageId);
    return [uid,{stage:room.name,stageId}];
  })),Object.keys(rhythm).map((uid,i)=>[uid,groups[i][3]]));
}

await auditDuels({catalog:'CQC_PHARE_ACTIONS',rhythm,circuit,
  expected:{matches:66,commands:1320,checks:8808,active:2208}});
