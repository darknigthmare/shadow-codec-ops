import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const uid='core__quiet',page='assets/talon/quiet-heel.png';
const move={slot:'heavy',kind:'melee',level:'mid',tag:'strike',startup:14,active:5,recovery:24,reach:128};
const publicFile=name=>readFileSync(new URL('../public/cqc/'+name,import.meta.url));
const profiles=[
  ["core__quiet","quiet",[675.5,520.5],[1099.5,518.5]],
  ["core__raiden_mgs2","raiden",[692.5,492.5],[1104.5,494.5]],
  ["core__venus","venus",[685.5,502.5],[1121.5,503.5]],
  ["core__ocelot","ocelot",[670.5,518.5],[1131.5,519.5]],
  ["core__eva_mgs3","eva",[668.5,518.5],[1094.5,519.5]],
  ["core__raikov_mgs3","raikov",[672.5,518.5],[1101.5,518.5]]
];
const pool=vm.createContext({});
for(const name of ['sprite-catalog','pass18-sprite-catalog'])
  vm.runInContext(publicFile('src/cqc-'+name+'.js').toString(),pool);
const catalog=pool.CQC_COMBAT_SPRITE_CATALOG;
const data={...catalog,entries:Object.fromEntries(profiles.map(([key])=>[key,catalog.entries[key]]))};
function boot(){
  const requested=[],io={fault:null};
  class Image{
    set src(url){
      if(!url)return;
      this.url=url;
      const optional=url.endsWith(page);
      requested.push(url);
      const fault=optional&&io.fault;
      const bytes=publicFile(new URL(url).pathname.slice(1));
      const [w,h]=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
      this.naturalWidth=fault==='width'?972:w;
      this.naturalHeight=h;
      if(fault==='load')this.onerror();
      else this.onload();
    }
    decode(){return io.fault==='decode'&&this.url.endsWith(page)?Promise.reject(new Error('decode')):Promise.resolve();}
  }
  const env=vm.createContext({Image,URL,CQC_COMBAT_SPRITE_CATALOG:structuredClone(data)});
  for(const name of ['sprite-renderer','frappe','talon','frappe-reperes','enchainement','enchainement-poses']){
    const file='src/cqc-'+name+'.js';
    vm.runInContext(publicFile(file).toString(),env,{filename:file});
  }
  const R=env.CQC_COMBAT_SPRITES,T=env.CQC_TALON,F=env.CQC_FRAPPE;
  const entry=R.getPlayableEntry(uid);
  assert.ok(entry);
  return {env,T,R,F,entry,requested,io};
}
function at(t,extra={}){
  const phase=t<14?'startup':t<19?'active':'recovery',first=t<14?0:t<19?14:19;
  return {animationActive:true,attack:true,attackPhase:phase,phaseProgress:(t-first)/move[phase],
    attackTime:t/60,actionTime:t/60,time:t/60,moveSlot:'heavy',moveTag:'strike',moveKind:'melee',
    versusMove:move,nativeSpriteMotion:{},...extra};
}
function side(entry,face){
  return face===entry.facing?entry:{...entry,actions:entry.oppositeActions};
}
test('Talon · both cameras read six separate drawings at the original 14/5/24 clock',()=>{
  const {R,T,F}=boot();
  for(const [uid,name] of profiles){
    const entry=R.getPlayableEntry(uid),page='assets/talon/'+name+'-heel.png',img=publicFile(page);
    const ref=T.page(entry);
    assert.equal(ref.file,page);
    assert.equal(createHash('sha256').update(img).digest('hex'),ref.sha256);
    assert.deepEqual([img.readUInt32BE(16),img.readUInt32BE(20)],[1448,1086]);
    const all=new Set();
    for(const face of [1,-1]){
      assert.equal(F.material({uid},'heavy','strike',face),'boot');
      const source=side(entry,face),seen=new Set();
      for(let t=0;t<43;t++){
        const s=R.selectFrame(source,at(t));
        const inside=t>=4&&t<33;
        assert.equal(!!s.heel,inside);
        if(!inside)continue;
        assert.ok(s.fallback?.frame&&s.fallback.frame.file!==page);
        const {file,rect,pivot}=s.frame,[x,y,w,h]=rect;
        assert.equal(file,page);
        assert.ok(x>=0&&y>=0&&x+w<=1448&&y+h<=1086);
        assert.ok(pivot[1]>.95&&pivot[1]<=1);
        assert.equal(s.heel.item.face,face);
        assert.equal(s.index===3,t>=14&&t<19);
        seen.add(rect.join());all.add(rect.join());
      }
      assert.equal(seen.size,6);
    }
    assert.equal(all.size,12);
  }
});
test('Talon · calm mode keeps a separate still for preparation, extension and return',()=>{
  const {R,entry,T}=boot();
  for(const face of [1,-1])for(let t=0;t<43;t++){
    const source=side(entry,face);
    const calm=R.selectFrame(source,at(t,{reducedMotion:true}));
    const held=T.select(source,at(t),{frame:{}},()=>false);
    assert.deepEqual(calm.frame,held.frame);
    assert.equal(calm.index,t<14?1:t<19?3:4);
    assert.equal(calm.heel.body,0);
    assert.equal(calm.heel.leg,0);
  }
});
test('Talon · incarnation, costume, other moves and interruptions keep their own drawings',()=>{
  const {T,entry}=boot(),base={frame:{}},on=()=>true;
  for(const diff of [{uid:'another'},{costumeParts:{}},{pixelArt:true},{review:{status:'archive'}},
    {archiveActionFrame:{}},{costumeConcept:{}},{actions:{heavy:{frames:[{},{sha256:'other'}]}}}]){
    const alt={...entry,...diff};
    assert.equal(T.page(alt),undefined);
    assert.equal(T.select(alt,at(15),base,on),base);
  }
  for(const diff of [{hit:true},{jump:true},{ko:true},{getup:true},{defeated:true},{animationActive:false},
    {moveSlot:'low'},{cadenceCore:true},{ritual:true},{phaseProgress:1},{phaseProgress:NaN},
    {versusMove:{...move,tag:'blade'}},{versusMove:{...move,recovery:23}}]){
    assert.equal(T.select(entry,at(15,diff),base,on),base);
  }
  assert.equal(T.page(entry,{costume:'nextgen'}),undefined);
  assert.equal(T.page(entry,{action:'idle'}),undefined);
});
function surface(){
  const recorded=[],matrices=[];
  let matrix=[1,0,0,1,0,0];
  const ctx={recorded,matrices,globalAlpha:1,canvas:{width:840,height:780},
    save(){matrices.push(matrix);},restore(){matrix=matrices.pop();},
    getTransform(){const [a,b,c,d,e,f]=matrix;return {a,b,c,d,e,f};},
    setTransform(...p){matrix=p;},
    transform(i,j,k,l,x,y){
      const [a,b,c,d,e,f]=matrix;
      matrix=[a*i+c*j,b*i+d*j,a*k+c*l,b*k+d*l,a*x+c*y+e,b*x+d*y+f];
    },
    scale(x,y){this.transform(x,0,0,y,0,0);},
    translate(x,y){this.transform(1,0,0,1,x,y);},
    rotate(r){const c=Math.cos(r),s=Math.sin(r);this.transform(c,s,-s,c,0,0);},
    drawImage(img,...rect){recorded.push({url:img.url,rect,matrix});},
    beginPath(){},moveTo(){},lineTo(){},rect(){},closePath(){},clip(){},stroke(){},fill(){},quadraticCurveTo(){}
  };
  return ctx;
}
test('Talon · retain both sides in a match, no extra download for a portrait, retry the optional page alone',async()=>{
  for(const fault of ['width','load','decode']){
    const {R,requested,io}=boot(),c=surface();
    assert.equal(await R.whenReady(uid,{action:'idle'}),true);
    assert.ok(!requested.some(x=>x.endsWith(page)));
    io.fault=fault;
    assert.equal(await R.whenReady(uid),true);
    assert.equal(R.retainFighters([{uid}]),new Set(requested).size);
    assert.equal(R.draw(c,{uid},420,600,1,1,at(14)),true);
    assert.ok(c.recorded.length&&!c.recorded.some(q=>q.url.endsWith(page)));
    const n=requested.length;
    io.fault=null;
    assert.equal(await R.whenReady(uid,{retry:true}),true);
    assert.equal(requested.length,n+1);
    assert.ok(requested.at(-1).endsWith(page));
    for(const face of [1,-1]){
      const normal=surface();
      assert.equal(R.draw(normal,{uid},420,600,face,1,at(14)),true);
      assert.ok(normal.recorded.length===3&&normal.recorded.every(q=>q.url.endsWith(page)));
    }
    assert.equal(R.retainFighters([]),0);
  }
});
test('Talon · the wind trace follows the active heel under the actual duel clock in either direction',async()=>{
  const {env,R,F,entry}=boot();
  env.window=env;
  for(const name of ['pass19-world-scale','pass19-versus-spatial','pass8-combat-engine',
    'styles-core','styles-archives','styles-renforts','styles-npc','styles-extra','styles']){
    vm.runInContext(publicFile('src/cqc-'+name+'.js').toString(),env);
  }
  const E=env.CQCCombat048Pass8,space=env.CQC_PASS19_VERSUS_SPATIAL;
  space.registerRenderer(space.rendererContract);
  const html=publicFile('modules/unified-versus-v055.html').toString();
  const fighters=JSON.parse(html.split('const FIGHTERS=')[1].split('];')[0]+']');
  env.CQC_STYLES.install(fighters);
  for(const [uid,name,right,left] of profiles){
    const fighter=fighters.find(f=>f.uid===uid);
    assert.ok(fighter,name);
    assert.equal(await R.whenReady(uid),true);
    for(const face of [-1,1])for(const reducedMotion of [false,true]){
      const s=E.create(fighter,fighter,{training:true,freeMeter:true,freeResource:true});
      const side=face>0?0:1,p=side?s.b:s.a;
      const points=[];
      for(let i=0;i<43;i++){
        const inputs=[E.empty(),E.empty()];if(!i)inputs[side].slot='heavy';
        E.step(s,inputs);
        if(!p.attack)break;
        const a=p.attack,hb=E.hitbox(p);
        const opts=at(a.t,{reducedMotion,versusMove:a.def,versusAttack:a});
        const c=surface(),ink=surface();
        let point;
        ink.setTransform=(...args)=>{if(args[4]||args[5])point=args.slice(4);};
        const scale=1.12*env.CQC_PASS19_WORLD_SCALE.height(p.f).ratio;
        assert.equal(R.draw(c,p.f,p.x,p.y,face,scale,opts),true,uid+'/'+face+'/'+a.t);
        assert.equal(c.matrices.length,0);
        assert.equal(F.draw(ink,opts.nativeSpriteMotion,{reducedMotion}),!!hb,uid+'/'+face+'/'+a.t);
        if(!hb)continue;
        const [x,y]=point;
        assert.ok(x>=hb.x&&x<=hb.x+hb.w&&y>=hb.y&&y<=hb.y+hb.h,JSON.stringify({face,x,y,hb,scale}));
        // The final contact in the parade kick is straight, without a thigh cut.
        const straight=uid==='core__raikov_mgs3'&&a.t===18;
        const [m,n,q,r,b,d]=c.recorded[reducedMotion||straight?0:1].matrix;
        const [px,py]=face>0?right:left;
        assert.ok(Math.hypot(m*px+q*py+b-x,n*px+r*py+d-y)<1e-6);
        points.push([x-p.x,y-p.y].map(t=>t.toFixed(5)).join());
        assert.deepEqual(E.hitbox(p),hb);
      }
      assert.equal(points.length,5);
      assert.equal(new Set(points).size,reducedMotion?1:3);
    }
  }
});
test('Slider · a tiny fairing keeps its tip lit without growing the arc or changing its mounting',()=>{
  const {F}=boot();
  const sheet={rect:[0,0,200,200],pivot:[.5,1],sha256:'probe'};
  F.register([[['low','strike',1,19]]],[['probe','original','probe',[0,0,200,200,1,'L','gear',0,140,130,0]]]);
  for(const zoom of [.31,.37,.67,1,1.8]){
    const target=surface(),ink=surface(),motion={};
    const reader=F.reader(sheet,{...at(14),moveSlot:'low',nativeSpriteMotion:motion},'probe');
    target.translate(390,400);
    target.scale(zoom,zoom);
    reader(target,'L',-100,-200,200,200);
    const history=[];
    ink.stroke=function(){history.push({transform:this.getTransform(),width:this.lineWidth});};
    assert.ok(F.draw(ink,motion));
    const {transform:m,width}=history[0];
    assert.ok(Math.abs(m.e-390-40*zoom)<1e-6&&Math.abs(m.f-400+70*zoom)<1e-6);
    assert.ok(zoom*width>=1);
    assert.equal(history.length,zoom<.64?6:5);
    assert.equal(ink.matrices.length,0);
  }
});
test('Talon · the published Versus loads the footwear cue before the base sheet registry',()=>{
  const html=publicFile('modules/unified-versus-v055.html').toString();
  const files=Array.from(html.matchAll(/<script [^>]*src="\.\.\/src\/([^"]+)"/g),m=>m[1]);
  const order=['cqc-frappe.js','cqc-talon.js','cqc-frappe-reperes.js'].map(x=>files.indexOf(x));
  assert.ok(order[0]>=0&&order[0]<order[1]&&order[1]<order[2]);
  assert.equal(files.filter(x=>x==='cqc-talon.js').length,1);
});
test('Appuis · three officer poses keep their axis between boots without mutating the admitted catalogue',()=>{
  const uid='core__raikov_mgs3';
  const {R,env}=boot();
  const raw=env.CQC_COMBAT_SPRITE_CATALOG.entries[uid],live=R.getPlayableEntry(uid);
  assert.equal(R.getEntry(uid),raw);
  assert.equal(R.getEntry(uid,{costume:'original'}),raw);
  assert.equal(R.getPlayableEntry(uid,{costume:'original'}),live);
  assert.notEqual(raw,live);
  const review=[['actions','idle',0,0.107143,77],['actions','attack',0,0.087558,110],
    ['oppositeActions','walk',0,0.211712,120]];
  for(const [side,key,index,old,x]of review){
    const source=raw[side][key].frames[index],frame=live[side][key].frames[index];
    assert.equal(source.pivot[0],old);
    assert.deepEqual(frame.rect,source.rect);
    assert.equal(frame.sha256,source.sha256);
    assert.equal(frame.pivot[1],source.pivot[1]);
    assert.ok(Math.abs(frame.pivot[0]*frame.rect[2]-x)<1e-6);
    for(const action of Object.values(live[side]))for(const f of action.frames)
      if(String(f.rect)===String(frame.rect))assert.equal(f.pivot[0],frame.pivot[0]);
  }
  assert.equal(live.actions.guard.frames[0],raw.actions.guard.frames[0]);
  const replacement=structuredClone(raw);
  replacement.actions.idle.frames[0].pivot[0]=0.5125;
  replacement.oppositeActions.walk.frames[0].sha256='a'.repeat(64);
  const changed=env.CQC_COMBAT_SPRITE_CATALOG;
  R.configure({...changed,entries:{...changed.entries,[uid]:replacement}});
  const next=R.getPlayableEntry(uid);
  assert.equal(R.getEntry(uid),replacement);
  assert.notEqual(next,live);
  assert.equal(next.actions.idle.frames[0].pivot[0],0.5125);
  assert.equal(next.oppositeActions.walk.frames[0].pivot[0],0.211712);
});
