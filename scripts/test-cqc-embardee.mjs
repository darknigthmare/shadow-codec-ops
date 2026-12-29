import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const root=new URL('../public/cqc/',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const env=vm.createContext({console,crypto,URL,TextEncoder,TextDecoder,Uint8Array,
  AbortController,setTimeout,clearTimeout,queueMicrotask});
env.window=env;
const run=file=>vm.runInContext(read('src/'+file),env,{filename:file});
const html=read('modules/unified-versus-v055.html');
let loading=false;
for(const [,file]of html.matchAll(/<script [^>]*src="\.\.\/src\/([^"]+)"/g)){
  if(file==='cqc-machine-parts-renderer-v1.js')loading=true;
  if(!loading)continue;
  if(file==='cqc-pass18-machine-bridge.js')env.module={exports:{}};
  run(file);
  if(file==='cqc-pass18-machine-bridge.js')break;
}
let frame;
const registry={ready:()=>true,status:()=>({state:'ready'}),
  draw(_ctx,_id,pose){frame=pose;return true;}};
const F=env.CQC_PASS18_MACHINES=env.module.exports.createBridge({registry,disableLifecycleListeners:true});
delete env.module;
for(const file of ['pass19-world-scale','pass19-versus-spatial','pass8-combat-engine',
  'pass19-roster-additions-v2','pass19-combat-additions','pass28-hammerhead-actions',
  'styles-core','styles-archives','styles-renforts','styles-npc','styles-extra','styles'])run('cqc-'+file+'.js');
const E=env.CQCCombat048Pass8,space=env.CQC_PASS19_VERSUS_SPATIAL;
space.registerRenderer(space.rendererContract);
const fighters=JSON.parse(html.split('const FIGHTERS=')[1].split('];')[0]+']');
fighters.push(...env.CQC_PASS19_COMBAT_ADDITIONS.prepare(fighters));
env.CQC_PASS28_HAMMERHEAD_ACTIONS.applyRoster(fighters);
env.CQC_STYLES.install(fighters);
const parts=env.CQC_MACHINE_PARTS,catalog=parts.normalizeCatalog(env.CQC_MACHINE_PARTS_CATALOG);
const ctx={save(){},restore(){},translate(){},scale(){},transform(){}};
const box={x:0,y:0,width:840,height:780,padding:64};

// One opaque source pixel on the striking surface of each drawing, left
// then right. Follow that same pixel for the entire contact, including
// the last active tick of a travelling move. No atlas extent is used.
const legs=['heavy','low'],arms=['light',...legs],finger='manipulator_near_finger_native';
const cases=[
  ['core__khamsin',['near_foot',785,446],['far_foot',2090,376],['specialForward']],
  ['completion__gekko_mgs4',['near_foot',720,567],['far_foot',898,932]],
  ['pass19__gekko_mgr',['near_foot',709,685],['near_foot',955,650]],
  ['pass19__gekko_missile_mgs4',['near_foot',692,627],['near_foot',966,640]],
  ['archive__dwalker',['near_foot',777,542],['far_foot',940,986],legs],
  ['archive__walker_gear',['near_foot',830,507],['far_foot',1025,955],legs],
  ['completion__dwarf_gekko_mgs4',['arm2_hand',869,1083],['arm2_hand',869,1083],arms],
  ['pass19__dwarf_gekko_humanoid_mgr',['near_foot',241,1267],['near_foot',98,1288]],
  ['pass19__dwarf_gekko_trenchcoat_mgs4',['near_lower',455,1287],['near_lower',496,1196]],
  ['completion__mk2_mgs4',[finger,706,1177],[finger,1468,329],arms],
  ['completion__mk3_mgs4',[finger,694,1169],[finger,1469,298],arms],
  ['pass19__hammerhead_mgr',['gun',790,668],['gun',1252,695],[...arms,'specialForward','super']]
];
const point=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const gap=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1]);
function source(p,x,y){
  const u=(x-p.rect[0]-p.pivot[0])*p.imageScale,v=(y-p.rect[1]-p.pivot[1])*p.imageScale;
  const r=p.textureRotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  return point(p.matrix,u*c-v*s,u*s+v*c);
}
function supports(uid,face,pose){
  if(uid.includes('hammerhead'))return [];
  if(uid.includes('trenchcoat'))return [source(pose.get('far_lower'),...(face>0?[1130,1240]:[1004,1343]))];
  const names=uid==='completion__dwarf_gekko_mgs4'?['arm0_hand','arm1_hand']:['near_foot','far_foot'];
  return names.map(key=>(pose.get(key)||pose.get(key+'_other')).matrix.slice(4));
}

for(const [uid,left,right,keys]of cases)test(uid+' • appuis et contact dans les deux sens',()=>{
  const fighter=fighters.find(f=>f.uid===uid),moves=fighter.combat.moves;
  const slots=keys||Object.keys(moves).filter(key=>moves[key].kind==='melee');
  assert.ok(slots.length);
  for(const face of [-1,1])for(const name of slots)for(const reducedMotion of [false,true]){
    const machine=catalog.get(F.physical(fighter,face)),slot=face>0?0:1,m=moves[name];
    const s=E.create(fighter,fighter,{training:true,freeMeter:true,freeResource:true});
    const p=slot?s.b:s.a;
    const supportStrike=uid==='completion__dwarf_gekko_mgs4'&&reducedMotion;
    const [part,u,v]=supportStrike?(face>0?['arm1_hand',942,834]:['arm0_hand',919,589]):face>0?right:left;
    p.meter=100;p.r=['heat','cost'].includes(fighter.combat.resource.kind)?0:fighter.combat.resource.max;
    const floor=supports(uid,face,parts.pose(machine,F.inspectPlayablePose(fighter,face,1.12,{action:'idle',frame:0})));
    const stamps=new Set();
    let previous,feet,held;
    for(let i=0;i<m.startup+m.active+m.recovery+30;i++){
      const inputs=[E.empty(),E.empty()];if(!i)inputs[slot]={...inputs[slot],slot:name};
      E.step(s,inputs);
      if(!p.attack)break;
      assert.equal(p.attack.name,name);
      const {t}=p.attack,label=machine.id+'/'+name+'/'+t+(reducedMotion?'/réduit':''),hb=E.hitbox(p);
      const options={...space.poseFor(p,s.frame),versusMove:m,versusAttack:p.attack,reducedMotion};
      assert.ok(F.drawPlayable(ctx,fighter,p.x,p.y,face,1.12,options));
      assert.equal(t,p.attack.t);assert.deepEqual(E.hitbox(p),hb);
      const basis=frame.detachmentBasis,rig=parts.pose(machine,frame);
      assert.ok(!frame.pass34LightMotion?.legs.some(l=>l.clamped),label);
      const contact=supports(uid,face,rig).map(([x,y],j)=>Math.abs(y-floor[j][1])<1e-5?point(basis,x,y):null);
      if(feet&&feet.length)assert.ok(contact.some((a,j)=>a&&feet[j]&&gap(a,feet[j])<1e-5),'glissement '+label);
      feet=contact;
      for(const [key,q]of rig){
        if(!q.visible)continue;
        const a=q.matrix,b=previous?.get(key).matrix;
        assert.ok(Math.abs(a[0]*a[3]-a[1]*a[2]-1)<1e-7,label+' '+key);
        if(b)assert.ok(a[0]*b[0]+a[1]*b[1]>Math.cos(.60),label+' '+key);
      }
      previous=rig;
      if(!hb)continue;
      stamps.add(t);
      const q=rig.get(part),pin=source(q,u+.5,v+.5),[x,y]=point(basis,...pin);
      assert.ok(q.visible&&x>=hb.x&&x<=hb.x+hb.w&&y>=hb.y&&y<=hb.y+hb.h,'hors contact '+label);
      if(reducedMotion){
        held??=pin;
        assert.ok(gap(pin,held)<1e-6,'contact instable '+label);
        if(supportStrike)assert.ok(Math.abs(frame.support.joints.arm2_upper.rotation)<10);
      }
      const dossier={face,reducedMotion,time:t/60,moveSlot:name,moveKind:m.kind,moveTag:m.tag,
        attack:true,versusMove:m,attackTime:t/60,animationActive:true,attackPhase:'active',
        actionTime:(t-m.startup)/60,phaseProgress:(t-m.startup)/m.active};
      assert.ok(F.drawFitted(ctx,uid,box,face,dossier));
      const fitted=source(parts.pose(machine,frame).get(part),u+.5,v+.5);
      assert.ok(gap(pin,fitted)<1e-5,'Codex '+label);
    }
    assert.equal(stamps.size,m.active,machine.id+'/'+name);
  }
});

test('Une machine qui bloque la charge ne fait pas patiner le pied porteur',()=>{
  for(const uid of ['completion__gekko_mgs4','pass19__gekko_mgr','core__khamsin']){
    const fighter=fighters.find(f=>f.uid===uid);
    const moves=Object.values(fighter.combat.moves).filter(m=>m.kind==='melee'&&m.travel&&(uid!=='core__khamsin'||m.slot==='specialForward'));
    assert.ok(moves.length);
    for(const m of moves)for(const face of [-1,1])for(const reducedMotion of [false,true])for(const gap of [0,.5]){
      const machine=catalog.get(F.physical(fighter,face)),slot=face>0?0:1;
      const s=E.create(fighter,fighter,{training:true,freeMeter:true,freeResource:true});
      const p=slot?s.b:s.a;
      p.meter=100;p.r=['heat','cost'].includes(fighter.combat.resource.kind)?0:fighter.combat.resource.max;
      const a=E.box(s.a),b=E.box(s.b),close=(b.x-a.x-a.w-gap*m.travel)/2;
      s.b.x-=close;s.a.x+=close;
      const origin=p.x,stamps=new Set();
      const rear=uid!=='pass19__gekko_mgr'&&face>0?'near':'far';
      let planted;
      for(let i=0;i<m.startup+m.active+m.recovery+30;i++){
        const inputs=[E.empty(),E.empty()];if(!i)inputs[slot].slot=m.slot;
        E.step(s,inputs);
        if(!p.attack)break;
        const t=p.attack.t;
        if(t>m.startup+m.active)break;
        const options={...space.poseFor(p,s.frame),versusMove:m,versusAttack:p.attack,reducedMotion};
        const before=JSON.stringify(p.attack);
        assert.ok(F.drawPlayable(ctx,fighter,p.x,p.y,face,1.12,options));
        assert.equal(JSON.stringify(p.attack),before);
        const rig=parts.pose(machine,frame);
        const ankle=rig.get(rear+'_foot')||rig.get(rear+'_foot_other');
        const foot=point(frame.detachmentBasis,ankle.matrix[4],ankle.matrix[5]);
        planted??=foot;
        assert.ok(Math.hypot(planted[0]-foot[0],planted[1]-foot[1])<1e-5,m.id+'/'+face+'/'+t);
        if(E.hitbox(p))stamps.add(t);
      }
      assert.equal(stamps.size,m.active);
      assert.ok(Math.abs(p.x-origin)<m.travel*m.active);
    }
  }
});

// Reuse the production rig and engine above. The canvas below records
// the effect's origin *after* the renderer has restored the camera.
run('cqc-frappe-machines.js');
const witness=env.CQC_FRAPPE_MACHINES;
function canvas(){
  const ink=[],stack=[];
  let m=[1,0,0,1,0,0];
  const set=(...n)=>{assert.ok(n.every(Number.isFinite));m=n;};
  return {ink,canvas:{width:1280,height:720},globalAlpha:1,
    getTransform(){const [a,b,c,d,e,f]=m;return {a,b,c,d,e,f};},
    save(){stack.push([m,this.globalAlpha]);},
    restore(){[m,this.globalAlpha]=stack.pop();},
    transform(a,b,c,d,x,y){
      set(m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,...point(m,x,y));
    },
    setTransform:set,translate(x,y){this.transform(1,0,0,1,x,y);},
    scale(x,y){this.transform(x,0,0,y,0,0);},
    rotate(a){const s=Math.sin(a),c=Math.cos(a);this.transform(c,s,-s,c,0,0);},
    beginPath(){},clip(){},moveTo(){},rect(){},arc(){},lineTo(){},quadraticCurveTo(){},closePath(){},
    stroke(){ink.push([m[4],m[5],this.lineWidth,this.globalAlpha,this.strokeStyle]);},
    fill(){},fillRect(){},ellipse(){},setLineDash(){}
  };
}
test('Le sillage reste sur le contact de chaque caméra après restauration du canevas',()=>{
  let total=0;
  for(const uid of [...cases.map(row=>row[0]),'pass19__gekko_suicide_mgs4']){
    const fighter=fighters.find(f=>f.uid===uid);
    for(const [name,m]of Object.entries(fighter.combat.moves)){
      if(m.kind!=='melee'||m.level==='throw'||uid==='core__khamsin'&&name!=='specialForward')continue;
      for(const face of [-1,1])for(const reducedMotion of [false,true]){
        const s=E.create(fighter,fighter,{training:true,freeMeter:true,freeResource:true});
        const side=face>0?0:1,p=side?s.b:s.a;
        p.meter=100;p.r=['heat','cost'].includes(fighter.combat.resource.kind)?0:fighter.combat.resource.max;
        let stamps=0;
        for(let i=0;i<m.startup+m.active+3;i++){
          const inputs=[E.empty(),E.empty()];if(!i)inputs[side].slot=name;
          E.step(s,inputs);
          if(!p.attack)break;
          const hb=E.hitbox(p);
          if(!hb&&p.attack.t!==m.startup-1&&p.attack.t!==m.startup+m.active)continue;
          const token={};
          const options={...space.poseFor(p,s.frame),versusMove:m,versusAttack:p.attack,
            nativeSpriteMotion:token,reducedMotion};
          const c=canvas(),before=c.getTransform(),ink=canvas();
          const label=uid+'/'+name+'/'+face+'/'+p.attack.t;
          assert.ok(F.drawPlayable(c,fighter,p.x,p.y,face,1.12,options),label);
          assert.deepEqual(c.getTransform(),before,label);
          const view={reducedMotion,toX:x=>x,toY:y=>y};
          assert.equal(witness.draw(ink,token,view,p),!!hb,label);
          if(!hb)continue;
          assert.deepEqual(ink.getTransform(),before);
          const [x,y]=ink.ink[0];
          assert.ok(x>=hb.x&&x<=hb.x+hb.w&&y>=hb.y&&y<=hb.y+hb.h,label);
          const again=canvas();
          assert.ok(witness.draw(again,token,view,p));
          assert.deepEqual(again.ink,ink.ink);
          assert.equal(witness.draw(c,{},view,p),false);
          assert.deepEqual(E.hitbox(p),hb);
          stamps++;
        }
        assert.equal(stamps,m.active,uid+'/'+name);
        total+=stamps;
      }
    }
  }
  assert.equal(total,1508);
});

test('Les fils et les arcs partent de la plaque peinte et exigent un volume actif',()=>{
  const rig=catalog.get('patriot_jd_authored_vr');
  const nativeSpriteMotion={},token={nativeSpriteMotion,face:1,attackPhase:'active',moveSlot:'light',
    phaseProgress:.4,versusMove:{kind:'melee',active:3},origin:[0,0]};
  const a=canvas();
  a.setTransform(.96,.15,-.15,.96,500,500);
  const c=canvas(),view={toX:x=>x,toY:y=>y},volume={x:550,y:302,w:100,h:115};
  assert.ok(witness.capture(a,token,rig,parts));
  assert.equal(witness.draw(c,nativeSpriteMotion,view,{},null),false);
  assert.ok(witness.draw(c,nativeSpriteMotion,view,{},volume));
  const mask=parts.pose(rig,token).get('network_projection');
  const expected=point([.96,.15,-.15,.96,500,500],...source(mask,403.5,295.5));
  assert.ok(gap(c.ink[0],expected)<1e-6);
  assert.equal(witness.capture(a,{...token,attackPhase:'recovery'},rig,parts),false);
  assert.equal(witness.capture(a,{...token,moveSlot:'constructor'},rig,parts),false);
  assert.equal(witness.capture(a,{...token,hit:true},rig,parts),false);
});

test('Les particules et la lumière de la sonde respectent les options et le mouvement réduit',()=>{
  const rig=catalog.get('patriot_jd_authored_vr');
  const nativeSpriteMotion={},pose={nativeSpriteMotion,face:1,attackPhase:'active',moveSlot:'heavy',
    phaseProgress:.4,versusMove:{kind:'melee',active:4},origin:[0,0]};
  assert.ok(witness.capture(canvas(),pose,rig,parts));
  function paint(options,quality){
    const c=canvas(),view={toX:x=>x,toY:y=>y,...options};
    let halos=0;
    c.createRadialGradient=()=>{halos++;return {addColorStop(){}};};
    assert.ok(witness.draw(c,nativeSpriteMotion,view,{}, {x:270,y:91,w:110,h:120},quality));
    return {halos,lines:c.ink.length};
  }
  const full=paint({}),off=paint({},{spray:false,lights:false}),reduced=paint({reducedMotion:true});
  assert.equal(full.halos,2);
  assert.equal(off.halos+reduced.halos,0);
  assert.ok(full.lines>off.lines&&off.lines>=reduced.lines);
  assert.deepEqual(paint({noFlash:true}),reduced);
});
