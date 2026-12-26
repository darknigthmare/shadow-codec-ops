import {groups} from './choix.mjs';
import {auditDuels} from '../controle-tenues/duels.mjs';

// Expected preparation, contact and recovery in simulation time.
const rhythm={
  archive__ddog:{
    light:'wag',heavy:'caw',low:'gcw',throw:'gac',
    special:'cag',specialDown:'wag',specialForward:'wgc',specialBack:'gwc',super:'wac',utility:'wcg'
  },
  archive__snake_tts:{
    light:'gaw',heavy:'cag',low:'wca',throw:'gac',
    special:'gaw',specialDown:'wag',specialForward:'caw',specialBack:'gcw',super:'wac',utility:'cgw'
  }
};

async function circuit(page){
  return page.evaluate(expected=>{
    const wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
    if(new Set(expected.map(([,stage])=>stage)).size!==2)throw Error('Décors de Binôme');
    return Object.fromEntries(expected.map(([uid,stageId])=>{
      const room=__CQC055Versus.stages.find(s=>s.id===stageId);
      if(!room)throw Error('Décor '+uid+' '+stageId);
      const options=wardrobe.availableFor(uid),titles=new Set();
      for(const row of CQC_BINOME_ACTIONS.filter(r=>r.uid===uid)){
        const matches=options.filter(o=>o.id===row.id);
        const label=matches.length===1&&CQC_COSTUMES_PASS17.displayLabel(matches[0]);
        if(!label||titles.has(label))throw Error('Libellé '+uid+' '+row.id);
        titles.add(label);
      }
      if(titles.size!==9)throw Error('Effectif '+uid);
      return [uid,{stage:room.name,stageId}];
    }));
  },Object.keys(rhythm).map((uid,i)=>[uid,groups[i][3]]));
}

await auditDuels({catalog:'CQC_BINOME_ACTIONS',rhythm,circuit,columns:9,
  expected:{matches:18,commands:360,checks:2412,active:612}});
