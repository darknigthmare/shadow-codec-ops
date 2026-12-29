import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const host=vm.createContext({});
for(const file of ['pass8-combat-engine','pass7-combat-fidelity','pass18-vfx-catalog','pass18-vfx-bridge',
  'pass19-smoke-mechanics','impacts','projectile-flight']){
  vm.runInContext(read('src/cqc-'+file+'.js'),host,{filename:file});
}
const F=host.CQC_PROJECTILE_FLIGHT,E=host.CQCCombat048Pass8;
const html=read('modules/unified-versus-v055.html');
const roster=JSON.parse(html.match(/const FIGHTERS=(\[.*?\]);\s*const STAGES=/)[1]);
const fighter=id=>roster.find(f=>f.uid==='core__'+id);
const view={zoom:1,toX:x=>x,toY:y=>y};
const full={quality:0,weather:true,noFlash:false,reducedMotion:false};
const reduced={...full,reducedMotion:true};

// Keep the test independent of a native canvas implementation.
function trace(draw){
  const commands=[];
  let depth=0;
  const c=new Proxy({globalAlpha:1},{
    get(target,key){
      if(key in target)return target[key];
      return (...args)=>{
        if(key==='save')depth++;
        if(key==='restore')assert.ok(--depth>=0);
        for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v),key);
        commands.push([key,...args]);
        if(key==='createRadialGradient'||key==='createLinearGradient')
          return {addColorStop(){}};
      };
    }
  });
  draw(c);assert.equal(depth,0);
  return commands;
}
function battle(id,slot,opponent,side=0){
  const shooter=fighter(id),target=fighter(opponent);
  const s=E.create(side?target:shooter,side?shooter:target,{skipIntro:true});
  s.a.x=300;s.b.x=915;
  const a=E.empty(),d=E.empty();
  const next=()=>{
    a.slot=s.frame===0?slot:null;
    d.down=opponent==='meryl_mgs1';
    d.slot=opponent==='fortune'&&s.frame===0?'specialDown':
      opponent==='olga_ninja'&&s.frame===37?'specialBack':null;
    E.step(s,side?[d,a]:[a,d]);
  };
  return {s,next,until(check){
    while(s.frame<160){next();if(check(s))return;}
    assert.fail(id+' did not reach the requested state');
  }};
}
function wake(s,q=s.projectiles[0],opts=full){
  return trace(c=>F.versus(c,q,E.owner(s,q),1,opts,s));
}
function end(s,opts=full){
  return trace(c=>F.arrivals(c,s,view,opts));
}

test('Wall ricochet and boomerang return retain a stationary turn point across skipped paints',()=>{
  for(const [id,type] of [['ocelot_mgs2','ricochet'],['dirtyduck','return']])for(const side of [0,1]){
    const {s,next,until}=battle(id,'special','meryl_mgs1',side);
    until(s=>s.events.at(-1)?.type===type);
    const q=s.projectiles[0],pivot=q.x;
    assert.equal(Math.sign(q.vx),side?1:-1);
    for(let i=0;i<9;i++){
      const before=JSON.stringify(s);
      if(i!==1){
        const commands=wake(s);
        assert.ok(commands.some(item=>item[0]==='stroke'||item[0]==='fill'));
        if(i<7){
          const [,dx]=commands.find(item=>item[0]==='translate');
          assert.equal(q.x+dx,pivot);
        }
        assert.deepEqual(wake(s),commands);
        assert.deepEqual(wake(s,q,reduced),[]);
        assert.equal(JSON.stringify(s),before);
      }
      next();
    }
  }
});

test('Ground residue is pinned at contact and does not repeat on a settled casing',()=>{
  const {s,next,until}=battle('meryl_mgs1','specialDown','meryl_mgs1');
  until(s=>s.projectiles[0]?.y===E.FLOOR-10);
  const q=s.projectiles[0],pivot=q.x;
  for(let i=0;i<8;i++){
    const commands=wake(s);
    const [,dx,dy]=commands.find(item=>item[0]==='translate');
    assert.ok(Math.abs(q.x+dx-pivot)<1e-8);
    assert.ok(Math.abs(q.y+dy-(E.FLOOR-10))<1e-8);
    next();
  }
  assert.deepEqual(wake(s,{...q,vx:0,vy:0}),[]);
  for(const invalid of [{age:0},{delay:1},{dead:true},{x:NaN},{vy:Infinity}])
    assert.deepEqual(wake(s,{...q,...invalid}),[]);
});

test('Parrying a star transfers the real owner but preserves the source art',()=>{
  const {s,next,until}=battle('ninja_mg2','special','olga_ninja');
  until(s=>s.events.at(-1)?.type==='reflect');
  const q=s.projectiles[0],before=JSON.stringify(s);
  assert.equal(q.owner,1);
  assert.equal(E.owner(s,q),s.b);
  const p=F.source(s,q,s.b);
  assert.equal(p.f,s.a.f);
  assert.equal(p.slot,1);
  assert.deepEqual(wake(s),[]);
  assert.ok(end(s).length);assert.deepEqual(end(s,reduced),[]);
  assert.equal(JSON.stringify(s),before);
  next();assert.ok(wake(s).length);
  assert.equal(E.owner(s,q),s.b);
});

test('An absorbed projectile dissipates at the shield without a new firing line',()=>{
  const {s,next,until}=battle('meryl_mgs1','special','fortune');
  until(s=>s.events.at(-1)?.type==='barrier');
  const point=host.CQC_IMPACTS.point(s.fx.at(-1));
  assert.equal(s.projectiles.length,0);
  for(let i=0;i<6;i++){
    const commands=end(s);
    assert.deepEqual(commands.find(a=>a[0]==='translate'),['translate',point.x,point.y]);
    assert.deepEqual(end(s,reduced),[]);next();
  }
  assert.deepEqual(end(s),[]);
});

test('Trap silhouettes and arming stay legible in reduced motion without an empty rectangle',()=>{
  const patterns=new Set();
  for(const tag of ['snare','decoy','smoke','tranq','wire','mine','drone','barricade','fire','volatile','explosive']){
    const tr={def:{tag,id:'fixture::special'},age:1,life:80,arm:35};
    const draw=age=>trace(c=>F.trap(c,{...tr,age},1,reduced));
    const ready=draw(35);
    assert.deepEqual(draw(2),draw(34));
    assert.deepEqual(draw(36),ready);
    assert.notDeepEqual(draw(34),ready);
    assert.ok(!ready.some(a=>a[0]==='strokeRect'||a[0]==='fillRect'));
    patterns.add(JSON.stringify(ready));
  }
  assert.equal(patterns.size,11);
});

test('Smoke, foil and broken nets use the existing clocks and are optional',()=>{
  for(const [kind,tag] of [['blast','snare'],['blast','wire'],['blast','emp'],['blast','decoy'],['smoke-cloud','smoke']]){
    const f={kind,tag,x:700,y:510,radius:100,t:30,max:30};
    const s={fx:[f]};
    assert.ok(end(s).length);
    assert.deepEqual(end(s,reduced),[]);
    f.t-=12;assert.deepEqual(end(s),[]);
  }
  const field={x:5,y:5,radius:88,life:120,max:120};
  const s={fx:[],pass7Chaff:{fields:[field]}};
  assert.ok(end(s).length);
  assert.deepEqual(end(s,reduced),[]);
  field.life-=15;assert.deepEqual(end(s),[]);
});

test('The muzzle keeps the firing angle when a round reaches an arena edge within eight ticks',()=>{
  const {s,until}=battle('ocelot_mgs2','special','meryl_mgs1');
  s.a.x=1120;s.b.x=1215;
  until(s=>s.events.at(-1)?.type==='ricochet');
  const q=s.projectiles[0],release=F.release(s.a,s.projectiles);
  assert.ok(q.vx<0&&release.age<=8);
  assert.equal(release.angle,0);
});

test('After a tag, a reflected star still refers to the thrower in reserve',()=>{
  const {s,until}=battle('ninja_mg2','special','olga_ninja');
  until(s=>s.events.at(-1)?.type==='reflect');
  const thrower=s.a,q=s.projectiles[0];
  const active={f:fighter('meryl_mgs1'),slot:0};
  const frame={...s,a:active,teams:[{members:[active,thrower]},{members:[s.b]}]};
  assert.equal(F.source(frame,q,s.b).f,thrower.f);
  assert.equal(F.source(frame,{...q,reflections:0},s.b),s.b);
  const blade={...q,def:{...q.def,id:'roster50__miller_mg2::specialDown',slot:'specialDown',kind:'projectile',tag:'ballistic',count:3}};
  const costume={uid:'roster50__miller_mg2',costume:'tuxedo',combat:{moves:{specialDown:blade.def}}};
  const source=F.source({...s,a:{f:costume}},blade,s.b);
  assert.equal(F.effect(blade,source),'thrown-knife');
  assert.equal(source.slot,blade.owner);
});

test('A natural timeout contracts the wake while the last live frame remains drawable',()=>{
  const {s,next,until}=battle('dirtyduck','special','meryl_mgs1');
  until(s=>s.projectiles[0]?.life===6);
  const q=s.projectiles[0],alpha=[];
  for(let i=0;i<6;i++){
    const c={globalAlpha:1,save(){alpha.push(this.globalAlpha)},restore(){},scale(){},rotate(){},
      beginPath(){},ellipse(){},stroke(){},moveTo(){},quadraticCurveTo(){}};
    F.versus(c,q,s.a,1,{...full,quality:2},s);
    assert.equal(c.globalAlpha,q.life/6);
    assert.ok(F.effect(q,s.a));
    next();
  }
  assert.equal(s.projectiles.length,0);
  assert.equal(F.effect(q,s.a),null);
});

test('A destroyed chaff cartridge has one cut point, local to the event and round',()=>{
  const X=host.CQC_PASS7_COMBAT_FIDELITY,pair=[fighter('old_snake'),fighter('meryl_mgs1')];
  X.apply(pair);X.attachEngine(E);
  const s=E.create(pair[0],pair[1],{skipIntro:true});
  s.a.x=300;s.b.x=700;
  const input=[E.empty(),E.empty()];
  assert.ok(E.start(s,s.a,'specialDown'));
  let contact;
  for(let i=0;i<80;i++){
    input[1].slot=i===50?'light':null;
    const q=X.chaffProjectiles(s)[0];
    if(q)contact=[q.x+q.vx,q.y+q.vy];
    E.step(s,input);
    if(s.metrics.chaffDestroyed)break;
  }
  assert.equal(s.metrics.chaffDestroyed,1);
  assert.equal(X.chaffProjectiles(s).length,0);
  assert.equal(s.pass7Chaff.fields.length,0);
  const event=s.events.at(-1),snapshot=JSON.stringify(s),commands=end(s);
  assert.deepEqual(Object.keys(event),['frame','type','actor','id']);
  assert.deepEqual(commands.find(a=>a[0]==='translate'),['translate',...contact]);
  assert.deepEqual(end(s),commands);
  assert.deepEqual(end(s,reduced),[]);
  assert.ok(end(s,{...full,noFlash:true}).length<commands.length);
  for(const other of [{frame:s.frame-1},{round:s.round+1},{phase:'roundEnd'},{events:[]},
    {pass7Chaff:{...s.pass7Chaff}},{finished:true}]){
    assert.deepEqual(end({...s,...other}),[]);
  }
  assert.equal(JSON.stringify(s),snapshot);
  for(let t=0;t<10;t++){assert.ok(end(s).length);E.step(s)}
  assert.deepEqual(end(s),[]);
  E.reset(s);assert.deepEqual(end({...s,phase:'fight',frame:event.frame}),[]);
});

test('Chaff specks stop drifting in reduced motion without hiding the field radius',()=>{
  const X=host.CQC_PASS7_COMBAT_FIDELITY;
  const field={id:3,x:360,y:440,radius:85,life:100};
  const paint=(frame,opts)=>trace(c=>X.drawChaff(c,{frame,pass7Chaff:{fields:[field]}},view.toX,view.toY,1,opts));
  assert.deepEqual(paint(12,reduced),paint(24,reduced));
  assert.notDeepEqual(paint(12,full),paint(24,full));
  assert.deepEqual(paint(12,reduced).find(a=>a[0]==='arc').slice(1,4),[360,440,85]);
});

test('Impact particles are optional while the incoming path and the turn remain visible',()=>{
  for(const [id,slot,contact]of [
    ['ocelot_mgs2','special',s=>s.events.at(-1)?.type==='ricochet'],
    ['meryl_mgs1','specialDown',s=>s.projectiles[0]?.y===E.FLOOR-10]
  ]){
    const {s,until}=battle(id,slot,'meryl_mgs1');
    until(contact);
    for(const noFlash of [false,true])for(const quality of [0,2]){
      const draw=spray=>wake(s,s.projectiles[0],{...full,noFlash,quality,spray});
      const plain=draw(false),rich=draw(true);
      assert.ok(plain.some(row=>row[0]==='stroke'));
      assert.ok(plain.length<rich.length);
      assert.deepEqual(draw(false),plain);
    }
  }
});
