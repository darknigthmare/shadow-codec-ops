import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const root=vm.createContext({});
const load=name=>vm.runInContext(readFileSync(
  new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),root);
for(const name of ['gestes','pass35-pw-box-articulation','cadence','cadence-reperes','cadence-viseurs'])load(name);
const V=root.CQC_CADENCE,B=root.CQC_PASS35_PW_BOX_ARTICULATION;
const samples=[
  ['archive__old_snake_touch','super',55,1,'61a4f6f2a9e319f31788f77856818a7f58975dcbb4b60bfd466866464db9fc2c',[64,458,180,208],[.705556,.990385]],
  ['archive__old_snake_touch','super',55,-1,'a543bf4e51a4205a1f37a3c2a760e53f93f0670115f843684dd3c4323ab078ed',[39,436,218,207],[.458716,.990338]],
  ['core__crying_wolf','super',55,1,'adaba4c75ca32e9488828e33452ac5cc693b8b64f65e5b99b0e6355188ccb0cd',[548,134,455,275],[.47692307692307695,.9818181818181818]],
  ['pass19__fenrir_mgr','super',40,1,'6b608a0c47ac6d4fe247a8e266da3e3f8d49d1d4cb139a6c463f209146d47981',[547,101,449,312],[.48552338530066813,.9839743589743589]],
  ['pass19__hammerhead_mgr','special',22,1,'269e2cb79c604df698a675bc1a0172f99e5590f3afe8c525804176658e4670da',[530,115,469,265],[.509594882729211,.9811320754716981]]
];
function context(face=1){
  const stack=[],ink=[];
  let m=[face*.91,0,0,.91,672,487];
  const check=(...a)=>assert.ok(a.every(Number.isFinite));
  return {ink,save(){stack.push(m);},restore(){m=stack.pop();},
    getTransform(){const [a,b,c,d,e,f]=m;return {a,b,c,d,e,f};},
    translate(x,y){const [a,b,c,d,e,f]=m;m=[a,b,c,d,e+a*x+c*y,f+b*x+d*y];},
    rotate(v){
      const [a,b,c,d,e,f]=m,x=Math.cos(v),y=Math.sin(v);
      m=[a*x+c*y,b*x+d*y,c*x-a*y,d*x-b*y,e,f];
    },
    beginPath(){},clip(){},arc:check,moveTo:check,lineTo:check,rect:check,closePath(){},
    drawImage(_, ...rect){check(...m,...rect);ink.push([m,rect]);},
    done(){assert.equal(stack.length,0);assert.deepEqual(m,[face*.91,0,0,.91,672,487]);}
  };
}
function at(m,t){
  const k=t<m.startup?0:t<m.startup+m.active?1:2;
  const phase=['startup','active','recovery'][k];
  return {animationActive:true,moveSlot:m.slot,versusMove:m,attackPhase:phase,
    phaseProgress:(t-[0,m.startup,m.startup+m.active][k])/m[phase],
    versusAttack:{def:m,name:m.slot,t},attack:k===1};
}

test('Aiming settles a free joint only, then leaves both sight ticks and ignition untouched',()=>{
  for(const [uid,slot,startup,sign,sha256,rect,pivot]of samples)for(const flip of [1,-1]){
    const m=Object.freeze({kind:'projectile',tag:'precision',telegraph:true,slot,startup,active:1,recovery:40});
    const frame=Object.freeze({sha256,rect,pivot,muzzle:[rect[0]+rect[2]-4,rect[1]+20,.07]});
    const [,,w,h]=rect,entry=Object.freeze({uid}),image={};
    const draw=t=>{
      const c=context(flip),motion={source:'engine-versus-owner'},expected={};
      const p=Object.freeze({...at(m,t),nativeSpriteMotion:motion});
      assert.equal(V.score(uid,p),null);
      const ok=V.draw(c,entry,{frame},image,.5,p);
      c.done();
      if(t>=startup-2){
        assert.equal(ok,false);assert.equal(c.ink.length,0);
        return null;
      }
      assert.equal(ok,true);
      assert.equal(c.ink.length,2);
      const [[fixed,bounds],[part,sample]]=c.ink;
      assert.deepEqual(fixed,[flip*.91,0,0,.91,672,487]);
      assert.deepEqual(bounds,[...rect,-w*.5*pivot[0],-h*.5*pivot[1],w*.5,h*.5]);
      assert.deepEqual(sample,bounds);
      assert.ok(Math.abs(part[1])>0);
      assert.ok(Math.abs(part[0]*part[3]-part[1]*part[2]-flip*.91*.91)<1e-10);
      V.barrel(c,frame,expected,sign*flip,...bounds.slice(4));
      assert.deepEqual(motion.barrel,expected.barrel);
      return part;
    };
    const seen=[];
    for(let t=Math.floor(startup*.6)+1;t<=startup;t++)seen.push([t,draw(t)]);
    assert.ok(new Set(seen.map(([,p])=>JSON.stringify(p))).size>=3);
    for(const [t,p]of seen.reverse())assert.deepEqual(draw(t),p);
  }
});

test('Sight profiles do not transfer to unrelated cells, moves or motion settings',()=>{
  const [uid,slot,startup,,sha256,rect,pivot]=samples[0],entry={uid},frame={sha256,rect,pivot};
  const m={kind:'projectile',slot,telegraph:true,startup,active:1,recovery:33};
  const p=at(m,40),s=root.CQC_CADENCE_VISEURS;
  for(const change of [{reducedMotion:true},{motion:false},{cadenceCore:true},{animationActive:false},
    {hit:true},{ko:true},{getup:true},{defense:{}},{impact:{}},{moveSlot:'heavy'},{phaseProgress:NaN}]){
    const c=context();
    assert.equal(s.draw(c,entry,{frame},{},1,{...p,...change},1),false);
    c.done();assert.deepEqual(c.ink,[]);
  }
  for(const [owner,f]of [[{uid:'other'},frame],[entry,{...frame,sha256:sha256.slice(1)}],
    [entry,{...frame,rect:[rect[0]+1,...rect.slice(1)]}]]){
    assert.equal(s.draw(context(),owner,{frame:f},{},1,p,1),false);
  }
  assert.equal(V.draw(context(),entry,{frame,presentation:'verified-delayed-burst-source-frame'},{},1,p),false);
  root.CQC_CADENCE_VISEURS=undefined;
  try{assert.equal(V.draw(context(),entry,{frame},{},1,p),false);}
  finally{root.CQC_CADENCE_VISEURS=s;}
});

test('Long openings preserve hit and Core clocks while splitting seven-tick holds',()=>{
  for(const [slot,kind,startup]of [['super','projectile',55],['special','heal',55],['super','melee',56]]){
    const move={slot,kind,startup,active:1,recovery:37,telegraph:kind==='projectile'};
    const spans=new Map();
    for(let t=0;t<startup;t++){
      const p=at(move,t),k=V.timing(p);
      spans.set(k.i,(spans.get(k.i)||0)+1);
      assert.equal(V.timing({...p,cadenceCore:true}).count,9);
    }
    assert.ok(Math.max(...spans.values())<=6);
    assert.equal(V.score('pass19__rescue_box_pw',at(move,startup)),null);
  }
});

test('Box operators release the shell before taking aim and after the last recoil',()=>{
  const views=[
    ['833,83,621,432','808,559,653,428','847,93,618,423'],
    ['824,65,658,441','845,550,661,426','839,62,636,438']
  ];
  for(const uid of B.tankUIDs)for(const shapes of views)for(const burst of [false,true]){
    const m={kind:'projectile',slot:burst?'super':'special',startup:25,active:1,recovery:33,
      ...(burst?{count:3,interval:14}:{})};
    const frames=shapes.map(shape=>{
      const row=B.layouts().find(q=>q.key.endsWith('#'+shape)&&q.uids.includes(uid));
      return {file:row.key.split('#')[0],sha256:row.sha256,rect:shape.split(',').map(Number),pivot:row.sourcePivot};
    });
    let moving=0,longest=0,streak=0,prior;
    for(let t=0;t<59;t++){
      const pose=at(m,t),frame=frames[t<25?0:t===25?1:2];
      pose.boxFireAge=B.fireAge({attack:pose.versusAttack,f:{uid},life:1,hit:0});
      function draw(cadence){
        const c=context();
        assert.equal(B.drawSourceParts(c,{cadence,frame,image:{},factor:.65,pose,requested:'shoot',entry:{uid}}),true);
        c.done();return c.ink;
      }
      const classic=draw(null),live=draw(V);
      if(t>=23&&t<=(burst?61:33))assert.deepEqual(live,classic);
      if(live.length>classic.length){assert.deepEqual(live[0],classic[0]);moving++;}
      if(pose.boxFireAge===0)assert.ok(B.weaponPoint(uid,frame,pose,.65));
      const key=JSON.stringify(live);streak=key===prior?streak+1:1;
      longest=Math.max(longest,streak);prior=key;
    }
    assert.ok(moving>0);
    assert.ok(longest<=6,uid+' '+longest);
  }
});

test('Three accessory stops separate without lifting a planted chassis',()=>{
  for(const name of ['cadence-machine','cadence-machine-data','cadence-machine-native'])load(name);
  const cases=[
    ['pass19__raptor_mgr','607036135a44691b11c4b5b74bb36e020b471a2a689b486ba6a601ca630d2d7d',[558,54,414,405],12,15],
    ['pass19__raptor_mgr','f09832d1c0f06194eae519e5874dee27b6feb622530efdc3aeebf0f8661ba015',[39,948,291,268],32,37],
    ['pass19__crawler_survive','922614d9c5b5748a82ef82714a4e8d0add5775df6d870654f96b1b7859ab962a',[564,162,411,259],15,19]
  ];
  for(const [uid,sha256,rect,a,b] of cases){
    const m=uid==='pass19__raptor_mgr'?
      {slot:'heavy',kind:'melee',tag:'blade',startup:26,active:6,recovery:36}:
      {slot:'throw',kind:'melee',tag:'grapple',startup:8,active:2,recovery:34};
    const frame={sha256,rect,pivot:[.5,.98]},model=V.lookup(frame);
    assert.ok(model);
    function inspect(t,core=false){
      const ctx=context(),pose={...at(m,t),cadenceCore:core};
      const found=root.CQC_CADENCE_MACHINE.paint(ctx,{frame,model,velocity:V.score(uid,pose),
        uid,pose,spread:V.spread,sample:()=>ctx.drawImage({},...rect)});
      assert.ok(found);ctx.done();
      return ctx.ink;
    }
    const left=inspect(a),right=inspect(b);
    assert.deepEqual(left[0],right[0]);
    assert.notDeepEqual(left[1],right[1]);
    assert.deepEqual(left,inspect(a));
    assert.deepEqual(inspect(a,true),inspect(b,true));
  }
});
