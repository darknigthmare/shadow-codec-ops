import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const read=name=>readFileSync(new URL('../public/cqc/'+name,import.meta.url),'utf8');
const lib=name=>read('src/cqc-'+name+'.js');
const host=createContext({});
for(const file of ['gestes','cadence','cadence-reperes','cadence-repos','envol','envol-reperes',
  'choc','retombees','pass8-combat-engine'])runInContext(lib(file),host);
const {CQC_CHOC:C,CQC_RETOMBEES:R,CQC_ENVOL:A,CQC_CADENCE:D,CQCCombat048Pass8:E}=host;
const roster=JSON.parse(read('modules/unified-versus-v055.html').split('const FIGHTERS=')[1].split('];')[0]+']');
const free=()=>({nativeSpriteMotion:{source:'engine-versus-owner'}});
function duel(slot=0){
  const f=roster[0],s=E.create(f,f,{training:true}),p=slot?s.b:s.a;
  function tick(extra={}){
    const inputs=[E.empty(),E.empty()];
    inputs[p.slot]={...inputs[p.slot],...extra};
    E.step(s,inputs);
    const before=JSON.stringify(s);
    C.versusStep(s,E);C.versusStep(s,E);
    assert.equal(JSON.stringify(s),before);
  }
  function draw(extra={},reduced=false){
    const pose={restFrame:s.frame,frame:s.frame,...free(),...extra};
    C.versus(s,p,pose,reduced);
    return pose;
  }
  return {s,p,tick,draw};
}
test('Both active players settle only after a real landing and remain free on every tick',()=>{
  for(const slot of [0,1]){
    const {s,p,tick,draw}=duel(slot);
    const played=[];
    for(let i=1;i<=43;i++){
      tick({jump:i===1});
      const before=JSON.stringify(s),pose=draw();
      assert.equal(p.onGround,i>=34);
      assert.equal(pose.landing,i>=34&&i<41?i-34:undefined);
      assert.deepEqual(draw(),pose);
      if(pose.landing!==undefined){
        const id=p.f.uid;
        const v=D.score(id,pose,null,'roll');
        assert.equal(D.score(id,{...pose,reducedMotion:true},null,'roll'),null);
        assert.equal(D.score(id,{...pose,motion:false},null,'roll'),null);
        assert.ok(v.drop>=0&&v.drop<=4.5);
        played.push(v);
        for(const extra of [{hit:true},{jump:true},{walk:true},{attack:true},{guard:true},{animationActive:true},{moveSlot:'heavy'},
            {ko:true},{getup:true},{ritual:true},{defense:{}},{motion:false},{reducedMotion:true},
            {restFrame:undefined},{nativeSpriteMotion:{source:'codex'}}]){
          assert.equal(draw(extra).landing,undefined);
        }
        assert.equal(draw({},true).landing,undefined);
        const quiet={...free(),restFrame:s.frame};
        C.versus(s,{...p},quiet);
        assert.equal(quiet.landing,undefined);
        host.CQC_COMBAT_SPRITES={strideEnabled:()=>false};
        assert.equal(draw().landing,undefined);
        delete host.CQC_COMBAT_SPRITES;
      }
      assert.equal(JSON.stringify(s),before);
    }
    assert.equal(new Set(played.map(v=>JSON.stringify(v))).size,7);
    assert.ok(played[2].drop>played[1].drop&&played[2].drop>played[3].drop);
  }
});

test('Interrupted jumps, relaunches, resets and gaps cannot resurrect the last landing',()=>{
  for(const kind of ['light','guard','groundGuard','groundWalk','attack','again','round','skip','over','replay']){
    const {s,p,tick,draw}=duel();
    for(let i=1;i<=34;i++){
      tick({jump:i===1,guard:kind==='guard'&&i===25,slot:kind==='light'&&i===30?'light':null});
    }
    if(['guard','light'].includes(kind))assert.equal(draw().landing,undefined);
    else assert.equal(draw().landing,0);
    if(kind==='round')s.round++;
    if(kind==='skip')s.frame+=2;
    if(kind==='replay')s.frame-=7;
    if(kind==='over')s.phase='roundEnd';
    tick({jump:kind==='again',guard:kind==='groundGuard',right:kind==='groundWalk',slot:kind==='attack'?'light':null});
    if(kind==='attack')assert.equal(p.attack.name,'light');
    if(kind==='again')assert.ok(!p.onGround&&p.vy<0);
    assert.equal(draw().landing,undefined,kind);
    tick();
    assert.equal(draw().landing,undefined,kind);
  }
  const {s,p,tick,draw}=duel();
  p.onGround=false;p.vy=1;p.y=564;
  for(let i=0;i<6;i++)tick();
  assert.ok(p.onGround);
  assert.equal(draw().landing,undefined);
});

function rotations(measure){
  const records=[],stack=[];
  let x=0,y=0,a=0;
  measure.paint({
    save(){stack.push([x,y,a]);},
    restore(){[x,y,a]=stack.pop();},
    translate(u,v){x+=u*Math.cos(a)-v*Math.sin(a);y+=u*Math.sin(a)+v*Math.cos(a);},
    rotate(da){a+=da;},
    beginPath(){},closePath(){},clip(){},rect(){},
    moveTo(u,v){assert.ok(Number.isFinite(u+v));},
    lineTo(u,v){assert.ok(Number.isFinite(u+v));}
  },()=>records.push([x,y,a]));
  assert.deepEqual([x,y,a,stack.length],[0,0,0,0]);
  return records;
}
function turn([x,y,a],u,v){
  assert.ok(Math.abs(a)<=.4);
  return [x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)];
}
const near=([a,b],[x,y])=>assert.ok(Math.hypot(a-x,b-y)<1e-8);
test('Every measured leg uses its matching atlas and maintains continuous hinges on both sides',()=>{
  const text=lib('retombees');
  const sheets=JSON.parse(text.slice(text.lastIndexOf('  install([')+10,text.lastIndexOf(']);')+1));
  const seen=new Set(),raw=Object.freeze({jump:true,airSpeed:12.6});
  const cos=roster[0].uid;
  let jointCount=0;
  for(const [sha256,...rows]of sheets)for(const row of rows){
    const rect=row.slice(0,4),frame={sha256,rect},pin=sha256+':'+rect;
    assert.ok(!seen.has(pin));
    seen.add(pin);
    const model=D.lookup(frame);
    assert.equal(model.kind,'roll',pin);
    assert.equal(model.sign,Math.sign(row[4]));
    assert.ok(row.length===10||row.length===14);
    const full=row.length===14,hy=Math.abs(row[4])-(full?5:4);
    for(const velocityX of [-5,5]){
      const signatures=new Set();
      for(const i of [1,2,3,4,6,8,10,12,14,16,19,21,23,25,27,29,31,32,33]){
        const air=A.sample(cos,{...raw,airVelocity:.72*i-12.6,nativeSpriteMotion:{velocityX}},1);
        const part=R.prepare(frame,model,air);
        const marks=rotations(part);
        assert.equal(marks.length,full?5:3);
        assert.deepEqual(marks[0],[0,0,0]);
        for(let leg=0;leg<2;leg++){
          const base=7+leg*(full?3:1),j=1+leg*(full?2:1),hx=row[base];
          near(turn(marks[j],hx,hy),[hx,hy]);
          if(full){
            const [kx,ky]=row.slice(base+1,base+3);
            near(turn(marks[j],kx,ky),turn(marks[j+1],kx,ky));
          }
          jointCount++;
        }
        signatures.add(JSON.stringify(marks));
      }
      assert.equal(signatures.size,19);
    }
    assert.equal(R.prepare(frame,{...model,sign:-model.sign},{}),undefined);
    assert.equal(R.prepare({sha256:'other',rect},model,{}),undefined);
    assert.equal(R.prepare({sha256,rect:[0,0,1,1]},model,{}),undefined);
  }
  assert.equal(seen.size,518);
  assert.equal(jointCount,seen.size*76);
});
