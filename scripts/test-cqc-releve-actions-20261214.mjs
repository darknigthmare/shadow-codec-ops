// TMPDIR=/dev/shm node --test scripts/test-cqc-releve-actions-20261214.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';

const base=new URL('../public/cqc/',import.meta.url);
const read=file=>readFileSync(new URL(file,base));
const script=name=>new Script(read('src/cqc-'+name+'.js').toString(),{filename:name});
const data=createContext({});
data.window=data;
for(const name of ['wardrobe-pages','collection-pages','releve-actions','canonical-combat-reprise'])script(name).runInContext(data);
const links=structuredClone(data.CQC_RELEVE_ACTIONS);
const rows=[...data.CQC_WARDROBE_PAGES,...data.CQC_COLLECTION_PAGES];
const programs=['sprite-renderer','pass17-costumes','zombie-archive','pass16-core-sprites','pass17-core-costumes'].map(script);
const outfits=[
  ['core__meryl_mgs4','oc-survive-collection','collection-007'],
  ['core__ocelot','oc-survive-archive','oc-070'],
  ['core__liquid_ocelot','oc-cyborg-archive','oc-052'],
  ['core__boss','oc-tuxedo-collection','collection-002'],
  ['core__snake','oc-tuxedo-archive','gala-001'],
  ['core__fortune','oc-cyborg-collection','collection-004'],
  ['core__vamp','oc-survive-archive','oc-058'],
  ['core__viper','oc-survive-archive','oc-037'],
  ['core__solid','oc-metalgear-collection','collection-013'],
  ['core__snake_pw','oc-tuxedo-archive','gala-001'],
  ['core__kaz_pw','oc-cyborg-collection','collection-008'],
  ['core__sam','oc-tuxedo-collection','collection-009'],
  ['core__armstrong','oc-survive-archive','oc-021'],
  ['core__mistral','oc-tuxedo-archive','oc-034'],
  ['core__monsoon','oc-survive-archive','oc-053'],
  ['core__raiden_mgs2','oc-survive-archive','oc-020'],
  ['core__solidus','oc-cyborg-archive','oc-070'],
  ['core__wolf','oc-survive-collection','collection-005']
];
const names=['walk','guard','crouch','attack','hit','ko'];
const belongs=(uid,id)=>r=>r.uid===uid&&r.id===id;
const versus=read('modules/unified-versus-v055.html').toString();

function game(list,missing){
  const requests=[];
  class Image {
    set src(url){
      if(!url)return;
      this.file=new URL(url).pathname.slice(1);
      requests.push(this.file);
      if(this.file===missing)return queueMicrotask(()=>this.onerror());
      const png=read(this.file);
      this.naturalWidth=png.readUInt32BE(16);
      this.naturalHeight=png.readUInt32BE(20);
      queueMicrotask(()=>this.onload());
    }
  }
  const ctx=createContext({URL,Image,CQC_RELEVE_ACTIONS:list,
    CQC_WARDROBE_PAGES:data.CQC_WARDROBE_PAGES,CQC_COLLECTION_PAGES:data.CQC_COLLECTION_PAGES,
    CQC_COMBAT_SPRITE_CATALOG:{schema:'cqc.combat-sprites/1',entries:{}}});
  for(const program of programs)program.runInContext(ctx);
  return {archive:ctx.CQC_ZOMBIE_ARCHIVE,renderer:ctx.CQC_COMBAT_SPRITES,requests,
    core:ctx.CQC_PASS17_CORE_COSTUMES,choices:ctx.CQC_COSTUMES_PASS17};
}

test('Each action sheet is linked to its exact shared atlas and loaded before the archive in both games',()=>{
  for(const html of [versus,read('modules/core-v032.html').toString()]){
    const link=html.indexOf('../src/cqc-releve-actions.js');
    assert.ok(link>=0&&link<html.indexOf('../src/cqc-zombie-archive.js'));
  }
  assert.equal(links.length,outfits.length);
  const hashes=new Set();
  for(const [i,[uid,id,atlas]] of outfits.entries()){
    const row=rows.find(belongs(uid,id)), {source,sourceSHA256,sheet}=links.find(belongs(uid,id));
    assert.equal(source,'assets/wardrobe-archive/'+atlas+'.png');
    assert.equal(source,row.file);
    assert.equal(sourceSHA256,row.sha256);
    assert.equal(sheet.file,'assets/wardrobe-archive/releve-actions-'+String(i+1).padStart(3,'0')+'.png');
    assert.deepEqual(Object.keys(sheet.cells).sort(),[...names].sort());
    for(const {file,sha256,width,height} of [row,sheet]){
      const png=read(file);
      assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      assert.equal(createHash('sha256').update(png).digest('hex'),sha256);
      if(file===source){
        assert.ok(row.x+row.w<=png.readUInt32BE(16)&&row.y+row.h<=png.readUInt32BE(20));
      }else{
        assert.equal(png.readUInt32BE(16),width);
        assert.equal(png.readUInt32BE(20),height);
      }
      hashes.add(sha256);
    }
  }
  // Two gala costumes have separate cells in the same idle sheet.
  assert.equal(hashes.size,outfits.length+new Set(outfits.map(row=>row[2])).size);
});

test('Existing poses remain exact. Versus and Core draw each new cell on both sides at the shared standing scale',async()=>{
  const fighters=JSON.parse(versus.match(/const FIGHTERS=(\[.*?\]);/)[1]);
  assert.ok(data.CQC_CANONICAL_COMBAT_REPRISE.apply(fighters));
  for(const input of ['sprite-catalog','pass10-source-origins','pass10-source-contracts','pass10-combat-fidelity'])script(input).runInContext(data);
  data.CQC_PASS10_COMBAT_FIDELITY.apply(fighters);
  const initial=game();
  for(const {uid,id:costume,source,sheet} of links){
    const {archive,renderer,requests,choices,core}=game(links), fighter={uid,costume};
    const original=initial.renderer.getEntry(uid,fighter), sprite=renderer.getEntry(uid,fighter);
    assert.equal(original.coverage,'static-pose');
    assert.equal(sprite.coverage,'action-frames');
    assert.equal(sprite.archiveActionFrame,sprite.actions.attack.frames[0]);
    assert.ok(Object.isFrozen(sprite.archiveActionFrame));
    assert.deepEqual(structuredClone(sprite.actions.idle),structuredClone(original.actions.idle));
    assert.equal(sprite.baseFrameHeight,original.baseFrameHeight);
    assert.deepEqual(choices.optionsFor(uid).map(o=>o.id).join(),initial.choices.optionsFor(uid).map(o=>o.id).join());
    assert.ok(choices.select(0,uid,costume));
    assert.equal(choices.chosen(1,uid),'original');
    assert.deepEqual(requests,[]);
    assert.ok(await renderer.whenReady(uid,{costume,action:'idle'}));
    assert.deepEqual(requests,[source]);
    assert.equal(renderer.retainFighters([fighter]),2);
    assert.ok(await renderer.whenReady(uid,fighter));
    const {combat:{moves}}=fighters.find(f=>f.uid===uid);
    assert.equal(Object.keys(moves).length,10);
    for(const [slot,{kind,tag}] of Object.entries(moves)){
      const action=uid==='core__sam'&&slot==='specialDown'?'attack':uid==='core__wolf'&&kind==='mark'?'guard':kind==='mobility'?'walk':kind==='heal'||kind==='trap'&&tag!=='wire'||kind==='stationaryMine'||(uid==='core__viper'&&slot==='utility')?
        'crouch':['parry','recover','reload','buff'].includes(kind)?'guard':
        slot==='low'||(slot==='specialDown'&&kind==='melee')?'crouch':'attack';
      const pose={moveSlot:slot,moveKind:kind,moveTag:tag,attack:true,animationActive:true};
      assert.equal(archive.frameForAction(uid,costume,slot),sprite.actions[action].frames[0],uid+' '+slot);
      assert.equal(renderer.selectFrame(sprite,pose).action,action);
      assert.equal(renderer.selectFrame(sprite,{...pose,hit:true}).action,'hit');
      assert.equal(renderer.selectFrame(sprite,{...pose,hit:true,ko:true}).action,'ko');
    }
    const keys={walk:'walkForward',guard:'guard',crouch:'crouch',attack:'idle',hit:'hurt',ko:'down'};
    for(const face of [-1,1])for(const action of names){
      const {x,y,w,h,pivot}=sheet.cells[action], factor=sprite.displayHeight/sheet.standingHeight;
      const draw=[];
      const c={save(){},restore(){},translate(){},scale(...args){draw.push(args);},
        drawImage(img,...args){draw.push([img.file,...args]);}};
      const actor={id:uid.slice(6),costume,facing:face,animKey:keys[action],health:10,vigilance:10};
      if(action==='attack')actor.attack={name:'light',t:2};
      assert.ok(core.drawActor(c,actor,0));
      assert.ok(renderer.draw(c,fighter,0,0,face,1,{[action]:true}));
      const expected=[[face,1],[sheet.file,x,y,w,h,-w*factor*pivot[0],-h*factor*pivot[1],w*factor,h*factor]];
      assert.deepEqual(draw,[...expected,...expected],uid+' '+action+' '+face);
    }
    assert.deepEqual(requests,[source,sheet.file]);
  }
});

test('Bad metadata, duplicate keys, unrelated poses and absent images cannot replace the original idle',async()=>{
  const [one,two]=links, {uid,id:costume,source}=one;
  const fighter={uid,costume};
  for(const list of [undefined,{},[],[null],[one,one],[{...one,id:two.id}],[{...one,uid:two.uid}],
    [{...one,source:two.source}],[{...one,sourceSHA256:two.sourceSHA256}],[{...one,sheet:two.sheet}],
    [{...one,sheet:{...one.sheet,sha256:one.sourceSHA256}}],
    [{...one,sheet:{...one.sheet,cells:{...one.sheet.cells,ko:one.sheet.cells.hit}}}]]){
    const {renderer,requests}=game(list);
    const sprite=renderer.getEntry(uid,fighter);
    assert.equal(sprite.coverage,'static-pose');
    assert.equal(sprite.archiveActionFrame,undefined);
    assert.ok(await renderer.whenReady(uid,fighter));
    assert.deepEqual(requests,[source]);
  }
  const {renderer}=game(links,one.sheet.file);
  assert.equal(await renderer.whenReady(uid,fighter),false);
  assert.equal(renderer.status(uid,{costume,action:'idle'}).ready,true);
});
