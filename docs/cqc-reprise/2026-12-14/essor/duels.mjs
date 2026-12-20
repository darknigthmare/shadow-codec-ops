import {groups} from './choix.mjs';
import {auditDuels} from '../controle-tenues/duels.mjs';

// Each triplet records startup, contact and recovery in simulation time.
const rhythm={
  completion44__armored_wanderer_44:{
    light:'gaw',heavy:'cag',low:'wcg',throw:'wag',utility:'agw',
    special:'gac',specialDown:'cgw',specialForward:'wac',specialBack:'gcw',super:'caw'
  },
  pass19__big_mouth_survive:{
    light:'wag',heavy:'caw',low:'gcw',throw:'gac',utility:'wgc',
    special:'wac',specialDown:'acg',specialForward:'gaw',specialBack:'gwc',super:'cag'
  },
  pass19__crawler_survive:{
    light:'caw',heavy:'gac',low:'acw',throw:'wag',utility:'gca',
    special:'cag',specialDown:'wcg',specialForward:'wac',specialBack:'gwc',super:'gaw'
  },
  pass19__frostbite_survive:{
    light:'gac',heavy:'wag',low:'wca',throw:'cag',utility:'acg',
    special:'cgw',specialDown:'gcw',specialForward:'gaw',specialBack:'cwg',super:'wac'
  },
  pass19__mortar_survive:{
    light:'wag',heavy:'caw',low:'acg',throw:'wac',utility:'wcg',
    special:'gaw',specialDown:'gcw',specialForward:'cag',specialBack:'cwg',super:'gac'
  },
  pass19__tracker_survive:{
    light:'wac',heavy:'gaw',low:'gcw',throw:'cag',utility:'wcg',
    special:'caw',specialDown:'acw',specialForward:'wag',specialBack:'gwc',super:'gac'
  },
  pass19__wanderer_survive:{
    light:'gaw',heavy:'wac',low:'gca',throw:'cag',utility:'agc',
    special:'wag',specialDown:'wcg',specialForward:'caw',specialBack:'cwg',super:'gac'
  },
  completion44__wanderer_bomber_44:{
    light:'wac',heavy:'gaw',low:'wcg',throw:'gac',utility:'wgc',
    special:'caw',specialDown:'gca',specialForward:'wag',specialBack:'gcw',super:'cag'
  },
  completion44__diamond_dogs_scout_44:{
    light:'gac',heavy:'wag',low:'wcg',throw:'caw',utility:'acg',
    special:'gaw',specialDown:'cwg',specialForward:'wgc',specialBack:'gwc',super:'cag'
  }
};

// The Scout occupies two rows and uses a different location for each.
// Resolve the stage and the two very similar vest labels through the menu.
async function circuit(page){
  const uids=[...Object.keys(rhythm),'completion44__diamond_dogs_scout_44'];
  return page.evaluate(expected=>{
    const game=__CQC055Versus,wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
    const scout='completion44__diamond_dogs_scout_44';
    const labels={
      'official--battle-dress':'Battle Dress — soldat DD',
      'official--tactical-vest':'Casque et gilet · Adaptation',
      'official--tactical-vest-archives':'Casque et gilet · Archives',
      'official--sneaking-suit':'Sneaking Suit — soldat DD'
    };
    const options=wardrobe.availableFor(scout);
    for(const [id,title] of Object.entries(labels)){
      const matches=options.filter(o=>o.id===id);
      if(matches.length!==1||CQC_COSTUMES_PASS17.displayLabel(matches[0])!==title)
        throw Error('Tenue du Scout '+id);
    }
    return Object.fromEntries(CQC_ESSOR_ACTIONS.map(({uid,id},i)=>{
      const [fighter,stageId]=expected[Math.floor(i/5)];
      const room=game.stages.find(s=>s.id===stageId);
      if(!room||uid!==fighter)throw Error('Décor '+uid+' '+stageId);
      return [uid+'/'+id,{stage:room.name,stageId}];
    }));
  },groups.map((group,i)=>[uids[i],group[3]]));
}

await auditDuels({catalog:'CQC_ESSOR_ACTIONS',rhythm,circuit,columns:5,
  expected:{matches:50,commands:1000,checks:6720,active:1720}});
