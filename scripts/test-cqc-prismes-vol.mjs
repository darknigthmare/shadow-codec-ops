import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const core=read('modules/core-v032.html');
const h=createContext({setTimeout,clearTimeout,Image:class {
  set src(file){
    const sheet=Object.values(h.CQC_PASS18_VFX_CATALOG.effects).find(a=>a.file===file);
    if(sheet){this.naturalWidth=sheet.width;this.naturalHeight=sheet.height;}
    else if(file.endsWith('owl-puppets-companion-native-v1.png')){this.naturalWidth=1227;this.naturalHeight=1281;}
    else throw Error(file);
    this.onload();
  }
}});
h.window=h;
for(const name of ['original-fighters-reprise','pass8-combat-engine','pass18-vfx-catalog',
  'pass19-new-vfx-catalog','pass18-vfx-bridge','projectile-flight','impacts']){
  runInContext(read('src/cqc-'+name+'.js'),h);
}
const F=h.CQC_PROJECTILE_FLIGHT,V=h.CQC_PASS18_VFX,K=h.CQC_PASS18_VFX_CATALOG;
assert(await V.whenReady([],{engine:'core'}));
runInContext(core.match(/const PW_AI_IDS=.*$/m)[0]+'\n'+
  core.slice(core.indexOf('const ACID_CARDS = '),core.indexOf('/** Large encounters'))+
  ';globalThis.E={createDuelMatch,spawnProjectile,updateProjectiles,getMove,hurtbox,stepMatch,emptyInput};',h);
const E=h.E,options={reducedMotion:false,noFlash:true};
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,[x,y].join(' ≠ '));

// Record the real renderer's transform, independently of pixel rounding.
function canvas(){
  const stack=[],images=[],points=[],ellipses=[],clips=[];
  let m=[1,0,0,1,0,0];
  const xy=(x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  const plot=(x,y)=>points.push(xy(x,y));
  return {
    stack,images,points,ellipses,clips,globalAlpha:1,
    save(){stack.push([m.slice(),this.globalAlpha]);},
    restore(){[m,this.globalAlpha]=stack.pop();},
    translate(x,y){[m[4],m[5]]=xy(x,y);},
    scale(x,y){m[0]*=x;m[1]*=x;m[2]*=y;m[3]*=y;},
    rotate(a){
      const [x,y,u,v]=m,c=Math.cos(a),s=Math.sin(a);
      m[0]=x*c+u*s;m[1]=y*c+v*s;m[2]=u*c-x*s;m[3]=v*c-y*s;
    },
    beginPath(){},closePath(){},fill(){},stroke(){},clip(){},
    rect(x,y,w,b){clips.push([xy(x,y),xy(x+w,y+b)]);},
    fillRect:plot,moveTo:plot,lineTo:plot,quadraticCurveTo(a,b,x,y){plot(x,y);},
    ellipse(x,y,rx,ry){ellipses.push([...xy(x,y),rx,ry]);},
    createLinearGradient(){return {addColorStop(){}};},
    createRadialGradient(){return {addColorStop(){}};},
    drawImage(_,sx,sy,sw,sh,x,y,w,b){
      const [x0,y0]=xy(x,y),[a,f,c,d]=m;
      images.push({source:[sx,sy,sw,sh],at(u,v){
        const dx=(u-sx)*w/sw,dy=(v-sy)*b/sh;
        return [x0+a*dx+c*dy,y0+f*dx+d*dy];
      }});
    }
  };
}
function launch(id,move,face=1,target=1440){
  const s=E.createDuelMatch({mode:'local',player:id,opponent:'snake'}),[a,d]=s.fighters;
  const m=E.getMove(a,move);
  a.x=face>0?450:1150;a.facing=face;d.x=face>0?target:1600-target;d.facing=-face;
  d.invul=999;a.resource=99;a.attack={name:move,t:m.startup};
  E.spawnProjectile(s,a,m);a.attack=null;s.phase='fight';
  const q=s.projectiles[0];assert(q);
  F.coreFrame(s,s.events,E.hurtbox);
  function step(){
    s.events=[];s.frame++;E.updateProjectiles(s);
    const before=JSON.stringify(s);
    const contacts=F.coreFrame(s,s.events,E.hurtbox);
    assert.equal(F.coreFrame(s,s.events,E.hurtbox),contacts);
    assert.equal(JSON.stringify(s),before);
    return contacts;
  }
  return {s,a,d,m,q,step};
}

test('Les huit traits restent solidaires du point moteur pendant les quatre expositions',()=>{
  const ends={'pistol-tracer':[209,606,1022,1422],'rifle-tracer':[241,657,1092,1486],
    'sniper-tracer':[239,654,1072,1483],'shotgun-pellets':[229,640,1064,1454],
    'red-laser':[368,754,1118,1479],'cyan-laser':[369,755,1119,1480],
    'fortune-rail':[379,764,1136,1483],'heavy-rail':[380,767,1123,1478]};
  for(const [id,tips] of Object.entries(ends))for(const face of [-1,1])for(const zoom of [.62,1.37]){
    for(const age of [1,4,8,12,16,20]){
      const c=canvas(),q={x:0,y:0,vx:face*18,vy:0,def:{},age};
      const index=Math.floor(age/4)%4,frame=F.cell(K.effects[id],index);
      c.rotate(face>0?0:Math.PI);
      assert(V.paint(c,id,age,zoom,options,undefined,false,q));
      assert.deepEqual(c.images[0].source,Array.from(frame.rect));
      near(c.images[0].at(tips[index],frame.rect[1])[0],face*zoom*4);
      assert.equal(c.stack.length,0);
    }
  }
  const c=canvas();
  assert(V.drawAt(c,'rifle-tracer',93,31,9,1,options));
  const [x,y,w,b]=c.images[0].source;
  near(c.images[0].at(x+w/2,y+b/2)[0],93);
});

test('Versus coupe le vieux trait au changement de direction, y compris en mouvement réduit',()=>{
  const E=h.CQCCombat048Pass8,kit=h.CQC_ORIGINAL_FIGHTERS.clone()[0];
  const s=E.create(kit,kit,{training:true,skipIntro:true});
  const def={...kit.combat.moves.specialForward,bounces:1,life:100};
  const q={id:551,x:1350,y:110,vx:21,vy:0,face:1,reflections:0,damageScale:1,hitTargets:{},
    def,owner:s.a.slot,bounces:1,age:10,life:65,delay:0,dead:false};
  s.projectiles.push(q);E.step(s);
  assert.equal(q.bounces,0);assert(s.events.some(e=>e.type==='ricochet'&&e.id===q.id));
  const snapshot=JSON.stringify(q);
  for(const reducedMotion of [true,false]){
    const c=canvas(),opts={noFlash:true,reducedMotion};
    F.versus(c,q,s.a,1,opts,s);
    assert.equal(!!c.points.length,!reducedMotion);
    assert(V.drawProjectile(c,q,1,s.a,opts));
    near(c.clips[0][0][0],0);
    assert.equal(c.images.length,1);assert.equal(c.stack.length,0);
    assert.equal(JSON.stringify(q),snapshot);
  }
});

test('Core ouvre la gerbe à la taille simulée, sans sillage en mouvement réduit',()=>{
  for(const face of [1,-1]){
    const {q,a,s,step}=launch('shotmaker','ohShotgun',face);
    let extent=0;
    for(let i=1;i<=21;i++){
      step();assert(s.projectiles.includes(q));
      const c=canvas();V.drawCoreProjectile(c,q,a,options);
      const h=Math.max(...c.points.map(p=>Math.abs(p[1]+q.y)));
      assert(h>q.size*.81&&h<q.size+1);
      if(i===1)extent=h;
      if(i===21)assert(h>extent*3.5);
      const reduced=canvas();V.drawCoreProjectile(reduced,q,a,{...options,reducedMotion:true});
      assert(reduced.points.every(p=>Math.abs(p[0]-q.x)<=q.size));
      assert.equal(c.stack.length+reduced.stack.length,0);
    }
  }
});

test('Core immobilise le sommet du trajet au retour et au ricochet',()=>{
  for(const face of [1,-1])for(const [id,move]of [['dirtyduck','ohBoomerang'],['ocelot_mgs1','bankShot']]){
    const {q,a,s,step}=launch(id,move,face);
    while(s.frame<160&&s.projectiles.length&&!q.leg&&q.bounces!==0)step();
    if(q.kind==='boomerang')while(s.frame<160&&!q.leg&&s.projectiles.length)step();
    assert(s.projectiles.length);
    const x=q.x,y=q.y;
    for(let i=0;i<7;i++){
      const before=JSON.stringify(q),shot=F.coreShot(q,a);
      assert.equal(shot.paintTurn.x,x);assert.equal(shot.paintTurn.y,y);
      const c=canvas();V.drawCoreProjectile(c,q,a,options);
      if(i===0&&q.kind==='ricochet')assert(c.points.every(p=>(p[0]-q.x)*face<=.01));
      assert.equal(c.stack.length,0);assert.equal(JSON.stringify(q),before);
      step();
    }
  }
});

test('Core montre le compte à rebours et le choc au sol sur les deux côtés',()=>{
  for(const face of [1,-1])for(const [id,move]of [['redblaster_mg2','zgGrenadeShort'],['snake','grenade']]){
    const {q,a,s,step}=launch(id,move,face);let contacts=0;
    while(s.frame<160&&!q.hit&&!q.exploding){
      const y=q.y;step();if(q.exploding)break;
      const c=canvas();V.drawCoreProjectile(c,q,a,options);
      assert(c.ellipses.some(t=>t[2]===t[3]&&t[2]>=14));
      if(y>8&&q.y===8&&q.vy>.5){
        contacts++;
        const ring=c.ellipses.find(t=>t[3]<3);near(ring[0],q.x);near(ring[1],-.8);
        const quiet=canvas();V.drawCoreProjectile(quiet,q,a,{...options,reducedMotion:true});
        assert.equal(quiet.ellipses.length,0);
      }
    }
    assert(contacts>0);
  }
});

test('Core place l’effet sur le bord touché et garde le journal intact',()=>{
  for(const face of [1,-1]){
    const {s,a,d,m,q,step}=launch('hawk','gbLowBoomerang',face,750);d.invul=0;
    let hits=0;
    while(s.projectiles.length&&s.frame<160){
      const map=step(),e=s.events.find(e=>e.type==='hit');if(!e)continue;
      const before=JSON.stringify(e),effect={...e},contact=map?.get(e);assert(contact);
      h.CQC_IMPACTS.core(effect,a,m,contact);
      const b=E.hurtbox(d),edge=contact.face>0?b.x:b.x+b.w;
      near(effect.x,edge);near(effect.y,q.y);
      assert.equal(h.CQC_IMPACTS.point(effect).face,face*(hits?-1:1));
      assert.equal(JSON.stringify(e),before);hits++;
    }
    assert.equal(hits,2);
  }
});

test('Core distingue la détonation du choc reçu sans empiler les images de feu',()=>{
  for(const [id,m]of [['snake','grenade'],['fatman','plantCharge'],['snake_mg2','zgMine'],
    ['snake_mg1','ohPlastic'],['redblaster_mg2','zgGrenadeLong']])for(const hit of [true,false]){
    const {s,a,d,q,step}=launch(id,m);let bursts=0,hits=0;
    for(let t=0;t<220&&s.projectiles.length;t++){
      if(hit||q.kind==='zgMine')d.x=q.x;
      if(hit)d.invul=0;
      const map=step();
      for(const e of s.events){
        if(!['explosion','hit'].includes(e.type))continue;
        const f={...e,life:.65},link=map?.get(e);assert(link);
        h.CQC_IMPACTS.core(f,a,E.getMove(a,e.move),link);
        const c=canvas();assert(V.drawCoreFX(c,f,f.x,-f.y,options));
        const source=V.diagnostics().lastSelection.effect;
        if(e.type==='explosion'){
          assert.equal(source,'explosion');bursts++;
          if(!q.hit){assert(V.drawCoreProjectile(c,q,a,options));assert.equal(c.images.length,1);}
        }else{assert.notEqual(source,'explosion');hits++;}
      }
    }
    assert.equal(bursts,1);assert.equal(hits,+hit);
  }
});

test('La glissade interrompue garde sa hauteur de contact et le rappel utilise le vrai départ',()=>{
  const {s,d,q,step}=launch('ocelot_mgs1','bankShot',1,710);
  d.attack={name:'gbRoll',t:9};d.invul=0;q.y=95;
  const b=E.hurtbox(d);
  let point;
  for(let i=0;i<32&&!point;i++){
    const contacts=step();
    point=contacts?.get(s.events.find(e=>e.type==='hit'));
  }
  assert(point);near(point.x,b.x);near(point.y,b.y+b.h);
  const match=E.createDuelMatch({mode:'local',player:'dirtyduck',opponent:'snake'});
  match.phase='fight';match.fighters[0].x=110;match.fighters[1].x=1300;
  let turns=0;
  for(let i=0;i<100;i++){
    const p=[E.emptyInput(),E.emptyInput()];
    if(i===0||i===58){p[0].press=['d'];p[0].down=!!i;}
    E.stepMatch(match,p);F.coreFrame(match,match.events,E.hurtbox);
    const e=match.events.find(e=>e.type==='boomerangTurn');if(!e)continue;
    const q=match.projectiles[0],turn=F.coreShot(q,match.fighters[0]).paintTurn;
    assert(e.manual);near(turn.x,e.x);near(turn.y,e.y);near(turn.age,q.age-1);turns++;
  }
  assert.equal(turns,1);
});

test('Les champs actifs couvrent leurs deux bords au sol et restent calmes en mouvement réduit',()=>{
  for(const [id,m,r]of [['pyro','gbFirePatch',75],['python_mpo','poColdField',87]])for(const face of [-1,1]){
    const {q,a,step}=launch(id,m,face);
    let still,last;let active=0;
    for(let i=0;i<58;i++){
      step();if(!q.hot&&!q.coldActive)continue;
      active++;
      for(const reducedMotion of [true,false]){
        const c=canvas();assert(V.drawCoreProjectile(c,q,a,{...options,reducedMotion}));
        const [[x0],[x1,y]]=c.clips[0];
        near(x0,q.x-r);near(x1,q.x+r);near(y,0);
        const points=JSON.stringify(c.points);
        if(reducedMotion){if(still)assert.equal(points,still);still=points;}
        else{assert.notEqual(points,last);last=points;}
        assert.equal(c.stack.length,0);
      }
    }
    assert(active>15);
  }
  const opts={coordinateY:'down',reducedMotion:false,noFlash:true};
  const c=canvas(),p={vx:32,age:1,travel:32};
  assert(V.paint(c,'rifle-tracer',1,1,opts,undefined,false,p));
  const [x,y,w,b]=c.images[0].source;near(c.images[0].at(x+w/2,y+b/2)[0],0);
  assert.equal(c.clips.length,0);
});

test('La marionnette de droite reste debout et ne laisse aucun trait entre deux ordres',async()=>{
  runInContext(read('src/cqc-pass18-companion-vfx.js'),h);
  const companion=h.CQC_PASS18_COMPANION_VFX;
  assert(await companion.whenReady(['core__owl']));
  const s=E.createDuelMatch({mode:'local',player:'snake',opponent:'owl'});
  s.phase='fight';s.fighters[0].x=130;s.fighters[1].x=1480;
  let moved=0,stopped=0,orders=0;
  for(let i=0;i<265;i++){
    const p=[E.emptyInput(),E.emptyInput()];
    if(i===0||i===60||i===200){p[1].press=['d'];p[1].down=!!i;}
    const x=s.projectiles[0]?.x;
    E.stepMatch(s,p);F.coreFrame(s,s.events,E.hurtbox);
    if(s.events.some(e=>e.type==='puppetOrder'))orders++;
    const q=s.projectiles[0];if(!q)continue;
    const c=canvas();assert(V.drawCoreProjectile(c,q,s.fighters[1],options));
    assert.equal(companion.diagnostics().lastSelection.face,-1);
    const body=c.images[0],[u,v]=body.source;
    assert(body.at(u,v+1)[1]>body.at(u,v)[1]);
    // The clipping polygon is independent of the two thin motion strokes.
    const trails=canvas();F.draw(trails,'owl-puppet',q,q.age,1,options,q.age,-1);
    if(x===q.x){stopped++;assert.equal(trails.points.length,0);}
    else if(x!=null&&q.orderFrames>0){assert(trails.points.length);moved++;}
  }
  assert.equal(orders,2);assert(moved>=46);assert(stopped>80);
});

test('La limite du sol reste horizontale sous les paillettes au rebond dans Versus',()=>{
  const E=h.CQCCombat048Pass8;
  const def={id:'core__raiden_mgs2::specialDown',kind:'projectile',tag:'emp',gravity:.45,fuse:62};
  for(const face of [-1,1])for(const reducedMotion of [true,false])for(const rotationHandled of [true,false]){
    const q={x:650,y:E.FLOOR-10,age:56,def,vx:4.9*face,vy:-7.452};
    const c=canvas(),zoom=.81;
    if(rotationHandled)c.rotate(Math.atan2(q.vy,q.vx));
    assert(V.drawProjectile(c,q,zoom,null,{noFlash:true,reducedMotion,rotationHandled}));
    const [[left],[right,base]]=c.clips[0];
    near(base,10*zoom);near(left,-right);
    assert.equal(c.stack.length,0);
  }
});
