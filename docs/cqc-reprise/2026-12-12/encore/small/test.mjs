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
const layers={
  vb_enemy_tripod_tug:6, vb_enemy_ceiling_crawler:8, vb_enemy_hover_lens:2,
  vb_enemy_tracked_shield:4, vb_enemy_countermine_beetle:7, vb_enemy_harpoon_drone:3,
  vb_enemy_fixed_sentry:2, vb_enemy_courier_scanner:3
};
assert.equal(group.length,8);
const body=await readFile(new URL('originals/veilbreak/small-machines.js',game));
const context=vm.createContext({});
vm.runInContext(body.toString(),context);
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b);
const xy=(m,x,y)=>[x*m.a+y*m.c+m.e,x*m.b+y*m.d+m.f];
const at=(m,x,y,u,v)=>{const [a,b]=xy(m,x,y);eq(a,u);eq(b,v);};

// Capture the real transforms at each native draw, not a second gait model.
// Prepend the inverse of the battle-space crop so joints use source pixels.
function capture(id,state){
  const source=previous[id].bounds;
  const stack=[],parts=[];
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
    clip(mode){t.clip++;if(!parts.length)assert.equal(mode,'evenodd');},
    drawImage(img,x,y,w,h,u,v,s,r){
      assert.equal(img,id);
      if(!parts.length){
        assert.deepEqual([x,y,w,h],[source.x,source.y,source.w,source.h]);
        assert.equal(t.clip,state.still||state.dead?0:1);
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
  return parts.slice(1);
}
test('35 independently placed native layers, each sampled once without scaling or skew',async()=>{
  for(const {id,sprite} of group){
    assert.equal(hash(await readFile(new URL(sprite,game))),sources[id].sha256);
    for(const flag of ['still','dead'])assert.equal(capture(id,{[flag]:true}).length,0);
    const poses=Array.from({length:layers[id]},()=>new Set());
    for(let i=0;i<96;i++){
      const n=i/95;
      const pads=id==='vb_enemy_harpoon_drone'?{walk:null,settle:.99*n}:{};
      const parts=capture(id,{frame:i,distance:(n-.5)*1220,brace:n,kick:1-n,windup:n,...pads});
      assert.equal(parts.length,layers[id],id);
      assert.equal(new Set(parts.map(p=>[p.x,p.y,p.w,p.h].join())).size,parts.length);
      assert.ok(parts.some(p=>p.clip>0));
      parts.forEach(({a,b,e,f},j)=>poses[j].add([a,b,e,f].join()));
    }
    assert.ok(poses.every(set=>set.size>8),'frozen layer in '+id);
  }
  assert.equal(Object.values(layers).reduce((a,b)=>a+b),35);
});
test('loaded shoes stay level and do not slip, the upper joints stay bolted to their seats',()=>{
  const ankles={
    vb_enemy_tripod_tug:[[633,572],[370,530],[971,558]],
    vb_enemy_ceiling_crawler:[[548,577],[1278,550],[292,490],[884,545]],
    vb_enemy_countermine_beetle:[[1231,681],[264,677],[760,661]]
  };
  for(const [id,pins] of Object.entries(ankles))for(let i=-100;i<=100;i++){
    const distance=i*5.49;
    const a=capture(id,{distance}),b=capture(id,{distance:distance+.01});
    let planted=0;
    for(const [j,[x,y]] of pins.entries()){
      const shin=a[2*j],sole=a[2*j+1],next=b[2*j+1];
      assert.ok(shin.clip>0);
      eq(shin.y+shin.h,sole.y);
      at(shin,x,y,x,y+sole.f*.2);
      eq(sole.a,1);eq(sole.b,0);
      assert.ok(sole.f<=0);
      if(!sole.f){
        planted++;
        if(!next.f)eq(sole.e,next.e+.01);
      }
    }
    assert.ok(planted>=2);
  }
});
test('signed tread travel, rocker pins, two duct mounts, slides and stationary support',()=>{
  for(let i=0;i<=120;i++){
    const s={frame:i,distance:i*2.7-151,brace:i/120,kick:1-i/120};
    const [far,near]=capture('vb_enemy_hover_lens',s);
    at(far,1367,352,1367,352);at(near,787,431,787,431);eq(far.b,-near.b);
    const [top,bottom,plate,rocker]=capture('vb_enemy_tracked_shield',s);
    at(rocker,837,563,837,563);
    at(plate,920,721,...xy(rocker,920,721));
    eq(top.e,s.distance-49*Math.round(s.distance/49));
    eq(bottom.e,-s.distance-47*Math.round(-s.distance/47));
    const [arch,left,right]=capture('vb_enemy_courier_scanner',s);
    eq(left.f,right.f);eq(arch.e,0);eq(left.e,0);eq(right.e,0);
    assert.ok(left.f>arch.f&&right.f+right.y+right.h<420);
    const [front,rear,sensor]=capture('vb_enemy_harpoon_drone',{...s,walk:null,settle:i/120});
    if(i===120)assert.equal(rear,undefined);
    else{
      at(sensor,802,275,802,275);
      eq(front.e*106,front.f*44);eq(rear.e*99,rear.f*64);
      assert.ok(front.f<0&&rear.f<0);
    }
    const fixed=capture('vb_enemy_fixed_sentry',s);
    at(fixed[1],703,581,703,581);
    assert.deepEqual(fixed,capture('vb_enemy_fixed_sentry',{...s,distance:-s.distance}));
  }
});

const update=process.argv.includes('--update');
if(update||process.env.CQC_BROWSER_PATH){
  const { chromium, server } = await import('../../scale/archive/local-browser.mjs');
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
      args:['--disable-gpu','--disable-dev-shm-usage','--disk-cache-size=1000000']});
    const page=await browser.newPage({viewport:{width:2592,height:1832}});
    const failures=[];
    page.on('pageerror',err=>failures.push(err.message));
    await page.goto(base+'veilbreak.css');
    for(const name of ['battle-space','battle-machines','small-machines'])await page.addScriptTag({url:base+name+'.js'});
    const data=await page.evaluate(async({base,group,layers})=>{
      const report={};
      const pack=await VeilbreakMachinery.load(group.map(f=>f.id),()=>{throw new Error('Unplanned load');});
      document.body.style='margin:0;background:#111b20;color:#fff';
      document.body.innerHTML='<canvas width="2592" height="1832" style="display:block"></canvas>';
      const page=document.querySelector('canvas').getContext('2d');
      const off=document.createElement('canvas'),out=document.createElement('canvas');
      const view=out.getContext('2d',{willReadFrequently:true});
      out.width=432;out.height=224;
      const cases=[
        ['PNG',null],
        ['Déplacement',{frame:21,walk:.65,distance:14}],
        ['Retour',{frame:47,walk:2,direction:-1,distance:-22}],
        ['Préparation',{frame:70,windup:.82}],
        ['Garde',{frame:90,guard:true,brace:1}],
        ['Impact',{frame:112,hit:true,kick:1}]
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
        const pose={id,width,height,walk:null,direction:1,frame:0,windup:0,strike:0,recover:0,guard:false,hit:false,dead:false,still:false,phase:0};
        const atFloor=208,x=(out.width-width)/2;
        function draw(extra){
          view.clearRect(0,0,out.width,out.height);
          view.save();view.translate(x,atFloor-height);
          if(extra)module.draw(view,image,bounds,{...pose,...extra});
          else view.drawImage(image,bounds.x,bounds.y,bounds.w,bounds.h,0,0,width,height);
          view.restore();
          return view.getImageData(0,0,out.width,out.height).data;
        }

        // Eight-neighbour flood fill. Ignore the main body and measure the
        // largest disconnected residue. The outer border is checked below.
        function largestIsland(data){
          const W=out.width,H=out.height,N=W*H;
          const remaining=new Uint8Array(N);
          for(let i=0;i<N;i++) remaining[i]=data[i*4+3]>126;
          const queue=new Int32Array(N);
          let largest=0,second=0;
          function push(i){
            if(!remaining[i])return;
            remaining[i]=0;queue[end++]=i;
          }
          let end;
          for(let i=0;i<N;i++)if(remaining[i]){
            end=0;
            push(i);
            for(let head=0;head<end;head++){
              const j=queue[head];
              push(j+1);push(j-1);push(j-W);push(j+W);
              push(j-W+1);push(j-W-1);push(j+W+1);push(j+W-1);
            }
            if(end>largest){second=largest;largest=end;}
            else if(end>second)second=end;
          }
          return second;
        }

        function change(a,b){
          let diff=0;
          for(let i=0;i<a.length;i+=4){
            if(Math.abs(a[i+3]-b[i+3])>16||Math.max(a[i+3],b[i+3])>32&&Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>54)diff++;
          }
          return diff;
        }
        const still=change(draw({still:true}),draw({...cases[1][1],still:true}));
        const dead=change(draw({dead:true}),draw({...cases[2][1],dead:true}));
        const baseSprite=draw(null);
        const changes=[];
        for(const [col,[,state]] of cases.entries()){
          const pixels=draw(state);
          if(col>0)changes.push(change(baseSprite,pixels));
          const left=col*out.width,top=40+row*out.height;
          page.fillStyle=(row+col)%2?'#253138':'#28383e';page.fillRect(left,top,out.width,out.height);
          page.fillStyle='#516566';page.fillRect(left,top+atFloor,out.width,1);
          page.drawImage(out,left,top);
        }
        let overflow=0,baseMovement=0;
        const opaque=baseSprite.reduce((n,x,i)=>n+(i%4===3&&x>24),0);
        let detached=0;
        for(let step=-18;step<=18;step++){
          const pixels=draw({frame:step+20,walk:Math.abs(step/3),distance:step*4,direction:Math.sign(step)||1});
          detached=Math.max(detached,largestIsland(pixels));
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]>24){
            const col=(i>>2)%out.width,row=Math.floor((i>>2)/out.width);
            if(row>atFloor||row===0||col===0||col===out.width-1)overflow++;
          }
          if(f.controllerRequirements?.stationary){
            const lower=4*148*out.width;
            baseMovement+=change(pixels.subarray(lower),baseSprite.subarray(lower));
          }
        }
        report[id]={bounds,opaque,detached,rigidLayers:layers[id],changedPixels:changes,reducedMotionDrift:still,defeatedDrift:dead,
          outsideCanvasOrBelowFloor:overflow,...(f.controllerRequirements?.stationary?{baseMovement}:{})};
      }
      return report;
    },{base,group,layers});
    assert.deepEqual(failures,[]);
    const sheet=await page.screenshot({type:'jpeg',quality:90});
    for(const [id,p] of Object.entries(data)){
      p.source=sources[id].sha256;p.renderer=hash(body);p.browser=browser.version();
      p.samples=37;p.screenScale=2;
      assert.ok(p.detached<=2,id+' '+p.detached);
      assert.equal(p.bounds.w,sources[id].w,id);
      assert.equal(p.bounds.h,sources[id].h,id);
      assert.equal(p.outsideCanvasOrBelowFloor,0,id);
      assert.equal(p.reducedMotionDrift+p.defeatedDrift+(p.baseMovement||0),0,id);
      assert.ok(p.changedPixels.every(v=>v>4),id);
    }
    if(update){
      await writeFile(here('../../tide/small/movement.json'),JSON.stringify(data,null,2)+'\n');
      await writeFile(here('../../tide/small/movement.jpg'),sheet);
    }
    console.log('8 original sprites · 296 movement samples · 0 spill · static base, reduced motion and knockout stable');
  }finally{
    await browser?.close();
    server.close();
  }
}
test('saved Chromium report matches current code and art',async()=>{
  const results=JSON.parse(await readFile(here('../../tide/small/movement.json')));
  for(const {id} of group){
    const row=results[id];
    assert.deepEqual(row.bounds,previous[id].bounds);
    assert.equal(row.source,sources[id].sha256);
    assert.equal(row.renderer,hash(body));
    assert.equal(row.rigidLayers,layers[id]);
    assert.equal(row.samples,37);
    assert.equal(row.outsideCanvasOrBelowFloor+row.reducedMotionDrift+row.defeatedDrift,0);
    assert.ok(row.detached<=2);
  }
  assert.equal(results.vb_enemy_fixed_sentry.baseMovement,0);
});
