import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function load(){
  const h=vm.createContext({});
  for(const name of ['original-fighters-reprise','pass8-combat-engine','impacts','optique-meteo','degats-decor']){
    vm.runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),h);
  }
  const E=h.CQCCombat048Pass8,kit=h.CQC_ORIGINAL_FIGHTERS;
  const s=E.create(kit.clone()[0],kit.clone()[0],{training:true});
  s.stage={id:'tanker_deck'};
  return {s,E,D:h.CQC_DEGATS_DECOR,I:h.CQC_IMPACTS};
}
function protect(api){
  const before=JSON.stringify(api.s);
  api.D.record(api.s);api.D.record(api.s);
  assert.equal(JSON.stringify(api.s),before);
  return api.D.status(api.s);
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
const shot=(x,y,vx,tag='rail')=>({x,y,vx,vy:0,def:{tag},age:1,life:8});
const camera=(z=1,pan=0)=>({zoom:z,toX:x=>640+(x-640-pan)*z,toY:y=>568+(y-568)*z});
function paint({s,D},options={},view=camera(),scene={}){
  const saved=[],lights=[],strokes=[],polygons=[],ellipses=[];
  let a=1,b=0,c=0,d=1,x=0,y=0,points=[];
  const ink=k=>typeof k==='string'?k:null;
  const point=(u,v)=>[x+a*u+c*v,y+b*u+d*v];
  const ctx=new Proxy({
    save(){saved.push([a,b,c,d,x,y]);},restore(){[a,b,c,d,x,y]=saved.pop();},
    translate(u,v){[x,y]=point(u,v);},
    scale(u,v){a*=u;b*=u;c*=v;d*=v;},
    rotate(t){const u=Math.cos(t),v=Math.sin(t);[a,b,c,d]=[a*u+c*v,b*u+d*v,c*u-a*v,d*u-b*v];},
    beginPath(){points=[];},moveTo(u,v){points.push(point(u,v));},lineTo(u,v){points.push(point(u,v));},
    stroke(){strokes.push([ink(this.strokeStyle),points]);},fill(){polygons.push([ink(this.fillStyle),points]);},
    ellipse(u,v,w,h){ellipses.push([ink(this.fillStyle),...point(u,v),w,h]);},
    createRadialGradient(u,v,_,_x,_y,r){lights.push([...point(u,v),r]);return {addColorStop(){}};},
    createLinearGradient(){return {addColorStop(){}};}
  },{get:(o,k)=>o[k]??(()=>{})});
  D.draw(ctx,s,view,{weather:true,sceneryDamage:true,spray:true,quality:0,...options},s.stage,[],null,scene);
  assert.equal(saved.length,0);
  return {lights,strokes,polygons,ellipses};
}

test('A reflected or absorbed last segment reaches the same fitting as a hit, even on the first tick',()=>{
  const api=load(),{E,I,D}=api;
  for(const sign of [-1,1])for(const mode of ['reflect','barrier','hit'])for(const reaches of [false,true]){
    const s=api.s=E.create(api.s.a.f,api.s.b.f,{training:true});
    s.stage={id:'tanker_deck'};
    const a=sign>0?s.a:s.b,b=sign>0?s.b:s.a,at=x=>sign>0?x:480-x;
    a.x=at(67);b.x=at((reaches?205:196)+E.box(b).w/2);
    if(mode==='reflect'){
      const m=b.f.combat.moves.specialBack;
      Object.assign(m,{kind:'parry',parryMode:'projectile',travel:0});
      assert(E.start(s,b,'specialBack'));b.attack.t=m.startup;
    }else if(mode==='barrier')b.buffs.barrier={t:60,hits:1};
    const q={...shot(at(183),424,18*sign),owner:a.slot,def:a.f.combat.moves.specialForward,
      age:0,id:1,hitTargets:{},reflections:0,damageScale:1};
    s.projectiles.push(q);E.step(s);
    const f=s.fx.find(f=>I.round(f)===q);
    assert.equal(I.point(f)?.kind,mode==='hit'?'shot':mode);
    close(I.point(f).x,at(reaches?205:196));
    assert.equal(protect(api).props[0].hp,reaches?1:2);
    E.step(s);D.record(s);
    assert.equal(D.status(s).props[0].hp,reaches?1:2);
  }
});

test('Range expiry still paints a crossing. Cancellation without an advance cannot hit through scenery',()=>{
  for(const [x,expected] of [[900,1],[917,2]]){
    const api=load(),{E,s}=api;
    s.a.x=70;s.b.x=x;
    for(let i=0;i<53;i++){
      E.step(s,[E.empty(),{...E.empty(),slot:i===0?'specialForward':null}]);
      assert.equal(protect(api).props[0].hp,i===52?expected:2);
    }
    assert.equal(s.projectiles.length,0);
  }
  const api=load(),q=shot(185,425,42);
  api.s.projectiles=[q];protect(api);
  q.dead=true;q.x=240;api.s.projectiles=[];api.s.frame++;
  assert.equal(protect(api).broken,0);
});

test('The ignition front travels from the real strike to the next fitting over 20 steps in either direction',()=>{
  for(const side of [-1,1])for(const volumes of [false,true]){
    const api=load(),{s}=api;
    const source=1035+162*side,view=camera(.71,67);
    s.projectiles=[shot(source,521,-94*side)];
    const state=protect(api);
    assert.equal(state.broken,1);assert.equal(state.pending,1);
    const initial=source+27*side,final=1035+116*.41*side;
    let lastX;
    for(let i=0;i<20;i++){
      if(i){s.frame++;protect(api);}
      const {lights}=paint(api,{volumes},view);
      const front=lights.filter(([, ,r])=>r>=7&&r<30);
      assert.equal(front.length,1);
      const [x,y]=front[0];close(x,view.toX(initial+(final-initial)*i/20));
      if(!i)close(y,view.toY(521));
      if(i===10)assert(y<view.toY(568-110*.76));
      if(i)assert((lastX-x)*side>0);
      lastX=x;s.projectiles=[];
    }
    s.frame++;
    const next=protect(api);
    assert.equal(next.chained,1);
    const lights=paint(api,{volumes},view).lights;
    const wall=lights.find(([, ,r])=>r===(volumes?60:30));
    close(wall[0],view.toX(final));close(wall[1],view.toY(568-110*.76));
    const off=paint(api,{volumes},{...view,noFlash:true});
    assert(!off.lights.some(([, ,r])=>r>=7));
    assert(!paint(api,{volumes},{...view,reducedMotion:true}).lights.some(([, ,r])=>r>=7));
  }
});

test('A direct strike cancels only the pending fuse it reaches. Skipped frames preserve the first cascade',()=>{
  const api=load(),{s,D}=api;
  s.projectiles=[shot(873,521,89)];protect(api);
  s.projectiles=[];s.frame=8;s.fx=[{kind:'blast',tag:'explosive',x:1033,y:511,t:30,max:30}];
  const step=protect(api);
  assert.equal(step.props[1].brokenAt,8);assert.equal(step.props[1].due,undefined);
  const flash=paint(api).lights.find(([, ,r])=>r===30);
  close(flash[0],1033);close(flash[1],511);
  s.fx=[];s.frame=36;
  const end=protect(api);
  assert.equal(end.props[3].brokenAt,28);assert.equal(end.chained,1);
  const picture=paint(api);assert.deepEqual(picture,paint(api));
  assert.deepEqual(end,D.status(s));
});

test('Chips start on the skin, stop with the spray option, and leave the inset scar intact',()=>{
  const api=load();
  api.s.projectiles=[shot(300,424,130,'ballistic')];protect(api);
  const normal=paint(api),off=paint(api,{spray:false}),reduced=paint(api,{},{...camera(),reducedMotion:true});
  const chips=frame=>frame.strokes.filter(([ink])=>ink==='#addde4');
  assert.equal(chips(normal).length,6);
  assert.deepEqual(chips(normal)[0][1][0],[203,424]);
  assert.equal(chips(off).length,0);
  assert.equal(chips(reduced).length,0);
  for(const picture of [normal,off,reduced]){
    assert(picture.ellipses.some(([ink,x,y])=>ink==='#12100ee8'&&x===240-74*.4&&y===424));
  }
});

test('Falling panels stay above the floor, use weather only when enabled and settle without a second clock',()=>{
  const api=load(),{s}=api;
  s.projectiles=[shot(873,521,89)];protect(api);
  s.projectiles=[];
  const wet={wet:true,weather:'rain'},snow={weather:'snow'},petals={weather:'petals'};
  const palette=new Set(['#592b23','#202829']);
  for(let i=1;i<=86;i++){
    s.frame=i;protect(api);
    const image=paint(api,{},camera(),wet);
    for(const [ink,poly] of image.polygons)if(palette.has(ink)){
      assert(poly.every(([x,y])=>Number.isFinite(x+y)&&y<=568));
    }
    if(i===7){
      const quiet={...camera(),noFlash:true},still={...camera(),reducedMotion:true};
      const off=paint(api,{spray:false},quiet,wet);
      assert(!off.strokes.some(([ink])=>ink==='#c7e8f4'));
      assert(image.strokes.some(([ink])=>ink==='#c7e8f4'));
      assert.notDeepEqual(paint(api,{},quiet,petals),paint(api,{},quiet,snow));
      assert.deepEqual(paint(api,{weather:false},quiet,wet),paint(api,{weather:false},quiet,snow));
      assert.deepEqual(paint(api,{},still,wet),paint(api,{},still,snow));
    }
  }
  s.frame=300;protect(api);
  assert.deepEqual(paint(api,{weather:false},{...camera(),noFlash:true}),paint(api,{weather:false},{...camera(),reducedMotion:true}));
});
