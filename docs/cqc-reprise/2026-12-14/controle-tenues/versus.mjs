import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

// The first series cover the five signature commands. Later sets also
// animate the four basic strikes and utility. Count one-tick moves per side.
const shortMovesByCatalog={
  CQC_ELAN_ACTIONS:186,CQC_CAP_ACTIONS:174,CQC_RIVE_ACTIONS:160,CQC_ARC_ACTIONS:170,
  CQC_DELTA_ACTIONS:370,CQC_ONDE_ACTIONS:428,CQC_FLUX_ACTIONS:70,CQC_PRISME_ACTIONS:708,
  CQC_SILLAGE_ACTIONS:96,CQC_RESSAC_ACTIONS:72,CQC_BALISE_ACTIONS:204,CQC_VIGIE_ACTIONS:360,
  CQC_PHARE_ACTIONS:432,CQC_ESSOR_ACTIONS:280,CQC_ENVOL_ACTIONS:672,CQC_BASTION_ACTIONS:162,
  CQC_RELAIS_ACTIONS:224,CQC_BINOME_ACTIONS:108,CQC_ESCALE_ACTIONS:240,CQC_ESSAIM_ACTIONS:960
};

export async function auditVersus({appearances,groups,catalog,first,files,cells,output,techniques=[],leftFacing=[]}){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
      (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
      args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']});
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    page.setDefaultTimeout(150000);
    const errors=[],received=new Map();
    const wanted=new Set(appearances.flatMap((r,n)=>[r[3],r[5],
      'assets/wardrobe-archive/releve-actions-'+String(n+first).padStart(3,'0')+'.png'].filter(Boolean)));
    for(const n of techniques)wanted.add('assets/wardrobe-archive/techniques-'+n+'.png');
    if(catalog==='CQC_CAP_ACTIONS')wanted.add('assets/wardrobe-archive/epilogue-standing.png');
    if(catalog==='CQC_ELAN_ACTIONS'){
      for(let i=148;i<=154;i++)wanted.add('assets/wardrobe-archive/releve-actions-'+i+'-left.png');
    }
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',response=>{
      const file=new URL(response.url()).pathname.slice(1);
      if(!wanted.has(file)||received.has(file))return;
      // Hash at response time. Long runs evict the first PNGs from the browser buffer.
      received.set(file,response.body().then(bytes=>createHash('sha256').update(bytes).digest('hex'),
        error=>String(error)));
    });
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    const query=catalog==='CQC_PHARE_ACTIONS'?'?original=parallaxe':'';
    await page.goto(base+'modules/unified-versus-v055.html'+query,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    const slots=[];
    if(Object.hasOwn(shortMovesByCatalog,catalog))
      slots.push('special','specialDown','specialForward','specialBack','super');
    if(['CQC_PRISME_ACTIONS','CQC_SILLAGE_ACTIONS','CQC_RESSAC_ACTIONS','CQC_BALISE_ACTIONS',
        'CQC_VIGIE_ACTIONS','CQC_PHARE_ACTIONS','CQC_ESSOR_ACTIONS','CQC_ENVOL_ACTIONS','CQC_BASTION_ACTIONS','CQC_RELAIS_ACTIONS','CQC_BINOME_ACTIONS','CQC_ESCALE_ACTIONS','CQC_ESSAIM_ACTIONS'].includes(catalog))
      slots.push('light','heavy','low','throw','utility');
    const report=await page.evaluate(review,{appearances,catalog,first,techniques,slots,leftFacing});
    for(const [file,hash] of Object.entries(report.assets)){
      const response=received.get(file);
      assert.ok(response,'Image non chargée '+file);
      assert.equal(await response,hash,file);
    }
    const count=appearances.length;
    const mismatches=appearances.reduce((sum,[uid])=>sum+appearances.filter(([other])=>uid===other).length-1,0);
    assert.equal(Object.keys(report.assets).length,files);
    assert.equal(report.restCells,cells);
    assert.equal(report.distinct,count*7+(catalog==='CQC_ELAN_ACTIONS'?42:0)+techniques.length*6);
    assert.equal(report.techniquePoses,techniques.length*12);
    assert.equal(report.bindings,count*20);
    assert.equal(report.transitions,count*slots.length*4+techniques.length*8);
    assert.equal(report.shortMoves,shortMovesByCatalog[catalog]||0);
    assert.equal(report.sides,count*2);
    assert.equal(report.previews,count*2);
    assert.equal(report.rejected,cells);
    assert.equal(report.coldFrames,count*2);
    assert.equal(report.cacheMismatches,mismatches);
    if(output){
      const height=106+groups.length*342;
      await page.setViewportSize({width:2064,height});
      await page.evaluate(showcase,{appearances,sizes:report.sizes,groups,height});
      await page.locator('#outfit-sheet').screenshot({path:output,type:'jpeg',quality:91});
    }
    assert.deepEqual(errors,[]);
    const heights=report.sizes.map(([p])=>report.actions.map(k=>p[k].height));
    console.log(JSON.stringify({browser:browser.version(),...report,sizes:heights,assets:Object.keys(report.assets).length}));
  }finally{
    await browser?.close();
    server.close();
  }
}

async function review({appearances,catalog,first,techniques,slots,leftFacing}){
  const sheets=catalog==='CQC_ELAN_ACTIONS'?[...CQC_VESTIAIRE_ACTIONS,...window[catalog]]:window[catalog];
  // Keep the order of costumes on screen even when an older dual-view
  // release occupies the first seven numbers of the series.
  const order=catalog==='CQC_ELAN_ACTIONS'?[191,193,192,198,190,202,152]:[];
  const numbers=[...order,...appearances.map((_,i)=>i+first).filter(i=>!order.includes(i))];
  // On the same opening, the instructor only gains a bonus for the
  // precision action of his plan. The End settles into his low watch.
  const {fighters,engine}=__CQC055Versus;
  function decision(uid,beat,frames){
    const fighter=key=>fighters.find(f=>f.uid===key);
    const s=engine.create(fighter(uid),fighter('core__boss'),{mode:'cpu',seed:123,rounds:1,skipIntro:true});
    const p=s.a;
    p.ai=true;
    p.stats.starts=beat;
    p.x=450;s.b.x=750;
    p.cpuWait=-1;
    p.still=frames;
    p.steady=frames>=36;
    return engine.cpu(s,p,s.b);
  }
  const instructor='core__ocelot_mgsv';
  if(decision(instructor,1,0).slot!=='specialDown')throw Error('Unnecessary wait');
  for(const uid of [instructor,'core__end']){
    const beat=uid===instructor?3:1;
    const wait=decision(uid,beat,35);
    if(wait.slot||wait.left||wait.right||(uid==='core__end'&&!wait.down))throw Error('Premature move '+uid);
    if(decision(uid,beat,36).slot!=='special')throw Error('Lost window '+uid);
  }
  const renderer=CQC_COMBAT_SPRITES,wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
  const actions=['idle','walk','guard','crouch','attack','hit','ko'];
  const techniqueSlots=['light','heavy','special','specialDown','super','specialBack'];
  // Pin the existing signature rhythms as well as the two new transitions.
  const sharedBeats={light:['guard','walk'],heavy:['crouch','guard'],specialForward:['walk','guard'],specialBack:['crouch','walk']};
  const techniqueBeats={
    core__fox:{...sharedBeats,special:['crouch','walk'],specialDown:['guard','crouch'],super:['walk','guard']},
    archive__raiden_rising_proto:{...sharedBeats,special:['walk','guard'],specialDown:['crouch','walk'],super:['guard','crouch']}
  };
  let techniquePoses=0;
  const canvas=document.createElement('canvas');
  canvas.width=960;canvas.height=576;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  let floor=500,x=canvas.width/2;
  const nativeDraw=ctx.drawImage.bind(ctx),hashes=new Set(),rests=new Set(),sizes=[],assets={};
  let stamps=[],bindings=0,transitions=0,shortMoves=0,sides=0,previews=0,rejected=0,coldFrames=0,cacheMismatches=0;
  const silhouettes=new Map();
  // Inspect what the game actually paints, including any unwanted extra layer.
  ctx.drawImage=function(img,sx,sy,sw,sh,dx,dy,dw,dh){
    stamps.push({img,file:new URL(img.src).pathname.slice(1),width:img.naturalWidth,height:img.naturalHeight,
      rect:[sx,sy,sw,sh],dx,dy,dw,dh,matrix:this.getTransform(),smooth:this.imageSmoothingEnabled});
    return nativeDraw(img,sx,sy,sw,sh,dx,dy,dw,dh);
  };
  function measure(pixels){
    let l=canvas.width,t=canvas.height,r=-1,b=-1,area=0,sum=0,light=0;
    for(let i=3;i<pixels.length;i+=4){
      if(pixels[i]<64)continue;
      const index=i>>2,u=index%canvas.width,v=Math.floor(index/canvas.width);
      l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v);area++;sum+=v;
      if(pixels[i-3]>235&&pixels[i-2]>72&&pixels[i-3]>pixels[i-1]+75)light++;
    }
    return {l:l-x,r:r-x,t:t-floor,b:b-floor,height:b-t+1,width:r-l+1,area,light,centerAboveFloor:floor-sum/area-.5};
  }
  // A Crawler can raise its legs above its shell. Read the unscaled
  // silhouette directly from the decoded PNG, excluding the gutter.
  function sourceHeight({img,rect}){
    const c=document.createElement('canvas'),[,,w,h]=rect;
    c.width=w;c.height=h;
    const source=c.getContext('2d',{willReadFrequently:true});
    source.drawImage(img,...rect,0,0,w,h);
    const data=source.getImageData(0,0,w,h).data;
    let top=h,bottom=-1;
    for(let i=3;i<data.length;i+=4)if(data[i]>=64){
      const y=Math.floor(i/(4*w));
      top=Math.min(top,y);
      bottom=y;
    }
    return bottom-top+1;
  }
  // Independent expectation from the public command definitions, not the sprite map.
  function command({kind,level,name,tag},uid,slot){
    // In Delta the second beat of Null’s selection must lower his guard.
    if(catalog==='CQC_DELTA_ACTIONS'&&uid==='core__null_mpo'&&slot==='utility')return 'crouch';
    if(catalog==='CQC_PRISME_ACTIONS'&&uid==='roster50__doktor_mgr'&&slot==='utility')return 'crouch';
    if(catalog==='CQC_SILLAGE_ACTIONS'&&uid==='completion44__navy_seal_44'){
      if(slot==='specialDown')return 'guard';
      if(slot==='specialForward')return 'walk';
    }
    if(catalog==='CQC_BALISE_ACTIONS'&&slot==='specialForward'&&
        ['core__firetrooper','core__dirtyduck'].includes(uid))return 'walk';
    if(catalog==='CQC_ONDE_ACTIONS'){
      if(slot==='utility'&&['core__venus','archive__crying_beauty'].includes(uid))return 'crouch';
      if(name==='Approche basse'||tag==='snare')return 'crouch';
      if(uid==='core__raging_raven'&&tag==='explosive')return 'attack';
      if(uid==='core__screaming_mantis'&&['specialDown','specialBack'].includes(slot))return 'guard';
    }
    if(catalog==='CQC_VIGIE_ACTIONS'){
      // Red Blaster throws his grenades by hand. Both jungle withdrawals
      // stay below the grass line, while Mantis channels his low bind upright.
      if(uid==='core__redblaster_mg2'&&slot==='specialDown')return 'crouch';
      if(uid==='core__redblaster_mg2'&&tag==='explosive')return 'attack';
      if(uid==='core__jungle_evil'&&kind==='mobility')return 'crouch';
      if(uid==='roster51__mantis_tts'&&tag==='bind')return 'guard';
      if(uid==='core__clown'&&tag==='decoy')return 'crouch';
      if(uid==='core__clown'&&kind==='buff')return 'guard';
    }
    if(catalog==='CQC_PHARE_ACTIONS'){
      if(slot==='utility'&&['core__owl','roster51__galvez_pw','core__skull_armor',
          'roster50__sunny_mgr','archive__tretij'].includes(uid))return 'crouch';
      if(uid==='pass19__dwarf_gekko_humanoid_mgr'){
        if(slot==='specialDown')return 'crouch';
        if(slot==='specialBack')return 'walk';
      }
      if(uid==='core__owl'&&kind==='trap')return 'crouch';
      if(uid==='roster51__galvez_pw'&&tag==='rocket')return 'guard';
      if(uid==='oc__parallaxe'){
        if(kind==='trap')return slot==='super'?'attack':'crouch';
        if(kind==='recallTrap')return 'crouch';
        if(kind==='observe')return 'guard';
      }
    }
    if(catalog==='CQC_ESSOR_ACTIONS'){
      if(slot==='utility'&&['pass19__crawler_survive','pass19__frostbite_survive',
          'pass19__mortar_survive','pass19__tracker_survive','completion44__diamond_dogs_scout_44'].includes(uid))
        return 'crouch';
      if(name==='Repli de la créature'||kind==='trap'&&tag==='volatile')return 'crouch';
      // A crawling bite and a charge stay low, but the jaws must still open.
      if(uid==='pass19__crawler_survive'&&['light','special'].includes(slot))return 'attack';
      if(uid==='pass19__frostbite_survive'&&tag==='cold')return 'guard';
      if(uid==='pass19__mortar_survive'&&tag==='explosive')return 'attack';
    }
    if(catalog==='CQC_ENVOL_ACTIONS'){
      if(slot==='utility'&&['core__crying_wolf','npc53__elsie_frances_acid',
          'roster51__pliskin_mgs2','archive__screaming_beauty'].includes(uid))return 'crouch';
      if(uid==='core__laughing_octopus'){
        if(kind==='mobility')return 'crouch';
        if(tag==='stealth')return 'guard';
      }
    }
    if(catalog==='CQC_BASTION_ACTIONS'){
      if(slot==='utility'||tag==='barricade')return 'crouch';
      if(slot==='specialForward')return 'walk';
    }
    if(catalog==='CQC_ESSAIM_ACTIONS'){
      const active={
        pass19__gekko_mgr:'aacaacawag',
        pass19__gekko_missile_mgs4:'aacaacwwac',
        pass19__gekko_suicide_mgs4:'aacaacwwag',
        pass19__dwarf_gekko_trenchcoat_mgs4:'aacaacwcag',
        completion__mk3_mgs4:'aacaagcwac',
        pass19__mastiff_mgr:'aacaacwwag',
        pass19__raptor_mgr:'aacaacwwag',
        pass19__fenrir_mgr:'aacaagwwac',
        pass19__hammerhead_mgr:'aacaaawwag',
        pass19__slider_mgr:'aacaacawag',
        core__khamsin:'aacaagwaac',
        npc53__arthropod_pod_pw:'aacaacwgac',
        npc53__avian_pod_pw:'aacaacwgag',
        npc53__mammal_pod_pw:'aacaacwgac',
        npc53__reptile_pod_pw:'aacaacwgag',
        npc53__al_ai_mgs4:'aacaacwgag',
        npc53__gw_ai_mgs4:'aacaacwgag',
        npc53__jd_ai_mgs4:'aacaagwgac',
        npc53__tj_ai_mgs4:'aacaacwgac',
        npc53__tr_ai_mgs4:'aacaacwgac',
        pass40__raiden_r00:'aacaagwcac',
      };
      const index=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'].indexOf(slot);
      return {a:'attack',c:'crouch',g:'guard',w:'walk'}[active[uid][index]];
    }
    if(catalog==='CQC_ESCALE_ACTIONS'){
      if(tag==='barricade')return 'crouch';
      if(slot==='utility'&&['archive__chris_survive','npc53__chloe_dubois_survive'].includes(uid))return 'crouch';
    }
    if(catalog==='CQC_BINOME_ACTIONS'){
      if(uid==='archive__ddog'&&slot==='utility')return 'crouch';
      if(uid==='archive__snake_tts'&&slot==='specialDown')return 'attack';
    }
    if(catalog==='CQC_RELAIS_ACTIONS'){
      if(slot==='utility'&&['archive__raiden_vr','core__snake_mg2'].includes(uid))return 'crouch';
      if(uid==='archive__raiden_vr'&&slot==='specialBack')return 'guard';
    }
    if(kind==='trap'&&tag==='fire')return 'crouch';
    if(tag==='wire')return 'attack';
    if(kind==='observe'||['Mauser à genou — adaptation','Tir posé — adaptation'].includes(name))return 'crouch';
    if(['drone','mine','stealth'].includes(tag)||name==='Réserve de dispositifs')return 'crouch';
    if(level==='low'||tag==='explosive'||tag==='emp'||kind==='heal')return 'crouch';
    if(kind==='mobility')return 'walk';
    if(['recover','buff','reload','parry','mark'].includes(kind))return 'guard';
    if(['melee','projectile'].includes(kind))return 'attack';
    throw Error('Commande inconnue '+name);
  }
  const maskedFeet={completion44__diamond_dogs_scout_44:478,archive__gustava_heffner:481,archive__man_on_fire:469,archive__captain:495};
  if(sheets.length!==appearances.length)throw Error('Nombre de tenues');
  for(const [n,[uid,id,stature,right,rightRect,left,leftRect]] of appearances.entries()){
    // Big Mouth, Gekko and aircraft can overrun the usual surface. Keep 1:1
    // measurements and provide room on both sides of the body's own axis.
    const large=uid==='pass19__big_mouth_survive'||/^pass19__(gekko_|hammerhead_|slider_)/.test(uid);
    const crawler=uid==='pass19__crawler_survive';
    if(canvas.width!==(large?2048:960)){
      canvas.width=large?2048:960;
      canvas.height=large?768:576;
      floor=large?680:500;
      x=canvas.width/2;
    }
    const check=(ok,msg)=>{if(!ok)throw Error([uid,id,msg].join(' / '))};
    const links=sheets.filter(row=>row.uid===uid&&row.id===id);
    check(links.length===1,'unique sheet');
    const {source,sourceSHA256,sourceRect,oppositeSource,oppositeSHA256,oppositeSourceRect,sheet,oppositeSheet}=links[0];
    check(source===right&&oppositeSource===left,'idle files');
    check(sourceRect?.join()===rightRect.join()&&oppositeSourceRect?.join()===leftRect?.join(),'idle cells');
    check(sheet.file==='assets/wardrobe-archive/releve-actions-'+String(first+numbers.indexOf(n+first)).padStart(3,'0')+'.png','sheet number');
    assets[source]=sourceSHA256;assets[sheet.file]=sheet.sha256;
    if(left)assets[left]=oppositeSHA256;
    if(oppositeSheet)assets[oppositeSheet.file]=oppositeSheet.sha256;
    const fighter=__CQC055Versus.fighters.find(f=>f.uid===uid);
    check(fighter&&wardrobe.availableFor(uid).filter(o=>o.id===id).length===1,'selectable');
    const base=renderer.getEntry(uid,{costume:id}),entry=renderer.getPlayableEntry(uid,{costume:id});
    const native=leftFacing.includes(id)?-1:1;
    check(entry?.coverage==='action-frames'&&entry.facing===native&&base.facing===native,'native sheet direction');
    if(leftFacing.length){
      check((links[0].sourceFacing??1)===native,'catalog direction');
      const reversed={...base,facing:-native};
      check(CQC_ZOMBIE_ARCHIVE.supplement(reversed,id)===reversed,'admitted reversed source');
    }
    const enhanced=techniques.includes(first+n);
    check(!!entry.techniqueFrames===enhanced,'unexpected technique coverage');
    let extra;
    if(enhanced){
      const rows=window.CQC_ECLAT_ACTIONS.filter(r=>r.uid===uid&&r.id===id);
      check(rows.length===1&&rows[0].sourceSHA256===sheet.sha256,'technique source mismatch');
      extra=rows[0].sheet;
      check(extra.file==='assets/wardrobe-archive/techniques-'+(first+n)+'.png','technique sheet number');
      check(Object.keys(entry.techniqueFrames).length===6&&techniqueSlots.every(k=>
        entry.techniqueFrames[k]?.file===extra.file&&entry.techniqueFrames[k].sha256===extra.sha256),'technique frames');
      assets[extra.file]=extra.sha256;
    }
    if((uid==='archive__paz'&&id==='oc-survive-archive')||
        ((uid==='core__solidus'||maskedFeet[uid])&&id==='oc-metalgear-archive')){
      const mask=base.actions.idle.frames[0].clipPolygon;
      check(mask?.length===8&&entry.actions.idle.frames[0].clipPolygon===mask,'lost idle mask');
      check(actions.slice(1).every(k=>!entry.actions[k].frames[0].clipPolygon),'mask leaked to actions');
    }
    check(base!==entry&&base.coverage==='static-pose'&&Object.keys(base.actions).length===1,'native record overwritten');
    check(base.displayHeight===stature&&entry.displayHeight===stature,'changed size');
    if(catalog==='CQC_FLUX_ACTIONS'&&uid.startsWith('completion__')){
      const world=CQC_PASS19_WORLD_SCALE,machines=CQC_PASS18_MACHINES;
      for(const costume of ['original','retro-msx',id]){
        const view={...fighter,costume};
        check(machines.hasComposite(view)===(costume!==id),'wrong machine renderer '+costume);
        check(world.height(view).pixels===stature,'changed rig scale '+costume);
        check(world.simulationRatio(view)===1,'costume changed simulation scale '+costume);
      }
    }
    if(!left)check(base===CQC_ZOMBIE_ARCHIVE.optionFor(uid,id)?.sprite,'detached archive');
    check(!renderer.status(uid,{costume:id}).ready,'sheet decoded before first portrait');
    // A shifted cell on an otherwise matching PNG must keep its static pose.
    for(const channel of left?['actions','oppositeActions']:['actions']){
      const altered=structuredClone(base);
      altered[channel].idle.frames[0].rect[0]++;
      check(CQC_ZOMBIE_ARCHIVE.supplement(altered,id)===altered,'admitted wrong '+channel);
      rejected++;
    }
    // An already cached sprite may never provide the actions for another
    // outfit from the same operator, including ones sharing a source atlas.
    for(const [sameUid,otherId] of appearances){
      if(sameUid!==uid||otherId===id)continue;
      check(CQC_ZOMBIE_ARCHIVE.supplement(base,otherId)===base,'incorrect cache hit '+otherId);
      check(renderer.getPlayableEntry(uid,{costume:id})===entry,'cache lost on miss');
      cacheMismatches++;
    }
    check(!!entry.combatRest===(uid==='core__raiden_mgs4'&&id==='official--epilogue-human-shell'),'combat rest');
    if(entry.combatRest)assets[entry.combatRest.file]=entry.combatRest.sha256;
    const sources=new Set([right,left,sheet.file,oppositeSheet?.file,entry.combatRest?.file,extra?.file].filter(Boolean));
    check(renderer.retainFighters([{uid,costume:id}])===sources.size,'retained files');
    const rest=entry.actions.idle.frames[0],reverse=entry.oppositeActions?.idle?.frames[0];
    check(rest.file===right&&rest.sha256===sourceSHA256&&rest.rect.join()===rightRect.join(),'J1 rest');
    if(uid==='roster50__naomi_mgs4'&&id==='oc-survive-archive'){
      check(rest.pivot[1]===487/512&&rest.previewStatureBounds.bottom===487&&entry.baseFrameHeight===480,
        'Naomi Dité idle includes backdrop below boots');
    }
    if(maskedFeet[uid]&&id==='oc-metalgear-archive'){
      check(rest.pivot[1]===maskedFeet[uid]/512&&rest.previewStatureBounds.bottom===maskedFeet[uid],
        'Armour rests above the floor inside the masked tile');
    }
    rests.add(right+':'+rightRect);
    if(left){
      check(reverse?.file===left&&reverse.sha256===oppositeSHA256&&reverse.rect.join()===leftRect.join(),'J2 independent rest');
      rests.add(left+':'+leftRect);
    }
    // The first paint must work from the rest files alone, before preparing a match.
    for(const face of [1,-1]){
      check(await renderer.whenReady(uid,{costume:id,action:'idle',face}),'idle decode');
      const frame=face===-1&&left?reverse:rest;
      stamps=[];
      ctx.clearRect(0,0,canvas.width,canvas.height);
      check(renderer.draw(ctx,{...fighter,costume:id},x,floor,face,1,{time:0}),'first frame');
      const stamp=stamps[0];
      check(stamps.length===1&&stamp.file===frame.file&&stamp.rect.join()===frame.rect.join(),'wrong first frame');
      check(Math.sign(stamp.matrix.a)===(left?1:face*native),'first frame direction');
      coldFrames++;
    }
    check(!renderer.status(uid,{costume:id}).ready,'portrait loaded actions prematurely');
    const commands=Object.entries(fighter.combat.moves).map(([moveSlot,m])=>({
      moveSlot,expected:command(m,uid,moveSlot),attack:true,animationActive:true,attackPhase:'active',phaseProgress:.5,
      moveKind:m.kind,moveTag:m.tag,walk:m.kind==='mobility',crouch:!!m.lowProfile,guard:m.kind==='parry'
    }));
    check(commands.length===10,'command count');
    const phases=[];
    if(slots.length){
      for(const slot of extra?[...slots,'light','heavy']:slots){
        const pose=commands.find(p=>p.moveSlot===slot);
        const [startup,recovery]=extra?techniqueBeats[uid][slot]:[entry.versusBeats[slot].startup,entry.versusBeats[slot].recovery];
        const beats={startup,recovery};
        check(new Set([beats.startup,pose.expected,beats.recovery]).size===3,'repeated pose '+slot);
        for(const attackPhase of ['startup','recovery']){
          const expected=beats[attackPhase];
          check(['walk','guard','crouch','attack'].includes(expected),'invalid action '+slot);
          if(pose.moveKind==='parry')check(expected!=='attack','parade sans contact');
          if(uid==='archive__paz')check(expected!=='attack','Paz signature');
          if(catalog==='CQC_BASTION_ACTIONS'&&['specialBack','utility'].includes(slot))
            check(expected!=='attack','attacking while recovering '+slot);
          phases.push({...pose,attack:false,attackPhase,expected});
        }
      }
    }
    const pair=[];
    for(const slot of [0,1]){
      const face=slot?-1:1,bounds={};
      const page=slot&&oppositeSheet||sheet;
      const pick=await wardrobe.select(slot,uid,id,{getFighter:()=>fighter});
      check(pick.committed,'selection J'+(slot+1)+' '+pick.reason);
      // Switch several outfits of the same incarnation without clearing the other side.
      const other=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,1-slot);
      const prior=appearances[n-1],expected=slot?id:prior?.[0]===uid?prior[1]:'original';
      check((other.costume||'original')===expected,'selection leaked to opponent');
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,slot);
      check((actor.costume||'original')===id&&renderer.status(uid,actor).ready,'selected asset ready');
      check(!CQC_PASS18_MACHINES.hasComposite(actor),'pose hidden by machine');
      // Verify the actual wardrobe portrait and its shared body axis before combat.
      const box={x:x-220,y:30,width:440,height:508,padding:20},geometry=renderer.previewGeometry(actor,box,face);
      const idleFrame=slot&&left?reverse:rest;
      stamps=[];
      ctx.clearRect(0,0,canvas.width,canvas.height);
      check(wardrobe.drawPreview(ctx,actor,box,face,{time:0}),'preview unavailable');
      const preview=stamps[0];
      check(stamps.length===1&&preview.file===idleFrame.file&&preview.rect.join()===idleFrame.rect.join(),'wrong preview');
      check(Math.sign(preview.matrix.a)===(slot&&left?1:face*native),'preview direction');
      const axis=preview.matrix.e+preview.matrix.a*(preview.dx+geometry.datum.sourceX*preview.dw/preview.rect[2]);
      check(Math.abs(axis-x)<.01,'preview off axis');
      const sameStature=id.includes('metalgear')?uid+':'+id:uid;
      check(geometry.statureUID===sameStature,'preview class');
      const body=silhouettes.get(sameStature);
      if(body)check(Math.abs(body.standingHeight-geometry.standingHeight)<.01&&Math.abs(body.floor-geometry.floor)<.01,'preview size');
      silhouettes.set(geometry.statureUID,geometry);previews++;
      if(entry.combatRest){
        // During a match the bed belongs only to the wardrobe portrait,
        // including the last beat of a finisher and the results card.
        const ritual=CQC_RITUELS_MATCH,player={f:actor,slot,face,life:100};
        const upright=()=>stamps.length===1&&stamps[0].file===entry.combatRest.file;
        for(const reduced of [false,true]){
          stamps=[];
          check(ritual.drawActor(ctx,player,x,floor,1,'intro',89,reduced)&&upright(),'intro rest');
          stamps=[];
          const final=ritual.finish(ctx,actor,face,x,floor,.99,'end',{},reduced);
          check(renderer.draw(ctx,actor,x,floor,face,1,final)&&upright(),'finisher rest');
          const card=document.createElement('canvas');
          card.width=960;card.height=340;
          const cardCtx=card.getContext('2d'),paint=cardCtx.drawImage.bind(cardCtx);
          const pages=[];
          cardCtx.drawImage=(img,...args)=>{
            pages.push(new URL(img.src).pathname.slice(1));
            return paint(img,...args);
          };
          const opponent={f:actor,slot:1-slot,face:-face,life:0};
          const result={finished:true,winner:slot,a:slot?opponent:player,b:slot?player:opponent};
          // Reduced motion jumps directly to the final upright pose.
          ritual.result(card,result,reduced);
          check(!card.hidden&&pages.length===2&&!pages.includes(rest.file),'result bed');
          if(reduced)check(pages[slot]===entry.combatRest.file,'result rest');
        }
      }
      // A RAF batch can cross the only active tick. Replay that drawing
      // exactly once for this attack and never after an interruption.
      for(const recovery of phases.filter(p=>p.attackPhase==='recovery')){
        const name=recovery.moveSlot,def=fighter.combat.moves[name];
        if(def.active!==1)continue;
        const active=commands.find(p=>p.moveSlot===name);
        const start=()=>({f:actor,attack:{name,def,t:def.startup+1,activated:true}});
        const present=(player,pose)=>{
          stamps=[];
          ctx.clearRect(0,0,canvas.width,canvas.height);
          return CQC_PASS22_NATIVE_PROJECTILE_PRESENTATION.drawNative(ctx,player,actor,x,floor,face,1,pose);
        };
        const skipped=start(),visible=start(),interrupted=start(),other=start();
        const cell=page.cells[active.expected];
        check(present(skipped,recovery)&&stamps.length===1&&stamps[0].file===page.file&&
          stamps[0].rect.join()===[cell.x,cell.y,cell.w,cell.h].join(),'missing short pose '+name);
        check(!present(skipped,recovery)&&!stamps.length,'repeated deferred pose '+name);
        visible.attack.t=def.startup;
        check(present(visible,active),'ordinary short pose '+name);
        visible.attack.t++;
        check(!present(visible,recovery)&&!stamps.length,'replayed active pose '+name);
        check(!present(interrupted,{...recovery,hit:true})&&!present(interrupted,recovery),'interrupted pose '+name);
        other.f={...actor,costume:'original'};
        check(!present(other,recovery),'borrowed attack '+name);
        shortMoves++;
      }
      for(const pose of [...actions.map(key=>({[key]:true})),...commands,...phases]){
        const key=pose.moveSlot||Object.keys(pose)[0],label='J'+(slot+1)+' '+key;
        const action=pose.expected||key,idle=action==='idle',independent=slot===1&&(idle?!!left:!!oppositeSheet);
        const technique=extra&&pose.attackPhase==='active'&&techniqueSlots.includes(key);
        const atlas=technique?extra:page;
        const cell=idle?(entry.combatRest||(independent?reverse:rest)):atlas.cells[technique?key:action];
        const file=idle?cell.file:atlas.file;
        const rect=idle?cell.rect:[cell.x,cell.y,cell.w,cell.h];
        const transition=pose.moveSlot&&pose.attackPhase!=='active';
        const frame=CQC_ZOMBIE_ARCHIVE.frameForAction(uid,id,transition?action:key,face);
        if(idle&&entry.combatRest)check(frame?.file===rest.file&&frame.rect.join()===rest.rect.join(),'archive portrait');
        else check(frame?.file===file&&frame.rect.join()===rect.join(),'frameForAction '+label);
        if(extra){
          const direction=slot&&entry.oppositeActions?{...entry,actions:entry.oppositeActions}:entry;
          const selected=renderer.selectFrame(direction,pose);
          check(selected.action===action&&selected.technique===(technique?key:undefined),'technique phase '+label);
          if(technique){
            check(selected.frame===entry.techniqueFrames[key]&&selected.frame===frame,'technique lookup '+label);
            check(action===(key==='specialBack'?'guard':'attack'),'technique action '+label);
            for(const blocked of [{hit:true},{ko:true},{getup:true},{animationActive:false},{moveTag:'strike'},{moveKind:'buff'}]){
              const skipped=renderer.selectFrame(direction,{...pose,...blocked});
              check(!skipped.technique&&skipped.frame.file!==extra.file,'interrupted technique '+label);
            }
          }
        }
        stamps=[];
        ctx.clearRect(0,0,canvas.width,canvas.height);
        check(renderer.draw(ctx,actor,x,floor,face,1,idle?{...pose,nativeSpriteMotion:{worldX:x,velocityX:0,nativeWorldScale:1}}:pose),'draw '+label);
        const s=stamps[0];
        check(stamps.length===1&&s.file===file&&s.rect.join()===rect.join(),label+' expected '+action+' got '+s?.file+' '+s?.rect);
        check(s.smooth===(entry.renderStyle!=='pixel'),'texture smoothing '+label);
        check(rect[0]>=0&&rect[1]>=0&&rect[0]+rect[2]<=s.width&&rect[1]+rect[3]<=s.height,'out of image '+label);
        if(!idle){
          check(s.width===atlas.width&&s.height===atlas.height,'sheet dimensions '+label);
          const posed=technique?frame:(slot&&(left||oppositeSheet)?entry.oppositeActions:entry.actions)[action].frames[0];
          check(!!posed.reflected===!!((technique||slot)&&left&&!oppositeSheet),'reflection flag '+label);
        }
        const {a,b,c,d,e,f}=s.matrix;
        const anchorX=e+a*(s.dx+s.dw*cell.pivot[0]),anchorY=f+d*(s.dy+s.dh*cell.pivot[1]);
        check(Math.sign(a)===(independent?1:face*native)&&d>0&&Math.abs(Math.abs(a)-d)<1e-5&&b===0&&c===0,'direction '+label);
        check(Math.abs(anchorX-x)<.01&&Math.abs(anchorY-floor)<.01,'pivot '+label);
        const reference=idle?(entry.sourceFrameHeights?.[file]||entry.baseFrameHeight):atlas.standingHeight;
        check(Math.abs(s.dh*reference/rect[3]-entry.displayHeight)<.01&&
          Math.abs(s.dw*rect[3]-s.dh*rect[2])<.01,'proportions '+label);
        if(pose.moveSlot){
          if(transition)transitions++;else bindings++;
          if(!technique)continue;
          techniquePoses++;
        }
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const v=bounds[key]=measure(pixels);
        check(v.area>100&&v.l+x>0&&v.r+x<canvas.width-1&&v.t+floor>0&&v.b+floor<canvas.height-1,'clipping '+label);
        check(Math.abs(v.b+1)<=2,'floor '+label+' '+v.b);
        if(crawler&&(key==='guard'||key==='ko')){
          const height=sourceHeight(s)*CQC_PASS19_WORLD_SCALE.height(actor).pixels/atlas.standingHeight;
          check(Math.abs(v.height-height)<=2,'raised legs '+label+' '+[v.height,height]);
        }
        if(!slot||(!idle&&oppositeSheet)){
          const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))).join();
          check(!hashes.has(hash),'duplicate '+label);
          hashes.add(hash);
        }
      }
      // Compare like-for-like silhouettes. A hat or a sensor can protrude
      // beyond the body reference, both at rest and on the first step.
      const {walk,guard,idle,crouch,ko}=bounds;
      const standing=crawler?walk.height:Math.max(walk.height,guard.height);
      check(Math.abs(standing-idle.height)<=3,'stature '+[walk.height,guard.height,idle.height]);
      check(crouch.height<standing,'crouch '+crouch.height);
      if(crawler){
        // On its back the shell drops and most opaque pixels are below
        // the middle of the silhouette, even with its feet in the air.
        check(ko.centerAboveFloor<ko.height/2&&ko.centerAboveFloor+2<walk.centerAboveFloor,
          'inverted shell '+[ko.centerAboveFloor,ko.height,walk.centerAboveFloor]);
      }else if(uid==='npc53__mammal_pod_pw'&&id!=='oc-metalgear-archive'){
        // A spherical module rolls to a stop. Its optical core goes dark
        // while the housing keeps its diameter.
        check(Math.abs(ko.height-standing)<standing*.16&&ko.light<walk.light*.25,
          'module shutdown '+[ko.height,standing,ko.light,walk.light]);
      }else if(uid==='archive__chris_survive'&&id!=='oc-metalgear-archive'){
        // Chris slumps in the chair. Its handles and wheels stay at full height.
        check(Math.abs(ko.height-standing)<=6&&ko.centerAboveFloor<guard.centerAboveFloor,
          'seated collapse '+[ko.height,standing,ko.centerAboveFloor,guard.centerAboveFloor]);
      }else check(ko.height<standing,'fall '+ko.height);
      pair.push(bounds);sides++;
    }
    if(appearances[n+1]?.[0]!==uid){
      for(const slot of [0,1])check(CQC_COSTUMES_PASS17.select(slot,uid,'original'),'restore');
    }
    for(const key of extra?[...actions,...techniqueSlots]:actions){
      if(key==='idle'?left:oppositeSheet)continue;
      const a=pair[0][key],b=pair[1][key];
      check(Math.abs(a.l+b.r+1)<=2&&Math.abs(a.r+b.l+1)<=2&&
        Math.abs(a.t-b.t)<=2&&Math.abs(a.b-b.b)<=2,'mirror '+key);
    }
    sizes.push(pair);
  }
  return {assets,restCells:rests.size,distinct:hashes.size,bindings,transitions,techniquePoses,shortMoves,sides,previews,rejected,coldFrames,cacheMismatches,actions,sizes};
}


// Compose each row on the actual stage. Keep one scale for a single fighter across thematic rows.
async function showcase({appearances,sizes,groups,height}){
  const scenes=CQC_STAGE_LAYERS,sprites=CQC_COMBAT_SPRITES;
  const board=document.createElement('canvas');
  board.id='outfit-sheet';board.width=2064;board.height=height;
  board.style.cssText='position:fixed;display:block;inset:0 auto auto 0;width:2064px;height:'+height+'px;z-index:2147483647';
  const c=board.getContext('2d');
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const text=(label,x,y,font,ink,align='left')=>{
    c.fillStyle=ink;c.font=font;c.textAlign=align;
    c.fillText(label,x,y);
  };
  box(0,0,board.width,board.height,'#081411');
  text('CQC',24,65,'900 46px sans-serif','#f1edd8');
  text('VERSUS',140,65,'900 46px sans-serif','#99d6b5');
  text(groups[0][6]?'CAPTAIN   /   BASTION':'LES TENUES EN COMBAT',2040,61,'bold 25px monospace','#c6dbcc','right');
  const titles={
    'Metal Gear 2':['METAL GEAR 2','SOLID SNAKE'],
    'Peace Walker':['METAL GEAR SOLID','PEACE WALKER'],
    'Portable Ops':['METAL GEAR SOLID','PORTABLE OPS'],
    MGS1:['METAL GEAR SOLID','SHADOW MOSES'],
    MGS2:['METAL GEAR SOLID 2','SONS OF LIBERTY'],
    'MGS2 VR':['METAL GEAR SOLID 2','VR MISSIONS'],
    'The Twin Snakes':['METAL GEAR SOLID','THE TWIN SNAKES'],
    'AC!D 2':['METAL GEAR','AC!D 2'],
    MGS3:['METAL GEAR SOLID 3','SNAKE EATER'],
    MGS4:['METAL GEAR SOLID 4','GUNS OF THE PATRIOTS'],
    'MGR':['METAL GEAR RISING','REVENGEANCE'],
    'MGR / RENFORTS':['METAL GEAR RISING','RENFORTS'],
    'PEACE WALKER':['METAL GEAR SOLID','PEACE WALKER'],
    'Revengeance':['METAL GEAR RISING','REVENGEANCE'],
    'Ground Zeroes':['METAL GEAR SOLID V','GROUND ZEROES'],
    'MGSV · TPP':['METAL GEAR SOLID V','THE PHANTOM PAIN'],
    'Station Méridien':['CQC · CRÉATION','STATION MÉRIDIEN']
  };
  const w=1784,h=272,x=256,zoom=w/1280,ground=scenes.coordinates.ground;
  const commonScale=groups[0][6]&&Math.min(1.7,...groups.flatMap(([,,,,,poses])=>
    poses.flatMap(([,action,face,n])=>{
      const size=sizes[n][face===1?0:1][action];
      return [(w/poses.length-30)/size.width,(h-34)/size.height];
    })));
  let offset=0;
  for(const [i,[name,episode,place,stage,accent,poses,family]] of groups.entries()){
    const top=96+342*i,floor=top+h-19,stride=w/poses.length;
    const row=poses.map(([label,action,face,ordinal],j)=>{
      const index=ordinal??offset+j;
      const [uid,id]=appearances[index],box=sizes[index][face===1?0:1][action];
      const f=__CQC055Versus.fighters.find(fighter=>fighter.uid===uid);
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(f,face===1?0:1,id);
      if(actor.costume!==id)throw Error('Tenue '+uid+' / '+id);
      return {label,action,face,actor,box,center:x+stride*(j+.5)};
    });
    const scale=commonScale??Math.min(poses.length===5?1.7:1.04,...row.flatMap(({box})=>[(stride-30)/box.width,(h-34)/box.height]));
    const opts={camera:0,time:3,zoom:1,motion:true,preview:false};
    await scenes.preload(stage);
    box(24,top,2016,h+56,'#142723');
    box(24,top,5,h+56,accent);
    const [series,subtitle]=titles[episode]||['METAL GEAR',episode.toUpperCase()];
    text(series,47,top+96,'bold 17px monospace',accent);
    text(subtitle,47,top+123,subtitle.length>17?'bold 16px monospace':subtitle.length>15?'bold 19px monospace':'bold 21px monospace',accent);
    const names=name.split(' ');
    if(family)text(family.toUpperCase(),47,top+178,'bold 21px sans-serif','#f4f5eb');
    else if(name.length>=15&&names.length>2){
      const parts=name.includes(' — ')?name.split(' — '):name.includes(' / ')?name.split(' / '):
        [names.slice(0,2).join(' '),names.slice(2).join(' ')];
      for(const [j,label] of parts.entries()){
        c.font='bold 21px sans-serif';c.fillStyle='#f4f5eb';
        c.fillText(label,47,top+157+j*26,192);
      }
    }else if(name.length>=15&&names.length===2){
      text(names[0],47,top+157,'bold 21px sans-serif','#f4f5eb');
      text(names[1],47,top+183,'bold 21px sans-serif','#f4f5eb');
    }else text(name,47,top+178,name.length>10?'bold 21px sans-serif':'bold 25px sans-serif','#f4f5eb');
    box(47,top+206,170,1,'#48635b');
    text(place,47,top+239,place.length>21?'16px sans-serif':'18px sans-serif','#b9d4c6');
    const layer=draw=>{
      c.save();c.translate(x,floor-zoom*ground);c.scale(zoom,zoom);
      if(!draw.call(scenes,c,stage,opts))throw Error('Décor '+stage);
      c.restore();
    };
    c.save();c.beginPath();c.rect(x,top,w,h);c.clip();
    layer(scenes.drawBackground);
    for(const {actor,action,face,box,center} of row){
      if(!await sprites.whenReady(actor.uid,actor))throw Error('Décodage '+actor.uid);
      const axis=center-(box.l+box.r)*scale/2;
      c.fillStyle='#02070755';c.beginPath();c.ellipse(axis,floor,Math.min(125,box.width*scale*.37),10,0,0,2*Math.PI);c.fill();
      if(!sprites.draw(c,actor,axis,floor,face,scale,{[action]:true}))throw Error('Pose '+actor.uid);
    }
    layer(scenes.drawForeground);
    c.restore();
    box(x,top+h,w,56,'#192f2a');
    for(const [j,{label,center}] of row.entries()){
      if(j)box(center-stride/2,top+h+13,1,30,'#446459');
      text(label,center,top+h+35,'bold 21px sans-serif','#f0f4e8','center');
    }
    offset+=row.length;
  }
  if(offset!==appearances.length)throw Error('Tenue absente de la planche');
  document.body.append(board);
}
