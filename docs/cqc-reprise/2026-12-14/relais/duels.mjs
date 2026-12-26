import {groups} from './choix.mjs';
import {auditDuels} from '../controle-tenues/duels.mjs';

// Expected preparation, contact and recovery in simulation time.
const rhythm={
  completion44__gurlukovich_merc_44:{
    light:'wag',heavy:'gac',low:'wcg',throw:'caw',utility:'wgc',
    special:'gaw',specialDown:'gcw',specialForward:'wac',specialBack:'cwg',super:'cag'
  },
  archive__raiden_vr:{
    light:'gaw',heavy:'cag',low:'wca',throw:'gac',utility:'gcw',
    special:'wac',specialDown:'caw',specialForward:'wag',specialBack:'cgw',super:'gac'
  },
  completion44__saintlogic_guard_44:{
    light:'gac',heavy:'wag',low:'gcw',throw:'caw',utility:'cgw',
    special:'gaw',specialDown:'acg',specialForward:'wgc',specialBack:'gwc',super:'cag'
  },
  core__snake_mg2:{
    light:'caw',heavy:'wag',low:'gca',throw:'gac',utility:'gcw',
    special:'cag',specialDown:'wcg',specialForward:'gaw',specialBack:'gwc',super:'wac'
  }
};

async function circuit(page){
  return page.evaluate(expected=>{
    const wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
    if(new Set(expected.map(([,stage])=>stage)).size!==4)throw Error('Décors de Relais');
    return Object.fromEntries(expected.map(([uid,stageId])=>{
      const room=__CQC055Versus.stages.find(s=>s.id===stageId);
      if(!room)throw Error('Décor '+uid+' '+stageId);
      const options=wardrobe.availableFor(uid),titles=new Set();
      for(const row of CQC_RELAIS_ACTIONS.filter(r=>r.uid===uid)){
        const matches=options.filter(o=>o.id===row.id);
        const label=matches.length===1&&CQC_COSTUMES_PASS17.displayLabel(matches[0]);
        if(!label||titles.has(label))throw Error('Libellé '+uid+' '+row.id);
        titles.add(label);
      }
      if(titles.size!==8)throw Error('Effectif '+uid);
      return [uid,{stage:room.name,stageId}];
    }));
  },Object.keys(rhythm).map((uid,i)=>[uid,groups[i][3]]));
}

await auditDuels({catalog:'CQC_RELAIS_ACTIONS',rhythm,circuit,columns:8,
  expected:{matches:32,commands:640,checks:4256,active:1056}});
