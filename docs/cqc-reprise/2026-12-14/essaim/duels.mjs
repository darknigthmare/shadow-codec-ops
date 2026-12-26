import {groups} from './choix.mjs';
import {auditDuels} from '../controle-tenues/duels.mjs';

// Expected preparation, contact and recovery in simulation time.
const rhythm={
  pass19__gekko_mgr:{
    light:'wag',heavy:'caw',low:'gcw',throw:'wac',
    special:'cag',specialDown:'wcg',specialForward:'gaw',specialBack:'gwc',super:'gac',utility:'wgc'
  },
  pass19__gekko_missile_mgs4:{
    light:'gaw',heavy:'cag',low:'wcg',throw:'wag',
    special:'gac',specialDown:'gcw',specialForward:'cwg',specialBack:'gwc',super:'wac',utility:'wcg'
  },
  pass19__gekko_suicide_mgs4:{
    light:'caw',heavy:'wag',low:'gcw',throw:'gaw',
    special:'wac',specialDown:'wcg',specialForward:'gwc',specialBack:'cwg',super:'cag',utility:'wgc'
  },
  pass19__dwarf_gekko_trenchcoat_mgs4:{
    light:'wag',heavy:'gac',low:'wcg',throw:'caw',
    special:'gaw',specialDown:'gcw',specialForward:'cwg',specialBack:'wcg',super:'wag',utility:'wgc'
  },
  completion__mk3_mgs4:{
    light:'gac',heavy:'wag',low:'gcw',throw:'wac',
    special:'gaw',specialDown:'wgc',specialForward:'wcg',specialBack:'gwc',super:'cag',utility:'gcw'
  },
  pass19__mastiff_mgr:{
    light:'gaw',heavy:'caw',low:'wcg',throw:'wag',
    special:'gac',specialDown:'wcg',specialForward:'gwc',specialBack:'cwg',super:'cag',utility:'wgc'
  },
  pass19__raptor_mgr:{
    light:'cag',heavy:'gaw',low:'gcw',throw:'wac',
    special:'wag',specialDown:'wcg',specialForward:'cwg',specialBack:'gwc',super:'gac',utility:'cgw'
  },
  pass19__fenrir_mgr:{
    light:'wag',heavy:'wac',low:'gcw',throw:'gac',
    special:'cag',specialDown:'wgc',specialForward:'gwc',specialBack:'cwg',super:'gaw',utility:'wcg'
  },
  pass19__hammerhead_mgr:{
    light:'wag',heavy:'cag',low:'wcg',throw:'gaw',
    special:'gac',specialDown:'wac',specialForward:'gwc',specialBack:'cwg',super:'wag',utility:'cgw'
  },
  pass19__slider_mgr:{
    light:'wac',heavy:'gaw',low:'gcw',throw:'wag',
    special:'cag',specialDown:'wcg',specialForward:'gac',specialBack:'cwg',super:'wag',utility:'wgc'
  },
  core__khamsin:{
    light:'gac',heavy:'caw',low:'wcg',throw:'wag',
    special:'cag',specialDown:'wgc',specialForward:'cwg',specialBack:'gaw',super:'wac',utility:'gcw'
  },
  npc53__arthropod_pod_pw:{
    light:'caw',heavy:'gac',low:'wcg',throw:'gaw',
    special:'cag',specialDown:'gcw',specialForward:'cwg',specialBack:'wgc',super:'wag',utility:'wcg'
  },
  npc53__avian_pod_pw:{
    light:'wag',heavy:'wac',low:'gcw',throw:'caw',
    special:'gaw',specialDown:'wcg',specialForward:'gwc',specialBack:'cgw',super:'cag',utility:'wgc'
  },
  npc53__mammal_pod_pw:{
    light:'gaw',heavy:'cag',low:'wcg',throw:'wac',
    special:'gac',specialDown:'gcw',specialForward:'cwg',specialBack:'wgc',super:'wag',utility:'gcw'
  },
  npc53__reptile_pod_pw:{
    light:'cag',heavy:'wag',low:'wcg',throw:'gaw',
    special:'wac',specialDown:'gcw',specialForward:'gwc',specialBack:'cgw',super:'gac',utility:'wgc'
  },
  npc53__al_ai_mgs4:{
    light:'wac',heavy:'gaw',low:'wcg',throw:'caw',
    special:'wag',specialDown:'gcw',specialForward:'gwc',specialBack:'wgc',super:'cag',utility:'cgw'
  },
  npc53__gw_ai_mgs4:{
    light:'wag',heavy:'caw',low:'gcw',throw:'gac',
    special:'wac',specialDown:'wcg',specialForward:'cwg',specialBack:'cgw',super:'gaw',utility:'wgc'
  },
  npc53__jd_ai_mgs4:{
    light:'gac',heavy:'caw',low:'gcw',throw:'wag',
    special:'cag',specialDown:'wgc',specialForward:'gwc',specialBack:'cgw',super:'gaw',utility:'wcg'
  },
  npc53__tj_ai_mgs4:{
    light:'caw',heavy:'wag',low:'wcg',throw:'gac',
    special:'gaw',specialDown:'gcw',specialForward:'cwg',specialBack:'cgw',super:'wac',utility:'wcg'
  },
  npc53__tr_ai_mgs4:{
    light:'gaw',heavy:'gac',low:'gcw',throw:'caw',
    special:'cag',specialDown:'wcg',specialForward:'gwc',specialBack:'wgc',super:'wac',utility:'gcw'
  },
  pass40__raiden_r00:{
    light:'wag',heavy:'cag',low:'gcw',throw:'wac',
    special:'gaw',specialDown:'cgw',specialForward:'gwc',specialBack:'wcg',super:'gac',utility:'gcw'
  }
};

async function circuit(page){
  return page.evaluate(expected=>{
    const wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
    if(new Set(expected.map(([,stage])=>stage)).size!==13)throw Error('Décors de référence');
    return Object.fromEntries(expected.map(([uid,stageId])=>{
      const room=__CQC055Versus.stages.find(s=>s.id===stageId);
      if(!room)throw Error('Décor '+uid+' '+stageId);
      const options=wardrobe.availableFor(uid),titles=new Set();
      for(const row of CQC_ESSAIM_ACTIONS.filter(r=>r.uid===uid)){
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

// J1 faces right. Some originals share one articulated model on both sides.
const originalRigs={
  pass19__gekko_mgr:['pass19__gekko_mgr_right','pass19__gekko_mgr'],
  pass19__gekko_missile_mgs4:['pass19__gekko_missile_mgs4_right','pass19__gekko_missile_mgs4'],
  pass19__gekko_suicide_mgs4:['pass19__gekko_suicide_mgs4_right','pass19__gekko_suicide_mgs4'],
  pass19__dwarf_gekko_trenchcoat_mgs4:['pass19__dwarf_gekko_trenchcoat_mgs4_right','pass19__dwarf_gekko_trenchcoat_mgs4'],
  completion__mk3_mgs4:['mk3_mgs4_right','mk3_mgs4_ps3_2008'],
  pass19__fenrir_mgr:['pass19__fenrir_mgr:right','pass19__fenrir_mgr:left'],
  pass19__hammerhead_mgr:['pass19__hammerhead_mgr_right','pass19__hammerhead_mgr'],
  core__khamsin:['khamsin_mgr2013_right','khamsin_mgr2013_left'],
  npc53__arthropod_pod_pw:['arthropod_pod_pw2010','arthropod_pod_pw2010'],
  npc53__avian_pod_pw:['avian_pod_pw2010','avian_pod_pw2010'],
  npc53__mammal_pod_pw:['mammal_pod_pw2010','mammal_pod_pw2010'],
  npc53__reptile_pod_pw:['reptile_pod_pw2010','reptile_pod_pw2010'],
  npc53__al_ai_mgs4:['patriot_al_authored_vr','patriot_al_authored_vr'],
  npc53__gw_ai_mgs4:['patriot_gw_authored_vr','patriot_gw_authored_vr'],
  npc53__jd_ai_mgs4:['patriot_jd_authored_vr','patriot_jd_authored_vr'],
  npc53__tj_ai_mgs4:['patriot_tj_authored_vr','patriot_tj_authored_vr'],
  npc53__tr_ai_mgs4:['patriot_tr_authored_vr','patriot_tr_authored_vr']
};

await auditDuels({originalRigs,catalog:'CQC_ESSAIM_ACTIONS',rhythm,circuit,columns:6,
  expected:{matches:126,commands:2520,checks:16680,active:4080}});
