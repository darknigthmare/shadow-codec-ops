// Standalone checks use the real engine. --write also captures the battle
// renderer in Chromium without modifying the game scripts or its assets.
import { readFile,writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
const here=file=>new URL(file,import.meta.url);
const root=here('../../../../../public/cqc/');
const source=path=>readFile(new URL(path,root));
const pref={matches:false};
let compiled=0;
class Path2D { constructor(d){this.d=d;compiled++;} }
const host=vm.createContext({matchMedia:()=>pref,Path2D});
const dir='originals/veilbreak/';
for(const p of ['src/cqc-p74-tag-team',dir+'battle-space','src/cqc-pass8-combat-engine',dir+'battle-fx']){
  vm.runInContext((await source(p+'.js')).toString(),host,{filename:p});
}
const E=host.CQCCombat048Pass8,fx=host.VeilbreakFX;
const [a,b]=JSON.parse(await source('data/veilbreak-content.json')).fighters;
const cases={
  hit:['Contact','damage',6],guard:['Blocage','block',6],parry:['Parade','parry',8],
  shatter:['Rupture','guardBreak',8],escape:['Déchope','throwTech',6],absorb:['Absorption','armor',6]
};

function scenario(E,fx,a,b,family,options={}) {
  const clean=E.empty;
  const s=options.current||E.create(a,b,{training:true,freeMeter:true,freeResource:true});
  if(options.current)E.reset(s);
  s.options.freeMeter=s.options.freeResource=true;
  s.a.x=585;
  s.b.x=695;
  if(family==='escape')s.b.x=661;
  if(family==='shatter')s.b.guard=4;
  function step(one={},two={}) {
    const field=E.onField(s);
    E.step(s,[{...clean(),...one},{...clean(),...two}]);
    fx.recordContacts(s,field);
  }
  if(family==='absorb'){
    step({},{slot:'special'});
    for(let i=1;i<40;i++)step();
  }
  const slot=family==='escape'?'throw':family==='low'?'low':'light';
  const ticks=a.combat.moves[slot].startup;
  for(let n=0;n<ticks;n++){
    step({slot:n===0?slot:null},{
      guard:['guard','shatter','low'].includes(family),down:family==='low',
      slot:family==='parry'&&n===0?'specialDown':null,tech:family==='escape'&&n===ticks-1
    });
  }
  return s;
}

function trace(s,reduced=false){
  pref.matches=reduced;
  let depth=0,glows=0;
  const paths=[],points=[],dyes=[],stack=[];
  const c=new Proxy({
    globalAlpha:1,save(){depth++;stack.push(this.globalAlpha)},
    restore(){depth--;this.globalAlpha=stack.pop()},
    translate(x,y){points.push([x,y])},
    createRadialGradient(){glows++;const stops=[];return {stops,addColorStop:(...args)=>stops.push(args)}},
    fill(p){if(p){paths.push(p.d);dyes.push(this.fillStyle.stops||this.fillStyle)}}
  },{get:(obj,key)=>key in obj?obj[key]:(...args)=>{
    for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));
  }});
  const before=JSON.stringify(s);
  fx.impacts(c,s);
  assert.equal(JSON.stringify(s),before);
  assert.equal(depth,0);
  pref.matches=false;
  return {paths,points,dyes,glows};
}

const silhouettes=new Set();
for(const [family,[label,event,frames]] of Object.entries(cases)){
  test(label+' · event timing, distinct exposures, reduced motion and pause',()=>{
    const s=scenario(E,fx,a,b,family);
    assert.ok(s.events.some(e=>e.type===event&&e.frame===s.frame));
    const selected=s.fx.at(-1),first=s.frame;
    const isolate=()=>({...s,a:null,b:null,fx:[selected]});
    const still=trace(isolate(),true);
    assert.equal(still.paths.length,2);
    assert.equal(still.glows,0);
    const anchor=trace(isolate()).points[0];
    const poses=[];
    for(let i=0;i<frames*2;i++){
      const cel=trace(isolate());
      assert.equal(cel.paths.length,3);
      assert.deepEqual(cel.points[0],anchor);
      const n=compiled;
      assert.deepEqual(trace(isolate()),cel);
      assert.equal(compiled,n,'cached path');
      assert.deepEqual(trace(isolate(),true),still);
      if(i%2===0){
        assert.ok(!silhouettes.has(cel.paths[0]));
        silhouettes.add(cel.paths[0]);
        poses.push(cel);
      }else assert.deepEqual(cel,poses.at(-1));
      const field=E.onField(s);E.step(s);fx.recordContacts(s,field);
    }
    assert.equal(poses.length,frames);
    assert.equal(s.frame,first+2*frames);
    assert.deepEqual(trace(isolate()).paths,[]);
  });
}
test('the 40 cels use 120 cached layers and the low guard follows the crouching actor',()=>{
  assert.equal(silhouettes.size,40);
  assert.equal(compiled,120);
  const low=trace(scenario(E,fx,a,b,'low')),guard=trace(scenario(E,fx,a,b,'guard'));
  assert.ok(low.points.at(-1)[1]>guard.points.at(-1)[1]+35);
  assert.deepEqual(low.paths,guard.paths);
});
test('light gestures and effects share the visible palm height for every agent',async()=>{
  for(const fighter of JSON.parse(await source('data/veilbreak-content.json')).fighters){
    const s=scenario(E,fx,fighter,b,'hit');
    const hb=E.hitbox(s.a);
    assert.ok(hb);
    const points=[];
    const c=new Proxy({translate:(x,y)=>points.push([x,y])},{get:(obj,key)=>obj[key]||(()=>{})});
    fx.attack(c,s.a,hb);
    const [x,y]=trace(s).points.at(-1);
    assert.equal(y,points[0][1],fighter.id);
    assert.ok(x>s.a.x&&x<s.b.x);
    assert.ok(y>E.box(s.b).y&&y<E.box(s.b).y+E.box(s.b).h*.32);
  }
});
test('a simultaneous block and break remain distinct after the two sides change places',()=>{
  const s=E.create(a,b,{training:true});
  s.b.x=s.a.x+90;
  s.b.guard=1;
  s.a.block=s.b.block=true;
  E.damage(s,s.a,s.b,a.combat.moves.light);
  E.damage(s,s.b,s.a,b.combat.moves.light);
  fx.recordContacts(s,[s.a,s.b]);
  const x=trace({...s,a:null,b:null});
  assert.equal(x.paths.length,6);
  assert.notEqual(x.paths[0],x.paths[3]);
  [s.a.x,s.b.x]=[s.b.x,s.a.x];
  s.a.face*=-1;s.b.face*=-1;
  assert.deepEqual(trace({...s,a:null,b:null}),x);
  E.reset(s);
  assert.deepEqual(trace(s).paths,[]);
});

test('guard break takes precedence over armor, then the next contact is independent',()=>{
  const s=E.create(a,b,{training:true});
  s.b.guard=4;
  s.b.block=true;
  s.b.buffs.armor={t:40,hits:1};
  E.damage(s,s.a,s.b,a.combat.moves.light);
  assert.deepEqual(Array.from(s.events,e=>e.type).slice(-4),['block','guardBreak','armor','damage']);
  E.damage(s,s.b,s.a,b.combat.moves.light);
  fx.recordContacts(s,[s.a,s.b]);
  const seen=trace({...s,a:null,b:null}).paths;
  const firstFrame=family=>trace(scenario(E,fx,a,b,family)).paths;
  assert.deepEqual(seen,[...firstFrame('shatter'),...firstFrame('hit')]);
});
test('combo escape and tech share the opposing chevrons, regardless of caption',()=>{
  const s=E.create(a,b,{training:true});
  s.b.comboStun=104;
  E.damage(s,s.a,s.b,a.combat.moves.light);
  assert.ok(s.events.some(e=>e.type==='comboEscape'));
  fx.recordContacts(s,[s.a,s.b]);
  assert.deepEqual(trace(s).paths,trace(scenario(E,fx,a,b,'escape')).paths);
});
test('a utility ring before a successful defense keeps its own visual identity',()=>{
  for(const [type,family] of [['reflect','parry'],['barrier','absorb']]){
    const s=E.create(a,b,{training:true});
    const expected=scenario(E,fx,a,b,family);
    const first=trace({a:null,b:null,fx:[expected.fx.at(-1)]});
    for(const action of ['buff:cloak',type]){
      s.events.push({frame:s.frame,type:action,actor:1});
      s.fx.push({x:s.b.x,y:s.b.y-120,t:40,max:40,kind:'ring',text:'',tag:'shield'});
    }
    fx.recordContacts(s,[s.a,s.b]);
    assert.deepEqual(trace(s).paths,first.paths);
    assert.deepEqual(trace({...s,fx:[s.fx[0]]}).paths,[]);
  }
});
test('late flurries preserve six full hit cels and the last guard marker',()=>{
  const s=E.create(a,b,{training:true});
  s.fx=Array.from({length:25},(_,i)=>({x:i*15,y:300,t:40,max:40,kind:i===24?'guard':'hit',tag:'strike'}));
  const many=trace(s);
  assert.equal(many.paths.length,(6+1)*3);
  assert.equal(many.points.length,16);
  assert.deepEqual(many.paths.slice(-3),trace(scenario(E,fx,a,b,'guard')).paths);
  assert.equal(trace(s,true).glows,0);
});

const update=process.argv.includes('--write');
if(update||process.env.CQC_BROWSER_PATH)test('all cel exposures in the native battle canvas',async()=>{
  const {chromium,server}=await import('../../scale/archive/local-browser.mjs');
  const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error'&&msg.location()?.url!==origin+'/favicon.ico')errors.push([msg.location()?.url,msg.text()])});
    // Control the 60 Hz simulation one tick at a time in this test tab.
    await page.addInitScript(()=>{
      const schedule=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>{
        if(cb.name!=='loop')return schedule(cb);
        window.paintBattle=cb;
        return 1;
      };
      Object.defineProperty(window,'CQCCombat048Pass8',{configurable:true,set(engine){
        delete window.CQCCombat048Pass8;
        window.CQCCombat048Pass8=engine;
        const create=engine.create;
        engine.create=(...args)=>window.duel=create(...args);
      }});
    });
    await page.goto(origin+'/'+dir+'battle.html?mode=training&fighterId=vb_latch&opponentId=vb_breakwater&stageId=vb_stage_customs_causeway');
    await page.waitForFunction(()=>window.duel&&window.paintBattle&&!VeilbreakBattle.snapshot().loading,null,{timeout:15000});
    await page.evaluate('window.makeContact='+scenario.toString());
    const report=await page.evaluate(({cases,update})=>{
      const E=CQCCombat048Pass8,F=VeilbreakFX,s=duel;
      const game=document.getElementById('arena');
      function canvas(w,h){
        const c=document.createElement('canvas');c.width=w;c.height=h;
        return c.getContext('2d',{willReadFrequently:true});
      }
      const view=canvas(1280,720),sheet=canvas(8*242,6*222),board=canvas(3*480,2*338);
      for(const c of [sheet,board]){
        c.fillStyle='#111f28';c.fillRect(0,0,c.canvas.width,c.canvas.height);
        c.textAlign='left';c.font='bold 14px monospace';
      }
      const images=[];
      function lessMotion(active){
        const key='cqc-v044-profile';
        if(active)localStorage.setItem(key,JSON.stringify({settings:{reducedMotion:true}}));
        else localStorage.removeItem(key);
        window.dispatchEvent(new StorageEvent('storage',{key}));
        if(F.reducedMotion()!==active)throw Error('Motion preference not applied');
      }
      function render(state){
        view.clearRect(0,0,1280,720);
        F.impacts(view,state);
        const pixels=view.getImageData(0,0,1280,720).data;
        let x0=1280,x1=0,y0=720,y1=0,count=0,hash=1;
        for(let i=3;i<pixels.length;i+=4){
          if(pixels[i]<22)continue;
          const j=i>>2,x=j%1280,y=Math.floor(j/1280);
          x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
          hash=(Math.imul(hash,31)+j+pixels[i-1])|0;
          count++;
        }
        return {count,hash,box:[x0,y0,x1,y1]};
      }
      for(const [row,[family,[label,event,frames]]] of Object.entries(cases).entries()){
        makeContact(E,F,s.a.f,s.b.f,family,{current:s});
        const visible=s.fx.at(-1),checks={pixels:[],repeat:0,silhouettes:0};
        const isolate={a:null,b:null,fx:[visible]};
        const log=s.events.filter(e=>e.frame===s.frame).map(e=>e.type);
        if(!log.includes(event))throw Error('missing '+event);
        const hashes=new Set(),staticHashes=new Set();
        let centre;
        for(let n=0;n<frames*2;n++){
          lessMotion(true);
          staticHashes.add(render(isolate).hash);
          lessMotion(false);
          const result=render(isolate);
          if(n%2===0){
            hashes.add(result.hash);
            checks.pixels.push(result.count);
            if(!centre){
              const [x0,y0,x1,y1]=result.box;
              centre=[Math.round((x0+x1)/2),Math.round((y0+y1)/2)];
            }
            const col=n/2,dx=col*242,dy=row*222;
            sheet.fillStyle=col%2?'#253641':'#21313b';
            sheet.fillRect(dx+1,dy+1,240,220);
            sheet.drawImage(view.canvas,centre[0]-120,centre[1]-107,240,214,dx+1,dy+5,240,214);
            sheet.fillStyle='#bad2da';
            sheet.fillText((col===0?label+'   ':'')+String(col+1).padStart(2,'0'),dx+11,dy+20);
          }else if(!hashes.has(result.hash))checks.repeat++;
          if(n===(family==='parry'||family==='shatter'?4:2)){
            paintBattle(0);
            const left=row%3*480,top=Math.floor(row/3)*338;
            board.drawImage(game,400,270,480,338,left,top,480,338);
            board.fillStyle='#0c191dea';board.fillRect(left,top,480,34);
            board.fillStyle='#f0e2bd';board.fillText(label.toUpperCase(),left+14,top+22);
          }
          const field=E.onField(s);
          E.step(s);F.recordContacts(s,field);
        }
        checks.silhouettes=hashes.size;
        checks.reduced=staticHashes.size===1&&!staticHashes.has(1);
        checks.expired=render(isolate).count===0;
        images.push({family,frames,events:log,checks});
      }
      const actual=VeilbreakBattle.snapshot();
      return {images,scene:actual.config.stageId,planes:actual.planes,actors:actual.actors.map(x=>x.id),
        errors:actual.errors,sheet:update?sheet.canvas.toDataURL('image/webp',.96):null,
        board:update?board.canvas.toDataURL('image/webp',.95):null};
    },{cases,update});
    const {board,sheet,...result}=report;
    assert.deepEqual([...errors,...result.errors],[]);
    for(const {family,frames,checks} of result.images){
      assert.equal(checks.silhouettes,frames,family);
      assert.ok(checks.pixels.every(value=>value>0),family);
      assert.equal(checks.repeat,0,family);
      assert.equal(checks.expired,true,family);
      assert.equal(checks.reduced,true,family);
    }
    assert.equal(result.planes.length,5);
    await page.setViewportSize({width:844,height:390});
    result.compact=await page.evaluate(()=>{
      const E=CQCCombat048Pass8,F=VeilbreakFX,s=duel;
      makeContact(E,F,s.a.f,s.b.f,'shatter',{current:s});
      for(let i=0;i<4;i++){const field=E.onField(s);E.step(s);F.recordContacts(s,field)}
      paintBattle(0);
      const {x,y,width,height}=document.querySelector('#arena').getBoundingClientRect();
      return {viewport:[innerWidth,innerHeight],canvas:[x,y,width,height]};
    });
    const [x,y,w,h]=result.compact.canvas;
    assert.ok(x>=-1&&y>=-1&&w>360&&h>200&&x+w<=845&&y+h<=391,JSON.stringify(result.compact));
    assert.deepEqual(errors,[]);
    if(update)await page.screenshot({path:here('mobile.jpg').pathname,type:'jpeg',quality:94});
    result.chromium=browser.version();
    result.moduleSHA256=createHash('sha256').update(await source(dir+'battle-fx.js')).digest('hex');
    console.log(result.chromium,result.images.map(x=>[x.family,x.checks.pixels]));
    if(update){
      await writeFile(here('probe.json'),JSON.stringify(result,null,2)+'\n');
      await writeFile(here('combat.webp'),Buffer.from(board.split(',')[1],'base64'));
      await writeFile(here('cels.webp'),Buffer.from(sheet.split(',')[1],'base64'));
    }
  }finally{await browser.close();server.close()}
});
