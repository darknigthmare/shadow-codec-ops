import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const read=path=>readFileSync(new URL('../public/cqc/'+path,import.meta.url));
const runtime=read('src/cqc-zombie-archive.js').toString();
const sandbox={};
sandbox.window=sandbox;
runInNewContext(read('src/cqc-releve-actions.js').toString(),sandbox);
const cimes=structuredClone(sandbox.window.CQC_CIMES_ACTIONS);
const ascension=structuredClone(sandbox.window.CQC_ASCENSION_ACTIONS);
const crete=structuredClone(sandbox.window.CQC_CRETE_ACTIONS);
const front=structuredClone(sandbox.window.CQC_FRONT_ACTIONS);
const elan=structuredClone(sandbox.window.CQC_ELAN_ACTIONS);
const rising=structuredClone(sandbox.CQC_VESTIAIRE_ACTIONS);
const cap=structuredClone(sandbox.window.CQC_CAP_ACTIONS);
const rive=structuredClone(sandbox.window.CQC_RIVE_ACTIONS);
const arc=structuredClone(sandbox.window.CQC_ARC_ACTIONS);
const delta=structuredClone(sandbox.window.CQC_DELTA_ACTIONS);
const onde=structuredClone(sandbox.window.CQC_ONDE_ACTIONS);
const flux=structuredClone(sandbox.window.CQC_FLUX_ACTIONS);
const prisme=structuredClone(sandbox.window.CQC_PRISME_ACTIONS);
const sillage=structuredClone(sandbox.window.CQC_SILLAGE_ACTIONS);
const groups=[cimes,ascension,crete,front,rising,elan,cap,rive,arc,delta,onde,flux,prisme,sillage];
const rows=groups.flat();
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const play=(first=cimes,second=ascension,third=crete,fourth=front,fifth=rising,sixth=elan,seventh=cap,eighth=rive,ninth=arc,tenth=delta,eleventh=onde,twelfth=flux,thirteenth=prisme,fourteenth=sillage)=>{
  const ctx={CQC_CIMES_ACTIONS:first,CQC_ASCENSION_ACTIONS:second,CQC_CRETE_ACTIONS:third,CQC_FRONT_ACTIONS:fourth,CQC_VESTIAIRE_ACTIONS:fifth,CQC_ELAN_ACTIONS:sixth,CQC_CAP_ACTIONS:seventh,CQC_RIVE_ACTIONS:eighth,CQC_ARC_ACTIONS:ninth,CQC_DELTA_ACTIONS:tenth,CQC_ONDE_ACTIONS:eleventh,CQC_FLUX_ACTIONS:twelfth,CQC_PRISME_ACTIONS:thirteenth,CQC_SILLAGE_ACTIONS:fourteenth};
  runInNewContext(runtime,ctx);
  return ctx.CQC_ZOMBIE_ARCHIVE.supplement;
};
function rest(r){
  const poses=(file,sha256,rect)=>({idle:{fps:1,loop:true,frames:[{file,sha256,rect}]}});
  return {uid:r.uid,coverage:'static-pose',facing:1,mirror:!r.oppositeSource,
    review:{status:r.oppositeSource?'approved':'archive'},
    actions:poses(r.source,r.sourceSHA256,r.sourceRect),
    ...(r.oppositeSource?{oppositeActions:poses(r.oppositeSource,r.oppositeSHA256,r.oppositeSourceRect)}:{})};
}

test('Each outfit in Cimes, Ascension, Crête, Front, Rising, Élan, Cap, Rive, Arc, Delta, Onde, Flux, Prisme and Sillage has six separate poses and keeps its own original views',()=>{
  const supplement=play(),digests=new Set(),rests=new Set();
  assert.equal(cimes.length,13);
  assert.equal(ascension.length,30);
  assert.equal(crete.length,25);
  assert.equal(front.length,49);
  assert.equal(rising.length,7);
  assert.equal(elan.length,48);
  assert.equal(cap.length,33);
  assert.equal(sillage.length,12);
  assert.equal(sillage.filter(r=>r.oppositeSource).length,0);
  assert.equal(prisme.length,120);
  assert.equal(prisme.filter(r=>r.oppositeSource).length,0);
  assert.equal(flux.length,20);
  assert.equal(flux.filter(r=>r.oppositeSource).length,0);
  assert.equal(onde.length,106);
  assert.equal(onde.filter(r=>r.oppositeSource).length,32);
  assert.equal(delta.length,80);
  assert.equal(delta.filter(r=>r.oppositeSource).length,5);
  assert.equal(arc.length,30);
  assert.equal(arc.filter(r=>r.oppositeSource).length,2);
  assert.equal(rive.length,30);
  assert.equal(rive.filter(r=>r.oppositeSource).length,0);
  assert.equal(cap.filter(r=>r.oppositeSource).length,13);
  assert.equal(elan.filter(r=>r.oppositeSource).length,23);
  assert.equal(front.filter(r=>r.oppositeSource).length,20);
  assert.equal(crete.filter(r=>r.oppositeSource).length,11);
  assert.equal(cimes.filter(r=>r.oppositeSource).length,3);
  assert.equal(ascension.filter(r=>r.oppositeSource).length,21);
  for(const [index,r] of rows.entries()){
    const {sheet,oppositeSheet}=r,base=rest(r),before=structuredClone(base),actual=supplement(base,r.id);
    assert.equal(actual.coverage,'action-frames');
    assert.equal(supplement(base,r.id),actual);
    assert.equal(supplement(base,'original'),base);
    assert.deepEqual(base,before);
    assert.equal(sheet.file,'assets/wardrobe-archive/releve-actions-'+String(31+index).padStart(3,'0')+'.png');
    const png=read(sheet.file);
    assert.equal(hash(png),sheet.sha256);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1536,1024,(rive.includes(r)||arc.includes(r)||delta.includes(r)||onde.includes(r)||flux.includes(r)||prisme.includes(r)||sillage.includes(r))?3:6]);
    if(rive.includes(r)||arc.includes(r)||delta.includes(r)||onde.includes(r)||flux.includes(r)||prisme.includes(r)||sillage.includes(r)){
      // Indexed PNGs must include a transparent palette and alpha table.
      assert.ok(png.includes(Buffer.from('PLTE'))&&png.includes(Buffer.from('tRNS')));
    }
    digests.add(sheet.sha256);
    if(oppositeSheet){
      assert.equal(hash(read(oppositeSheet.file)),oppositeSheet.sha256);
      digests.add(oppositeSheet.sha256);
    }
    for(const side of ['actions','oppositeActions']){
      if(!base[side])continue;
      assert.equal(actual[side].idle,base[side].idle);
      const first=base[side].idle.frames[0];
      rests.add(first.file+':'+first.rect);
      assert.equal(hash(read(first.file)),first.sha256);
      const page=side==='oppositeActions'&&oppositeSheet||sheet;
      for(const [name,cell] of Object.entries(page.cells)){
        const f=actual[side][name].frames[0];
        assert.deepEqual([...f.rect],[cell.x,cell.y,cell.w,cell.h]);
        assert.deepEqual([...f.pivot],cell.pivot);
        assert.equal(f.file,page.file);
        assert.equal(!!f.reflected,side==='oppositeActions'&&!oppositeSheet);
      }
    }
    const map=actual.actionMap;
    assert.equal(Object.keys(map).length,10);
    for(const name of Object.values(map))assert.ok(sheet.cells[name]);
    if(onde.includes(r)||flux.includes(r)||prisme.includes(r)||sillage.includes(r)){
      // Existing options for these incarnations stay on their own tracks.
      const expected={
        roster50__granin_mgs3:'agwwag',roster50__doktor_mgr:'agwwac',roster50__madnar_mg2:'agwwag',
        roster50__sokolov_mgs3:'agwwag',roster50__cecile_pw:'agwwag',archive__coldman:'agwwag',
        roster50__miller_mg2:'aaagag',roster50__strangelove_pw:'agwwag',archive__seth:'agacag',
        archive__golab:'acggag',completion__wiseman_acid2:'agwwag',completion__gary_murray:'acawag',
        archive__johnny_mgs1:'acawag',roster50__campbell_mgs1:'acawag',roster50__rose_mgs2:'agwwag',
        roster50__rose_mgs4:'agwwag',completion44__gru_heavy_44:'aacgag',archive__haven_trooper:'acawag',
        completion44__pieuvre_armement_pmc_44:'accwcg',completion44__xof_trooper_44:'acawag',
        completion44__navy_seal_44:'agwwag',archive__scott_dolph:'acawag',
        core__bloody_brad:'agacag',completion__dwarf_gekko_mgs4:'agwwag',
        completion__mk2_mgs4:'agcwag',archive__raiden_rising_proto:'aacgag',
        core__venom:'aaaaag',core__venus:'aagwac',core__amanda_pw:'acawag',archive__crying_beauty:'accwac',
        roster50__mei_mgs1:'agwwag',core__snake_mpo:'acagag',roster50__naomi_mgs4:'agwwag',
        core__raging_raven:'aawwag',core__screaming_mantis:'ggwgag',core__snake_gb:'acawag',
        core__fear:'acwcag',core__cunningham:'aawgag',core__fox:'aacgag',roster50__sunny_mgs4:'gcwwgg'
      }[r.uid];
      const keys=['special','specialDown','specialForward','specialBack','super','utility'];
      assert.deepEqual(keys.map(k=>map[k]),[...expected].map(k=>({a:'attack',c:'crouch',g:'guard',w:'walk'})[k]),r.uid);
      continue;
    }
    const lowUtility=['core__pain','core__viper'].includes(r.uid)||(delta.includes(r)&&r.uid==='core__null_mpo');
    assert.equal(map.utility,lowUtility?'crouch':'guard');
    assert.equal(map.special,['archive__paz','archive__skull_face'].includes(r.uid)?'guard':'attack');
    assert.equal(map.super,r.uid==='core__viper'?'crouch':
      ['archive__paz','core__raiden'].includes(r.uid)?'guard':'attack');
    assert.equal(map.specialForward,({core__olga_ninja:'crouch',core__fury:'walk',
      roster50__naomi_mgs1:'walk',roster50__nastasha_mgs1:'walk',
      roster50__otacon_mgs2:'walk',roster50__paramedic_mgs3:'walk',core__leone:'guard',core__ed_mgs4:'guard',roster50__emma_mgs2:'walk',
      core__quiet:'guard',core__snake_acid:'guard',core__solidus:'walk',core__raiden_mgs4:'walk',
      core__sam:'guard',core__fortune:'guard',core__monsoon:'walk',
      archive__paz:'walk',roster50__otacon_mgs4:'walk',core__ocelot_mgs2:'walk',core__armstrong:'crouch',
      core__ocelot:'walk',core__ocelot_mgsv:'walk',core__mistral:'crouch',core__end:'crouch',
      core__wolf:'guard',core__mantis:'walk',core__ocelot_mgs1:'walk'})[r.uid]||'attack');
    assert.equal(map.specialBack,({core__null_mpo:'guard',core__olga_ninja:'guard',core__pyro:'guard',
      core__fury:'guard',core__fox_mg2:'guard',core__leone:'guard',core__gene:'guard',core__raiden_mgs4:'guard',core__solidus:'guard',
      core__snake_mgs2:'crouch',core__sundowner:'guard',
      core__snake:'guard',core__ocelot_mgs2:'guard',core__armstrong:'guard',core__vamp:'crouch',
      core__mantis:'guard',core__ocelot_mgs1:'guard',core__ocelot:'guard',core__ocelot_mgsv:'guard',
      core__sam:'guard',core__raiden:'guard',core__monsoon:'guard',core__liquid_ocelot:'guard',
      core__vamp_mgs4:'crouch',core__end:'crouch',core__volgin:'guard',core__mistral:'guard',core__liquid:'guard',core__boss:'guard'})[r.uid]||'walk');
    assert.equal(map.specialDown,({core__null_mpo:'attack',core__olga_ninja:'attack',core__python_mpo:'guard',
      core__hawk:'attack',archive__skull_face:'guard',archive__zadornov:'attack',
      roster50__naomi_mgs1:'guard',roster50__nastasha_mgs1:'guard',
      roster50__otacon_mgs2:'guard',roster50__paramedic_mgs3:'guard',core__ed_mgs4:'walk',roster50__emma_mgs2:'guard',core__gene:'attack',
      core__raiden_mgs4:'attack',core__sam:'attack',core__raiden:'attack',core__monsoon:'attack',
      core__fortune:'guard',roster50__otacon_mgs4:'guard',core__wolf:'walk',core__sundowner:'guard',
      core__armstrong:'guard',core__pain:'guard',core__end:'guard',core__volgin:'guard',core__boss:'attack'})[r.uid]||'crouch');
  }
  assert.equal(digests.size,610);
  assert.equal(rests.size,737);
});

test('An atlas digest alone never admits the adjacent outfit, even on the same fighter',()=>{
  const supplement=play();
  for(const a of rows){
    for(const b of rows){
      if(a===b||a.uid!==b.uid)continue;
      const base=rest(a);
      assert.equal(supplement(base,b.id),base);
      assert.equal(supplement(base,a.id).archiveActionFrame.file,a.sheet.file);
      assert.equal(supplement(base,b.id),base);
    }
    for(const side of ['actions','oppositeActions']){
      const base=structuredClone(rest(a));
      if(!base[side])continue;
      base[side].idle.frames[0].rect[0]++;
      assert.equal(supplement(base,a.id),base);
    }
  }
});

test('Incomplete, duplicated and crossed action records retain the static entry',()=>{
  for(const mutate of [
    links=>links.push(links[0]),
    links=>delete links[0].sourceRect,
    links=>links[0].sheet=links[1].sheet,
    links=>links[0].sheet.cells.ko=links[0].sheet.cells.hit,
    links=>delete links[0].sheet.cells.hit,
    links=>links[0].sheet.cells.attack.pivot[1]=1.1
  ]){
    for(const group of groups){
      const links=structuredClone(group),base=rest(group[0]);
      mutate(links);
      const supplement=play(...groups.map(g=>g===group?links:g));
      assert.equal(supplement(base,group[0].id),base);
    }
  }
});

test('One unavailable collection leaves all other outfits playable',()=>{
  for(const missing of groups){
    const available=groups.filter(g=>g!==missing).flat();
    const supplement=play(...groups.map(g=>g===missing?null:g));
    for(const row of available)assert.equal(supplement(rest(row),row.id).coverage,'action-frames');
    for(const row of missing){
      const base=rest(row);
      assert.equal(supplement(base,row.id),base);
    }
  }
});

test('Élan, Cap, Rive, Arc, Delta, Onde, Flux, Prisme and Sillage separate anticipation and recovery from active poses without masking a hit or overriding Core',()=>{
  const ctx={},supplement=play();
  runInNewContext(read('src/cqc-sprite-renderer.js').toString(),ctx);
  const {actionName}=ctx.CQC_COMBAT_SPRITES;
  for(const row of rows){
    const entry=supplement(rest(row),row.id);
    if(!elan.includes(row)&&!rising.includes(row)&&!cap.includes(row)&&!rive.includes(row)&&!arc.includes(row)&&!delta.includes(row)&&!onde.includes(row)&&!flux.includes(row)&&!prisme.includes(row)&&!sillage.includes(row)){
      assert.equal(entry.versusBeats,undefined);
      continue;
    }
    const commands=['special','specialDown','specialForward','specialBack','super'];
    if(prisme.includes(row)||sillage.includes(row))commands.push('light','heavy','low','throw','utility');
    for(const moveSlot of commands){
      const active=entry.actionMap[moveSlot],poses=new Set();
      for(const attackPhase of ['startup','active','recovery']){
        const pose={moveSlot,attackPhase,animationActive:true};
        assert.equal(actionName(pose,entry),active);
        const versus={...pose,moveKind:moveSlot==='specialBack'?'parry':'melee'};
        const action=actionName(versus,entry);
        assert.ok(entry.actions[action]?.frames.length);
        if(attackPhase==='active')assert.equal(action,active);
        if((moveSlot==='specialBack'&&row.uid!=='core__venom')||row.uid==='archive__paz'||row.uid==='roster50__sunny_mgs4')assert.notEqual(action,'attack');
        assert.equal(actionName({...versus,hit:true},entry),'hit');
        assert.equal(actionName({...versus,ko:true,hit:true},entry),'ko');
        poses.add(action);
      }
      assert.equal(poses.size,3,row.uid+' '+moveSlot);
    }
  }
});

test('Epilogue retains its gallery portrait but stands between moves in both engines',()=>{
  const ctx={},supplement=play();
  runInNewContext(read('src/cqc-sprite-renderer.js').toString(),ctx);
  const {selectFrame}=ctx.CQC_COMBAT_SPRITES;
  const row=cap.find(r=>r.uid==='core__raiden_mgs4'&&r.id==='official--epilogue-human-shell');
  const original=rest(row),entry=supplement(original,row.id);
  assert.equal(selectFrame(entry,{}).frame,original.actions.idle.frames[0]);
  assert.equal(original.combatRest,undefined);
  const standing=entry.combatRest;
  assert.equal(hash(read(standing.file)),standing.sha256);
  assert.equal(entry.sourceFrameHeights[standing.file],1470);
  assert.deepEqual([...standing.pivot],[505/1024,1495/1536]);
  for(const pose of [{inMatch:true},{nativeSpriteMotion:{worldX:200,velocityX:0}}]){
    assert.equal(selectFrame(entry,pose).frame,standing);
    for(const key of ['walk','guard','crouch','attack','hit','ko']){
      assert.equal(selectFrame(entry,{...pose,[key]:true}).frame,entry.actions[key].frames[0]);
    }
  }
  for(const other of cap.filter(r=>r!==row))assert.equal(supplement(rest(other),other.id).combatRest,undefined);
});
