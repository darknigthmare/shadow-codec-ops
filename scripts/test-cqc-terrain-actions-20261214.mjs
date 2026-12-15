// Run with node --test scripts/test-cqc-terrain-actions-20261214.mjs.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

const cqc=new URL('../public/cqc/',import.meta.url);
const read=file=>readFileSync(new URL(file,cqc));
const script=name=>new Script(read('src/cqc-'+name+'.js').toString(),{filename:name});
const data=createContext({});
data.window=data;
script('terrain-pages').runInContext(data);
const rows=structuredClone(data.CQC_TERRAIN_PAGES);
const programs=['sprite-renderer','pass17-costumes','zombie-archive'].map(script);
const names=['walk','guard','crouch','attack','hit','ko'];

function game(list,failSheet=false,adaptations=[],actions=[]) {
  const requests=[];
  class Image {
    set src(url){
      if(!url)return;
      this.file=new URL(url).pathname.slice(1);
      requests.push(this.file);
      const page=list.find(r=>r.file===this.file) || adaptations.find(r=>r.file===this.file);
      const sheet=[...list,...actions].find(r=>r.sheet?.file===this.file)?.sheet;
      this.naturalWidth=page?.w??sheet?.width;
      this.naturalHeight=page?.h??sheet?.height;
      queueMicrotask(()=>sheet&&failSheet?this.onerror():this.onload());
    }
  }
  const ctx=createContext({URL,Image,CQC_TERRAIN_PAGES:list,CQC_ADAPTATIONS_PAGES:adaptations,CQC_ELAN_ACTIONS:actions,
    CQC_COMBAT_SPRITE_CATALOG:{schema:'cqc.combat-sprites/1',entries:{}}});
  for(const program of programs)program.runInContext(ctx);
  return {archive:ctx.CQC_ZOMBIE_ARCHIVE,renderer:ctx.CQC_COMBAT_SPRITES,requests,choices:ctx.CQC_COSTUMES_PASS17};
}

test('Each terrain sheet belongs to one specific outfit, with six distinct cells',()=>{
  assert.deepEqual(rows.map(r=>[r.uid,r.id]),[
    ['archive__paz','oc-alternate-sauvetage'],['archive__paz','oc-alternate-pilote'],
    ['archive__raiden_vr','oc-alternate-simulation']
  ]);
  const hashes=new Set();
  for(const [i,row] of rows.entries()){
    assert.ok(row.sheet,row.id);
    assert.equal(row.sheet.file,'assets/wardrobe-archive/terrain-actions-00'+(i+1)+'.png');
    assert.deepEqual(Object.keys(row.sheet.cells).sort(),[...names].sort());
    for(const source of [row,row.sheet]){
      const png=read(source.file);
      assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      assert.equal(png.readUInt32BE(16),source.width??source.w);
      assert.equal(png.readUInt32BE(20),source.height??source.h);
      assert.equal(createHash('sha256').update(png).digest('hex'),source.sha256);
      hashes.add(source.sha256);
    }
  }
  assert.equal(hashes.size,6);
});

test('The live renderer preserves idle, preloads a single action sheet and draws the measured pivots on both sides',async()=>{
  for(const r of rows){
    const {uid,id:costume,sheet}=r, fighter={uid,costume};
    const {archive,renderer,requests,choices}=game([structuredClone(r)]);
    const sprite=renderer.getEntry(uid,fighter);
    assert.equal(sprite.coverage,'action-frames');
    assert.equal(sprite.actions.idle.frames.length,1);
    assert.ok(Object.isFrozen(sprite.actions.attack.frames[0]));
    assert.equal(sprite.archiveActionFrame,sprite.actions.attack.frames[0]);
    assert.equal(sprite.baseFrameHeight,r.previewStatureBounds.bottom-r.previewStatureBounds.top);
    assert.equal(sprite.mirror,true);
    assert.equal(choices.select(0,uid,costume),true);
    assert.equal(choices.chosen(1,uid),'original');
    assert.deepEqual(requests,[]);
    assert.equal(await renderer.whenReady(uid,{costume,action:'idle',face:-1}),true);
    assert.deepEqual(requests,[r.file]);
    assert.equal(renderer.status(uid,fighter).ready,false);
    assert.equal(renderer.retainFighters([fighter]),2);
    assert.equal(await renderer.whenReady(uid,fighter),true);
    assert.equal(renderer.status(uid,fighter).ready,true);
    const expected={light:'attack',heavy:'attack',low:'crouch',throw:'attack',specialBack:'walk',utility:'guard',
      ...(uid==='archive__paz'?{special:'guard',specialDown:'crouch',specialForward:'walk',super:'guard'}
        :{special:'attack',specialDown:'attack',specialForward:'attack',super:'attack'})};
    for(const [slot,action] of Object.entries(expected)){
      const pose={moveSlot:slot,attack:true,animationActive:true};
      const frame=archive.frameForAction(uid,costume,slot);
      assert.equal(frame,sprite.actions[action].frames[0]);
      assert.equal(renderer.selectFrame(sprite,pose).frame,frame);
      assert.equal(renderer.selectFrame(sprite,{...pose,hit:true}).action,'hit');
      assert.equal(renderer.selectFrame(sprite,{...pose,hit:true,ko:true}).action,'ko');
    }
    for(const face of [-1,1])for(const action of ['idle',...names]){
      const idle=action==='idle',pose=idle?{time:19}:{[action]:true};
      const cell=idle?r:sheet.cells[action], frame=archive.frameForAction(uid,costume,action,face);
      assert.equal(renderer.selectFrame(sprite,pose).frame,frame);
      assert.deepEqual([...frame.pivot],cell.pivot);
      const calls=[];
      const context={save(){},restore(){},translate(...p){calls.push(p);},scale(...p){calls.push(p);},
        drawImage(image,...coords){calls.push([image.file,...coords]);}};
      assert.ok(renderer.draw(context,fighter,120,320,face,1,pose));
      const {x,y,w,h,pivot}=cell, factor=sprite.displayHeight/(idle?sprite.baseFrameHeight:sheet.standingHeight);
      assert.deepEqual(calls,[[120,320],[face,1],[idle?r.file:sheet.file,x,y,w,h,
        -w*factor*pivot[0],-h*factor*pivot[1],w*factor,h*factor]]);
    }
    assert.deepEqual(requests,[r.file,sheet.file]);
    assert.equal(archive.frameForAction(uid,costume,'unknown'),sprite.actions.idle.frames[0]);
    assert.equal(archive.frameForAction(uid,'original','low'),null);
    assert.equal(renderer.getEntry(uid),undefined);
  }
});

test('An invalid sheet leaves the original single pose intact and cannot borrow another outfit',async()=>{
  for(const change of [
    r=>delete r.sheet,
    r=>r.sheet=structuredClone(rows[1].sheet),
    r=>r.sheet.file='assets/wardrobe-archive/../terrain-actions-001.png',
    r=>r.sheet.sha256='missing',
    r=>r.sheet.standingHeight=0,
    r=>delete r.sheet.cells.hit,
    r=>r.sheet.cells.attack.pivot=[-1,0],
    r=>r.sheet.cells.guard.x=r.sheet.width,
    r=>r.sheet.cells.crouch.y=-1,
    r=>r.sheet.cells.ko.w=NaN,
    r=>r.sheet.cells.hit={...r.sheet.cells.walk}
  ]){
    const r=structuredClone(rows[0]);change(r);
    const {renderer,requests}=game([r]), opt={costume:r.id};
    const sprite=renderer.getEntry(r.uid,opt);
    assert.equal(sprite.coverage,'static-pose');
    assert.equal(sprite.archiveActionFrame,undefined);
    assert.equal(renderer.selectFrame(sprite,{attack:true}).frame.file,r.file);
    assert.ok(await renderer.whenReady(r.uid,opt));
    assert.deepEqual(requests,[r.file]);
  }
  const {uid,id}=rows[0];
  const {renderer}=game([rows[0]],true);
  assert.equal(await renderer.whenReady(uid,{costume:id}),false);
  assert.equal(renderer.status(uid,{costume:id,action:'idle'}).ready,true);
});

script('adaptations-pages').runInContext(data);
const adaptations=structuredClone(data.CQC_ADAPTATIONS_PAGES);

test('Without an action catalog each P50 interpretation uses one independent standing drawing on both sides',async()=>{
  assert.equal(adaptations.length,3);
  assert.equal(new Set([...adaptations,...rows].map(row=>row.sha256)).size,6);
  const {renderer,archive,requests,choices}=game(structuredClone(rows),false,adaptations);
  for(const [i,row] of adaptations.entries()){
    const {uid,id,file,w,h,sha256,previewStatureBounds:box}=row;
    const original=rows[i];
    assert.equal(uid,original.uid);
    const bytes=read(file);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256);
    assert.equal(bytes.readUInt32BE(16),w);
    assert.equal(bytes.readUInt32BE(20),h);
    assert.equal(bytes[25],6); // RGBA
    assert.ok(box.top>0 && box.bottom<h && box.left>0 && box.right<w);
    assert.ok(Math.abs(row.pivot[1]*h-box.bottom)<.01);
    const sprite=renderer.getEntry(uid,{costume:id});
    assert.equal(sprite.coverage,'static-pose');
    assert.equal(sprite.baseFrameHeight,box.bottom-box.top);
    assert.equal(sprite.mirror,true);
    assert.equal(sprite.facing,1);
    assert.deepEqual(Object.keys(sprite.actions),['idle']);
    assert.equal(sprite.actions.idle.frames.length,1);
    assert.equal(archive.optionFor(uid,id).provenance.canonicalAppearanceAttested,false);
    assert.equal(archive.optionFor(uid,original.id).sprite.coverage,'action-frames');
    assert.equal(choices.select(0,uid,id),true);
    assert.equal(choices.select(1,uid,original.id),true);
    assert.equal(choices.chosen(0,uid),id);
    for(const face of [-1,1]){
      assert.ok(await renderer.whenReady(uid,{costume:id,face}));
      for(const action of ['idle',...names]){
        assert.equal(renderer.selectFrame(sprite,{[action]:true}).frame.file,file);
        assert.equal(archive.frameForAction(uid,id,action,face).file,file);
      }
    }
  }
  assert.deepEqual(requests,adaptations.map(r=>r.file));
});

test('Reject crossed P50 bindings, historical IDs and borrowed animation sheets',()=>{
  for(const bad of [{uid:'archive__raiden_vr'},{file:adaptations[1].file},{id:'official--swimsuit'},
    {sheet:rows[0].sheet},{facing:-1},{x:1},{left:adaptations[1]},{origin:'invented'},{sha256:''}]){
    const row={...adaptations[0],...bad};
    const {archive}=game(structuredClone(rows),false,[row]);
    assert.equal(archive.optionFor(row.uid,row.id),null);
    assert.ok(archive.optionFor(rows[0].uid,rows[0].id));
  }
});

test('Paz keeps the two approved adaptations separate from their OC counterparts and from Raiden VR',async()=>{
  script('releve-actions').runInContext(data);
  const links=structuredClone(data.CQC_ELAN_ACTIONS);
  const {archive,renderer,requests}=game(structuredClone(rows),false,adaptations,links);
  const files=['190','194'].map(n=>'assets/wardrobe-archive/releve-actions-'+n+'.png');
  for(const [index,{uid,id:costume,file}] of adaptations.entries()){
    const f={uid,costume};
    const base=renderer.getEntry(uid,f),playable=renderer.getPlayableEntry(uid,f);
    assert.equal(base.coverage,'static-pose');
    assert.equal(playable.actions.idle,base.actions.idle);
    assert.equal(archive.optionFor(uid,costume).provenance.canonicalAppearanceAttested,false);
    if(uid==='archive__raiden_vr'){
      assert.equal(playable,base);
      continue;
    }
    assert.equal(playable.coverage,'action-frames');
    assert.ok(await renderer.whenReady(uid,{...f,action:'idle'}));
    assert.equal(requests.at(-1),file);
    assert.equal(renderer.status(uid,f).ready,false);
    assert.ok(await renderer.whenReady(uid,f));
    assert.equal(requests.at(-1),files[index]);
    const oc=archive.optionFor(uid,rows[index].id).sprite;
    for(const face of [-1,1]){
      for(const name of names){
        const frame=archive.frameForAction(uid,costume,name,face);
        assert.equal(frame.file,files[index]);
        assert.notEqual(frame.file,oc.actions[name].frames[0].file);
      }
    }
    assert.deepEqual({...playable.actionMap},{...oc.actionMap});
  }
  assert.equal(requests.length,4);
});
