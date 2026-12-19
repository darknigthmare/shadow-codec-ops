import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
const here=file=>new URL(file,import.meta.url);
const root=here('../../../../../public/cqc/');
const read=file=>readFile(new URL(file,root));
const prefix='originals/veilbreak/';
const names=['rig-joints','stilt-rig','goliath-rig','custodian-rig','battle-machines','rig-panels'];
const code=await Promise.all(names.map(n=>read(prefix+n+'.js')));
const env={};
for(const js of code)runInNewContext(js.toString(),env);
const digest=b=>createHash('sha256').update(b).digest('hex');
const sources=Object.fromEntries(code.map((v,i)=>[names[i],digest(v)]));
const bounds=JSON.parse(await readFile(here('../../scale/qa/alpha-bounds.json')));
const labels={
  vb_boss_stilt_04:'Capot orange et trappe latérale',
  vb_boss_drydock_goliath:'Tôle du pont et grille de ventilation',
  vb_boss_custodian_k8:'Caisson latéral et visière centrale'
};
const game=JSON.parse(await read('data/veilbreak-content.json'));
const rows=game.bosses.filter(b=>labels[b.id]).map(b=>({
  id:b.id, name:b.name, detail:labels[b.id], w:bounds[b.id].w, h:bounds[b.id].h,
  pivot:b.id==='vb_boss_stilt_04'?.47:.43
}));
assert.equal(rows.length,3);

// The same script drives the real game code in Node and in a Canvas browser.
async function exercise({row,face,low,browser}){
  const host=browser?window:this;
  const {VeilbreakPanels:api,VeilbreakMachinery:machinery}=host;
  const {id,w,h,pivot}=row;
  const check=(v,msg)=>{if(!v)throw Error(id+' / '+msg);};
  const calls=[],images=new Map(),floor=1430,shape={w,h,pivot,lift:0};
  host.VeilbreakSpace={shape:()=>shape};
  const packs=await machinery.load([id],async path=>{
    let image=path;
    if(browser){
      const img=new Image();img.src='/'+path;await img.decode();
      // Keep the decoded inputs identical across the full sequence.
      image=await createImageBitmap(img);
    }
    images.set(path,image);
    return {image};
  });
  const rig=packs.get(id);
  check(rig,'missing rig');
  const actor={x:1700,y:floor,face,slot:1,f:{id},max:10000,life:10000,hit:0};
  const s={a:{f:{combat:{moves:{}}}},b:actor,round:1,phase:'fight',frame:0,events:[]};
  const audio={panelCue(...a){calls.push(a);}};
  const tick=(loss=0,mode=low,still=false)=>{
    s.frame++;
    s.events=loss?[{frame:s.frame,type:'damage',slot:mode?'low':'light',actor:0,target:1}]:[];
    actor.life-=loss;
    machinery.advance(s,[actor]);
    api.advance(s,[actor],packs,audio,still,()=>0,floor);
    return api.snapshot(s,still);
  };
  const views=[];
  function render(still=false){
    if(!browser)return '';
    const c=document.createElement('canvas');
    c.width=490;c.height=322;
    // Read back lossless frames from a CPU canvas for exact reset comparisons.
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='#19282d';ctx.fillRect(0,0,490,322);
    const scale=Math.min(408/w,265/h);
    ctx.translate(238-1700*scale,296-floor*scale);ctx.scale(scale,scale);
    ctx.strokeStyle='#5e8078';ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(-1000,floor);ctx.lineTo(5000,floor);ctx.stroke();
    ctx.save();
    ctx.translate(actor.x,floor);ctx.scale(actor.face,1);ctx.translate(-w*pivot,-h);
    machinery.draw(ctx,packs,actor,null,w,h,s.frame,0,still);
    ctx.restore();api.debris(ctx,s,still,true);api.debris(ctx,s,still,false);
    return c.toDataURL('image/png');
  }
  tick();
  const baseline=render(true);
  views.push(baseline);
  tick(2590);
  check(!api.snapshot(s).length,'premature release');
  views.push(render());
  let parts=tick(2510);
  check(parts.length===1&&parts[0].index===Number(low),'independent panel routing');
  const startX=parts[0].x;
  const frozen=JSON.stringify(api.snapshot(s));
  if(browser)check(render()===render(),'non deterministic draw');
  check(frozen===JSON.stringify(api.snapshot(s)),'render changed simulation');
  let samples=0,worst=0;
  for(let n=0;n<65;n++){
    parts=tick();
    if(n===12)views.push(render());
    for(const f of parts){worst=Math.min(worst,f.clearance);samples++;}
  }
  const first=parts[0];
  check(first.resting&&Math.abs(first.x-startX)>20,'first did not fall');
  actor.x+=face*36;actor.face*=-1;
  for(let i=0;i<5;i++){
    const [rest]=tick();
    check(rest.x===first.x&&rest.y===first.y&&rest.angle===first.angle,'anchored to moving or mirrored owner');
  }
  actor.face*=-1;actor.x-=face*36;
  parts=tick(2850,!low);
  check(parts.length===2,'second release');
  const reduced=api.snapshot(s,true);
  check(reduced.every(p=>p.resting),'reduced motion');
  for(let n=0;n<69;n++){
    parts=tick();
    if(n===15)views.push(render());
    for(const f of parts){worst=Math.min(worst,f.clearance);samples++;}
  }
  const settled=render();
  views.push(settled);
  check(parts.every(p=>p.resting&&p.supports>=2&&Math.abs(p.clearance)<1e-6),'not resting on floor');
  check(worst>=-1e-6,'passed below floor');
  check(JSON.stringify(reduced)===JSON.stringify(parts),'rest pose differs');
  tick(actor.life);
  for(let n=0;n<40;n++)tick();
  check(calls.length===4,'sound count');
  for(const i of [0,1])check(calls.filter(a=>a[0]===id&&a[1]===i).map(a=>a[2]).join()==='release,land','sound order');
  s.round++;actor.life=10000;
  check(!tick().length,'debris on round reset');
  check(render(true)===baseline,'pixels on round reset');
  if(browser)for(const image of images.values())image.close();
  tick(8100);
  actor.life=10000;
  check(!tick().length,'training reset');
  tick(10000,false,true);
  check(api.snapshot(s,true).length===2,'instant loss');
  return {views,samples,worst,parts,calls};
}

for(const row of rows)test(row.id+' · independent plates, landing, facing changes and reset',async()=>{
  for(const face of [-1,1])for(const low of [false,true]){
    const result=await exercise.call(env,{row,face,low,browser:false});
    assert.equal(result.parts.length,2);
  }
});

const update=process.argv.includes('--write');
if(update||process.env.CQC_BROWSER_PATH){
 const {chromium}=await import('playwright');
 const b=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
 try{
  const p=await b.newPage({viewport:{width:1470,height:1014}});
  const report={browser:b.version(),sources,machines:[],errors:[]};
  p.on('pageerror',e=>report.errors.push(e.message));
  await p.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.origin!=='http://localhost')return r.abort();
    if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#16272a;color:#fff4d8;font:17px monospace}section{display:flex}img{width:294px}h2{font-size:17px;margin:6px 12px;color:#edc98d}</style><body></body>'});
    const file=new URL('.'+url.pathname,root);
    if(!file.href.startsWith(root.href))return r.abort();
    return r.fulfill({path:file.pathname});
  });
  await p.goto('http://localhost/');
  for(const n of names)await p.addScriptTag({url:'/'+prefix+n+'.js'});
  const metrics=[];
  for(const row of rows){
   let samples=0,minClearance=0;
   for(const face of [1,-1])for(const low of [false,true]){
    const result=await p.evaluate(exercise,{row,face,low,browser:true});
    samples+=result.samples;minClearance=Math.min(minClearance,result.worst);
    if(update&&face===1){
      await p.evaluate(async ({row,views,low})=>{
        const title=document.createElement('h2');
        title.textContent=row.name+'   /   '+(low?'PANNEAU BAS':'PANNEAU HAUT');
        const section=document.createElement('section');
        document.body.append(title,section);
        for(const v of views){const i=new Image();i.src=v;await i.decode();section.append(i);}
      },{row,views:result.views,low});
    }
   }
   metrics.push({id:row.id,samples,plates:2,detachments:2,minClearance,reducedMotion:true,
    reset:true,pivotsVerified:true,detail:row.detail});
  }
  report.machines=metrics;
  assert.deepEqual(report.errors,[]);
  if(update){
    await p.screenshot({path:here('../../riptide/giants/sequence.jpg').pathname,fullPage:true,quality:90});
    await writeFile(here('../../riptide/giants/report.json'),JSON.stringify(report,null,2)+'\n');
  }
 }finally{await b.close();}
}
test('three active giant renderers have verified matching receipts',async()=>{
 const report=JSON.parse(await readFile(here('../../riptide/giants/report.json')));
 assert.deepEqual(report.sources,sources);
 assert.deepEqual(report.errors,[]);
 assert.equal(report.machines.length,3);
 for(const m of report.machines){
   assert.equal(m.samples,812);
   assert.ok(m.minClearance>=-1e-6&&m.pivotsVerified&&m.reset&&m.reducedMotion);
 }
});
