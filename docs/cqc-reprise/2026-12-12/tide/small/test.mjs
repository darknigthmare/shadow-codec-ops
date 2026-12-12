// Check the renderer against the eight original PNGs with Node. Pass
// CQC_BROWSER_PATH to repeat the pixel checks. --update also saves the sheet.
import test from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const here=name=>new URL(name,import.meta.url);
const game=here('../../../../../public/cqc/');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const sources=JSON.parse(await readFile(here('../../scale/qa/alpha-bounds.json')));
const previous=JSON.parse(await readFile(here('../../kinetics/small/contact.json')));
const {enemies}=JSON.parse(await readFile(new URL('data/veilbreak-content.json',game)));
const group=enemies.filter(f=>f.visual.kind==='machine'&&f.loreHeightMeters===.7);
const panels={
  vb_enemy_tripod_tug:'Trappe latérale',
  vb_enemy_ceiling_crawler:'Capot ventilé',
  vb_enemy_hover_lens:'Carénage ventral',
  vb_enemy_tracked_shield:'Grille arrière',
  vb_enemy_countermine_beetle:'Plaque de ventilation',
  vb_enemy_harpoon_drone:'Trappe du châssis',
  vb_enemy_fixed_sentry:'Flanc de la coque',
  vb_enemy_courier_scanner:'Panneau du coffre'
};
const body=await readFile(new URL('originals/veilbreak/small-machines.js',game));
const update=process.argv.includes('--update');

const context=vm.createContext({});
vm.runInContext(await readFile(new URL('originals/veilbreak/battle-space.js',game),'utf8'),context);
vm.runInContext(body.toString(),context);
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b);
const xy=(m,x,y)=>[x*m.a+y*m.c+m.e,x*m.b+y*m.d+m.f];
const at=(m,x,y,u,v)=>{const [a,b]=xy(m,x,y);eq(a,u);eq(b,v);};

// Capture the real transforms at each native draw, not a second gait model.
// Prepend the inverse of the battle-space crop so joints use source pixels.
function capture(id,state){
  const source=previous[id].bounds;
  const stack=[],parts=[];
  let path=[];
  let t={a:1,b:0,c:0,d:1,e:source.x,f:source.y,clip:0};
  const canvas=new Proxy({
    save(){stack.push({...t});},
    restore(){t=stack.pop();assert.ok(t);},
    translate(x,y){[t.e,t.f]=xy(t,x,y);},
    rotate(angle){
      const {a,b,c,d}=t,x=Math.cos(angle),y=Math.sin(angle);
      Object.assign(t,{a:a*x+c*y,b:b*x+d*y,c:c*x-a*y,d:d*x-b*y});
    },
    scale(x,y){t.a*=x;t.b*=x;t.c*=y;t.d*=y;},
    beginPath(){path=[];},
    moveTo(x,y){path.push([[x,y]]);},
    lineTo(x,y){path.at(-1).push([x,y]);},
    clip(mode){
      t.clip++;t.mask=path;t.mode=mode;
      if(!parts.length)assert.equal(mode,'evenodd');
    },
    drawImage(img,x,y,w,h,u,v,s,r){
      assert.equal(img,id);
      if(!parts.length){
        assert.deepEqual([x,y,w,h],[source.x,source.y,source.w,source.h]);
        assert.equal(t.clip,(state.still||state.dead)&&!(state.damage>.16)?0:1);
      }else{
        assert.deepEqual([x,y,w,h],[u,v,s,r]);
        eq(t.a*t.d-t.b*t.c,1);
        eq(Math.hypot(t.a,t.b),1);
        eq(Math.hypot(t.c,t.d),1);
      }
      parts.push({...t,x,y,w,h});
    }
  },{get:(target,key)=>target[key]||(()=>{}),set:()=>true});
  context.VeilbreakSmall.draw(canvas,id,source,Object.freeze({
    id,width:source.w,height:source.h,frame:22,walk:0,distance:0,direction:1,
    guard:false,hit:false,windup:0,strike:0,recover:0,...state
  }));
  assert.equal(stack.length,0);
  return parts;
}

const pivots={
  vb_enemy_tripod_tug:[821,202],vb_enemy_ceiling_crawler:[727,383],
  vb_enemy_hover_lens:[1002,367],vb_enemy_tracked_shield:[415,488],
  vb_enemy_countermine_beetle:[545,520],vb_enemy_harpoon_drone:[407,617],
  vb_enemy_fixed_sentry:[558,164],vb_enemy_courier_scanner:[530,503]
};

test('one cover comes from one cut in the source, without shifting the native supports',async()=>{
  assert.equal(group.length,8);
  const oldParts=draws=>draws.map(({a,b,c,d,e,f,x,y,w,h})=>[a,b,c,d,e,f,x,y,w,h]);
  for(const {id,sprite} of group){
    assert.equal(hash(await readFile(new URL(sprite,game))),sources[id].sha256);
    for(const state of [{distance:45},{distance:-77,brace:.91},{hit:true,kick:1},
      {windup:.64},{walk:null,settle:.45},{still:true},{dead:true,collapse:.12}]){
      const start=capture(id,state);
      assert.deepEqual(start,capture(id,{...state,damage:0}));
      const broken=capture(id,{...state,damage:.9});
      const plate=broken.pop();
      assert.deepEqual(oldParts(start),oldParts(broken));
      assert.equal(plate.mask.length,1);
      const outline=plate.mask[0];
      assert.ok(outline.length>=6);
      const match=path=>JSON.stringify(path)===JSON.stringify(outline);
      const owners=broken.filter(s=>s.mode==='evenodd'&&s.mask.some(match));
      assert.equal(owners.length,1,id);
      const pin=pivots[id];
      if(id==='vb_enemy_fixed_sentry'&&!state.dead&&!state.still)at(plate,...pin,...xy(owners[0],...pin));
      else at(plate,...pin,...pin);
    }
    const a=state=>capture(id,state).at(-1);
    const rotation=n=>Math.abs(a({damage:n}).b);
    assert.ok(rotation(.9)>rotation(.45));
    assert.notEqual(a({damage:.9,frame:22}).b,a({damage:.9,frame:26}).b);
  }
});

test('release, free fall and landing are continuous, with two vertices supported on the deck',()=>{
  for(const f of group){
    const id=f.id,b=previous[id].bounds;
    const actor={f,face:1,slot:0,x:320,life:0,max:100};
    const foe={...actor,x:920,face:-1,slot:1};
    context.CQC_PASS19_VERSUS_SPATIAL.placeRound({a:actor,b:foe,
      options:{veilbreakBounds:{['0:'+id]:b,['1:'+id]:b}}});
    const {h,lift}=context.VeilbreakSpace.shape(actor);
    const floor=b.y+b.h*(1+lift/h);
    const points=progress=>{
      const state={actor,damage:1,dead:true,collapse:progress};
      const cover=capture(id,state).at(-1);
      return cover.mask[0].map(p=>xy(cover,...p));
    };
    for(let i=0;i<=200;i++){
      const polygon=points(i/200);
      for(const [x,y] of polygon){
        assert.ok(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<floor,id);
      }
    }
    for(const time of [.12,.83,1]){
      const before=points(time-1e-8),after=points(time+1e-8);
      for(const [index,[x,y]] of before.entries()){
        assert.ok(Math.hypot(x-after[index][0],y-after[index][1])<.001,id);
      }
    }
    const resting=points(1);
    eq(resting[0][1],floor-3);eq(resting[1][1],floor-3);
    const center=resting.reduce((n,[x])=>n+x,0)/resting.length;
    assert.ok((resting[0][0]-center)*(resting[1][0]-center)<=0,id);
    assert.ok(Math.max(...points(.92).map(p=>p[1]))<floor-15);
    assert.deepEqual(points(1),points(3));
  }
});

test('same tick replay, round reset and reduced motion are independent of earlier draws',()=>{
  for(const {id} of group){
    const state={frame:81,walk:17,distance:51,damage:.78};
    const a=capture(id,state);
    const healthy=capture(id,{...state,damage:0});
    const ko={dead:true,damage:1,collapse:1};
    const stop=capture(id,ko);
    assert.deepEqual(stop,capture(id,{...ko,still:true,collapse:0}));
    assert.deepEqual(stop,capture(id,{...ko,frame:885,distance:501,kick:1}));
    assert.deepEqual(a,capture(id,state));
    assert.deepEqual(healthy,capture(id,{...state,damage:0,collapse:0}));
    assert.deepEqual(capture(id,{...state,still:true}),
      capture(id,{...state,still:true,frame:2099,distance:-331,kick:.7}));
  }
});

if(update||process.env.CQC_BROWSER_PATH){
  const { chromium, server } = await import('../../scale/archive/local-browser.mjs');
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
      args:['--disable-gpu','--disable-dev-shm-usage','--disk-cache-size=1000000']});
    const page=await browser.newPage({viewport:{width:2592,height:2152}});
    const failures=[];
    page.on('pageerror',err=>failures.push(err.message));
    await page.goto(base+'veilbreak.css');
    for(const name of ['battle-space','battle-machines','small-machines'])await page.addScriptTag({url:base+name+'.js'});
    const data=await page.evaluate(async({base,group,panels})=>{
      const report={};
      const pack=await VeilbreakMachinery.load(group.map(f=>f.id),()=>{throw new Error('Unplanned load');});
      document.body.style='margin:0;background:#111b20;color:#fff';
      document.body.innerHTML='<canvas width="2592" height="2152" style="display:block"></canvas>';
      const page=document.querySelector('canvas').getContext('2d');
      const off=document.createElement('canvas'),out=document.createElement('canvas');
      const view=out.getContext('2d',{willReadFrequently:true});
      out.width=432;out.height=264;
      const cases=[
        ['Intact',{damage:0}],
        ['Jeu mécanique',{damage:.9,kick:.65}],
        ['Rupture',{damage:1,dead:true,collapse:.12}],
        ['Chute',{damage:1,dead:true,collapse:.5}],
        ['Rebond',{damage:1,dead:true,collapse:.91}],
        ['Arrêt',{damage:1,dead:true,collapse:1}]
      ];
      page.textAlign='center';page.font='bold 14px monospace';page.fillStyle='#cee8da';
      cases.forEach(([label],i)=>page.fillText(label,i*432+216,27));
      for(const [row,f] of group.entries()){
        const id=f.id;
        const image=new Image();image.src=base+'assets/enemies/'+id+'.png';await image.decode();
        const w=off.width=image.naturalWidth,h=off.height=image.naturalHeight;
        const c=off.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);
        const rgba=c.getImageData(0,0,w,h).data;
        let minX=w,minY=h,maxX=0,maxY=0;
        for(let i=3;i<rgba.length;i+=4)if(rgba[i]>24){
          const x=(i>>2)%w,y=Math.floor((i>>2)/w);
          minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
        }
        const bounds={x:minX,y:minY,w:maxX+1-minX,h:maxY+1-minY};
        const m=VeilbreakSpace.measure(f,bounds),width=m.w*2,height=m.h*2;
        const module=pack.get(id)?.module;
        if(module!==VeilbreakSmall)throw new Error(id+' disconnected');
        const actor={f,x:340,life:100,max:100,face:1,slot:0};
        const opponent={...actor,x:940,slot:1,face:-1};
        const arena={a:actor,b:opponent,frame:1,round:1,phase:'fight',options:{veilbreakBounds:{['0:'+id]:bounds,['1:'+id]:bounds}}};
        CQC_PASS19_VERSUS_SPATIAL.placeRound(arena);
        const pose={actor,id,width,height,walk:null,direction:1,frame:0,windup:0,strike:0,recover:0,guard:false,hit:false,dead:false,still:false,phase:0};
        const atFloor=248,x=(out.width-width)/2;
        function draw(extra,live=false){
          view.clearRect(0,0,out.width,out.height);
          view.save();view.translate(x+(actor.face<0?width:0),atFloor-height-2*m.lift);view.scale(actor.face,1);
          if(extra?.dead)view.filter='brightness(.45) saturate(.35)';
          if(live){
            if(!VeilbreakMachinery.draw(view,pack,actor,{image,bounds},width,height,arena.frame,0,false))throw new Error('Unbound '+id);
          }else if(extra)module.draw(view,image,bounds,{...pose,...extra});
          else view.drawImage(image,bounds.x,bounds.y,bounds.w,bounds.h,0,0,width,height);
          view.restore();
          return view.getImageData(0,0,out.width,out.height).data;
        }

        function difference(a,b){
          let delta=0;
          for(let i=0;i<a.length;i+=4)if(
            Math.abs(a[i+3]-b[i+3])>16||Math.max(a[i+3],b[i+3])>32&&
            Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>54
          )delta++;
          return delta;
        }
        const original=draw(cases[0][1]);
        const changedPixels=[];
        for(const [col,[,state]] of cases.entries()){
          const pixels=draw(state);
          if(col>0)changedPixels.push(difference(original,pixels));
          const left=col*out.width,top=40+row*out.height;
          page.fillStyle=(row+col)%2?'#253138':'#28383e';page.fillRect(left,top,out.width,out.height);
          page.fillStyle='#516566';page.fillRect(left,top+atFloor,out.width,1);
          page.drawImage(out,left,top);
        }
        const ko={damage:1,dead:true};
        const reduced={damage:.86,still:true};
        const finish=draw({...ko,collapse:1});
        const movement={frame:800,walk:24,hit:false,kick:1,distance:-32};
        const stationaryDrift=difference(finish,draw({...ko,...movement,collapse:1}));
        const reducedMotionDrift=difference(draw(reduced),draw({...reduced,...movement}))+
          difference(draw({...ko,still:true,collapse:.1}),draw({...ko,still:true,collapse:1,...movement}));
        let outsideCanvasOrBelowFloor=0,adapterDrift=0,resetDrift=0,samples=0;
        function beginRound(){
          arena.round++;arena.frame=1;actor.life=actor.max;
          VeilbreakMachinery.advance(arena,[actor]);
          return draw({},true);
        }
        for(const face of [-1,1]){
          actor.face=face;
          const healthy=beginRound();
          actor.life=0;
          for(let i=1;i<=27;i++){
            arena.frame++;
            VeilbreakMachinery.advance(arena,[actor]);
            const data=draw(ko,true);
            adapterDrift+=difference(data,draw({...ko,frame:arena.frame,collapse:i/27}));
            samples++;
            for(let j=3;j<data.length;j+=4)if(data[j]>24){
              const u=j>>2,y=Math.floor(u/out.width),x=u%out.width;
              if(y>atFloor||y===0||x===0||x===out.width-1)outsideCanvasOrBelowFloor++;
            }
          }
          resetDrift+=difference(healthy,beginRound());
        }
        const released=difference(finish,draw({...ko,collapse:.12}))>20;
        report[id]={guard:panels[id],bounds,changedPixels,samples,released,stationaryDrift,reducedMotionDrift,
          adapterDrift,resetDrift,outsideCanvasOrBelowFloor};
      }
      return report;
    },{base,group,panels});
    assert.deepEqual(failures,[]);
    const sheet=await page.screenshot({type:'jpeg',quality:90});
    for(const [id,p] of Object.entries(data)){
      p.source=sources[id].sha256;p.renderer=hash(body);p.browser=browser.version();
      p.screenScale=2;
      assert.deepEqual(p.bounds,previous[id].bounds);
      assert.equal(p.outsideCanvasOrBelowFloor,0,id);
      assert.equal(p.reducedMotionDrift+p.stationaryDrift+p.resetDrift+p.adapterDrift,0,id);
      assert.ok(p.released,id);
      assert.ok(p.changedPixels.every(v=>v>4),id);
    }
    if(update){
      await writeFile(here('contact.json'),JSON.stringify(data,null,2)+'\n');
      await writeFile(here('contact.jpg'),sheet);
    }
    console.log('8 original sprites · 432 failure poses · 0 spill · reduced motion and knockout stable');
  }finally{
    await browser?.close();
    server.close();
  }
}

test('Chromium measurements match the eight sources and the active renderer',async()=>{
  const results=JSON.parse(await readFile(here('contact.json')));
  for(const {id} of group){
    const r=results[id];
    assert.deepEqual(r.bounds,previous[id].bounds);
    assert.equal(r.source,sources[id].sha256);
    assert.equal(r.renderer,hash(body));
    assert.equal(r.guard,panels[id]);
    assert.equal(r.samples,54);
    assert.equal(r.released,true);
    assert.equal(r.outsideCanvasOrBelowFloor+r.reducedMotionDrift+r.stationaryDrift+r.resetDrift+r.adapterDrift,0);
  }
});
