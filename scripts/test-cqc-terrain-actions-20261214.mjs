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

function game(list,failSheet=false) {
  const requests=[];
  class Image {
    set src(url){
      if(!url)return;
      this.file=new URL(url).pathname.slice(1);
      requests.push(this.file);
      const page=list.find(r=>r.file===this.file);
      const sheet=list.find(r=>r.sheet?.file===this.file)?.sheet;
      this.naturalWidth=page?.w??sheet?.width;
      this.naturalHeight=page?.h??sheet?.height;
      queueMicrotask(()=>sheet&&failSheet?this.onerror():this.onload());
    }
  }
  const ctx=createContext({URL,Image,CQC_TERRAIN_PAGES:list,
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
