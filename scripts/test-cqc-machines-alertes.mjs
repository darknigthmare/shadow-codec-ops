import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const core=read('modules/core-v032.html');
function fixture(settings={}){
  const media={matches:false},draws=[];
  const h=vm.createContext({matchMedia:()=>media,localStorage:{getItem:()=>JSON.stringify({settings})}});
  h.window=h;
  h.CQC_PASS18_VFX={
    drawBeam(c,from,to,id,age,opts){draws.push({from,to,id,age,...opts});return true;},
    drawFX(c,f,x,y,z,opts){draws.push({x,y,z,t:f.t,type:f.type,face:h.CQC_IMPACTS.point(f)?.face,...opts});return true;}
  };
  const load=(...files)=>files.forEach(name=>vm.runInContext(read('src/cqc-'+name+'.js'),h,{filename:name}));
  load('projectile-flight','impacts','machines-alertes','pass18-arsenal-vfx');
  return {h,load,A:h.CQC_MACHINES_ALERTES,media,draws};
}
function paths(draw){
  const ops=[],stack=[];
  const c=new Proxy({globalAlpha:1,measureText:t=>({width:t.length*10})},{
    get:(t,k)=>t[k]??((...args)=>{
      if(k==='save')stack.push(t.globalAlpha);
      if(k==='restore'){assert.ok(stack.length);t.globalAlpha=stack.pop();}
      assert.ok(args.every(a=>typeof a!=='number'||Number.isFinite(a)),k);
      ops.push([k,...args]);
    })
  });
  draw(c);
  assert.equal(stack.length,0);
  return ops;
}

test('Alerte et effet de RAY délimitent le même faisceau, même pendant le décodage',()=>{
  const {A,h,media,draws}=fixture(),ray={from:{x:984,y:270},to:{x:0,y:430},radius:39};
  const attack={initialWarn:.75,warn:.38,initialActive:.38,active:.38};
  const render=()=>paths(c=>A.beam(c,attack,ray,'mgr'));
  const early=render();
  assert.deepEqual(early.filter(x=>x[0]==='arc').map(x=>x.slice(1,4)),[[0,430,39],[984,270,39]]);
  attack.warn=.1;assert.notDeepEqual(render(),early);assert.equal(draws.length,0);
  media.matches=true;
  const still=render();attack.warn=.5;assert.deepEqual(render(),still);
  attack.warn=0;attack.active=.18;
  const live=render();assert.equal(draws.length,1);assert.equal(draws[0].width,78);
  assert.ok(draws[0].noFlash&&draws[0].reducedMotion);
  h.CQC_PASS18_VFX=undefined;assert.deepEqual(render(),live);
  attack.active=0;assert.equal(render().length,0);
});

test('Les coins des rayons AC!D suivent la collision carrée du contrôleur dans les quatre directions',()=>{
  const {A,h,load,draws}=fixture();load('pass16-acid-native');
  const attack={rail:true,t:0,initialActive:.35,active:.24};
  for(const [x,y] of [[120,36],[-120,36],[120,-36],[-120,-36],[0,-110],[110,0]]){
    const ray={from:{x:0,y:0},to:{x,y},radius:11};
    const ops=paths(c=>A.beam(c,attack,ray,'acid'));
    assert.equal(draws.at(-1).id,'heavy-rail');
    const hull=ops.slice(2,8).map(([k,a,b])=>[a,b]);assert.equal(ops[8][0],'closePath');
    for(let i=-135;i<=135;i+=5)for(let j=-129;j<=129;j+=7){
      const cross=hull.map(([u,v],k)=>{
        const [p,q]=hull[(k+1)%hull.length];
        return (i-u)*(q-v)-(j-v)*(p-u);
      });
      const inside=cross.every(n=>n>=0)||cross.every(n=>n<=0);
      assert.equal(inside,h.CQC_PASS16_ACID_ART.rayHitsRect(ray,{x:i,y:j,w:0,h:0}));
    }
  }
});

test('Seules les vraies fenêtres de parade, d’esquive ou d’interruption sont annoncées',()=>{
  const {A}=fixture();
  const ray={from:{x:960,y:330},to:{x:40,y:514},radius:12},h={warn:.4,initialWarn:.7,active:.32,high:true};
  const cue=mode=>paths(c=>A.beam(c,h,ray,mode)).find(op=>op[0]==='fillText')?.[1];
  assert.equal(cue('mgr'),'SE BAISSER');assert.equal(cue('acid'),undefined);
  h.rail=true;assert.equal(cue('acid'),'VISER L’ÉMETTEUR');
  h.warn=0;assert.equal(cue('acid'),undefined);
  const a={low:true,parryable:true,warn:.72,x:80,y:535,w:760,h:48};
  const text=()=>paths(c=>A.zone(c,a)).find(op=>op[0]==='fillText')?.[1];
  assert.equal(text(),'SAUT / PARADE');a.warn=0;assert.equal(text(),undefined);
});

test('Arsenal, les 35 machines gardent leurs séquences et leurs 111 attaques',()=>{
  const {h,A,load}=fixture();
  load('lot4-machine-prototypes-20261203','pass36-vehicle-weapons');
  const scripts=Array.from(read('modules/arsenal-files-v044.html').matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
  const data=vm.runInContext(scripts.find(s=>s.includes('const DATA ='))+'\nDATA',h);
  vm.runInContext(scripts.find(s=>s.includes('Pure fixed-step combat simulation')),h);
  const E=h.ArsenalEngine,camera={zoom:.56},totals={};
  assert.equal(data.machines.length,35);
  for(const def of data.machines){
    for(const pattern of E.patterns(E.create(def))){
      const setup=()=>{const s=E.create(def,{mode:'practice'});E.schedule(s,pattern);return s;};
      const s=setup(),baseline=setup(),e=s.events[0],name=e.vehicleWeapon||e.kind;
      totals[name]=(totals[name]||0)+1;
      const frame=()=>paths(c=>A.arsenal(c,e,camera));
      const warning=frame();
      if(e.vehicleWeapon)assert.equal(warning.length,0);
      else if(e.kind==='sweep'||e.kind==='stomp'){
        const height=e.kind==='sweep'?85:90;
        assert.deepEqual(warning.find(op=>op[0]==='fillRect').slice(2),[E.FLOOR-height,e.w,height]);
      }else if(e.kind==='beam')assert.equal(warning.find(op=>op[0]==='arc')[3],31);
      else assert.ok(warning.length);
      for(let i=0;i<e.warn+e.active+1;i++){
        E.step(s);E.step(baseline);
        if(i===e.warn-1||i%12===0)frame();
      }
      assert.equal(frame().length,0);
      assert.equal(JSON.stringify(s),JSON.stringify(baseline),def.id);
    }
  }
  assert.deepEqual(totals,{volley:34,stomp:34,beam:28,'harrier-cannon':3,sweep:10,'m1-cannon':1,flame:1});
});

test('La flèche suit les tirs lointains. Le choc conserve son sens après un demi-tour',()=>{
  const {A,h,draws}=fixture();
  const bullet={owner:'enemy',x:52,y:78,vx:-7,vy:1,t:40};
  const draw=z=>paths(c=>A.incoming(c,bullet,{zoom:z}));
  assert.equal(draw(.52).find(x=>x[0]==='rotate')[1],Math.atan2(1,-7));assert.equal(draw(1).length,0);
  bullet.owner='player';assert.equal(draw(.5).length,0);
  for(const kind of ['player','parry','hit','shield'])for(const sign of [-1,1]){
    const f={kind,t:9,x:500,y:160},s={boss:{x:500-sign*100},player:{x:500-sign*120}};
    const paint=()=>h.CQC_PASS18_ARSENAL_VFX.impact({},f,s);
    paint();assert.equal(draws.at(-1).face,sign);
    s.player.x=s.boss.x=500+sign*200;paint();assert.equal(draws.at(-1).face,sign);
  }
});

test('Core distingue la récupération, le pont supérieur et les neuf surfaces d’explosion',()=>{
  const {A}=fixture();
  const a={windup:80,active:5,t:77};
  assert.deepEqual(paths(c=>A.laser(c,a,false))[2],['fillRect',90,-97,1000,75]);
  a.t=85;assert.equal(paths(c=>A.core(c,a,1,1,99,66,8,false)).length,0);
  for(const [scene,r,h] of [['rex',68,110],['mgd',66,98],['zeke',65,120],['shagohod',58,110],
    ['harrier',70,100],['gander',68,130],['portable',68,150],['pw',64,155],['mortar',74,155]]){
    const mortar=scene==='mortar',deck=scene==='harrier'?280:0;
    const q={kind:mortar?'mortar':'missile',x:560,y:deck+121,floor:deck,targetX:450,ttl:100};
    if(scene==='pw'){q.vx=-3;q.vy=-4;}
    const render=()=>paths(c=>A.landing(c,q,mortar?'pw':scene,true));
    const guide=render();
    assert.deepEqual(guide[1],['translate',deck?450:scene==='pw'?467:560,-deck]);
    assert.deepEqual(guide.find(x=>x[0]==='lineTo'),['lineTo',-r,-h]);
    q.hit=true;assert.equal(render().length,0);
    q.hit=false;q.ttl=1;assert.equal(render().length,0);
  }
});

test('GRAD avertit au canon utile, les salves ont un seul départ par bouche, aucune rémanence sans flash',()=>{
  const q={id:'cannon',side:'boss',kind:'bullet',life:4,delay:.32,nativePending:true};
  const s={projectiles:[q]},v={x:850,y:235,angle:2.9,axisVisible:true};
  const {A,h}=fixture();h.CQC_PASS18_MACHINES={mgrWeaponVector:()=>v};
  const render=()=>paths(c=>A.departures(c,s));
  assert.deepEqual(render()[1],['translate',850,235]);
  v.axisVisible=false;assert.equal(render().length,0);
  Object.assign(q,{delay:0,nativePending:false,nativeOrigin:{x:855,y:229},nativeEmissionAngle:3,nativeSourcePart:'barrel',life:3.98});
  s.projectiles.push({...q});
  assert.deepEqual(render().filter(x=>x[0]==='translate'),[['translate',855,229]]);
  for(const prefs of [{noFlash:true},{motion:false},{flash:false}])
    assert.equal(paths(c=>fixture(prefs).A.departures(c,s)).length,0);
  s.projectiles=[{kind:'missile',side:'boss',x:1000,y:190,targetX:310,targetY:560,vx:-600,vy:370/1.15,life:1.18}];
  assert.deepEqual(render()[2],['fillRect',255,505,110,80]);
  s.projectiles[0].vx=600;assert.equal(render().length,0);
});

// Exercise the actual embedded controllers, including the path taken if
// an optional presentation script has not loaded.
function part(start,end){
  const i=core.indexOf(start),j=core.indexOf(end,i+1);
  assert.ok(i>=0&&j>i,start);return core.slice(i,j);
}
function exercise(mode,withAlerts){
  const {h,A,draws}=fixture(),trace=[];
  if(!withAlerts)h.CQC_MACHINES_ALERTES=undefined;
  const point=i=>({x:860+i*75,y:400-i*35});
  Object.assign(h,{showMessage(){},finish(){},flash(){},clamp:(n,a,b)=>Math.max(a,Math.min(n,b)),
    diff:{normal:{hp:1}},difficulty:'normal',defs:{chaioth:{parts:[1,1],partNames:['a','b']}},
    bossTarget:point,bossPoint:()=>point(h.state.target),CQC_PASS18_MACHINES:{mgrTargetPoint:(_,i)=>point(i)}});
  function step(statement){
    vm.runInContext(statement,h);
    const saved=JSON.stringify(h.state);trace.push(saved);
    A.contacts({},h.state);
    assert.equal(JSON.stringify(h.state),saved);
  }
  const player={hp:7200,inv:0,fc:0,x:635,y:590,parryT:.2,onGround:true};
  if(mode==='acid'){
    const shots=part(' for(const pr of state.projectiles){const target=pr.side',' state.projectiles=state.projectiles.filter(pr=>pr.life>0');
    vm.runInContext(part('function damagePlayer(amount,point=null){const p=state.player;if(p.inv>0)return;','function spawnAttack()')+
      '\nfunction contact(dt=1/60){const p=state.player;'+shots+'}',h);
    const pr={side:'player',targetPhase:1,targetIndex:1,type:'nikita',life:2,vx:0,vy:0,damage:120,...point(1)};
    h.state={boss:'chaioth',phase:1,startedAt:120,t:116,scale:1,player,parts:[0,80],body:5000,
      interrupts:0,hits:0,damageTaken:0,projectiles:[pr],hazards:[],machineEvents:[]};
    step('contact()');
    step("state.t--;state.attackKind='rail';state.attackStage='warn';Object.assign(state.projectiles[0],{life:1,targetPhase:2});contact()");
    step('state.t--;damagePlayer(540);damagePlayer(540)');
    if(withAlerts)assert.deepEqual(draws.map(d=>[d.type,d.x,d.y]),[['explosion',935,365],['shieldCut',935,365],['hit',635,542]]);
  }else{
    vm.runInContext(part('function completeBladeMode()','function addHazard(o)')+
      part('function onParry(source){','function updatePlayer(dt)'),h);
    h.state={machineClock:0,player,boss:'ray',phase:1,target:0,legs:[400,800],head:5400,
      legDone:[false,false],stats:{hits:0,parries:0,damageTaken:0},hazards:[],machineEvents:[],projectiles:[]};
    step('resolveMelee()'); // Target changes to the head during the hit.
    step("state.machineClock+=60;state.player.bladeContext='ray';completeBladeMode()");
    step("state.machineClock+=60;state.boss='grad';state.shield=320;state.battery=4500;state.target=0;damagePlayer(880,{parryable:true})");
    step('state.machineClock+=60;state.target=0;state.player.attackHit=false;resolveMelee()');
    step("state.machineClock+=60;state.boss='excelsus';state.phase=2;state.blades=[120,0];completeBladeMode()");
    step('state.machineClock+=60;state.player.crouch=true;damagePlayer(500,{high:true});damagePlayer(500,{})');
    if(withAlerts)assert.deepEqual(draws.map(d=>[d.type,d.x,d.y]),[
      ['armor',860,400],['armor',1010,330],['parry',659,548],['explosion',860,400],['explosion',860,400],['hit',635,564]
    ]);
  }
  if(!withAlerts)assert.equal(draws.length,0);
  return trace;
}
test('Défis intégrés, mêmes états avec et sans lecture du contact',()=>{
  for(const mode of ['acid','mgr'])assert.deepEqual(exercise(mode,true),exercise(mode,false));
});
test('Les contacts restent au pas de jeu, isolés par salle et limités à six',()=>{
  const {A,draws}=fixture(),s={machineClock:55,player:{x:500,y:590}};
  for(let i=0;i<8;i++)A.operator(s);
  A.contacts({},{...s});assert.equal(draws.length,0);
  A.contacts({},s);assert.equal(draws.length,6);
  A.contacts({},s);assert.deepEqual(draws.slice(0,6),draws.slice(6));
  s.machineClock+=18;A.contacts({},s);assert.equal(draws.length,12);
});

test('Le plasma effleure le haut du pilote. Le contact appartient au rayon et à la silhouette',()=>{
  const {h,A,draws,load}=fixture();load('pass16-acid-native');
  const box={x:318,y:500,w:44,h:90};
  const ray={from:{x:934,y:381},to:{x:0,y:506},radius:39};
  h.clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  h.playerRect=()=>box;h.machineRayFor=()=>ray;h.showMessage=()=>{};
  vm.runInContext(part('function onParry(source){','function updatePlayer(dt)')+
    part('function rayHitsRect(ray,r){\n const a=ray.from,b=ray.to','function update(dt)'),h);
  const state={machineClock:73,player:{hp:3000,x:340,y:590,inv:0},stats:{damageTaken:0},
    hazards:[{id:'plasma',warn:0,active:.38,high:true,damage:980}]};
  const run=enabled=>{
    h.CQC_MACHINES_ALERTES=enabled?A:undefined;
    h.state=structuredClone(state);h.updateHazards(1/60);
    A.contacts({},h.state);
    return JSON.stringify(h.state);
  };
  assert.equal(run(false),run(true));assert.equal(draws.length,1);
  assert.equal(h.state.player.hp,2020);assert.equal(draws[0].y,500);
  assert.ok(h.rayHitsRect(ray,{x:draws[0].x,y:draws[0].y,w:0,h:0}));
  assert.equal(h.rayHitsRect(ray,{x:340,y:542,w:0,h:0}),false);
  for(const nativeWeapon of [false,true]){
    const f=nativeWeapon?h.CQC_PASS16_ACID_ART.rayHitsRect:h.rayHitsRect;
    for(let i=0;i<960;i++){
      const segment={from:{x:230+i%221,y:396+i%253},to:{x:340+Math.sin(i)*97,y:552+Math.cos(i)*132},radius:8+i%32};
      const p=A.contact(box,{nativeWeapon},segment);
      assert.equal(!!p,f(segment,box));
      if(!p)continue;
      assert.ok(p.x>=318&&p.x<=362&&p.y>=500&&p.y<=590);
      assert.ok(f(segment,{x:p.x,y:p.y,w:0,h:0}));
    }
  }
  const q=A.contact(box,{x:365,y:523,r:9});
  assert.equal(q.x,359);assert.equal(q.y,523);
});

test('Le repère de chaque cible est relayé au départ de sa munition, sans résidu après interception',()=>{
  const {h}=fixture();
  vm.runInContext(part('function firstPendingSlot(a,spacing','function drawBossImpacts(c)'),h);
  const a={windup:80,targets:[150,310,470]};
  for(const period of [9,10,12,16]){
    const source=[...a.targets];
    for(let i=-1;i<period*3+90;i++){
      a.t=a.windup+i;
      const upcoming=a.targets.filter((_,k)=>i<k*period);
      assert.deepEqual(a.targets.slice(h.firstPendingSlot(a,period,Infinity)),upcoming);
    }
    assert.deepEqual(a.targets,source);
  }
  h.CQC_MACHINES_ALERTES=undefined;
  a.t=90;
  assert.equal(h.firstPendingSlot(a,10),3);
  assert.equal(h.firstPendingSlot(a,10,25),0);
  assert.equal(h.firstPendingSlot(a,10,Infinity),0);
});
