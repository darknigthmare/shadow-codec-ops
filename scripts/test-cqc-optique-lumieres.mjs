import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../public/cqc/src/cqc-optique-lumieres.js',import.meta.url),'utf8');
const view={toX:x=>x*.5+25,toY:y=>568+(y-568)*.5,zoom:.5};
const shot={kind:'projectile',tag:'ballistic',startup:7,active:1,count:3};
const actor={x:720,y:568,face:-1,f:{uid:'test'},attack:{def:shot,t:9,id:7},slot:0};
const projectile={x:500,y:410,age:3,life:79,def:shot,burstId:7,owner:0};
const blast={kind:'blast',tag:'explosive',x:200,y:400,max:26,t:22};
function setup(extra={}){
  const root=vm.createContext(extra);
  vm.runInContext(source,root);
  return root.CQC_OPTIQUE_LUMIERES;
}

test('Reviewed muzzles use the same facing, frame and zoom as weapon art, including a missing socket',()=>{
  let visible=true;
  const {collect}=setup({
    CQC_PASS46_NATIVE_ORIGINS:{
      owns:p=>p===actor,
      presentationOrigin:(p,m,{frame})=>{
        assert.equal(frame,42);assert.equal(m,shot);
        return visible?{forward:81,height:140}:null;
      }
    },
    CQC_PASS19_VERSUS_SPATIAL:{projectileOrigin(){assert.fail('wrong muzzle');}}
  });
  const s={a:actor,frame:42};
  const [light]=collect(s,view);
  assert.equal(light.x,view.toX(720-81));
  assert.equal(light.y,view.toY(568-140));
  visible=false;
  assert.equal(collect(s,view).length,0);
});

test('Native fire and delayed burst effects track their owner without replaying the simulation',()=>{
  const {collect}=setup({
    CQCCombat048Pass8:{box:()=>({h:192})},
    CQC_PASS19_VERSUS_SPATIAL:{
      ratio:()=>.8,
      projectileOrigin:(p,m,box)=>{assert.equal(box.h,240);return {forward:90,height:120};}
    }
  });
  const s={b:{...actor,attack:{...actor.attack,t:31}},projectiles:[projectile]};
  const before=JSON.stringify(s);
  const lights=collect(s,view);
  assert.equal(lights.length,2);
  assert.equal(lights[0].x,view.toX(630));
  assert.equal(lights[1].x,view.toX(projectile.x));
  assert.deepEqual(collect(s,view),lights);
  assert.equal(JSON.stringify(s),before);
  for(const entry of [{delay:1},{dead:true},{age:0}])
    assert.equal(collect({...s,projectiles:[{...projectile,...entry}]},view).length,0);
  assert.equal(collect({...s,projectiles:[{...projectile,owner:1}]},view).length,1);
});

test('Veilbreak weapons use machine offsets and the active contact box in world space',()=>{
  const {collect}=setup({
    VeilbreakSpace:{},
    CQCCombat048Pass8:{box:()=>({h:510}),hitbox:()=>({x:152,y:211,w:180,h:120})},
    CQC_PASS19_VERSUS_SPATIAL:{
      projectilePoint:(p,m,box)=>{assert.equal(box.h,510);return {x:484,y:220};}
    }
  });
  const [light]=collect({a:actor},view);
  assert.equal(light.x,view.toX(484));
  assert.equal(light.y,view.toY(220));
  const attack={def:{kind:'melee',tag:'electric',startup:2,active:5},t:4};
  const [arc]=collect({b:{...actor,attack}},view);
  assert.equal(arc.x,view.toX(242));
  assert.equal(arc.y,view.toY(271));
});

test('Energy blade glow follows the visible slash and never lights throws, normal steel or recovery',()=>{
  const move={kind:'melee',tag:'blade',startup:5,active:5,reach:160};
  const cut={...actor,f:{uid:'core__sam',reach:1.2},attack:{def:move,t:6}};
  const {collect}=setup({CQCCombat048Pass8:{hitbox:()=>({y:322,h:64}),onField:s=>[s.assist]}});
  const [light]=collect({assist:cut},view);
  assert.equal(light.y,view.toY(354));
  assert.equal(light.x,view.toX(cut.x-160*1.2*.45));
  assert.ok(light.color[0]>light.color[2]);
  const blue=collect({assist:{...cut,f:{uid:'core__raiden',combat:{passive:{bladeEnergy:3}}}}},view)[0];
  assert.ok(blue.color[0]<blue.color[2]);
  for(const change of [{f:{uid:'test'}},{attack:{def:move,t:4}},{attack:{def:move,t:10}},
    {attack:{def:{...move,level:'throw'},t:6}},{hit:1},{life:0}])
    assert.equal(collect({assist:{...cut,...change}},view).length,0);
});

test('Lights respect accessibility, clamp visible sources and decay with the effect clock',()=>{
  const {collect}=setup();
  const s={fx:[blast],projectiles:[projectile]};
  for(const option of ['noFlash','reducedMotion'])assert.equal(collect(s,{...view,[option]:true}).length,0);
  const [bright]=collect(s,view),[faint]=collect({fx:[{...blast,t:2}]},view);
  assert.ok(bright.intensity>faint.intensity);
  assert.equal(bright.y,view.toY(400));
  for(const change of [{t:0},{x:NaN},{y:4000},{kind:'text'}])
    assert.equal(collect({fx:[{...blast,...change}]},view).length,0);
  assert.equal(collect({fx:Array(9).fill(blast)},view).length,1);
  const many=collect({fx:Array.from({length:10},(_,i)=>({...blast,x:100*i}))},view);
  assert.equal(many.length,6);
  assert.ok(many.every(l=>[l.intensity,...l.color].every(n=>n>0&&n<=1)));
});

test('Additive glow only paints the local disc and restores prior compositing state',()=>{
  const {collect,draw}=setup();
  const lights=collect({fx:[blast]},view),[{x,y,radius}]=lights;
  const ops=[];
  const c={globalAlpha:.8,globalCompositeOperation:'source-over',
    save(){ops.push('save');},restore(){ops.push('restore');},
    createRadialGradient(...args){
      assert.deepEqual(args,[x,y,0,x,y,radius]);
      return {addColorStop(t,colour){if(t===1)assert.match(colour,/,0\)$/);}};
    },
    fillRect(...args){
      assert.deepEqual(args,[x-radius,y-radius,radius*2,radius*2]);
      assert.equal(c.globalCompositeOperation,'lighter');
      assert.ok(c.globalAlpha<.8);
      ops.push('paint');
    }
  };
  draw(c,[]);draw(c,lights);
  assert.deepEqual(ops,['save','paint','restore']);
});

test('Each box salvo pulse uses the live, recoiling barrel and suppresses invalid sockets',()=>{
  let age=2,visible=true;
  const {collect}=setup({
    CQC_PASS35_PW_BOX_ARTICULATION:{ownsProjectile:p=>p===actor,fireAge:()=>age},
    CQC_PASS19_VERSUS_SPATIAL:{projectileOrigin:()=>({
      forward:127,height:114,reviewKind:visible?'source-native-pw-cardboard-tube-shared-render-emission':'estimated'
    })}
  });
  const scene={a:actor,frame:98};
  const first=collect(scene,view);
  assert.equal(first.length,1);
  assert.equal(first[0].x,view.toX(actor.x-127));
  assert.equal(first[0].y,view.toY(actor.y-114));
  assert.equal(collect(scene,{...view,reducedMotion:true}).length,0);
  assert.equal(collect(scene,{...view,noFlash:true}).length,0);
  age=null;assert.equal(collect(scene,view).length,0);
  age=0;visible=false;assert.equal(collect(scene,view).length,0);
});
