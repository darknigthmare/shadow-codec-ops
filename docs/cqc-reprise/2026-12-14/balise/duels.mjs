import {groups} from './choix.mjs';
import {auditDuels} from '../controle-tenues/duels.mjs';

// Each triplet records startup, contact and recovery in simulation time.
const rhythm={
  core__shotmaker:{
    light:'gaw',heavy:'cag',low:'gcw',throw:'wac',utility:'wgc',
    special:'gac',specialDown:'wcg',specialForward:'wag',specialBack:'cwg',super:'caw'
  },
  core__machinegun_kid:{
    light:'wag',heavy:'caw',low:'wcg',throw:'gac',utility:'cgw',
    special:'gaw',specialDown:'acw',specialForward:'wac',specialBack:'gwc',super:'cag'
  },
  core__firetrooper:{
    light:'gaw',heavy:'wag',low:'gcw',throw:'wac',utility:'cgw',
    special:'cag',specialDown:'wcg',specialForward:'cwa',specialBack:'wgc',super:'gac'
  },
  core__dirtyduck:{
    light:'wac',heavy:'gaw',low:'gcw',throw:'cag',utility:'wgc',
    special:'gac',specialDown:'acw',specialForward:'cwg',specialBack:'gwc',super:'wag'
  }
};

// Use the Arcade binding with the live Versus catalog, then fight on
// each selected stage by name. Versus otherwise defaults to the first arena.
async function circuit(page,base){
  await page.addScriptTag({url:base+'src/cqc-campaign-routes-v1.js'});
  return page.evaluate(expected=>{
    const game=__CQC055Versus,campaign=CQC_CAMPAIGN_ROUTES,registry=CQC_STAGE_REGISTRY;
    campaign.bindEngineStages(game.stages,CQC_STAGE_LAYER_DATA.stages,id=>CQC_STAGE_LAYERS.status(id),registry);
    const id='mg_msx',routes=campaign.circuits([{id}],game.fighters);
    const {matches}=campaign.campaignMatches({id},routes);
    for(const [opponent,stageId] of expected){
      const alias=stageId.slice(4).replaceAll('_','-');
      const room=registry.resolve(alias,{titleID:id});
      const match=matches.find(m=>m.opponent===opponent);
      if(room?.id!==stageId||registry.resolve(alias,{titleID:'mg_nes'})||
        match?.stageId!==stageId||match.stage!==room.name||match.simulation)
        throw Error('Circuit '+opponent+' '+alias+' '+match?.stageId);
    }
    return Object.fromEntries(matches.map(m=>[m.opponent,{stage:m.stage,stageId:m.stageId}]));
  },Object.keys(rhythm).map((uid,i)=>[uid,groups[i][3]]));
}

await auditDuels({catalog:'CQC_BALISE_ACTIONS',rhythm,circuit,
  expected:{matches:24,commands:480,checks:3156,active:756}});
