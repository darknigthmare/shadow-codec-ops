import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8');
const env=vm.createContext({});
const run=name=>vm.runInContext(read(name),env,{filename:'cqc-'+name+'.js'});
for(const file of ['gestes','cadence','cadence-reperes','cadence-machine','cadence-machine-data',
  'cadence-machine-native','transfert','transfert-reperes','tranchant'])run(file);
const E=env.CQC_TRANCHANT,cd=env.CQC_CADENCE;
let entries;
env.CQC_TRANCHANT={register(data){entries=data;E.register(data);}};
run('tranchant-reperes');
env.CQC_TRANCHANT=E;

function canvas(){
  const stack=[],images=[],strokes=[],polygons=[];
  let a=1,b=0,c=0,d=1,e=0,f=0,line=[];
  return {images,strokes,polygons,globalAlpha:.8,
    getTransform(){return {a,b,c,d,e,f};},
    setTransform(...p){[a,b,c,d,e,f]=p;},
    save(){stack.push([a,b,c,d,e,f,this.globalAlpha]);},
    restore(){[a,b,c,d,e,f,this.globalAlpha]=stack.pop();},
    beginPath(){line=[];},closePath(){},clip(){},arc(){},rect(){},
    moveTo(x,y){line.push([x,y]);},lineTo(x,y){line.push([x,y]);},
    translate(u,v){e+=a*u+c*v;f+=b*u+d*v;},
    scale(u,v){a*=u;b*=u;c*=v;d*=v;},
    rotate(t){
      const co=Math.cos(t),si=Math.sin(t);
      [a,b,c,d]=[a*co+c*si,b*co+d*si,c*co-a*si,d*co-b*si];
    },
    stroke(){
      assert.ok(line.length>=2&&line.flat().every(Number.isFinite));
      assert.ok(this.globalAlpha>0&&this.globalAlpha<=.8);
      strokes.push({line,ink:this.strokeStyle,alpha:this.globalAlpha,width:this.lineWidth});
    },
    fill(){polygons.push(line);},
    drawImage(_,sx,sy,sw,sh,u,v,w,h){
      images.push({sx,sy,sw,sh,u,v,w,h,m:this.getTransform()});
    }};
}
function pose(slot,tag,progress=.45){
  return {nativeSpriteMotion:{source:'codex'},moveSlot:slot,attackPhase:'active',
    animationActive:true,attack:true,phaseProgress:progress,entityKey:'codex-verification',
    versusMove:{kind:'melee',tag,slot,startup:11,active:5,recovery:19}};
}
function replay(token,options={}){
  const c=canvas();c.translate(46,-6);c.scale(1.3,1.3);
  const old=c.getTransform(),alpha=c.globalAlpha;
  assert.equal(E.draw(c,token,options),true);
  assert.deepEqual(c.getTransform(),old);
  assert.equal(c.globalAlpha,alpha);
  return [c.strokes,c.polygons];
}

test('Chaque repère arrive par la cellule et la partie dessinées, sur les deux caméras',()=>{
  let cells=0,routes=0,points=0,twins=0;
  const owners=new Set();
  for(const [owner,sha256,...rows]of entries)for(const row of rows){
    cells++;owners.add(owner);
    const [x,y,w,h,sign,material,moves,carriers,...ink]=row;
    const frame={sha256,rect:[x,y,w,h],pivot:[.43,.97]},model=cd.lookup(frame);
    assert.ok(model&&model.sign===sign);
    assert.ok(ink.length===6||ink.length===12);
    if(ink.length===12)twins++;
    assert.equal(carriers.length*2,ink.length);
    for(let i=0;i<ink.length;i++){
      assert.ok(ink[i]>.01&&ink[i]<(i%2?h:w)&&ink[i]%1===.5);
    }
    for(const [name,tag]of moves){
      const run=pose(name,tag);
      const c=canvas();c.translate(460,693);c.rotate(-.08);c.scale(1.17,1.17);
      const before=c.getTransform(),motion=run.nativeSpriteMotion,original=JSON.stringify(run);
      assert.ok(cd.paint(c,frame,{},210/h,model,{arm:2.9,nod:-1.6,tilt:1.75,drop:1.2},motion,run,owner));
      assert.deepEqual(c.getTransform(),before);
      assert.equal(JSON.stringify(run),original);
      assert.equal(c.strokes.length,0);
      const result=replay(motion);
      assert.deepEqual(replay(motion),result);
      const [strokes,polygons]=result;
      if(['fist','kick','stock'].includes(material)){
        assert.equal(polygons.length,0);
        assert.equal(strokes.length,4);
      }else{
        assert.ok(polygons.length>=5);
        // Every point of each lit edge must belong to a real sample of
        // that exact image under its own camera transformation.
        const edges=strokes.filter(s=>s.line.length===3&&s.width>1&&s.alpha<=.8);
        for(let i=0;i<ink.length;i+=2){
          const u=ink[i],v=ink[i+1];
          assert.ok(c.images.some(img=>{
            const {m}=img;
            const px=img.u+u*img.w/img.sw,py=img.v+v*img.h/img.sh;
            const ax=m.a*px+m.c*py+m.e,ay=m.b*px+m.d*py+m.f;
            return edges.some(s=>s.line.some(([a,b])=>Math.hypot(ax-a,ay-b)<1e-6));
          }),owner+' '+name+' '+sign+' '+i);
          points++;
        }
      }
      routes++;
    }
  }
  assert.equal(owners.size,36);
  assert.equal(cells,104);assert.equal(routes,260);assert.equal(twins,5);
  assert.ok(points>500);
});

test('Les repères ne migrent ni vers une autre tenue ni vers le geste suivant',()=>{
  const [uid,sha256,row]=entries[0],frame={sha256,rect:row.slice(0,4)};
  const [name,tag]=row[6][0],p=pose(name,tag);
  for(const invalid of [{moveSlot:'missing'},{versusMove:{kind:'melee',tag:'other'}},
    {versusMove:{kind:'projectile',tag}},{nativeSpriteMotion:null},{ko:true},{hit:true},
    {getup:true},{attackPhase:'startup'},{attackPhase:'recovery'},{phaseProgress:NaN}]){
    assert.equal(E.reader(frame,{...p,...invalid},uid),undefined);
  }
  assert.equal(E.reader(frame,p,'other'),undefined);
  assert.equal(E.reader({...frame,sha256:'other'},p,uid),undefined);
  assert.equal(E.reader({...frame,rect:[0,0,20,20]},p,uid),undefined);
  assert.equal(E.draw(canvas(),p.nativeSpriteMotion),false);
  const reader=E.reader(frame,p,uid),c=canvas();
  reader(c,'T',0,0,202,105);
  assert.equal(E.draw(c,p.nativeSpriteMotion),false);
  reader(c,'0',0,0,202,105);
  assert.ok(E.draw(c,p.nativeSpriteMotion));
  assert.equal(E.draw(c,{}),false);
});

test('Un dessin brut reçoit aussi son effet. Les deux modes discrets figent le reflet',()=>{
  for(const [uid,sha256,...cells] of entries)for(const row of cells){
    const c=canvas(),frame={sha256,rect:row.slice(0,4)};
    const [slot,tag]=row[6][0];
    const pairs=[0,.47,.86].map(phase=>{
      const p=pose(slot,tag,phase);
      c.save();c.translate(44,380);c.scale(-1,1);
      E.reader(frame,p,uid)(c,'*',33,8,210,210);
      c.restore();
      return p.nativeSpriteMotion;
    });
    const slow=replay(pairs[0],{noFlash:true});
    assert.equal(slow[1].length,0);
    for(const token of pairs)assert.deepEqual(replay(token,{reducedMotion:true}),slow);
    assert.notDeepEqual(replay(pairs[1]),replay(pairs[2]));
    assert.deepEqual(replay(pairs[0],{noFlash:true}),slow);
  }
});

test('Une scie articulée suit sa propre matrice. Une scie absente ne laisse aucun arc',()=>{
  for(const face of [-1,1]){
    const p=pose('heavy','blade',.6),c=canvas(),matrix=[.9,.2,-.2,.9,67,81];
    const token=p.nativeSpriteMotion;
    E.saw(c,{...p,jump:true},face,matrix);
    E.saw(c,{...p,attackPhase:'recovery'},face,matrix);
    E.saw(c,{...p,versusMove:{kind:'melee',tag:'knife'}},face,matrix);
    assert.equal(E.draw(c,token),false);
    c.scale(1.3,1.3);
    E.saw(c,p,face,matrix);
    const [x,y]=face===1?[180,-42]:[-191,23];
    const expected=[1.3*(67+.9*x-.2*y),1.3*(81+.2*x+.9*y)];
    const [strokes]=replay(token);
    assert.ok(strokes.some(s=>s.line.some(([a,b])=>Math.hypot(a-expected[0],b-expected[1])<1e-6)));
    const q={...p,nativeSpriteMotion:{}};
    const machine={id:face===1?'axe_right':'axe_left'};
    const rig={pose:()=>new Map([['chainsaw_axe_head',{visible:true,opacity:1,matrix}]])};
    const contact={active:true,progress:.4};
    assert.equal(E.core(c,q,machine,rig),false);
    q.pass28KhamsinGrip={contact};
    E.captureAxe(c,q,machine,rig);
    assert.ok(E.core(c,q,machine,rig));
    assert.deepEqual(replay(q.nativeSpriteMotion)[0],c.strokes);
    assert.equal(E.core(c,{...q,hit:true},machine,rig),false);
    assert.equal(E.core(c,{...q,defeated:true},machine,rig),false);
  }
});
