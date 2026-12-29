import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const core=read('modules/core-v032.html');
const h=createContext({setTimeout,clearTimeout});
h.window=h;
for(const name of ['original-fighters-reprise','pass8-combat-engine','pass18-vfx-catalog',
  'pass19-new-vfx-catalog','pass18-vfx-bridge','projectile-flight','impacts',
  'pass43-venom-native-contact-v1','pass44-venom-native-contact-v1']){
  runInContext(read('src/cqc-'+name+'.js'),h);
}
const F=h.CQC_PROJECTILE_FLIGHT,V=h.CQC_PASS18_VFX,I=h.CQC_IMPACTS;
runInContext(core.match(/const PW_AI_IDS=.*$/m)[0]+'\n'+
  core.slice(core.indexOf('const ACID_CARDS = '),core.indexOf('/** Large encounters'))+
  ';globalThis.E={ROSTER,createDuelMatch,getMove,hurtbox,stepMatch,beginMove};',h);
const E=h.E,renderer=core.slice(core.indexOf('  const contactTypes='),core.indexOf('  // Geometric stage studies.'));
const open=()=>runInContext('(()=>{let visualTime=0,flash=0,shake=0,lastEvent=-1,fx=[],marks=[];\n'+renderer+'\nreturn{update,get fx(){return fx}};})()',h);
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' ≠ '+b);
function duel(id,opp,gap,side){
  const s=E.createDuelMatch({mode:'training',externalDummy:true,trainingHealthRecovery:false,seed:1964,
    player:side?opp:id,opponent:side?id:opp});
  const a=s.fighters[side],b=s.fighters[1-side],face=side?-1:1;
  a.x=640-gap*.5*face;b.x=640+gap*.5*face;a.facing=face;b.facing=-face;
  a.resource=E.ROSTER[id].resource?.max??100;a.meter=b.meter=100;
  const inputs=[{press:[]},{press:[]}],r=open();
  r.update([],1/60,s);
  function step(){
    E.stepMatch(s,inputs);
    const before=JSON.stringify(s);
    r.update(s.events,1/60,s);
    const marks=F.coreFrame(s,s.events,E.hurtbox);
    assert.equal(F.coreFrame(s,s.events,E.hurtbox),marks);
    assert.equal(JSON.stringify(s),before);
    return marks;
  }
  return {s,a,b,face,inputs,r,step};
}
function brush(){
  const arcs=[],paths=[];
  const point=(x,y)=>{assert(Number.isFinite(x+y));paths.push([x,y]);};
  const c=new Proxy({arcs,paths,globalAlpha:1,moveTo:point,lineTo:point,
    quadraticCurveTo(x,y,u,v){arcs.push([paths.at(-1),[x,y],[u,v]]);point(x,y);point(u,v);},
    createRadialGradient(){return this;},createLinearGradient(){return this;}
  },{get:(o,k)=>o[k]??(()=>{})});
  return c;
}

test('Core — première déviation, garde du bras et arrivée après plusieurs pas',()=>{
  for(const block of [false,true])for(const side of [0,1])for(const gap of [84,140,252]){
    const {a,b,s,r,inputs,step,face}=duel(block?'venom':'ocelot',block?'solid':'fox',gap,side);
    const name=block?'rocketArm':'revolver',m=E.getMove(a,name),kind=block?'block':'deflect';
    assert(E.beginMove(s,a,name));
    inputs[b.slot].guard=block;
    let started=false,done=false,previous;
    for(let n=1;n<52;n++){
      if(!block&&!started&&a.attack?.t>=m.startup-5){started=true;assert(E.beginMove(s,b,'deflect'));}
      const marks=step(),e=s.events.find(e=>e.type===kind),q=s.projectiles[0];
      if(!e){if(q)previous={x:q.x,vx:q.vx};continue;}
      const event=s.events.find(a=>a.type==='shot'&&a.slot===side);
      const from=previous?.x??(event.x-15*face),to=from+(previous?.vx??face*m.projectile.speed);
      const volume=block?E.hurtbox(b):{x:b.x-125,w:250};
      const x=face>0?Math.max(volume.x,Math.min(from,to)-q.size):Math.min(volume.x+volume.w,Math.max(from,to)+q.size);
      const mark=marks?.get(e),fx=r.fx.findLast(a=>a.type===kind);
      assert(mark?.projectile&&fx&&I.point(fx).projectile);
      assert.equal(mark.face,face);
      close(fx.x,x);close(fx.y,q.y);
      if(block){assert(q.returning);assert.equal(q.vx,0);}
      else{assert(mark.reflected);assert.equal(q.owner,b.slot);assert.notEqual(fx.x,q.x);}
      assert.equal(q.age===1,gap===84||!block&&gap===140);
      done=true;break;
    }
    assert(done);
  }
});

test('Core — origine native, signal absent, ambigu et reprise sans historique',()=>{
  for(const face of [-1,1])for(const trial of ['native','missing','ambiguous','rewind']){
    const s={frame:7,round:1,fighters:[{x:640-face*140,y:0},{x:640,y:0}],projectiles:[]};
    F.coreFrame(s,[],E.hurtbox);
    const q={id:1,resourceOwner:0,owner:1,travel:0,x:640-95*face,y:157,vx:-face*19,age:1,size:8};
    s.projectiles.push(q);s.projectiles=[q];s.frame=trial==='rewind'?4:8;
    const event={type:'deflect',slot:1,frame:s.frame},events=[event];
    if(trial==='native'||trial==='rewind')q.pass40NativeOrigin={x:640-face*56,y:157};
    if(trial==='ambiguous')for(const x of [560,585])events.unshift({type:'shot',slot:0,x,frame:8});
    const mark=F.coreFrame(s,events,E.hurtbox)?.get(event);
    if(trial==='native'){assert(mark?.reflected);close(mark.x,640-face*64);}
    else assert.equal(mark,undefined);
  }
});

test('Core — les trois rubans suivent les hauteurs jouées, y compris au demi-tour de la cible',()=>{
  for(const side of [0,1])for(const slot of ['hornets','super']){
    const {s,a,b,inputs,step,face}=duel('pain','solid',810,side);
    assert(E.beginMove(s,a,slot));
    const heights=new Map();
    for(let n=1;n<=95;n++){
      inputs[b.slot].down=n<55;
      step();
      for(const q of s.projectiles){
        if(!heights.has(q))heights.set(q,[]);
        const ys=heights.get(q);ys[q.age]=q.y;
        if(q.age<2)continue;
        const id=V.coreEffect(q,a),paint=opts=>{
          const c=brush();
          F.draw(c,id,F.coreShot(q,a),q.age,1,opts,q.age,-1);
          return c.arcs;
        };
        const before=JSON.stringify(q),arcs=paint({});
        assert.equal(arcs.length,3);assert.deepEqual(arcs,paint({}));
        assert.deepEqual(arcs,paint({quality:2}));assert.deepEqual(arcs,paint({noFlash:true}));
        assert.deepEqual(paint({reducedMotion:true}),[]);
        assert.equal(before,JSON.stringify(q));
        function at(x){
          const p=Math.max(1,q.age+x/Math.abs(q.vx)),i=Math.floor(p);
          return ys[i]+((ys[i+1]??ys[i])-ys[i])*(p-i);
        }
        for(const [j,[[x,y],,[end,tip]]] of arcs.entries()){
          const wave=Math.sin(q.age*.25+j*Math.PI*2/3)*11;
          close(q.y-face*(y-wave),at(x));
          close(q.y-face*(tip+wave*.32),at(end));
        }
      }
    }
    assert.equal(heights.size,slot==='hornets'?3:6);
  }
});

test('Versus — aucun trait derrière la bouche ou le renvoi quand le bouclier est déjà au contact',()=>{
  const E=h.CQCCombat048Pass8,kit=h.CQC_ORIGINAL_FIGHTERS;
  const view={zoom:1,toX:x=>x,toY:y=>y};
  for(const face of [1,-1])for(const reflect of [true,false])for(const length of [0,3,14,42,100]){
    const s=E.create(kit.clone()[0],kit.clone()[0],{training:true});
    const a=face>0?s.a:s.b,b=face>0?s.b:s.a;
    a.x=640-face*63;b.x=640+face*63;
    const wall=E.box(b),x=(face>0?wall.x:wall.x+wall.w)-face*length;
    if(reflect){
      const m=b.f.combat.moves.specialBack;
      Object.assign(m,{kind:'parry',parryMode:'projectile',travel:0,active:20});
      assert(E.start(s,b,'specialBack'));b.attack.t=m.startup;
      a.buffs.barrier={t:60,hits:1};
    }else b.buffs.barrier={t:60,hits:1};
    const q={x,y:424,vx:18*face,vy:0,def:a.f.combat.moves.specialForward,age:0,life:18,
      owner:a.slot,id:1,hitTargets:{},reflections:0,damageScale:1};
    s.projectiles.push(q);
    let at=x,dir=face,count=0;
    for(let n=0;n<16;n++){
      E.step(s);
      const fx=s.fx.find(f=>I.round(f)===q&&f.t===f.max);
      if(!fx)continue;
      const mark=I.point(fx),available=Math.max(0,dir*(mark.x-at));
      close(mark.inbound,available);
      const before=JSON.stringify(s);
      function reach(opts){
        const c=brush();
        F.arrivals(c,{...s,fx:[fx]},view,opts);
        return Math.max(0,...c.paths.map(p=>-p[0]));
      }
      close(reach({}),Math.min(55,available));
      close(reach({quality:2}),reach({noFlash:true}));
      close(reach({reducedMotion:true}),0);
      assert.equal(JSON.stringify(s),before);
      count++;
      if(mark.kind==='reflect'){at=q.x;dir=-face;}
      else {assert.equal(mark.kind,'barrier');break;}
    }
    assert.equal(count,reflect?2:1);
  }
});
