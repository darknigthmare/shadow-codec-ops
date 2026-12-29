import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=suffix=>readFileSync(new URL('../public/cqc/src/cqc-cadence-machine'+suffix+'.js',import.meta.url),'utf8');
const host=vm.createContext({});
vm.runInContext(source(''),host);
const renderer=host.CQC_CADENCE_MACHINE;
const data=source('-data');
let archive;
vm.runInNewContext(data,{CQC_CADENCE_MACHINE:{register(rows){archive=rows;}}});
renderer.register(archive);
const load=Object.freeze({tilt:7,arm:12,nod:-5,drop:4.5});
const recoil=Object.freeze({tilt:-7,arm:-12,nod:5,drop:0});
function options(sheet,row,velocity=recoil){
  const rect=Object.freeze(row.slice(0,4));
  return {
    frame:Object.freeze({sha256:sheet[0],rect}),
    model:Object.freeze({kind:sheet[1],width:200*rect[2]/rect[3]}),velocity
  };
}
// Track only rigid transforms. Any call to scale, deform, create an image
// or modify the source surface is deliberately unsupported by this mock.
function context(){
  const stack=[],samples=[];
  let x=0,y=0,a=0;
  function finite(...args){assert.ok(args.every(Number.isFinite));}
  return {
    save(){stack.push([x,y,a]);},
    restore(){[x,y,a]=stack.pop();},
    beginPath(){},closePath(){},clip(){},
    arc:finite,moveTo:finite,lineTo:finite,rect:finite,
    translate(u,v){x+=u*Math.cos(a)-v*Math.sin(a);y+=u*Math.sin(a)+v*Math.cos(a);},
    rotate(da){a+=da;},
    sample(){finite(x,y,a);samples.push([x,y,a]);},
    state(){return [x,y,a,stack.length];},samples
  };
}
function draw(args){
  const c=context();
  assert.equal(renderer.paint(c,{...args,sample:c.sample}),true);
  assert.deepEqual(c.state(),[0,0,0,0]);
  return c.samples;
}
test('Only identified archive cells can enter the machine renderer',()=>{
  assert.equal(new Set(archive.map(s=>s[0])).size,610);
  assert.ok(Buffer.byteLength(data)<1024*1024);
  const c=context(),a=options(archive[0],archive[0][2]);
  const check=patch=>assert.equal(renderer.paint(c,{...a,sample:c.sample,...patch}),false);
  check({frame:null});
  check({frame:{...a.frame,sha256:'absent'}});
  check({frame:{...a.frame,rect:[0,0,1,1]}});
  check({model:{...a.model,kind:'mech'}});
  check({velocity:{tilt:0,arm:0,nod:0,drop:0}});
  assert.equal(c.samples.length,0);
  assert.deepEqual(c.state(),[0,0,0,0]);
});

test('All five poses keep their support or roll precisely on the original lower edge',()=>{
  const counts={};
  for(const sheet of archive){
    assert.match(sheet[0],/^[a-f0-9]{64}$/);
    counts[sheet[1]]=(counts[sheet[1]]||0)+1;
    const rects=new Set();
    for(const row of sheet.slice(2)){
      rects.add(row.slice(0,4).join());
      const base=row[7],rolling=base[0]===null;
      assert.ok(base.length>=3);
      assert.equal(base.length%2,rolling?1:0);
      for(const v of [recoil,load]){
        const poses=draw(options(sheet,row,v));
        assert.ok(poses.length>=1&&poses.length<=5);
        if(rolling){
          const [,dy,angle]=poses[0];
          let bottom=-Infinity;
          for(let j=1;j<base.length;j+=2){
            bottom=Math.max(bottom,dy+base[j]*Math.sin(angle)+base[j+1]*Math.cos(angle));
          }
          assert.ok(Math.abs(bottom-row[5])<1e-8);
        }else assert.deepEqual(poses[0],[0,0,0]);
      }
    }
    assert.equal(rects.size,5);
  }
  assert.deepEqual(counts,{metal:452,fauna:70,wheel:17,eye:27,parts:25,wings:5,rotor:5,talon:5,walker:4});
});

test('Barrels retract on their own axis and motion has no history',()=>{
  const sheet=['test','metal',[1,2,300,200,100,126,60,[0,126,230,126],[],[1,162,55,43,67,9,65,-40]]];
  renderer.register([sheet]);
  const a=options(sheet,sheet[2],Object.freeze({tilt:0,arm:-10,nod:0,drop:0}));
  const first=draw(a);
  assert.deepEqual(first.slice(0,2),[[0,0,0],[0,0,0]]);
  const [x,y,angle]=first[2];
  assert.ok(x<0&&Math.abs(y+.4*x)<1e-8);
  assert.equal(angle,0);
  draw({...a,velocity:load});
  assert.deepEqual(draw(a),first);
});

test('An unavailable atlas cannot leave a clip or transform on the next fighter',()=>{
  const sheet=archive.find(s=>s.slice(2).some(row=>row[8].length&&row[7][0]!==null));
  const row=sheet.slice(2).find(row=>row[8].length&&row[7][0]!==null);
  const c=context(),args=options(sheet,row);
  let count=0;
  assert.throws(()=>renderer.paint(c,{...args,sample(){if(++count===3)throw Error('image unavailable');}}),/image unavailable/);
  assert.deepEqual(c.state(),[0,0,0,0]);
});

test('The drawn and archival chassis never replace one another or lose their grounded support',()=>{
  let native;
  vm.runInNewContext(source('-native'),{CQC_CADENCE_MACHINE:{register(rows){native=rows;}}});
  const keys=new Set(archive.map(s=>s[0]));
  const counts={metal:0,fauna:0};
  let pieces=0,lenses=0;
  renderer.register(native);
  for(const sheet of native){
    const [sha,kind,...rows]=sheet;
    assert.ok(!keys.has(sha)&&Object.hasOwn(counts,kind));
    keys.add(sha);
    const rects=new Set();
    for(const row of rows){
      counts[kind]++;
      const key=row.slice(0,4).join();
      assert.ok(!rects.has(key));
      rects.add(key);
      const line=row[7];
      assert.ok(line.length>=3&&line.slice(1).every(Number.isFinite));
      pieces+=row.length-9;
      if(row[8].length)lenses++;
      for(const v of [recoil,load]){
        const poses=draw(options(sheet,row,v));
        if(line[0]!==null)assert.deepEqual(poses[0],[0,0,0]);
        else{
          const [,dy,angle]=poses[0];
          let bottom=-Infinity;
          for(let j=1;j<line.length;j+=2){
            bottom=Math.max(bottom,dy+line[j]*Math.sin(angle)+line[j+1]*Math.cos(angle));
          }
          assert.ok(Math.abs(bottom-row[5])<1e-8);
        }
      }
    }
  }
  assert.equal(native.length,72);
  assert.deepEqual(counts,{metal:360,fauna:375});
  assert.ok(pieces>=500&&lenses>=70);
  assert.deepEqual(draw(options(archive[0],archive[0][2]))[0],[0,0,0]);
});
