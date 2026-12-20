import {groups} from './choix.mjs';
import {auditDuels} from '../controle-tenues/duels.mjs';

// Each triplet records startup, contact and recovery in simulation time.
const rhythm={
  core__snake_mg1:{
    light:'gaw',heavy:'wac',low:'gcw',throw:'cag',utility:'wgc',
    special:'gac',specialDown:'wcg',specialForward:'wag',specialBack:'cwg',super:'caw'
  },
  core__runner_mg2:{
    light:'caw',heavy:'wag',low:'wcg',throw:'gac',utility:'wgc',
    special:'cwg',specialDown:'acw',specialForward:'gaw',specialBack:'cgw',super:'cag'
  },
  core__redblaster_mg2:{
    light:'wag',heavy:'caw',low:'gcw',throw:'wac',utility:'cgw',
    special:'cag',specialDown:'wcg',specialForward:'gaw',specialBack:'cwg',super:'gac'
  },
  core__jungle_evil:{
    light:'cag',heavy:'wac',low:'wca',throw:'gaw',utility:'wgc',
    special:'gac',specialDown:'wcg',specialForward:'wag',specialBack:'gcw',super:'caw'
  },
  archive__snake_acid_mobile:{
    light:'gac',heavy:'cag',low:'wcg',throw:'wac',utility:'wgc',
    special:'gaw',specialDown:'acw',specialForward:'agw',specialBack:'cwg',super:'wag'
  },
  core__clown:{
    light:'wac',heavy:'gaw',low:'gca',throw:'wag',utility:'agc',
    special:'cag',specialDown:'wcg',specialForward:'cgw',specialBack:'wgc',super:'gac'
  },
  archive__lucy_acid2:{
    light:'gaw',heavy:'caw',low:'wcg',throw:'gac',utility:'agw',
    special:'wag',specialDown:'cgw',specialForward:'gwc',specialBack:'cwg',super:'cag'
  },
  roster51__mantis_tts:{
    light:'cag',heavy:'gac',low:'wca',throw:'gaw',utility:'wgc',
    special:'wag',specialDown:'agc',specialForward:'gwc',specialBack:'cgw',super:'caw'
  }
};

// Keep the two editions of Snake separate and resolve every arena through
// the same stage list as the Versus menu. No fallback to the default arena.
async function circuit(page){
  return page.evaluate(expected=>Object.fromEntries(expected.map(([uid,stageId])=>{
    const room=__CQC055Versus.stages.find(s=>s.id===stageId);
    if(!room)throw Error('Décor '+uid+' '+stageId);
    return [uid,{stage:room.name,stageId}];
  })),Object.keys(rhythm).map((uid,i)=>[uid,groups[i][3]]));
}

await auditDuels({catalog:'CQC_VIGIE_ACTIONS',rhythm,circuit,
  expected:{matches:48,commands:960,checks:6360,active:1560}});
