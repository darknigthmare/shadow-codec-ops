import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {join} from 'node:path';
const cap=process.env.CQC_CAPTURE;
const errors=[];
const play=process.argv.includes('--missions');
const b=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']})
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const p=await b.newPage({viewport:{width:1366,height:768}});
 p.on('pageerror',err=>errors.push(err.message));
 await p.route(/^https:/,route=>route.abort());
 await p.goto('http://127.0.0.1:'+server.address().port+'/modules/arsenal-files-v044.html',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__CQC044Arsenal?.engine);
 const list=await p.evaluate(()=>__CQC044Arsenal.data.machines.map(x=>x.id));
 assert.equal(list.length,35);
 const rows=[];
 for(const id of list){
  const row=await p.evaluate(async ({id,play})=>{
   const R=CQC_PASS18_MACHINES,P=CQC_PASS28_ARSENAL_PRESENTATION,E=ArsenalEngine;
   const def=__CQC044Arsenal.data.machines.find(m=>m.id===id);
   const create=()=>E.create(def,{mode:'practice'});
   const s=create(),v=P.camera(s),g=v.geometry;
   if(!g)return {id,fallback:1};
   if(!await R.whenReadyBoss(id))return{id,art:0};
   const proj=q=>P.project(q,v);
   const d=document.createElement('canvas');d.width=1280;d.height=720;
   const c=d.getContext('2d',{willReadFrequently:true});
   const start={x:9999,y:9999,r:0,b:0};
   const body={...start},edge=[],bad=[],errors=[],empty=[],threats=[],extent={};
   let poses=0,steps=0,points=0,worst=0;
   function sample(s,label){
    const w=P.camera(s);
    if(w.zoom!==v.zoom||v.tx!==w.tx||v.ty!==w.ty)bad.push([label,'camera']);
    c.resetTransform();c.clearRect(0,0,1280,720);c.setTransform(w.zoom,0,0,w.zoom,w.tx,w.ty);
    if(!R.drawArsenal(c,s))throw Error('draw '+id);
    if(id==='bic')P.drawLaunchClamps(c,s);
    const d=c.getImageData(0,0,1280,720).data;
    let x=1280,y=720,r=-1,b=-1;
    for(let i=3;i<d.length;i+=4)if(d[i]>=90){let u=(i>>>2)%1280,v=Math.floor(i/5120);if(u<x)x=u;if(u>r)r=u;if(v<y)y=v;if(v>b)b=v;}
    if(x>=r||y>=b)empty.push(label);
    if(x===0||y===0||r===1279||b===719)edge.push(label);
    body.x=Math.min(body.x,x);body.y=Math.min(body.y,y);body.r=Math.max(body.r,r);body.b=Math.max(body.b,b);
    extent[label]=[x,y,r,b];
    poses++;
    for(let i=0;i<def.parts.length;i++){
     if(s.hp[i]===0)continue;
     const a=P.targetPoint(s,i),bb=E.partPoint(s,i),point=proj(bb);points++;
     if(!a||a.x!==bb.x||a.y!==bb.y||a.r!==bb.r)bad.push([label,i,'target']);
     if(!a||![a.x,a.y,a.r].every(Number.isFinite)||point.x<0||point.x>=1280||point.y<0||point.y>=720){bad.push([label,i,!!a,point]);continue}
     let close=Infinity;
     for(let j=Math.max(0,Math.floor(point.y-35));j<=Math.min(719,point.y+35);j++)
       for(let k=Math.max(0,Math.floor(point.x-35));k<=Math.min(1279,point.x+35);k++)if(d[(j*1280+k)*4+3]>96)close=Math.min(close,(point.x-k)**2+(point.y-j)**2);
     if(!Number.isFinite(close)||Math.sqrt(close)>Math.max(3,bb.r*w.zoom))errors.push([label,i,Math.sqrt(close),bb.r*w.zoom,R.arsenalTargetPoint(s,i)?.part]);
    }
   }
   for(const t of [0,20,90,160]){s.tick=t;sample(s,'idle'+t)}
   for(const x of [58,640,1220])for(const [k,spec]of E.patterns(s).entries()){
    const st=create();st.player.x=x;st.boss.clock=9999;
    E.schedule(st,spec);const e=st.events[0];if(!e){bad.push(['no-event',k]);continue;}
    const aim=['beam','shot','volley','flame'].includes(e.kind);
    const shots=[];let source=null,err=0;
    for(let j=1;j<=e.warn+e.active+(e.recovery||0);j++){
     E.step(st,{});steps++;
     if(x===640&&[Math.ceil(e.warn*.68),e.warn,e.warn+Math.floor(e.active*.5),e.warn+e.active+1].includes(j))
       sample(st,e.kind+k+'_'+j);
     if(aim&&(j===e.warn||e.lastBallisticReleaseAge===j)){
      const a=R.arsenalWeaponVector(st,e);source=a?.part;
      if(a){err=Math.max(err,Math.hypot(a.x-e.from.x,a.y-e.from.y));worst=Math.max(worst,err);}
      const h=Number.isFinite(a?.angle)?a.angle:Math.atan2(e.y-e.from.y,e.x-e.from.x),dx=x-e.from.x,dy=st.player.y-78-e.from.y;
      if(![e.x,e.y,e.from.x,e.from.y,h].every(Number.isFinite))bad.push([k,x,'shot']);
      if(a?.axisNative&&!a.axisVisible)bad.push([k,x,'hidden',a.part]);
      shots.push([j,Math.round(dx*Math.sin(h)-dy*Math.cos(h)),Math.round(dx*Math.cos(h)+dy*Math.sin(h)),a?.axisVisible]);
     }
    }
    if(aim)threats.push({k,x,kind:e.kind,source,shots,err});
   }
   for(let i=0;i<def.parts.length;i++){const st=create();st.hp[i]=0;st.tick=12;sample(st,'off'+i)}
   // The mission pilot only reads game state and sends ordinary input.
   function mission(){
    const s=E.create(def,{mode:'combat'});
    const origin=s.boss.x;
    const reached=new Set(),shots=new Set();
    let prev=0,stuck=0;
    const targetX=id==='peacewalker'?610:300;
    while(s.status==='fight'){
     const p=s.player;
     const hit=s.events.some(e=>e.kind==='sweep'&&e.warn-e.age<6&&e.warn>e.age);
     const close=s.bullets.some(b=>b.owner==='enemy'&&Math.hypot(b.x-p.x,b.y-p.y+78)<83);
     const emp=(id==='grad'||id==='chrysalis')&&!s.boss.actionCd;
     const action=emp||(!p.parryCd&&(hit||close));
     const danger=s.events.some(e=>e.kind==='stomp'&&e.warn-e.age<12&&e.warn-e.age>=6&&Math.abs(e.x-p.x)<e.w/2);
     const move=Math.abs(p.x-targetX)>4?Math.sign(targetX-p.x):0;
     const target=s.hp.findIndex((v,i)=>v>0&&E.isUnlocked(s,i));
     const wait=id==='peacewalker'&&s.nuke>0;
     const fire=target>=0&&!(s.bullets.some(b=>b.owner==='player'&&b.target===target&&b.damage>=s.hp[target]));
     if(target>=0)reached.add(s.unit+'-'+target);
     const heavy=p.rockets>0;
     const reload=!p.ammo&&!heavy&&!p.reload;
     E.step(s,{fire,heavy,target,action,lock:true,jump:danger&&!wait,move,ration:p.hp<=7500&&p.rations>0,actionHold:wait,reload});
     for(const e of s.events)shots.add(e.kind);
     if(s.boss.x!==origin||s.boss.y!==E.FLOOR)throw Error(id+' root displacement');
     if(prev!==s.stats.damage){prev=s.stats.damage;stuck=s.tick;}
     if(s.tick-stuck>1700)break;
    }
    return {id,name:def.name,win:s.won,ticks:s.tick,health:s.player.hp,part:s.hp,waves:s.unit,remaining:s.timer,targets:reached.size,expected:s.unit*s.hp.length,events:[...shots],...s.stats};
   }
   return {mission:play?mission():null,id,name:def.name,rig:g.machineId,scale:g.heightM||0,zoom:v.zoom,patterns:E.patterns(s).length,points,steps,poses,body,edge,empty,bad,errors,worst,threats,extent};
  },{id,play});
  rows.push(row);
  console.log(id,row.poses,row.points,row.steps,row.mission?.win,row.bad?.length,row.errors?.length);
 }
 if(cap)await writeFile(join(cap,'arsenal.json'),JSON.stringify(rows,null,2)+'\n');
 const count=fn=>rows.reduce((s,d)=>s+fn(d),0);
 for(const row of rows){
  assert.ok(row.rig&&row.poses>0&&row.points>0,row.id);
  for(const key of ['empty','edge','errors','bad'])assert.deepEqual(row[key],[],row.id+' '+key);
  assert.ok(row.worst<1e-6,row.id+' muzzle');
  if(play){
   const m=row.mission;
   assert.ok(m.win&&m.health>0&&m.remaining>0,m.id+' mission');
   assert.equal(m.targets,m.expected,m.id+' reachable parts');
   assert.equal(m.destroyed,m.expected,m.id+' destroyed parts');
  }
 }
 assert.equal(count(d=>d.patterns),111);
 assert.equal(count(d=>d.threats.length),201);
 assert.deepEqual(errors,[]);
 console.log({machines:list.length,steps:count(d=>d.steps),poses:count(d=>d.poses),points:count(d=>d.points),
  missions:play&&{ticks:count(d=>d.mission.ticks),destroyed:count(d=>d.mission.destroyed),units:count(d=>d.mission.waves)}});
}finally{await b.close();server.close()}
