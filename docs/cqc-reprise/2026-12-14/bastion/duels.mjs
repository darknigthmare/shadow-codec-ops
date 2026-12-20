import {auditDuels} from '../controle-tenues/duels.mjs';
import {stages,leftFacing} from './choix.mjs';

// Each triplet records startup, contact and recovery in simulation time.
const rhythm={
  archive__captain:{
    light:'wac',heavy:'gaw',low:'gca',throw:'cag',utility:'wcg',
    special:'wag',specialDown:'acg',specialForward:'cwa',specialBack:'gcw',super:'gac'
  }
};

async function circuit(page){
  return page.evaluate(stages=>{
    const game=__CQC055Versus,wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
    const options=wardrobe.availableFor('archive__captain');
    const titles=new Set();
    if(new Set(stages).size!==4)throw Error('Décors de Dité');
    return Object.fromEntries(CQC_BASTION_ACTIONS.map(({uid,id},i)=>{
      const matches=options.filter(o=>o.id===id);
      const label=matches.length===1&&CQC_COSTUMES_PASS17.displayLabel(matches[0]);
      if(!label||titles.has(label))throw Error('Nom de tenue '+id);
      titles.add(label);
      const stageId=stages[i],room=game.stages.find(s=>s.id===stageId);
      if(!room||uid!=='archive__captain')throw Error('Décor '+uid+' '+stageId);
      return [uid+'/'+id,{stage:room.name,stageId}];
    }));
  },stages);
}

await auditDuels({catalog:'CQC_BASTION_ACTIONS',rhythm,circuit,columns:1,mirror:true,leftFacing,
  expected:{matches:27,commands:540,checks:3618,active:918}});
