/* Playback of the installed client, real keyboard inputs and canvas draw calls.
 * Only requestAnimationFrame is clocked. No fighter or engine state is assigned. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
import {validate} from './test.mjs';

const cases=[
  ['duel','vb_redline','chassis','vb_stillwell','gala','customs_causeway'],
  ['mirror','vb_latch','service','vb_latch','after_contract','ground_station'],
  ['giant','vb_morrow_6','revenant','vb_boss_drydock_goliath',null,'dry_dock'],
  ['coast','vb_breakwater','retro','vb_switchback','extraction','desalination'],
  ['relay','vb_rookglass','derive','vb_pale_current','service','relay_bridge'],
  ['yard','vb_blind_ledger','after_contract','vb_lockstep','gala','marshalling_yard']
];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const write=process.argv.includes('--write');
const capture=new Set(['duel','giant']);
const outDir=import.meta.url;
function animation(frames){
  const cmd=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-f','image2pipe',
    '-framerate','12','-vcodec','mjpeg','-i','pipe:0','-an','-vcodec','libwebp_anim',
    '-threads','2','-q:v','76','-compression_level','4','-loop','0','-f','webp','pipe:1'],
    {input:Buffer.concat(frames.map(j=>Buffer.from(j,'base64'))),maxBuffer:5*1024*1024});
  if(cmd.status!==0)throw Error(cmd.stderr.toString());
  return cmd.stdout;
}

function run({name,variant,film}){
  const canvas=document.getElementById('arena'),ctx=canvas.getContext('2d');
  const snapshot=()=>VeilbreakBattle.snapshot();
  if(snapshot().errors.length)throw Error(snapshot().errors.join(', '));
  const trace=[],images=[],samples=[],draws=[];
  const old=ctx.drawImage;
  // Record exactly what is sent to the arena including the final transform.
  ctx.drawImage=function(image,...args){
    const src=image?.src;
    if(src&&/\/assets\/(elevation|impulse)\//.test(src)){
      const {a,b,c,d,e,f}=this.getTransform();
      draws.push({src,args,a,b,c,d,e,f});
    }
    return old.call(this,image,...args);
  };
  const error=s=>{throw Error(name+' / '+variant+' / '+s)};
  const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
  const tap=code=>{key(code,true);key(code,false);};
  let stamp=performance.now()+10000;
  window.clientFrame(stamp);
  for(let n=0;n<16&&snapshot().phase==='intro';n++)window.clientFrame(stamp+=134);
  if(draws.length||snapshot().phase!=='fight'||snapshot().paused)error('initial state');
  if(name==='mirror'){
    key('KeyA',true);key('ArrowRight',true);
    for(let i=0;i<16;i++)window.clientFrame(stamp+=134);
    key('KeyA',false);key('ArrowRight',false);
  }
  const start=snapshot(),zoom=start.camera.zoom,floor=start.camera.floor;
  const screen=document.createElement('canvas');
  screen.width=800;screen.height=450;
  const frame=screen.getContext('2d');
  const eps=.002;
  let maxAxisError=0,maxBaseError=0,minMargin=1280;
  let bossX=null,neutral=false;
  const roster=start.actors.map(p=>({id:p.id,sprite:p.sprite,x:p.x,y:p.y,seen:[]}));
  const players=name==='giant'?1:2;
  for(let t=1;t<=66;t++){
    if(t===1){
      if(name==='giant')key('KeyD',true);
      tap('KeyW');if(players===2)tap('ArrowUp');
    }
    if(t===21&&name==='giant')key('KeyD',false);
    if(t===45){tap('ShiftLeft');if(players===2)tap('NumpadDecimal');}
    if(t===60){tap('KeyJ');if(players===2)tap('Numpad1');}
    draws.length=0;
    window.clientFrame(stamp+=16.67);
    const s=snapshot();
    if(s.errors.length||s.frame!==start.frame+t||s.phase!=='fight')error('tick '+t);
    if(JSON.stringify(s.camera)!==JSON.stringify(start.camera))error('camera '+t);
    if(name==='giant'){
      const boss=s.actors[1];
      if(!boss.rig||boss.x!==roster[1].x||boss.y!==roster[1].y)error('boss slid '+t);
      bossX=boss.x;
    }
    if(t===42)neutral=s.actors.slice(0,players).every(p=>!p.motion&&!p.pose&&p.y===floor);
    trace.push([s.frame,s.metrics,s.actors.map(p=>[p.id,p.x,p.y,p.box,p.bounds,p.life,p.resource,p.meter,p.attack])]);
    if(film&&t%2===1&&t<=57){
      frame.drawImage(canvas,0,0,screen.width,screen.height);
      images.push(screen.toDataURL('image/jpeg',.965).split(',')[1]);
    }
    const actors=s.actors.slice(0,players);
    for(let side=0;side<players;side++){
      const actor=actors[side],history=roster[side].seen;
      const isJump=actor.motion&&['rise','apex','fall','land','dash'].includes(actor.motion);
      if(variant==='reduced'&&isJump)error('reduced motion '+t);
      if(isJump&&history.at(-1)!==actor.motion)history.push(actor.motion);
      if(actor.attack&&isJump)error('overrode attack '+t);
      if((t<34)!==(actor.y<floor))error('unexpected floor contact '+t);
    }
    const hits=new Set();
    for(const draw of draws){
      const {src,args,a,b,c,d,e,f}=draw;
      const side=a<0?1:0,p=actors[side];
      if(!p||hits.has(side)||variant==='reduced'||(variant==='missing'&&!side))error('unexpected sheet '+t);
      hits.add(side);
      const impulse=src.includes('/impulse/');
      const bank=impulse?VeilbreakImpulse:VeilbreakElevation;
      const entry=bank[p.sprite];
      if(!entry||entry[0]!==p.id||!src.endsWith('/'+entry[1]))error('outfit '+t);
      const rank=entry[4].findIndex(rect=>rect.slice(0,4).every((v,k)=>v===args[k]));
      const phase=(impulse?['fall','spring','sprint']:['rise','apex','land'])[rank];
      if(!phase||p.pose!==phase)error('phase '+t+' '+phase+' vs '+p.pose);
      const [,,sw,sh,axis,ratio]=entry[4][rank];
      const [,,,,x,y,w,h]=args;
      const left=e+x*a,right=left+w*a;
      const top=f+y*d,bottom=top+h*d;
      minMargin=Math.min(minMargin,left,right,1280-left,1280-right,top,720-bottom);
      const anchor=left+axis*a*w/sw;
      const lift=['rise','apex','fall'].includes(phase)?Math.max(0,.945-ratio):0;
      const expected=floor+(p.y-floor-lift*p.box.h)*zoom;
      maxAxisError=Math.max(maxAxisError,Math.abs(anchor-p.x*zoom));
      maxBaseError=Math.max(maxBaseError,Math.abs(bottom-expected));
      if(Math.abs(Math.abs(a)-zoom)>eps||Math.abs(d-zoom)>eps||b||c||
          Math.abs(w/sw-h/sh)>eps||Math.abs(h-ratio*p.box.h)>eps)error('geometry '+t);
      if(minMargin< -eps||maxAxisError>eps||maxBaseError>eps)error('registration '+t+' '+[minMargin,maxAxisError,maxBaseError]);
      const prev=samples.findLast(item=>item.side===side);
      if(prev?.phase===phase&&prev.to===t-1)prev.to=t;
      else samples.push({side,phase,from:t,to:t,path:entry[1],rect:[...args.slice(0,4)]});
    }
  }
  const last=snapshot();
  return {trace,images,entry:{name,variant,roster,zoom,bossX,neutral,samples,metrics:last.metrics,
    maxAxisError,maxBaseError,minMargin,ends:last.actors.map(p=>({x:p.x,y:p.y,attack:p.attack}))}};
}

const report={sessions:[],captures:[],scripts:{}};
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_CHROMIUM||'/usr/bin/chromium',
    args:['--disable-dev-shm-usage','--disk-cache-size=1048576']});
  report.chromium=browser.version();
  for(const name of ['battle-elevation.js','battle-mobility.js']){
    report.scripts[name]=sha(await readFile(new URL('../../../../../public/cqc/originals/veilbreak/'+name,outDir)));
  }
  for(const [name,fighterId,suit,opponentId,other,stage] of cases){
    const query=new URLSearchParams({mode:'local',fighterId,costume:fighterId+'_'+suit,
      opponentId,stageId:'vb_stage_'+stage,seed:'13452'});
    if(other)query.set('opponentCostume',opponentId+'_'+other);
    let baseline;
    for(const variant of name==='duel'?['standard','reduced','missing']:['standard','reduced']){
      const page=await browser.newPage({viewport:{width:1280,height:720},
        reducedMotion:variant==='reduced'?'reduce':'no-preference'});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.addInitScript(()=>{
        const raf=window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame=cb=>{
          if(cb.name!=='loop')return raf(cb);
          window.clientFrame=cb;
          return 0;
        };
      });
      if(variant==='missing')await page.route('**/assets/elevation/vb_redline_2.png',route=>
        route.fulfill({status:200,contentType:'image/png',body:'invalid'}));
      await page.goto(base+'originals/veilbreak/battle.html?'+query);
      await page.waitForFunction(()=>{
        const s=window.VeilbreakBattle?.snapshot();
        return s?.errors.length||s?.phase&&!s.loading&&!!window.clientFrame;
      });
      const film=capture.has(name)&&variant==='standard';
      const {trace,images,entry}=await page.evaluate(run,{name,variant,film});
      assert.deepEqual(errors,[]);
      baseline??=trace;
      assert.deepEqual(trace,baseline);
      report.sessions.push({...entry,ticks:trace.length,simulation:sha(JSON.stringify(trace)),errors});
      if(film){
        const bytes=animation(images),file=name+'.webp';
        const frames=await page.evaluate(async data=>{
          const decoder=new ImageDecoder({type:'image/webp',data:Uint8Array.from(atob(data),c=>c.charCodeAt(0))});
          await decoder.tracks.ready;
          const n=decoder.tracks.selectedTrack.frameCount;
          for(let index=0;index<n;index++){
            const {image}=await decoder.decode({frameIndex:index});
            if(image.displayWidth!==800||image.displayHeight!==450)throw Error('capture dimensions');
            image.close();
          }
          decoder.close();return n;
        },bytes.toString('base64'));
        assert.equal(frames,images.length);
        report.captures.push({file,frames,bytes:bytes.length,sha256:sha(bytes)});
        if(write)await writeFile(new URL(file,outDir),bytes);
      }
      console.log(name,variant,entry.samples.filter(s=>!s.side).map(s=>s.phase+' '+s.from+'-'+s.to).join(' · '));
      await page.close();
    }
  }
  validate(report);
  if(write)await writeFile(new URL('report.json',outDir),JSON.stringify(report,null,2)+'\n');
}finally{
  await browser?.close();
  server.close();
}
