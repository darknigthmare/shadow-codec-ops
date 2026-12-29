import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const uid='oc__parallaxe',id='ressac';
const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url));
const root=createContext({URL,console,setTimeout,clearTimeout});
function install(name){runInContext(read('src/cqc-'+name+'.js').toString(),root,{filename:name});}
for(const name of ['sprite-catalog','sprite-renderer','pass17-costumes','pass19-costume-request-data',
  'pass19-costumes','pass21-wardrobe-policy','pass19-native-origins','parallaxe-actions','parallaxe-maree','parallaxe-static-costumes'])install(name);
root.CQC_PASS21_WARDROBE_POLICY.install();
const renderer=root.CQC_COMBAT_SPRITES,plain=renderer.getEntry(uid);
install('parallaxe-ressac');
const f={uid,costume:id},entry=renderer.getEntry(uid,f);
test('The sea trials suit registers once in both games and keeps the original fighter intact',()=>{
  install('parallaxe-ressac');
  for(const name of ['unified-versus-v055','core-v032']){
    const html=read('modules/'+name+'.html').toString();
    assert.equal(html.split('src/cqc-parallaxe-ressac.js').length,2);
  }
  assert.equal(root.CQC_PASS19_COSTUMES.selectable(uid,id),true);
  assert.equal(root.CQC_PASS19_COSTUMES.selectable('core__snake',id),false);
  assert.equal(root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options.length,9);
  assert.equal(renderer.getEntry(uid),plain);
  assert.equal(entry.coverage,'action-frames');assert.equal(entry.mirror,false);
  assert.equal(entry.displayHeight,230);
  assert.equal(renderer.validateCostumeEntry(uid,entry),true);
});
test('Every unique authored cell has an independent rectangle in a verified transparent PNG',()=>{
  const files=new Map(),seen=new Set();
  for(const region of entry.nativeDirectionRegions.regions){
    const {file,sha256,rect:[x,y,w,h]}=region;
    if(!files.has(file)){
      const buffer=read(file);
      assert.equal(createHash('sha256').update(buffer).digest('hex'),sha256);
      assert.equal(buffer[25],6);
      files.set(file,[buffer.readUInt32BE(16),buffer.readUInt32BE(20)]);
    }
    const [width,height]=files.get(file);
    assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height,file);
    const key=[file,x,y].join('/');
    assert.ok(!seen.has(key));seen.add(key);
  }
  assert.equal(seen.size,86);
  assert.equal(files.size,11);
});
test('Jab and elbow have independent wind-up and recovery on both sides, with the original contact windows',()=>{
  const keys=new Set();
  for(const [side,actions] of [entry.actions,entry.oppositeActions].entries()){
    const directional={...entry,actions};
    for(const [slot,action,span,frames,contact] of [
      ['light','attack',[7,3,13],6,side?[525,34,486,458]:[12,33,487,459]],
      ['heavy','heavy',[16,5,28],8,side?[790,527,340,489]:[778,523,349,494]]
    ]){
      const poses=new Set(),length=span.reduce((s,n)=>s+n,0);
      assert.equal(actions[action].frames.length,frames);
      for(let t=0;t<length;t++){
        const i=t<span[0]?0:t<span[0]+span[1]?1:2;
        const phase=['startup','active','recovery'][i],start=[0,span[0],span[0]+span[1]][i];
        const pose={attackPhase:phase,animationActive:true,moveSlot:slot,phaseProgress:(t-start)/span[i],attackTime:t/60};
        const {frame}=renderer.selectFrame(directional,pose);
        const key=frame.file+'/'+frame.rect;
        assert.equal(frame.pivot[1],1-2/frame.rect[3]);
        assert.equal(String(frame.rect)===String(contact),i===1,slot+' at '+t);
        if(i===1)assert.equal(frame.file,'assets/ressac/'+(slot==='light'?'contact':side?'gauche':'droite')+'.png');
        if(/\/(direct|coude)\.png$/.test(frame.file)){
          keys.add(key);
          assert.equal(frame.rect[1]>=512,side===1,slot+' side');
        }
        poses.add(key);
      }
      assert.equal(poses.size,frames);
    }
  }
  assert.equal(keys.size,12);
});
test('Ten moves per side use the intended contact, aim and instrument cells',()=>{
  for(const [face,actions] of [[1,entry.actions],[-1,entry.oppositeActions]]){
    assert.equal(Object.keys(entry.actionMap).length,10);
    for(const [slot,action] of Object.entries(entry.actionMap)){
      for(const [tick,phase] of ['startup','active','recovery'].entries()){
        const selection=renderer.selectFrame({...entry,actions},{attackPhase:phase,animationActive:true,moveSlot:slot});
        const index=slot==='light'||slot==='heavy'?[0,3,4][tick]:tick;
        assert.deepEqual(selection.frame.rect,actions[action].frames[index].rect,slot+' '+phase);
      }
    }
    const m={slot:'specialForward',kind:'projectile',tag:'ballistic'};
    const origin=root.CQC_PASS19_NATIVE_ORIGINS.projectile({f,face},m);
    assert.equal(origin.sourceFile,'assets/ressac/balise.png');
    assert.ok(Math.abs(origin.forward-(face===1?219:218)*230/495)<.001);
    assert.ok(Math.abs(origin.height-397.5*230/495)<.001);
    assert.equal(origin.worldScaleApplied,false);
    assert.equal(root.CQC_PASS19_NATIVE_ORIGINS.projectile({f,face},{slot:'special',kind:'trap'}),null);
  }
});
test('The seven original designs and Ressac use 88 different sheets and 688 disjoint source drawings',()=>{
  const roster=root.CQC_PARALLAXE_STATIC_COSTUMES;
  assert.equal(roster.coverage,'action-frames');
  assert.deepEqual(Array.from(roster.ids).sort(),['cyborg','furry','metalgear','nextgen','survive','tuxedo','zombie']);
  const sheets=new Set(),digests=new Set(),all=new Set();
  for(const name of ['unified-versus-v055','core-v032']){
    const html=read('modules/'+name+'.html').toString();
    let previous=-1;
    for(const src of ['actions','maree','static-costumes','ressac']){
      const path='src/cqc-parallaxe-'+src+'.js';
      assert.equal(html.split(path).length,2,path);
      const index=html.indexOf(path);
      assert.ok(index>previous);previous=index;
    }
  }
  for(const costume of [...roster.ids,id]){
    const actor={uid,costume},sprite=renderer.getEntry(uid,actor);
    assert.ok(root.CQC_PASS19_COSTUMES.selectable(uid,costume));
    assert.ok(renderer.validateCostumeEntry(uid,sprite),costume);
    assert.equal(sprite.mirror,false);
    assert.equal(sprite.coverage,'action-frames');
    assert.equal(sprite.displayHeight,230);
    const groups=Object.groupBy(sprite.nativeDirectionRegions.regions,r=>r.file);
    assert.equal(Object.keys(groups).length,11);
    for(const [file,cells] of Object.entries(groups)){
      const buffer=read(file),sha=createHash('sha256').update(buffer).digest('hex');
      assert.ok(!sheets.has(file)&&!digests.has(sha));
      sheets.add(file);digests.add(sha);
      assert.equal(buffer[25],6);
      const width=buffer.readUInt32BE(16),height=buffer.readUInt32BE(20);
      for(const [i,{sha256,rect:[x,y,w,h]}] of cells.entries()){
        assert.equal(sha,sha256);
        assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,file);
        for(const {rect:[a,b,u,v]} of cells.slice(0,i))
          assert.ok(x>=a+u||x+w<=a||y>=b+v||y+h<=b,file+' '+i);
      }
    }
    const cells=sprite.nativeDirectionRegions.regions;
    for(const [face,actions] of [[1,sprite.actions],[-1,sprite.oppositeActions]]){
      const drawings=new Set(cells.filter(c=>c.face===face).map(c=>c.file+'/'+c.rect));
      const used=new Set(Object.values(actions).flatMap(a=>a.frames.map(c=>c.file+'/'+c.rect)));
      assert.equal(drawings.size,43);
      for(const drawing of drawings)all.add(drawing);
      assert.deepEqual(used,drawings,costume);
      assert.equal(new Set(actions.walk.frames.map(c=>c.file+'/'+c.rect)).size,4);
      assert.equal(Object.keys(sprite.actionMap).length,10);
      for(const [slot,action] of Object.entries(sprite.actionMap)){
        const sequence=new Set();
        for(const [i,phase] of ['startup','active','recovery'].entries()){
          const {frame}=renderer.selectFrame({...sprite,actions},{attackPhase:phase,animationActive:true,moveSlot:slot});
          const index=slot==='light'||slot==='heavy'?[0,3,4][i]:i;
          assert.equal(frame,actions[action].frames[index]);
          sequence.add(frame.file+'/'+frame.rect);
        }
        assert.ok(sequence.size>=2,costume+' '+slot);
      }
      const m={slot:'specialForward',kind:'projectile',tag:'ballistic'};
      const origin=root.CQC_PASS19_NATIVE_ORIGINS.projectile({f:actor,face},m);
      assert.equal(origin.sourceFile,actions.shoot.frames[1].file);
      assert.ok(Math.abs(origin.forward-(face===1?219:218)*230/495)<.001,costume);
      assert.ok(Math.abs(origin.height-397.5*230/495)<.001,costume);
      assert.equal(origin.worldScaleApplied,false);
    }
  }
  assert.equal(sheets.size,88);
  assert.equal(all.size,688);
});

test('Every Marée suit builds the jab and elbow on the original contact and uses the twelve new drawings only on its own side',()=>{
  const all=new Set();
  for(const costume of root.CQC_PARALLAXE_STATIC_COSTUMES.ids){
    const pages=root.CQC_PARALLAXE_MAREE[costume];
    const sprite=renderer.getEntry(uid,{uid,costume});
    for(const [side,actions] of [sprite.actions,sprite.oppositeActions].entries()){
      const directional={...sprite,actions},rear=side?'gauche':'droite';
      const contacts=[[pages.contact,side],[pages[rear],6]];
      const steps=[
        ['light',7,3,13,6],
        ['heavy',16,5,28,8]
      ];
      for(const [move,[slot,prep,active,rest,count]] of steps.entries()){
        const [sheet,index]=contacts[move],cell=sheet.cells[index].slice(0,4);
        const sequence=new Set();
        for(let t=0;t<prep+active+rest;t++){
          const strike=t>=prep&&t<prep+active;
          const [phase,local,duration]=t<prep?['startup',t,prep]:strike?['active',t-prep,active]:['recovery',t-prep-active,rest];
          const pose={attackPhase:phase,animationActive:true,moveSlot:slot,phaseProgress:local/duration,attackTime:t/60};
          const {frame}=renderer.selectFrame(directional,pose);
          assert.equal(frame.file===sheet.file&&String(frame.rect)===String(cell),strike,costume+' '+slot+' '+t);
          const key=frame.file+'/'+frame.rect;
          sequence.add(key);
          if(frame.file===pages.direct.file||frame.file===pages.coude.file){
            const [x,y,w,h]=frame.rect;
            assert.equal(y>=512,side===1);
            assert.ok(x>0&&x+w<1536&&y>512*side&&y+h<512*(side+1));
            assert.ok(frame.pivot[0]>=.25&&frame.pivot[0]<=.75);
            assert.equal(frame.pivot[1],1-2/h);
            all.add(key);
          }
        }
        assert.equal(sequence.size,count,costume+' '+slot);
      }
    }
  }
  assert.equal(all.size,84);
});

test('Codex paintings belong to an incarnation and a costume, including the second mechanical suits',()=>{
  install('pass17-codex-data');install('codex-portraits');
  const {lookup,crop}=root.CQC_CODEX_PORTRAITS;
  const {legacy,corrected}=root.CQC_PASS17_CODEX_DATA;
  assert.equal(Object.keys(legacy).length,354);
  assert.equal(Object.keys(corrected).length,8);
  for(const key of Object.keys(legacy)){
    assert.equal(lookup(key,'original'),corrected[key]||legacy[key],key);
    assert.equal(lookup(key,'unknown'),undefined);
  }
  const first='core__meryl_mgs1',second='core__meryl_mgs4';
  for(const look of ['original','metalgear']){
    const a=lookup(first,look),b=lookup(second,look);
    assert.ok(a&&b);assert.notDeepEqual(a,b);
  }
  for(const key of ['core__cunningham','core__pain','core__solid']){
    const extra=lookup(key,'oc-metalgear-collection');
    assert.match(extra.file,/quai-47\.webp$/);
    assert.notDeepEqual(lookup(key,'metalgear'),extra);
  }
  assert.equal(lookup('roster51__end_delta','oc-metalgear-atelier').row,1);
  const last=lookup('archive__xof_hospital_1984','oc-metalgear-atelier');
  assert.equal(last.cols,1);assert.equal(last.rows,1);
  assert.match(last.file,/quai-48\.webp$/);
  for(const item of [last,lookup(first,'metalgear'),lookup(first,'original')]){
    const size={naturalWidth:1254,naturalHeight:1254};
    const [x,y,w,h]=crop(item,size);
    assert.equal(w,h);assert.ok(w>200&&x>=0&&y>=0&&x+w<=size.naturalWidth&&y+h<=size.naturalHeight);
  }
  assert.equal(lookup(uid,'unregistered'),undefined);
  assert.equal(lookup('unknown','original'),undefined);
  assert.equal(lookup('unknown','metalgear'),undefined);
});

test('Both left-facing cyborg steps have a separate, complete source and share a floor',()=>{
  const scope=createContext({});
  runInContext(read('src/cqc-pass21-native-cyborg-costumes.js').toString(),scope);
  const {option}=scope.CQC_PASS21_NATIVE_CYBORG_COSTUMES.additions.find(row=>row.uid==='roster51__mantis_tts');
  const {oppositeActions,sourceFrameHeights}=option.sprite;
  const [a,b]=oppositeActions.walk.frames;
  assert.notEqual(a.file,b.file);
  assert.equal(oppositeActions.walk.fps,10);
  const png=read(b.file),[x,y,w,h]=b.rect;
  assert.equal(createHash('sha256').update(png).digest('hex'),b.sha256);
  assert.ok(x>0&&y>0&&x+w<png.readUInt32BE(16)&&y+h<png.readUInt32BE(20));
  assert.equal(a.pivot[1],1);assert.equal(b.pivot[1],1);
  assert.ok(Math.abs(a.rect[3]/sourceFrameHeights[a.file]-h/sourceFrameHeights[b.file])<.001);
  assert.equal(option.assetReview.mappedPhysicalPoseCount,31);
});

test('Only near-edge costumes receive a fixed Codex camera, independent of direction and command',()=>{
  install('codex-cadrages');
  const rows=Object.entries(root.CQC_CODEX_CADRAGES);
  assert.ok(rows.length>0);
  for(const [key,[scale,x,y]] of rows){
    assert.match(key,/^[a-z0-9_]+:[a-z0-9_-]+$/i);
    assert.ok(scale>0&&scale<=1&&Number.isFinite(x)&&Number.isFinite(y),key);
    assert.ok(scale<1||x!==0||y!==0,key);
  }
  const html=read('modules/roster-command-v053.html').toString();
  for(const name of ['portraits','cadrages']){
    const path='src/cqc-codex-'+name+'.js';
    assert.ok(html.includes(path)&&html.indexOf(path)<html.indexOf('src/cqc-codex-tenues.js'));
    assert.ok(!read('modules/unified-versus-v055.html').toString().includes(path));
  }
});

test('The eight full suits use all 288 directional drawings, keeping the previous footprint for each phase',()=>{
  install('pass19-versus-spatial');
  const space=root.CQC_PASS19_VERSUS_SPATIAL,extra=new Set();
  const expected=[
    ['light',7,3,13,'melee','strike',6],
    ['heavy',16,5,28,'melee','strike',8],
    ['low',13,4,24,'melee','strike',7],
    ['throw',9,2,35,'melee','grapple',7],
    ['special',30,1,27,'trap','snare',8],
    ['specialDown',12,1,18,'recallTrap','recovery',6],
    ['specialForward',18,1,29,'projectile','ballistic',9],
    ['specialBack',8,10,18,'mobility','movement',7],
    ['utility',22,1,28,'observe','recon',7],
    ['super',38,1,34,'trap','snare',12]
  ];
  let ticks=0,glow=0;
  for(const costume of [...root.CQC_PARALLAXE_STATIC_COSTUMES.ids,id]){
    const f={uid,costume},sprite=renderer.getEntry(uid,f);
    for(const [side,actions] of [sprite.actions,sprite.oppositeActions].entries()){
      const face=side?-1:1;
      const guard=actions.guard.frames[0],duck=actions.crouch.frames[0],idle=actions.idle.frames[0];
      const pick=(stem,i)=>sprite.nativeDirectionRegions.regions.filter(r=>r.face===face&&r.file.endsWith('/'+stem+'.png'))[i];
      const marker=pick('contact',2),scanner=pick('signal',1),long=pick('balise',2);
      const old={
        low:[duck,pick('balise',1),long],throw:[guard,pick('contact',1),duck],
        special:[duck,pick('appuis',1),marker],specialDown:[scanner,marker,guard],
        specialForward:[guard,pick('balise',0),guard],specialBack:[duck,actions.walk.frames[1],guard],
        utility:[marker,scanner,idle],super:[scanner,long,marker]
      };
      for(const [slot,startup,active,recovery,kind,tag,count] of expected){
        const used=new Set(),def={slot,startup,active,recovery,kind,tag,lowProfile:slot==='low'};
        const strike=old[slot]?.[1]||pick(slot==='heavy'?side?'gauche':'droite':'contact',slot==='heavy'?6:0);
        const key=frame=>frame.file+'#'+frame.rect.join(',');
        for(let t=0;t<startup+active+recovery;t++){
          const p={f,x:320,y:568,face,life:100,attack:{def,name:slot,t}};
          const {frame}=space.selectedSource(p,t,true);
          const phase=t<startup?0:t<startup+active?1:2;
          const where=costume+' '+face+' '+slot+' at '+t;
          if(old[slot])assert.equal(key(space.selectedSource(p,t,false).frame),key(old[slot][phase]),where);
          if(t===startup||phase===1&&slot!=='specialBack')assert.equal(key(frame),key(strike),where);
          if(slot==='specialForward'&&t>startup&&t<=startup+8){
            const [x,y,width,h]=frame.rect,[mx,my,angle]=frame.muzzle;
            assert.ok(x<mx&&mx<x+width&&y<my&&my<y+h,where);
            assert.ok(face*(mx-x-width/2)>0&&Math.abs(angle)<.45,where);
            glow++;
          }
          if(/\/(prise|capteur|affut)\.png$/.test(frame.file)){
            const [x,,w]=frame.rect;
            assert.equal(Math.floor((x+w/2)/384)%4>=2,side===1,where);
            extra.add(key(frame));
          }
          if(t>0)used.add(key(frame));
          ticks++;
        }
        assert.equal(used.size,count,costume+' '+face+' '+slot);
      }
    }
  }
  assert.equal(ticks,7296);
  assert.equal(glow,128);
  assert.equal(extra.size,288);
});
