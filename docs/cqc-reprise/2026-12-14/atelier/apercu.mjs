import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
// Render camera-locked encounters with the actual Versus rigs at a shared scale.
const dst=process.argv[2];
if(!dst?.endsWith('.mp4'))throw Error('Usage: node apercu.mjs output.mp4');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser,ff;
try{
 browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disk-cache-size=1000000']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.setDefaultTimeout(115000);
 page.on('pageerror',e=>console.log(e.message));
 await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)});
 await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
 const length=await page.evaluate(async()=>{
   const v=window.__CQC055Versus,S=CQC_COMBAT_SPRITES,R=CQC_RITUELS_MATCH;
   const M=CQC_PASS18_MACHINES;
   const pairs=[
     [['core__boss','THE BOSS','Gala de commandement','oc-tuxedo-collection'],['archive__dwalker','D-WALKER','MGSV','original']],
     [['core__snake','NAKED SNAKE','Tenue de soirée','oc-tuxedo-archive'],['archive__walker_gear','WALKER GEAR','MGSV','original']],
     [['core__fortune','FORTUNE','Conductrice blindée','oc-cyborg-collection'],['completion__gekko_mgs4','GEKKO','MGS4','original']],
     [['core__vamp','VAMP','Expédition Dité','oc-survive-archive'],['pass19__gekko_missile_mgs4','GEKKO MISSILE','MGS4','original']],
     [['core__viper','BLACK ARTS VIPER','Expédition Dité','oc-survive-archive'],['pass19__gekko_mgr','GEKKO','REVENGEANCE','original']],
     [['core__solid','SOLID SNAKE','Carapace segmentée','oc-metalgear-collection'],['pass19__gekko_suicide_mgs4','GEKKO KAMIKAZE','MGS4','original']]
   ];
   const types=[['intro','Entrée'],['walk','Approche et garde'],['provocation','Provocation']];
   const W=1280,H=720;
   const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');
   for(const pair of pairs)for(const row of pair){
     const uid=row[0],f={...v.fighters.find(f=>f.uid===uid),costume:row[3]};
     if(row[3]!=='original'&&(!R.eligible(f,1)||!R.eligible(f,-1)))throw Error(uid);
     row[4]=f;
   }
   const caption=(msg,x,y,color,font,align='center',max=1200)=>{
     c.fillStyle=color;c.font=font;c.textAlign=align;c.textBaseline='middle';c.fillText(msg,x,y,max);
   };
   const bar=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
   const block=90;
   window.renderGestureDemo=async t=>{
     const n=Math.floor(t/block),which=Math.floor(n/types.length),pair=pairs[which],i=n%types.length;
     const [type,label]=types[i],age=t%block,progress=age/block;
     if(i===0 && age===0){
       const a=pair[0][4],b=pair[1][4];
       if(!await S.whenReady(a.uid,a))throw Error(a.uid);
       if(!await M.whenReadyComposite(b,{face:-1})||!M.ready(b,{face:-1}))throw Error('reload '+b.uid);
     }
     const grad=c.createLinearGradient(0,0,0,720);
     grad.addColorStop(0,'#0c2228');grad.addColorStop(.81,'#426366');grad.addColorStop(.815,'#0d272e');grad.addColorStop(1,'#081115');
     c.fillStyle=grad;c.fillRect(0,0,W,H);
     bar(0,0,W,72,'#071418');
     caption('CQC   /   VERSUS',40,38,'#a4e8d3','bold 24px monospace','left');
     caption(label.toUpperCase(),640,38,'#fff7ed','800 28px system-ui');
     caption('0'+(which+1)+'  /  06',1240,38,'#c9dfda','bold 22px monospace','right');
     for(let gx=0;gx<1280;gx+=40)bar(gx,72,1,514,'#c4ded614');
     for(let gy=586;gy>72;gy-=40)bar(0,gy,W,1,'#c4ded614');
     for(let gx=0;gx<1280;gx+=10)bar(gx,586,1,gx%50?4:10,'#bde8dc99');
     const delta=i===0?0:i===2?1:(progress-Math.sin(progress*2*Math.PI)/(2*Math.PI));
     for(let slot=0;slot<2;slot++){
       const face=slot?-1:1,origin=slot?981:350, x=slot?origin-195*delta:origin,center=slot?960:320;
       const [uid,name,desc,,f]=pair[slot];
       const actor={f,face,slot,x,vx:type==='walk'?face*2:0};
       const scale=.91;
       c.fillStyle='#03090760';c.beginPath();c.ellipse(x,586,slot?140:79,9,0,0,Math.PI*2);c.fill();
       c.save();
       if(type==='walk'){
         const pose=slot?{walk:true,action:'walk',time:age/60,frame:age,machineMotion:M.motionContext(actor,scale)}:
             {guard:age<29||age>=58,crouch:age>=29&&age<58,time:age/60,frame:age};
         if(!(slot?M.drawPlayable(c,f,x,586,face,scale,pose):S.draw(c,f,x,586,face,scale,pose)))throw Error(uid);
       }else if(!R.drawActor(c,actor,x,586,scale,type,Math.min(R.durations[type]-1,age)))throw Error(uid+' '+type+' '+age);
       c.restore();
       caption(name,center,633,slot?'#8eedda':'#f2cf8e','800 27px system-ui');
       caption(desc,center,670,'#d6e5e7','500 20px system-ui');
     }
     for(let i=0;i<6;i++){
       bar(40+i*201,702,195,3,'#294343');
       if(i<=which)bar(40+i*201,702,195*(i<which?1:((t%(block*3))+1)/(block*3)),3,'#9be9cf');
     }
     return canvas.toDataURL('image/jpeg',.94).split(',')[1];
   };
   return block*types.length*pairs.length;
 });
 ff=spawn('ffmpeg',['-v','error','-n','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-crf','17','-preset','veryfast','-movflags','+faststart',dst],{stdio:['pipe','ignore','inherit']});
 const done=once(ff,'exit');
 for(let t=0;t<length;t+=2){
    const bytes=Buffer.from(await page.evaluate(t=>window.renderGestureDemo(t),t),'base64');
    if(!ff.stdin.write(bytes))await once(ff.stdin,'drain');
 }
 ff.stdin.end();const result=await done;if(result[0]!==0)throw Error(JSON.stringify(result));
 console.log({frames:length/2,seconds:length/60});
}finally{if(ff?.exitCode===null)ff?.kill();await browser?.close();server.close()}
