import {groups} from './choix.mjs';
import {auditDuels} from '../controle-tenues/duels.mjs';

// Each triplet records startup, contact and recovery in simulation time.
const rhythm={
  core__ninja_mg2:{
    light:'wac',heavy:'cag',low:'acw',throw:'gaw',utility:'wgc',
    special:'gac',specialDown:'wag',specialForward:'cwa',specialBack:'gwc',super:'caw'
  },
  core__crying_wolf:{
    light:'caw',heavy:'wag',low:'gcw',throw:'wac',utility:'gca',
    special:'gac',specialDown:'cag',specialForward:'wgc',specialBack:'cwg',super:'gaw'
  },
  archive__elisa:{
    light:'gac',heavy:'cag',low:'acg',throw:'wac',utility:'wga',
    special:'caw',specialDown:'wcg',specialForward:'awc',specialBack:'cgw',super:'gaw'
  },
  npc53__elsie_frances_acid:{
    light:'wag',heavy:'gaw',low:'wcg',throw:'gac',utility:'acw',
    special:'wac',specialDown:'cga',specialForward:'awg',specialBack:'gwc',super:'cag'
  },
  archive__gustava_heffner:{
    light:'wac',heavy:'gaw',low:'gcw',throw:'cag',utility:'agc',
    special:'wag',specialDown:'wcg',specialForward:'caw',specialBack:'gwc',super:'gac'
  },
  roster51__pliskin_mgs2:{
    light:'gaw',heavy:'wac',low:'wcg',throw:'cag',utility:'gca',
    special:'gac',specialDown:'acw',specialForward:'wag',specialBack:'cwg',super:'caw'
  },
  archive__ishmael:{
    light:'cag',heavy:'wac',low:'acw',throw:'gaw',utility:'wgc',
    special:'gac',specialDown:'wcg',specialForward:'caw',specialBack:'gcw',super:'wag'
  },
  archive__laughing_beauty:{
    light:'gaw',heavy:'wag',low:'acg',throw:'wac',utility:'agc',
    special:'cag',specialDown:'wcg',specialForward:'awc',specialBack:'gwc',super:'caw'
  },
  core__laughing_octopus:{
    light:'caw',heavy:'gac',low:'gca',throw:'wag',utility:'agc',
    special:'gaw',specialDown:'acg',specialForward:'wcg',specialBack:'cgw',super:'wac'
  },
  archive__man_on_fire:{
    light:'wag',heavy:'caw',low:'gcw',throw:'gac',utility:'cga',
    special:'gaw',specialDown:'acg',specialForward:'wac',specialBack:'wgc',super:'cag'
  },
  roster50__otacon_mgs1:{
    light:'cag',heavy:'gaw',low:'gcw',throw:'wac',utility:'wgc',
    special:'gac',specialDown:'agw',specialForward:'cwa',specialBack:'cwg',super:'wag'
  },
  archive__raging_beauty:{
    light:'caw',heavy:'wac',low:'acg',throw:'wag',utility:'wgc',
    special:'gaw',specialDown:'gca',specialForward:'awg',specialBack:'cwg',super:'gac'
  },
  archive__screaming_beauty:{
    light:'gac',heavy:'cag',low:'wca',throw:'gaw',utility:'wcg',
    special:'wac',specialDown:'acg',specialForward:'cwa',specialBack:'gwc',super:'wag'
  },
  npc53__tatyana_mgs3:{
    light:'gaw',heavy:'caw',low:'wcg',throw:'gac',utility:'wgc',
    special:'wac',specialDown:'acg',specialForward:'cag',specialBack:'gwc',super:'wag'
  },
  core__raven:{
    light:'wag',heavy:'gac',low:'acg',throw:'caw',utility:'agw',
    special:'gaw',specialDown:'cag',specialForward:'wcg',specialBack:'cgw',super:'wac'
  }
};

// The stage is selected by its displayed name. Verify the resulting ID in every match.
async function circuit(page){
  return page.evaluate(expected=>{
    const wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
    const official={
      core__ninja_mg2:['official--marv-disguise','Déguisement en Dr. Kio Marv'],
      archive__elisa:['official--elisa-playable-trousers','Elisa — tenue jouable en pantalon (Portable Ops Plus)'],
      archive__gustava_heffner:['official--soldier-disguise','Déguisement de soldat de Zanzibar'],
      archive__ishmael:['official--big-boss-leather-jacket','Big Boss révélé — cuir de moto'],
      archive__man_on_fire:['official--extinguished','État non enflammé']
    };
    for(const [uid,[id,title]] of Object.entries(official)){
      const matches=wardrobe.availableFor(uid).filter(o=>o.id===id);
      if(matches.length!==1||CQC_COSTUMES_PASS17.displayLabel(matches[0])!==title)
        throw Error('Tenue '+uid+' '+id);
    }
    return Object.fromEntries(expected.map(([uid,stageId])=>{
      const room=__CQC055Versus.stages.find(s=>s.id===stageId);
      if(!room)throw Error('Décor '+uid+' '+stageId);
      return [uid,{stage:room.name,stageId}];
    }));
  },Object.keys(rhythm).map((uid,i)=>[uid,groups[i][3]]));
}

await auditDuels({catalog:'CQC_ENVOL_ACTIONS',rhythm,circuit,columns:7,
  expected:{matches:105,commands:2100,checks:14028,active:3528}});
