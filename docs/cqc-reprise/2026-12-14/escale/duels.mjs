import {groups} from './choix.mjs';
import {auditDuels} from '../controle-tenues/duels.mjs';

// Expected preparation, contact and recovery in simulation time.
const rhythm={
  archive__chris_survive:{
    light:'wag',heavy:'caw',low:'gcw',throw:'wac',
    special:'cag',specialDown:'cgw',specialForward:'cwg',specialBack:'gwc',super:'gac',utility:'wcg'
  },
  archive__dan_survive:{
    light:'gaw',heavy:'cag',low:'wcg',throw:'wag',
    special:'gac',specialDown:'gcw',specialForward:'caw',specialBack:'wcg',super:'wac',utility:'cgw'
  },
  archive__miranda_survive:{
    light:'cag',heavy:'gaw',low:'gcw',throw:'wac',
    special:'wag',specialDown:'wcg',specialForward:'gwc',specialBack:'cwg',super:'gac',utility:'cgw'
  },
  archive__nicholas_survive:{
    light:'wag',heavy:'gac',low:'wcg',throw:'caw',
    special:'gaw',specialDown:'wcg',specialForward:'cag',specialBack:'gcw',super:'wac',utility:'wgc'
  },
  archive__goodluck:{
    light:'gac',heavy:'wag',low:'wcg',throw:'caw',
    special:'gaw',specialDown:'wgc',specialForward:'cwg',specialBack:'gwc',super:'cag',utility:'cgw'
  },
  npc53__enrique_survive:{
    light:'caw',heavy:'wag',low:'gcw',throw:'gaw',
    special:'gac',specialDown:'cgw',specialForward:'gwc',specialBack:'cwg',super:'wac',utility:'wgc'
  },
  npc53__joseph_gruen_survive:{
    light:'wag',heavy:'gac',low:'wcg',throw:'caw',
    special:'gaw',specialDown:'gcw',specialForward:'cag',specialBack:'cwg',super:'wac',utility:'cgw'
  },
  npc53__chloe_dubois_survive:{
    light:'gaw',heavy:'wac',low:'gcw',throw:'cag',
    special:'wag',specialDown:'cgw',specialForward:'gwc',specialBack:'cwg',super:'gac',utility:'gcw'
  }
};

async function circuit(page){
  return page.evaluate(expected=>{
    const wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
    if(new Set(expected.map(([,stage])=>stage)).size!==2)throw Error('Décors de Dité');
    return Object.fromEntries(expected.map(([uid,stageId])=>{
      const room=__CQC055Versus.stages.find(s=>s.id===stageId);
      if(!room)throw Error('Décor '+uid+' '+stageId);
      const options=wardrobe.availableFor(uid),titles=new Set();
      for(const row of CQC_ESCALE_ACTIONS.filter(r=>r.uid===uid)){
        const matches=options.filter(o=>o.id===row.id);
        const label=matches.length===1&&CQC_COSTUMES_PASS17.displayLabel(matches[0]);
        if(!label||titles.has(label))throw Error('Libellé '+uid+' '+row.id);
        titles.add(label);
      }
      if(titles.size!==6)throw Error('Effectif '+uid);
      return [uid,{stage:room.name,stageId}];
    }));
  },Object.keys(rhythm).map((uid,i)=>[uid,groups[i][3]]));
}

await auditDuels({catalog:'CQC_ESCALE_ACTIONS',rhythm,circuit,columns:6,
  expected:{matches:48,commands:960,checks:6480,active:1680}});
