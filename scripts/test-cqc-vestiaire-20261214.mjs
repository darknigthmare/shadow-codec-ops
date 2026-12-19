import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createContext,Script} from 'node:vm';
import {PNG} from 'pngjs';

const read=path=>readFileSync(new URL('../public/cqc/'+path,import.meta.url));
const program=name=>new Script(read('src/cqc-'+name+'.js').toString(),{filename:name});
const data=createContext({});
data.window=data;
for(const name of ['wardrobe-pages','releve-actions'])program(name).runInContext(data);
const rows=structuredClone(data.CQC_VESTIAIRE_ACTIONS);
const targets=[
  ['core__raiden','mgr-custom-body-blue',148,true],
  ['core__raiden','mgr-custom-body-red',149,true],
  ['core__raiden','mgr-custom-body-desperado',150,true],
  ['core__raiden','mgr-mariachi-uniform',151,true],
  ['core__raiden','official--business-suit',152,false],
  ['core__raiden','official--epilogue-suit',153,false],
  ['core__sam','official--dlc-original-right-arm',154,false]
];
const native=JSON.parse(read('src/cqc-lot4-static-costumes-20261203.js').toString()
  .match(/const additions = (\[[\s\S]*?\n\]);/)[1])
  .filter(r=>targets.some(([uid,id])=>r.uid===uid&&r.option.id===id));
const pages=structuredClone(data.CQC_WARDROBE_PAGES)
  .filter(r=>targets.some(([uid,id])=>r.uid===uid&&r.id===id));
const names=['walk','guard','crouch','attack','hit','ko'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

// Real current wardrobe records and the actual two renderers are exercised in
// isolation so an unavailable unrelated archive cannot hide a local regression.
function game(list=rows,missing=null){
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
  const entries={core__raiden:{default:'original',options:[{id:'original'},
    ...native.map(r=>structuredClone(r.option))]},
    core__sam:{default:'original',options:[{id:'original'}]}};
  const ctx=createContext({URL,Image,CQC_VESTIAIRE_ACTIONS:list,CQC_WARDROBE_PAGES:pages,
    CQC_COMBAT_SPRITE_CATALOG:{schema:'cqc.combat-sprites/1',entries:{}},
    CQC_COMBAT_COSTUME_CATALOG:{schema:'cqc.combat-costumes/1',entries}});
  for(const name of ['sprite-renderer','zombie-archive','pass17-costumes',
    'pass16-core-sprites','pass17-core-costumes'])program(name).runInContext(ctx);
  return {renderer:ctx.CQC_COMBAT_SPRITES,archive:ctx.CQC_ZOMBIE_ARCHIVE,
    core:ctx.CQC_PASS17_CORE_COSTUMES,choices:ctx.CQC_COSTUMES_PASS17,requests};
}

test('Seven existing Rising outfits bind fourteen distinct PNGs to their unchanged idle drawings',()=>{
  assert.equal(rows.length,targets.length);
  assert.equal(native.length,4);
  assert.equal(pages.length,3);
  const {renderer}=game(),digests=new Set();
  for(const [uid,id,index,paired] of targets){
    const r=rows.find(r=>r.uid===uid&&r.id===id);
    const original=renderer.getEntry(uid,{costume:id});
    const before=structuredClone(original);
    const sprite=renderer.getPlayableEntry(uid,{costume:id});
    assert.equal(original.coverage,'static-pose');
    assert.equal(sprite.coverage,'action-frames');
    assert.deepEqual(structuredClone(original),before);
    assert.equal(sprite.actions.idle,original.actions.idle);
    assert.equal(sprite.baseFrameHeight,original.baseFrameHeight);
    assert.equal(sprite.mirror,false);
    assert.equal(sprite.incarnation,r.incarnation);
    assert.deepEqual(structuredClone(sprite.anatomy),r.anatomy);
    assert.deepEqual(structuredClone(sprite.directionalReview),r.directionalReview);
    assert.equal(r.directionalReview.nativeFacing,'right');
    assert.equal(r.directionalReview.oppositeFacing,'left');
    assert.equal(r.directionalReview.mirroredActions,false);
    if(id==='official--business-suit'){
      assert.equal(r.anatomy.leftEye,'intact');
      assert.match(r.incarnation,/R-00/);
      assert.doesNotMatch(r.incarnation,/R-01|left eye lost|œil gauche perdu/i);
    }
    if(id==='official--epilogue-suit')assert.equal(r.anatomy.leftEye,'red-uncovered');
    if(id==='official--dlc-original-right-arm'){
      assert.equal(r.anatomy.rightArm,'organic');
      assert.doesNotMatch(r.incarnation,/right cybernetic arm|bras droit cybernétique/i);
    }
    for(const [side,sheet] of [['actions',r.sheet],['oppositeActions',r.oppositeSheet]]){
      assert.equal(sheet.file,'assets/wardrobe-archive/releve-actions-'+index+
        (side==='oppositeActions'?'-left':'')+'.png');
      const png=read(sheet.file);
      const pixels=PNG.sync.read(png);
      assert.equal(hash(png),sheet.sha256);
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1536,1024,6]);
      assert.ok(sheet.standingHeight>0&&sheet.standingHeight<sheet.height);
      assert.equal(sprite.sourceFrameHeights[sheet.file],sheet.standingHeight);
      assert.deepEqual(Object.keys(sheet.cells).sort(),[...names].sort());
      digests.add(sheet.sha256);
      for(const [name,cell] of Object.entries(sheet.cells)){
        const f=sprite[side][name].frames[0];
        assert.equal(f.file,sheet.file);
        assert.equal(f.sha256,sheet.sha256);
        assert.equal(f.reflected,undefined);
        assert.deepEqual([...f.rect],[cell.x,cell.y,cell.w,cell.h]);
        assert.deepEqual([...f.pivot],cell.pivot);
        const alpha=(x,y)=>pixels.data[((cell.y+y)*pixels.width+cell.x+x)*4+3];
        let last=-1,clearBorder=true;
        for(let y=cell.h-1;y>=0&&last<0;y--)for(let x=0;x<cell.w;x++)if(alpha(x,y)>=64){last=y;break;}
        // Mariachi's left hit/KO bounds have only three native clear columns
        // between them. The shared x=953 separator retains both full figures.
        const margin=sheet.file.endsWith('151-left.png')&&name==='hit'?1:2;
        for(let n=0;n<margin;n++){
          for(let y=0;y<cell.h;y++)for(const x of [n,cell.w-1-n])if(alpha(x,y)>=64)clearBorder=false;
          for(let x=0;x<cell.w;x++)for(const y of [n,cell.h-1-n])if(alpha(x,y)>=64)clearBorder=false;
        }
        assert.ok(clearBorder,sheet.file+' '+name+' needs a native transparent margin');
        assert.ok(last>0&&Math.abs(cell.pivot[1]*cell.h-last-1)<.001,sheet.file+' '+name+' ground contact');
      }
    }
    if(paired)assert.equal(sprite.oppositeActions.idle,original.oppositeActions.idle);
    else {
      assert.equal(sprite.oppositeActions.idle.frames[0].reflected,true);
      const {reflected,...frame}=sprite.oppositeActions.idle.frames[0];
      assert.deepEqual(structuredClone(frame),structuredClone(original.actions.idle.frames[0]));
    }
    for(const [file,sha256,rect,side] of [
      [r.source,r.sourceSHA256,r.sourceRect,'actions'],
      ...(paired?[[r.oppositeSource,r.oppositeSHA256,r.oppositeSourceRect,'oppositeActions']]:[])
    ]){
      const f=original[side].idle.frames[0];
      assert.equal(f.file,file);assert.equal(f.sha256,sha256);
      assert.equal(hash(read(file)),sha256);
      assert.deepEqual([...f.rect],rect);
    }
  }
  assert.equal(digests.size,14);
});

test('Both game controllers draw the dedicated left sheet without a horizontal reflection',async()=>{
  for(const {uid,id,sheet,oppositeSheet,source,oppositeSource} of rows){
    const {renderer,core,choices,requests,archive}=game(),fighter={uid,costume:id};
    const sprite=renderer.getPlayableEntry(uid,fighter);
    assert.ok(choices.select(0,uid,id));
    assert.ok(await renderer.whenReady(uid,{costume:id,action:'idle'}));
    assert.deepEqual(requests,[source]);
    assert.ok(await renderer.whenReady(uid,fighter));
    assert.deepEqual(new Set(requests),new Set([source,oppositeSource,sheet.file,oppositeSheet.file].filter(Boolean)));
    assert.equal(renderer.status(uid,fighter).ready,true);
    const actorKeys={walk:'walkForward',guard:'guard',crouch:'crouch',attack:'idle',hit:'hurt',ko:'down'};
    for(const face of [1,-1])for(const action of names){
      const target=face===1?sheet:oppositeSheet;
      const {x,y,w,h,pivot}=target.cells[action],factor=sprite.displayHeight/target.standingHeight;
      const draw=[];
      const c={save(){},restore(){},translate(){},scale(...args){draw.push(args);},
        drawImage(img,...args){draw.push([img.file,...args]);}};
      const actor={id:uid.slice(6),costume:id,facing:face,animKey:actorKeys[action],health:10,vigilance:10};
      if(action==='attack')actor.attack={name:'light',t:2};
      assert.ok(core.drawActor(c,actor,0));
      assert.ok(renderer.draw(c,fighter,0,0,face,1,{[action]:true}));
      const expected=[[1,1],[target.file,x,y,w,h,-w*factor*pivot[0],-h*factor*pivot[1],w*factor,h*factor]];
      assert.deepEqual(draw,[...expected,...expected],uid+' '+id+' '+face+' '+action);
      assert.equal(archive.frameForAction(uid,id,action,face).file,target.file);
    }
    for(const face of [1,-1])for(const [slot,action] of Object.entries(sprite.actionMap)){
      const frame=archive.frameForAction(uid,id,slot,face);
      assert.equal(frame.file,face===1?sheet.file:oppositeSheet.file);
      assert.equal(frame.reflected,undefined);
      assert.ok(names.includes(action));
    }
    const commands=uid==='core__raiden'?{bladeRush:'attack',ripper:'guard',bladeParry:'guard'}:{iai:'attack',taunt:'guard'};
    for(const face of [1,-1])for(const [name,action] of Object.entries(commands)){
      const target=face===1?sheet:oppositeSheet,cell=target.cells[action],draw=[];
      const actor={id:uid.slice(6),costume:id,facing:face,health:10,vigilance:10,
        special:uid==='core__raiden'?'bladeRush':'iai',secondary:uid==='core__raiden'?'ripper':'taunt',
        backSpecial:uid==='core__raiden'?'bladeParry':undefined,attack:{name,t:2}};
      const c={save(){},restore(){},translate(){},scale(x){assert.ok(x>0);},
        drawImage(img,...args){draw.push([img.file,...args.slice(0,4)]);}};
      assert.ok(core.drawActor(c,actor,0,{},
        {getMove:()=>({startup:3,active:5,recovery:10,utility:action==='guard'?name:undefined})}));
      assert.deepEqual(draw,[[target.file,cell.x,cell.y,cell.w,cell.h]],id+' '+name+' '+face);
    }
  }
});

test('An unavailable opposite PNG cannot be declared ready while historical portraits remain usable',async()=>{
  for(const r of rows){
    const {renderer}=game(rows,r.oppositeSheet.file),options={costume:r.id};
    assert.equal(await renderer.whenReady(r.uid,options),false);
    assert.equal(renderer.status(r.uid,options).ready,false);
    assert.equal(await renderer.whenReady(r.uid,{...options,action:'idle',face:1}),true);
    assert.equal(await renderer.whenReady(r.uid,{...options,action:'idle',face:-1}),true);
  }
});

test('Missing, duplicate, crossed or truncated second directions retain the whole original static entry',()=>{
  const mutations=[
    links=>links.push(links[0]),
    links=>delete links[0].oppositeSheet,
    links=>links[0].oppositeSheet=links[1].oppositeSheet,
    links=>links[0].oppositeSheet.sha256=links[0].sheet.sha256,
    links=>delete links[0].oppositeSheet.cells.ko,
    links=>links[0].oppositeSheet.cells.ko=links[0].oppositeSheet.cells.hit,
    links=>links[0].oppositeSheet.cells.attack.pivot[1]=1.01,
    links=>links[0].sourceRect[0]++
  ];
  for(const change of mutations){
    const links=structuredClone(rows);change(links);
    const {renderer}=game(links),{uid,id}=rows[0];
    const original=renderer.getEntry(uid,{costume:id});
    assert.equal(renderer.getPlayableEntry(uid,{costume:id}),original);
    for(const row of rows.slice(1))assert.equal(renderer.getPlayableEntry(row.uid,{costume:row.id}).coverage,'action-frames');
  }
  const {renderer,archive}=game();
  for(const a of rows){
    for(const b of rows){
      if(a.id===b.id||a.uid!==b.uid)continue;
      const original=renderer.getEntry(a.uid,{costume:a.id});
      assert.equal(archive.supplement(original,b.id),original);
    }
  }
});
