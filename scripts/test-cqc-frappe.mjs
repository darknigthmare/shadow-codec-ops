import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../public/cqc/src/cqc-'+file+'.js',import.meta.url),'utf8');
const env=vm.createContext({});
const run=name=>vm.runInContext(read(name),env,{filename:'cqc-'+name+'.js'});
for(const file of ['gestes','cadence','cadence-reperes','cadence-machine','cadence-machine-data',
  'cadence-machine-native','transfert','transfert-reperes','tranchant','frappe'])run(file);
const E=env.CQC_TRANCHANT,F=env.CQC_FRAPPE,cd=env.CQC_CADENCE;
let recipes,pages;
env.CQC_FRAPPE={register(r,p){F.register(r,p);recipes=r;pages=p;}};
run('frappe-reperes');
env.CQC_FRAPPE=F;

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
    quadraticCurveTo(...points){line.push(points);},
    bezierCurveTo(...points){line.push(points);},
    transform(u,v,w,x,y,z){
      const p=a,q=b,r=c,s=d;
      a=p*u+r*v;b=q*u+s*v;c=p*w+r*x;d=q*w+s*x;e+=p*y+r*z;f+=q*y+s*z;
    },
    stroke(){
      assert.ok(line.length>=2&&line.flat().every(Number.isFinite));
      assert.ok(this.globalAlpha>0&&this.globalAlpha<=.8);
      strokes.push({at:[e,f],line,ink:this.strokeStyle,alpha:this.globalAlpha,width:this.lineWidth});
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

function signature(row,sha256){
  const [x,y,w,h,sign,part,group,angle,u,v,list]=row;
  const [slot,tag]=recipes[list][0];
  return {frame:{rect:[x,y,w,h],sha256,pivot:[.44,.975]},slot,tag,w,h,sign,part,group,angle,u,v};
}

test('Les deux mains et les changements de prise suivent le premier dessin présenté',()=>{
  const owners=new Set(),looks=new Set(),sheets=new Set(),cells=new Set(),unique=new Set();
  const routes=new Map(),swaps=new Set(),all=new Set(),groups={};
  for(const [uid,costume,sha,...rows]of pages){
    owners.add(uid);looks.add(uid+':'+costume);sheets.add(sha);
    for(const row of rows){
      const [x,y,w,h,sign,part,group,angle,u,v,index]=row;
      assert.ok(u>0&&u<w&&v>0&&v<h&&u%1===.5&&v%1===.5);
      assert.ok(Math.abs(sign)===1&&Math.abs(angle)<=90&&part);
      groups[group]=(groups[group]||0)+1;
      const code=[sha,x,y,w,h].join(':');
      unique.add(code);cells.add(uid+':'+code);
      for(const [slot,tag,face,start]of recipes[index]){
        const key=[uid,costume,slot,face].join(':');
        all.add(key+'@'+start);
        if(!routes.has(key)||start<routes.get(key).start)
          routes.set(key,{uid,costume,slot,tag,face,start,group});
      }
    }
  }
  assert.deepEqual([owners.size,looks.size,sheets.size,pages.length,cells.size,unique.size,
    recipes.length,routes.size,all.size],[381,3404,4193,4228,8882,8804,258,26478,26536]);
  assert.deepEqual(groups,{hand:4739,boot:1525,stock:681,claw:736,gear:1019,tentacle:50,box:132});
  let differences=0;
  for(const {uid,costume,slot,tag,face,group}of routes.values()){
    const f={uid,costume};
    assert.equal(F.material(f,slot,tag,face),group);
    if(uid.startsWith('core__'))assert.equal(F.material({id:uid.slice(6),costume},slot,null,face),group);
    assert.equal(F.material(f,slot,'unknown',face),undefined);
    assert.equal(F.material(f,slot,tag,0),undefined);
    const reverse=F.material(f,slot,tag,-face);
    assert.ok(reverse);
    if(reverse!==group&&face===1){differences++;swaps.add(uid+':'+costume);}
  }
  assert.deepEqual([swaps.size,differences],[18,27]);
});

test('Chaque repère accompagne la bonne couche sous rotation, réflexion, translations et zoom',()=>{
  let cells=0;
  for(const [uid,,sha,...rows]of pages)for(const row of rows){
    const {frame,slot,tag,w,h,part,u,v,sign}=signature(row,sha);
    const p=pose(slot,tag),c=canvas(),sample=E.reader(frame,p,uid),motion=p.nativeSpriteMotion;
    assert.ok(sample);
    const mirror=cells%2===0?sign:-sign,factor=185/h,left=-.42*w*factor,top=-.97*h*factor;
    c.translate(432,218);c.scale(1.7*mirror,1.7);c.rotate(-.08);
    const m=c.getTransform(),px=left+u*factor,py=top+v*factor;
    const target=[m.a*px+m.c*py+m.e,m.b*px+m.d*py+m.f];
    sample(c,'?',left,top,w*factor,h*factor);
    assert.equal(F.draw(c,motion),false);
    sample(c,part,left,top,w*factor,h*factor);
    c.translate(30,-43);sample(c,'*',left,top,w*factor,h*factor);
    const [paint]=replay(motion);
    for(const stroke of paint){
      assert.ok(Math.hypot(stroke.at[0]-target[0],stroke.at[1]-target[1])<1e-6);
    }
    assert.ok(paint.length>=2);
    cells++;
  }
  assert.equal(cells,8882);
});

test('Le sillage avance sur une frappe, reste fixe sans flash et ne déclenche aucun impact',()=>{
  const seen=new Set(),styles=new Set();
  for(const [uid,,sha,...rows]of pages)for(const row of rows){
    const {frame,w,h,group}=signature(row,sha);
    const moves=recipes[row.at(-1)];
    const [slot,tag]=moves.find(m=>m[1]==='electric')||moves[0];
    const kind=tag==='electric'?'electric':group;
    if(seen.has(kind))continue;
    seen.add(kind);
    function record(t){
      const p=pose(slot,tag,t);
      E.reader(frame,p,uid)(canvas(),'*',0,0,w*225/h,225);
      return p.nativeSpriteMotion;
    }
    const a=record(0),b=record(.58);
    const pulse=replay(a),quiet=replay(a,{noFlash:true});
    assert.notDeepEqual(pulse,replay(b));
    assert.deepEqual(replay(a),pulse);
    assert.deepEqual(replay(b,{reducedMotion:true}),quiet);
    assert.deepEqual(replay(a,{reducedMotion:true}),quiet);
    assert.ok(quiet[0].length<=pulse[0].length&&quiet[1].length===0);
    env.CQC_COMBAT_SPRITES={strideEnabled:()=>false};
    try{assert.deepEqual(replay(b),quiet);}
    finally{delete env.CQC_COMBAT_SPRITES;}
    styles.add(JSON.stringify(pulse[0].map(t=>[t.line,t.ink])));
  }
  assert.equal(styles.size,8);assert.equal(seen.size,8);
});

test('Les interruptions, la préparation, une mauvaise fiche et un ancien chargement restent muets',()=>{
  const [uid,,sha,row]=pages[0],{frame,slot,tag}=signature(row,sha),p=pose(slot,tag);
  for(const event of [{hit:true},{ko:true},{getup:true},{defeated:true},{attackPhase:'startup'},
    {attackPhase:'recovery'},{nativeSpriteMotion:null},{moveSlot:'unknown'},{phaseProgress:NaN},
    {phaseProgress:1.02},{versusMove:{kind:'projectile',tag}},{versusMove:{kind:'melee',tag:'none'}}])
    assert.equal(F.reader(frame,{...p,...event},uid),undefined);
  assert.equal(F.reader(frame,p,'unknown'),undefined);
  assert.equal(F.reader({...frame,sha256:'different'},p,uid),undefined);
  assert.equal(F.reader({...frame,rect:[0,0,1,1]},p,uid),undefined);
  const c=canvas();c.scale(0,0);
  E.reader(frame,p,uid)(c,'*',0,0,175,180);
  assert.equal(E.draw(c,p.nativeSpriteMotion),false);
  assert.equal(E.draw(c,{}),false);
  env.CQC_FRAPPE=undefined;
  try{
    assert.equal(E.reader(frame,p,uid),undefined);
    assert.equal(E.draw(c,p.nativeSpriteMotion),false);
  }finally{env.CQC_FRAPPE=F;}
});

test('La vraie chaîne de mouvement transmet tronc, bras, jambes, cou et pattes aux effets',()=>{
  const parts=new Set();
  for(const [uid,,sha,...rows]of pages)for(const row of rows){
    const {frame,slot,tag,part,h}=signature(row,sha);
    if(parts.has(part))continue;
    const c=canvas(),p=pose(slot,tag),model=cd.lookup(frame);
    assert.ok(model);
    c.scale(-1,1);
    const saved=c.getTransform(),run=JSON.stringify(p);
    assert.ok(cd.paint(c,frame,{},210/h,model,{arm:2.9,nod:-1.6,tilt:1.75,drop:1.2},p.nativeSpriteMotion,p,uid));
    assert.deepEqual(c.getTransform(),saved);
    assert.equal(JSON.stringify(p),run);
    assert.equal(c.strokes.length,0);
    assert.ok(replay(p.nativeSpriteMotion)[0].length>0);
    parts.add(part);
  }
  assert.equal(parts.size,7);
});

test('Chaussures au sol et couvercle articulé restent solidaires de leur propre plan',()=>{
  run('pass35-pw-box-articulation');
  const box=env.CQC_PASS35_PW_BOX_ARTICULATION;
  const byCell=new Map();
  for(const entry of box.layouts()){
    const [file,rect]=entry.key.split('#');
    byCell.set([entry.sha256,rect].join(','),{file,pivot:entry.sourcePivot});
  }
  let top=0,base=0;
  const actors=new Set();
  for(const [uid,look,sha,...rows]of pages){
    if(look!=='original'||!box.ids.includes(uid))continue;
    for(const row of rows){
      const {frame,w,h,u,v,slot,tag}=signature(row,sha);
      const data=byCell.get([sha,...frame.rect].join(','));
      assert.ok(data);Object.assign(frame,data);
      const entry={uid};
      for(const quiet of [true,false]){
        const c=canvas(),p=pose(slot,tag,.35),factor=190/h;
        const args={entry,frame,image:{},pose:p,requested:slot==='low'?'low':'punch',factor};
        if(!quiet)args.cadence={score:()=>({tilt:9,drop:4})};
        c.translate(432,368);c.scale(1.38,1.38);
        assert.equal(box.drawSourceParts(c,args),true);
        const [inks]=replay(p.nativeSpriteMotion),[x,y]=inks[0].at;
        assert.equal(c.images.length,quiet?1:2);
        const sameLayer=c.images.map(({m})=>{
          const ax=(u-w*frame.pivot[0])*factor,ay=(v-h*frame.pivot[1])*factor;
          return Math.hypot(m.a*ax+m.c*ay+m.e-x,m.b*ax+m.d*ay+m.f-y)<1e-6;
        });
        assert.equal(sameLayer.filter(Boolean).length,1);
        if(!quiet){if(sameLayer[0])base++;else top++;}
      }
      actors.add(uid);
    }
  }
  assert.equal(actors.size,9);assert.ok(top>0&&base>0);
});

test('Les deux pattes portent le sillage sur la griffe au lieu du dessin remplacé',()=>{
  run('pass35-bladewolf-articulation');
  const dog=env.CQC_PASS35_BLADEWOLF_ARTICULATION;
  let checks=0;
  for(const [uid,look,sha,...rows]of pages){
    if(uid!==dog.uid||look!=='original')continue;
    for(const row of rows){
      const {frame,slot,tag,sign}=signature(row,sha);
      if(!['light','low'].includes(slot))continue;
      frame.file='assets/combat-sprites/core__blade_wolf/b-'+(sign===1?'right':'left')+'-v1.png';
      const d=dog.definition(sign);
      const requested=slot==='light'?'punch':'low',entry={uid,displayHeight:145};
      const {width,height}=d.sources;
      for(const progress of [0,.45,.85]){
        const c=canvas(),p=pose(slot,tag,progress);
        const args={entry,frame,face:sign,image:{},pose:p,requested,
          resolveSource:()=>({state:'ready',image:{width,height}})};
        c.translate(432,368);c.scale(1.3,1.3);
        assert.equal(dog.drawSourceParts(c,args),true);
        const [inks]=replay(p.nativeSpriteMotion),[x,y]=inks[0].at;
        const part=d.parts.find(q=>q.group==='front_near_foot');
        const avatar=dog.geometry(sign,{...p,requested,face:sign});
        const m=avatar.transforms.find(bone=>bone.id===part.group).matrix,dx=sign===1?16.5:-17.5,dy=sign===1?23.5:20.5;
        const k=1.3*dog.sourceScale(entry,sign);
        assert.ok(Math.hypot(432+k*(m[0]*dx+m[2]*dy+m[4])-x,368+k*(m[1]*dx+m[3]*dy+m[5])-y)<1e-6);
        checks++;
      }
    }
  }
  assert.equal(checks,12);
});

test('Le sillage d’un appui bas ne passe pas sous le sol, même en miroir',()=>{
  let cells=0,quiet=0;
  for(const [uid,,sha,...rows]of pages)for(const row of rows){
    const {frame,w,h,sign,v}=signature(row,sha);
    const low=recipes[row.at(-1)].find(m=>m[0]==='low');
    if(!low||v/h<.92)continue;
    frame.pivot[1]=1;
    const c=canvas();c.translate(220,280);c.scale(-sign,1);
    const p=pose('low',low[1],.8);
    E.reader(frame,p,uid)(c,'*',-w*.5,-h,w,h);
    for(const noFlash of [false,true]){
      const [paint]=replay(p.nativeSpriteMotion,{noFlash});
      if(noFlash){assert.equal(paint.length,1);quiet++;}
      for(const path of paint)for(const op of path.line)for(let k=1;k<op.length;k+=2)
        assert.ok(op[k]+.5*path.width<1e-8);
    }
    cells++;
  }
  assert.ok(cells>300);assert.equal(cells,quiet);
});
