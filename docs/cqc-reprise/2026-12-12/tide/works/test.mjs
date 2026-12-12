// node docs/cqc-reprise/2026-12-12/tide/works/test.mjs --write
// Without --write or CQC_BROWSER_PATH, only the dependency-free checks run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const here=name=>new URL(name,import.meta.url);
const root=here('../../../../../public/cqc/');
const game=name=>new URL(name,root);
const dir='originals/veilbreak/';
const hash=async path=>createHash('sha256').update(await readFile(game(path))).digest('hex');
const sources=['battle-space','industrial-machines','transit-machines','battle-machines'];
const {bosses}=JSON.parse(await readFile(game('data/veilbreak-content.json')));
const historical=await Promise.all(['industrial','transit'].map(async name=>
  JSON.parse(await readFile(here('../../encore/'+name+'/probe.json')))));
const list=historical.flatMap(({images},i)=>images.map(({id,bounds,spriteSHA256})=>({
  id,bounds,spriteSHA256,boss:bosses.find(b=>b.id===id),family:i?'transit':'industrial'
})));
const pins={
  vb_boss_umbra_r1:[[1158,362],[828,148]],
  vb_boss_cinder_pump:[[767,360],[348,383]],
  vb_boss_counterweight:[[771,246],[455,367]],
  vb_boss_spanbreaker:[[882,228],[412,225]],
  vb_boss_aerie_09:[[1330,554],[713,579]],
  vb_boss_bellwether_vt6:[[1074,637],[734,663]],
  vb_boss_rail_warden:[[620,376],[1596,362]],
  vb_boss_rime_cask:[[791,590],[416,588]]
};
// The two ends of each supporting edge in the original PNG.
const edges={
  vb_boss_umbra_r1:[[[1209,316],[1244,315]],[[741,131],[844,121]]],
  vb_boss_cinder_pump:[[[871,342],[974,379]],[[236,364],[317,356]]],
  vb_boss_counterweight:[[[725,217],[777,240]],[[448,353],[508,372]]],
  vb_boss_spanbreaker:[[[881,220],[1048,233]],[[324,198],[431,191]]],
  vb_boss_aerie_09:[[[1126,467],[1234,488]],[[778,547],[860,552]]],
  vb_boss_bellwether_vt6:[[[980,550],[1124,577]],[[722,656],[842,636]]],
  vb_boss_rail_warden:[[[624,343],[1049,347]],[[1511,350],[1605,349]]],
  vb_boss_rime_cask:[[[775,578],[948,582]],[[295,577],[449,577]]]
};
const source=await Promise.all(sources.map(name=>readFile(game(dir+name+'.js'),'utf8')));
const html=await readFile(game(dir+'battle.html'),'utf8');
test('the eight machines retain their admitted originals and the battle loads both renderers',async()=>{
  assert.equal(list.length,8);
  assert.deepEqual(new Set(Object.keys(pins)),new Set(list.map(m=>m.id)));
  for(const row of list)assert.equal(await hash(row.boss.sprite),row.spriteSHA256,row.id);
  const position=sources.map(name=>html.indexOf('src="'+name+'.js"'));
  assert.ok(position.every(n=>n>0));
  assert.ok(position[1]<position[2]&&position[2]<position[3]);
});

const env=vm.createContext({});
for(const code of source)vm.runInContext(code,env);
for(const {id,boss,bounds} of list)test(id+' · damage, defeat clock and next round',async()=>{
  const rig=env.VeilbreakMachinery;
  const packs=await rig.load([id],()=>assert.fail('loaded an unexpected sprite'));
  assert.ok(packs.has(id));
  const actor={slot:1,f:boss,life:100,max:100,face:1};
  const state={a:{slot:0,face:1,f:{id:'probe'}},b:actor,round:1,phase:'fight',frame:0,
    options:{veilbreakBounds:{['1:'+id]:bounds}}};
  env.CQC_PASS19_VERSUS_SPATIAL.placeRound(state);
  function step(life,still=false){
    actor.life=life;
    state.frame++;
    rig.advance(state,[actor]);
    return rig.pose(actor,bounds.w,bounds.h,state.frame,0,still);
  }
  assert.equal(step(100).damage,0);
  assert.equal(step(37).damage,.63);
  for(let i=1;i<=27;i++)assert.ok(Math.abs(step(0).collapse-i/27)<1e-8);
  assert.equal(step(0,true).collapse,1);
  state.round++;
  const clean=step(100);
  assert.equal(clean.collapse+clean.damage,0);
});

const write=process.argv.includes('--write');
if(write||process.env.CQC_BROWSER_PATH)test('all sixteen native covers stay attached until release, then settle on the floor',async()=>{
  const {chromium,server}=await import('../../scale/archive/local-browser.mjs');
  const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const host='http://127.0.0.1:'+server.address().port;
  const result={chromium:browser.version(),driverSHA256:await hash(dir+'battle-machines.js'),
    modules:{industrial:await hash(dir+'industrial-machines.js'),transit:await hash(dir+'transit-machines.js')},
    images:[],errors:[]};
  try{
    const page=await browser.newPage();
    page.on('pageerror',err=>result.errors.push(err.message));
    await page.goto(host+'/'+dir+'battle.css');
    for(const name of sources)await page.addScriptTag({url:host+'/'+dir+name+'.js'});
    for(const row of list){
      const {view,...entry}=await page.evaluate(async({host,row,pins,edges,write})=>{
        const {id,boss,family,bounds:b,spriteSHA256}=row;
        const check=(test,why)=>{if(!test)throw Error(id+' '+why)};
        const image=new Image();
        image.src=host+'/'+boss.sprite;
        await image.decode();
        const rig=VeilbreakMachinery;
        const pack=await rig.load([id],()=>{throw Error('unexpected asset')});
        const actor={f:boss,x:800,y:568,life:100,max:100,slot:1,face:1};
        const state={frame:0,round:0,phase:'fight',a:{slot:0,f:{id:'probe'},face:1},b:actor,
          options:{veilbreakBounds:{['1:'+id]:b}}};
        CQC_PASS19_VERSUS_SPATIAL.placeRound(state);
        const shape=VeilbreakSpace.shape(actor);
        const zoom=shape.zoom, width=shape.w*zoom, height=shape.h*zoom;
        const pad=26,floor=Math.ceil(height+shape.lift*zoom+pad);
        const W=Math.ceil(width)+2*pad,H=floor+15;
        const canvas=(w,h)=>{
          const node=document.createElement('canvas');
          node.width=w;node.height=h;
          return node.getContext('2d',{willReadFrequently:true});
        };
        const c=canvas(W,H),board=canvas(2*W,2*H);
        const samples=[],draw=c.drawImage.bind(c);
        c.drawImage=(...args)=>{samples.push({matrix:c.getTransform(),args});draw(...args)};
        const {abs,max,min,hypot}=Math;
        const checks={koFrames:0,hingeSamples:0,maxPinError:0,maxScaleError:0,
          floorSpill:0,marginSpill:0,firstRelease:[0,0],touchdowns:0,maxContactError:0,wearPixels:0,playPixels:0,
          flightPixels:0,resetDrift:0,reducedDrift:0,restDrift:0,repeatDrift:0};
        const diff=(a,b)=>{
          let n=0;
          for(let i=0;i<a.length;i+=4)if(abs(a[i+3]-b[i+3])>10||(max(a[i+3],b[i+3])>30&&
            abs(a[i]-b[i])+abs(a[i+1]-b[i+1])+abs(a[i+2]-b[i+2])>30))n++;
          return n;
        };
        function render({still=false,shot=-1,ko=0,expected=2}={}){
          samples.length=0;
          c.clearRect(0,0,W,H);
          c.save();
          c.translate(pad+(actor.face===1?0:width),floor-height-shape.lift*zoom);
          c.scale(actor.face*zoom,zoom);
          if(actor.life<=0)c.filter='brightness(.45) saturate(.35)';
          const start=c.getTransform().toString();
          check(rig.draw(c,pack,actor,{image,bounds:b},shape.w,shape.h,state.frame,0,still),'missing module');
          check(start===c.getTransform().toString(),'canvas state leak');
          c.restore();
          const pixels=c.getImageData(0,0,W,H).data;
          const plates=samples.filter(({args})=>args[3]!==b.w);
          check(plates.length===expected,'expected '+expected+' covers, saw '+plates.length);
          for(const [index,{matrix:m}] of plates.entries()){
            const scale=height/b.h;
            checks.maxScaleError=max(checks.maxScaleError,abs(hypot(m.a,m.b)-scale),abs(hypot(m.c,m.d)-scale),abs(m.a*m.c+m.b*m.d));
            const [px,py]=pins[index];
            const base=samples[0];
            const mount=base.matrix.transformPoint(base.args[5]===0
              ? {x:(px-b.x)*shape.w/b.w,y:(py-b.y)*shape.h/b.h}
              : {x:px,y:py});
            const pin=m.transformPoint({x:px,y:py});
            const gap=hypot(mount.x-pin.x,mount.y-pin.y);
            if(!ko&&actor.life>0){
              checks.maxPinError=max(checks.maxPinError,gap);
              checks.hingeSamples++;
            }
            if(ko&&gap>1&&!checks.firstRelease[index])checks.firstRelease[index]=ko;
            if(ko===27)check(gap>20,'piece did not clear its mount');
            if(ko){
              // Allow the three source pixels of lower trim under the face.
              const landing=22+index;
              for(const [x,y] of edges[index]){
                const clearance=floor-3*scale-m.transformPoint({x,y}).y;
                if(ko===landing||ko===27){
                  checks.maxContactError=max(checks.maxContactError,abs(clearance));
                  checks.touchdowns++;
                }
                if(ko>landing&&ko<27)check(clearance>.1,'missing rebound');
              }
            }
          }
          if(ko){
            checks.koFrames++;
            for(let y=0;y<H;y++)for(let x=0;x<W;x++){
              if(pixels[(y*W+x)*4+3]<30)continue;
              if(y>floor)checks.floorSpill++;
              if(!x||!y||x===W-1)checks.marginSpill++;
            }
          }
          if(shot>=0){
            const x=shot%2*W,y=Math.floor(shot/2)*H;
            board.fillStyle='#567378';
            board.fillRect(x,y,W,H);
            board.fillStyle='#739395';
            board.fillRect(x,y+floor,W,1);
            board.drawImage(c.canvas,x,y);
          }
          return pixels;
        }
        const advance=(life,hit=0)=>{
          actor.life=life;
          actor.hit=hit;
          state.frame++;
          rig.advance(state,[actor]);
        };
        const begin=face=>{
          actor.face=face;
          state.round++;
          state.frame=0;
          advance(100);
        };
        for(const face of [1,-1]){
          begin(face);
          const intact=render({shot:face===1?0:-1,expected:0});
          actor.life=66;
          checks.wearPixels+=diff(intact,render({expected:1}));
          actor.life=7;
          const loose=render();
          checks.repeatDrift+=diff(loose,render());
          const fixed=render({still:true});
          advance(7,1);
          const hit=render({shot:face===1?1:-1});
          checks.playPixels+=diff(loose,hit);
          checks.reducedDrift+=diff(fixed,render({still:true}));
          let stillKO,mid,last;
          for(let n=1;n<=27;n++){
            advance(0);
            const pixels=render({ko:n,shot:face===1?(n===15?2:n===27?3:-1):-1});
            if(n===1)stillKO=render({still:true});
            if(n===15)mid=pixels;
            if(n===27)last=pixels;
          }
          checks.flightPixels+=diff(mid,last);
          checks.reducedDrift+=diff(stillKO,render({still:true}));
          advance(0);
          checks.restDrift+=diff(last,render());
          begin(face);
          checks.resetDrift+=diff(intact,render({expected:0}));
        }
        return {id,family,spriteSHA256,parts:2,checks,
          view:write?board.canvas.toDataURL('image/webp',.89):null};
      },{host,row,pins:pins[row.id],edges:edges[row.id],write});
      const {id,checks:c}=entry;
      console.log(id,c);
      assert.equal(c.koFrames,54,id);
      assert.equal(c.touchdowns,16,id);
      assert.ok(c.maxContactError<.001,id+' ground contact');
      assert.equal(c.floorSpill+c.marginSpill,0,id+' clipped');
      assert.equal(c.restDrift+c.repeatDrift+c.reducedDrift+c.resetDrift,0,id+' unstable');
      assert.ok(c.maxPinError<.001&&c.maxScaleError<.001,id+' hinge');
      assert.ok(c.firstRelease[0]>2&&c.firstRelease[1]>c.firstRelease[0]&&c.firstRelease[1]<13,id+' release');
      assert.ok(c.wearPixels>30&&c.playPixels>50&&c.flightPixels>80,id+' inert');
      result.images.push(entry);
      if(write)await writeFile(here(id+'.webp'),Buffer.from(view.split(',')[1],'base64'));
    }
    assert.deepEqual(result.errors,[]);
    if(write)await writeFile(here('probe.json'),JSON.stringify(result,null,2)+'\n');
  }finally{await browser.close();server.close()}
});
