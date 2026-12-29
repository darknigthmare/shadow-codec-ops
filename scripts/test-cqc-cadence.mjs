import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const versus=read('modules/unified-versus-v055.html');
const roster=JSON.parse(versus.split('const FIGHTERS=')[1].split('];')[0]+']');
const host={};
for(const name of ['gestes','pass35-pw-box-articulation','cadence']){
  runInNewContext(read('src/cqc-'+name+'.js'),host);
}
const cadence=host.CQC_CADENCE,boxes=host.CQC_PASS35_PW_BOX_ARTICULATION;
const data=read('src/cqc-cadence-reperes.js');
let sheets;
runInNewContext(data,{CQC_CADENCE:{register(rows){sheets=rows;}}});
cadence.register(sheets);
const uid='core__meryl_mgs1';
const fighter=roster.find(f=>f.uid===uid);
function at(m,t){
  const startup=t<m.startup,age=t-m.startup;
  const phase=startup?'startup':age<m.active?'active':'recovery';
  const elapsed=startup?t:age<m.active?age:age-m.active;
  return {animationActive:true,attackPhase:phase,moveSlot:m.slot,versusMove:m,
    phaseProgress:elapsed/m[phase],attackTime:t/60,actionTime:t/60};
}

test('Versus and Core load each set of measured points once, after its renderer',()=>{
  for(const page of [versus,read('modules/core-v032.html')]){
    let prev=-1;
    for(const name of ['gestes','cadence','cadence-reperes','cadence-machine','cadence-machine-data',
      'cadence-machine-native','transfert','transfert-reperes']){
      const tag='../src/cqc-'+name+'.js';
      assert.equal(page.split(tag).length,2,tag);
      assert.ok(page.indexOf(tag)>prev,tag);
      prev=page.indexOf(tag);
    }
  }
});

test('Measured pivots are bound to an exact atlas and region in each direction',()=>{
  let cells=0,canes=0,heads=0,hands=0;
  const seen=new Set(),directions=new Set();
  for(const [sha,sign,kind,...rows]of sheets){
    assert.match(sha,/^[a-f0-9]{64}$/);
    directions.add(sign);
    for(const row of rows){
      const rect=row.slice(0,4);
      assert.ok(rect.every(Number.isInteger)&&rect[2]>0&&rect[3]>0);
      const id=sha+':'+rect.join();
      assert.ok(!seen.has(id),id);seen.add(id);
      const f=Object.freeze({sha256:sha,rect});
      const model=cadence.lookup(f);
      assert.equal(cadence.lookup(f),model);
      assert.equal(model.kind,kind);assert.equal(model.sign,sign);
      assert.equal(model.body,row[4]);
      const [x,y,r,p,gain=100]=model.body;
      assert.ok([x,y,r,gain].every(Number.isFinite)&&r>0&&gain>0&&gain<=100);
      if(Array.isArray(p?.[0])){
        assert.ok(p.length===3&&Number.isFinite(p[1])&&Number.isFinite(p[2]));
        canes++;
      }
      if(model.neck)heads++;
      if(model.arm)hands++;
      cells++;
    }
  }
  assert.deepEqual([...directions].sort(),[-1,1]);
  assert.ok(cells>=30765&&heads>=8000&&hands>=8000&&canes>=63);
  const [sha,,,row]=sheets[0];
  assert.equal(cadence.lookup({sha256:sha,rect:[0,0,1,1]}),null);
  assert.equal(cadence.lookup({sha256:'absent',rect:row.slice(0,4)}),null);
});

test('Every real command keeps its first contact, telegraph and bursts on their approved tick',()=>{
  let salvos=0,firings=0,contacts=0,locks=0;
  for(const {uid,combat}of roster){
    for(const m of Object.values(combat.moves)){
      const fire=m.kind==='projectile';
      const span=m.startup+m.active+m.recovery;
      const single=at(m,m.startup);
      assert.equal(cadence.score(uid,single),null);
      contacts++;
      if(!fire)continue;
      if(m.count>1)salvos++;
      firings+=m.count||1;
      for(let t=0;t<span;t++){
        const p=at(m,t);
        const info=cadence.salvo(uid,p);
        const state=cadence.score(uid,p);
        if(p.attackPhase==='active'||m.telegraph&&p.attackPhase==='startup'&&p.phaseProgress>.6){
          assert.equal(state,null);
        }
        if(boxes.tankUIDs.includes(uid))assert.equal(info,null);
        if(info){
          assert.ok(p.attackPhase==='recovery'&&m.count>1&&t-m.startup<=(m.count-1)*m.interval);
          const age=(t-m.startup)%m.interval;
          assert.equal(info.lock,age===0||age===m.interval-1);
          if(info.lock){assert.equal(state,null);locks++;}
        }
      }
    }
  }
  assert.equal(contacts,roster.length*10);
  assert.ok(salvos>=230&&firings>=1600&&locks>1000);
});

test('A reserved burst holds the admitted firing cell only as long as needed',()=>{
  const move={kind:'projectile',slot:'special',startup:7,active:1,recovery:28,count:3,interval:7};
  const [sha,,,row]=sheets[0];
  const entry={uid};
  const fired={frame:{sha256:sha,rect:row.slice(0,4)}},rest={frame:{}};
  const select=(actor,p)=>{
    assert.equal(actor,entry);assert.equal(p.attackPhase,'active');
    assert.equal(p.actionTime,move.startup/60);assert.equal(p.phaseProgress,0);
    return fired;
  };
  const p=at(move,12);
  for(const n of [0,1,6,7,8,13,14,15]){
    assert.equal(cadence.sustain(entry,at(move,n+7),rest,select),n&&n<=14?fired:rest);
  }
  for(const extra of [{hit:true},{motion:false},{reducedMotion:true},{ko:true},{getup:true},{cadenceCore:true}]){
    assert.equal(cadence.sustain(entry,{...p,...extra},rest,select),rest);
  }
  const exact={...rest,presentation:'confirmed-delayed-burst-source-frame'};
  assert.equal(cadence.sustain(entry,p,exact,select),exact);
  assert.equal(cadence.sustain({...entry,costumeParts:{}},p,rest,select),rest);
  assert.equal(cadence.sustain(entry,p,rest,()=>({frame:{sha256:'lost',rect:[0,0,1,1]}})),rest);
});

test('Authored motifs guide the stroke, independent of render order and wall time',()=>{
  const m=fighter.combat.moves.heavy;
  const p=at(m,Math.floor(m.startup*.45));
  const stroke=cadence.score(uid,p);
  assert.ok(stroke&&Math.abs(stroke.tilt)>.3);
  assert.notDeepEqual(stroke,cadence.score('core__solid',p));
  const moves=new Set();
  for(let t=m.startup+m.active+m.recovery-1;t>=0;t--){
    const q=at(m,t);
    const v=cadence.score(uid,q);
    if(v){
      assert.ok(Math.abs(v.tilt)<=7&&Math.abs(v.arm)<=12&&Math.abs(v.nod)<=5&&v.drop<=4.5);
      moves.add(JSON.stringify(v));
    }
  }
  assert.ok(moves.size>=10);
  assert.deepEqual(cadence.score(uid,{...p,time:213,frame:947}),stroke);
  for(const extra of [{ko:true},{getup:true},{motion:false},{reducedMotion:true},
    {animationActive:false},{phaseProgress:NaN},{attackPhase:'ended'}]){
    assert.equal(cadence.score(uid,{...p,...extra}),null);
  }
  assert.equal(cadence.score(uid,{...p,hit:true,hitTime:0}),null);
  assert.ok(cadence.score(uid,{...p,hit:true,hitTime:4/60}).tilt<0);
  assert.equal(cadence.score(uid,{...p,hit:true,hitTime:1}),null);
});

test('The operators support the lid of each box without moving the feet or an aimed tube',()=>{
  let split=0;
  const seen=new Set(),poses=[];
  let angle=0,stack=[];
  const finite=(...args)=>assert.ok(args.every(Number.isFinite));
  const c={save(){stack.push(angle);},restore(){angle=stack.pop();},
    beginPath(){},clip(){},moveTo:finite,lineTo:finite,closePath(){},translate:finite,
    rotate(a){finite(a);angle+=a;},drawImage(_,...coords){finite(...coords);poses.push(angle);}};
  const m={kind:'mobility',slot:'specialForward',startup:8,active:18,recovery:23};
  for(const row of boxes.layouts()){
    const [file,r]=row.key.split('#');
    const frame={file,sha256:row.sha256,rect:r.split(',').map(Number),pivot:row.sourcePivot};
    const args={cadence,frame,image:{},factor:.7,pose:at(m,4),requested:'shoot',entry:{uid:row.uids[0]}};
    if(row.ko)continue;
    poses.length=0;
    assert.equal(boxes.drawSourceParts(c,args),true);
    assert.deepEqual(stack,[]);assert.equal(angle,0);
    assert.equal(poses.length,2);assert.equal(poses[0],0);
    assert.ok(poses[1]!==0&&Math.abs(poses[1])<=.028*frame.rect[3]/frame.rect[2]);
    assert.equal(Math.sign(poses[1]),row.side==='left'?-1:1);
    for(const pose of [{...args.pose,reducedMotion:true},at({...m,kind:'projectile'},0)]){
      poses.length=0;
      assert.equal(boxes.drawSourceParts(c,{...args,pose}),true);
      assert.deepEqual(poses,[0]);
    }
    split++;
    for(const owner of row.uids)seen.add(owner);
  }
  assert.equal(split,210);assert.equal(seen.size,9);
});

test('Each suspended prop keeps a fixed outline and clears the floor under both extremes',()=>{
  let drawings=0,pendants=0;
  for(const [sha,,, ...rows]of sheets)for(const row of rows){
    const body=row[4],strings=body[5];
    if(!strings)continue;
    drawings++;pendants+=strings.length;
    const frame={sha256:sha,rect:row.slice(0,4),pivot:[.5,1]};
    const model=cadence.lookup(frame);
    for(const direction of [1,-1]){
      const stack=[],samples=[];
      let a=1,b=0,d=0,e=0,f=1,g=0,strokes=0,arcs=0;
      const finite=(...args)=>assert.ok(args.every(Number.isFinite));
      const c={
        save(){stack.push([a,b,d,e,f,g]);},
        restore(){[a,b,d,e,f,g]=stack.pop();},
        translate(x,y){d+=x*a+y*b;g+=x*e+y*f;},
        scale(x,y){a*=x;e*=x;b*=y;f*=y;},
        rotate(theta){
          const cs=Math.cos(theta),sn=Math.sin(theta);
          [a,b,e,f]=[a*cs+b*sn,b*cs-a*sn,e*cs+f*sn,f*cs-e*sn];
        },
        beginPath(){},moveTo:finite,lineTo:finite,clip(){},closePath(){},rect:finite,
        drawImage(){samples.push([a,b,d,e,f,g]);},
        stroke(){strokes++;},quadraticCurveTo(...x){finite(...x);arcs++;}
      };
      const velocity={tilt:direction*7,arm:direction*12,nod:-direction*5,drop:4.5};
      assert.equal(cadence.paint(c,frame,{},200/frame.rect[3],model,velocity),true);
      assert.equal(strokes,strings.length);assert.equal(arcs,2*strings.length);
      assert.equal(stack.length,0);
      assert.deepEqual([a,b,d,e,f,g],[1,0,0,0,1,0]);
      for(const [i,[,,,,cap,path,ground,hull]]of strings.entries()){
        assert.ok(cap>0&&path.length>=8&&hull.length>=2);
        const [u,v,,x,y,z]=samples[i+2];
        assert.ok(Math.abs(Math.hypot(u,x)-1)<1e-10);
        assert.ok(Math.abs(Math.hypot(v,y)-1)<1e-10);
        for(let j=0;j<hull.length;j+=2){
          const sampleX=model.sign===1?hull[j]:200-hull[j];
          assert.ok(x*sampleX+y*hull[j+1]+z+200<=ground+1e-6);
        }
      }
    }
  }
  assert.equal(drawings,30);assert.equal(pendants,54);
});
