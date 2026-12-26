// Verify selection adjustments in the native renderer. Capture the fighter
// after its per-frame correction, removing only the choreographed travel.
// --compact runs the same Envol, Bastion, Relais, Binôme, Escale or Essaim cues on a phone in portrait mode.
// --hd tests 1280 × 720, --vigie, --phare, --essor, --envol, --bastion, --relais, --binome, --escale and --essaim select their respective sets.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const hd=process.argv.includes('--hd'),vigie=process.argv.includes('--vigie');
  const phare=process.argv.includes('--phare'),essor=process.argv.includes('--essor');
  const envol=process.argv.includes('--envol'),bastion=process.argv.includes('--bastion');
  const relais=process.argv.includes('--relais');
  const binome=process.argv.includes('--binome');
  const escale=process.argv.includes('--escale');
  const essaim=process.argv.includes('--essaim');
  const checkCues=vigie||phare||essor||envol||bastion||relais||binome||escale||essaim;
  const compact=(envol||bastion||relais||binome||escale||essaim)&&process.argv.includes('--compact');
  const viewport=compact?{width:390,height:844}:hd?{width:1280,height:720}:{width:1440,height:900};
  const page=await browser.newPage({viewport,reducedMotion:'reduce'});
  page.setDefaultTimeout(120000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html'+(phare?'?original=parallaxe':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  if(phare)await page.locator('[data-dossier="TOUS"]').click();
  const grid=await page.locator('#selectScreen .roster').evaluate(roster=>({
    columns:getComputedStyle(roster).gridTemplateColumns.split(' ').map(parseFloat),
    visible:[...roster.querySelectorAll('.fighter-card')].filter(card=>
      card.getBoundingClientRect().bottom<=roster.getBoundingClientRect().bottom).length,
    overflow:roster.scrollWidth-roster.clientWidth
  }));
  if(compact){
    assert.equal(grid.columns.length,2);
    assert.ok(grid.visible>=4);
    const panels=await page.locator('#p1Portrait,#p2Portrait').evaluateAll(all=>all.map(c=>[c.width,c.height]));
    assert.deepEqual(panels,[[55,82],[55,82]]);
  }else{
    assert.equal(grid.columns.length,hd?5:4);
    assert.ok(grid.visible>=(hd?10:12));
    assert.ok(Math.min(...grid.columns)>=120);
  }
  assert.equal(grid.overflow,0);
  await page.evaluate(async ({checkCues,phare,essor,envol,bastion,relais,binome,escale,essaim})=>{
    const api=CQC_COMBAT_SPRITES,game=__CQC055Versus;
    // Mix two opponents to force a full exit and entrance for each outfit.
    // The scout has ten variants, split between the last two pairs.
    const groups=essaim?[CQC_ESSAIM_ACTIONS]:escale?[CQC_ESCALE_ACTIONS]:binome?[CQC_BINOME_ACTIONS]:relais?[CQC_RELAIS_ACTIONS]:bastion?[CQC_BASTION_ACTIONS]:envol?Array.from({length:5},(_,i)=>CQC_ENVOL_ACTIONS.slice(i*21,(i+1)*21)):
      essor?[[0,5],[10,15],[20,25],[30,40],[35,45]].map(pair=>
      pair.flatMap(i=>CQC_ESSOR_ACTIONS.slice(i,i+5))):
      phare?[0,12,24,36,48].map(i=>CQC_PHARE_ACTIONS.slice(i,i===48?66:i+12)):
      checkCues?[0,12,24,36].map(offset=>CQC_VIGIE_ACTIONS.slice(offset,offset+12)):
      [CQC_SILLAGE_ACTIONS,CQC_RESSAC_ACTIONS,CQC_BALISE_ACTIONS.slice(0,12),CQC_BALISE_ACTIONS.slice(12)];
    const block=binome?9:envol?7:essor?5:6;
    // Between two Captain outfits, draw the epilogue portrait to exercise
    // both complete transitions, rather than the short wardrobe crossfade.
    const lots=(essaim||escale)?[Array.from({length:6},(_,i)=>Array.from({length:groups[0].length/6},(_,actor)=>groups[0][i+6*actor])).flat()]:
      relais?[Array.from({length:8},(_,i)=>[0,8,16,24].map(offset=>groups[0][i+offset])).flat()]:
      bastion?groups:groups.map(rows=>rows.slice(0,block).flatMap((a,i)=>
      rows.length===3*block?[a,rows[i+block],rows[i+2*block]]:[a,rows[i+block]]));
    const bed={uid:'core__raiden_mgs4',id:'official--epilogue-human-shell'};
    const ready=async({uid,id})=>{
      for(const face of [1,-1])if(!await api.whenReady(uid,{face,costume:id}))throw Error(uid+' '+id);
    };
    const pair=({uid,id})=>{
      const fighter=game.fighters.find(f=>f.uid===uid);
      for(const side of [0,1]){
        const canvas=document.getElementById('p'+(side+1)+'Portrait');
        game.drawPortrait(canvas,CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,side,id));
      }
    };
    await ready(bed);pair(bed);
    // An entrance and a departure
    // may share that cell, so verify both actual appearances independently.
    const pending=new Set(),actions={c:'crouch',g:'guard',u:'guard',w:'walk'};
    let verified=0;
    window.nextPair=async ([lot,i])=>{
      const item=bastion?(i%2?bed:lots[lot][i/2]):lots[lot][i]||bed;
      if(checkCues&&item!==bed){
        actions.u=api.getPlayableEntry(item.uid,{costume:item.id}).actionMap.utility;
        for(const cue of ['selection','retrait'])for(const {code} of CQC_RITUELS_MATCH.beats(item,cue)){
          if(code==='i')continue;
          const {x,y,w,h}=item.sheet.cells[actions[code]];
          for(const face of [1,-1])pending.add([item.uid,item.id,face,[x,y,w,h].join(),cue].join('/'));
        }
      }
      await ready(item);pair(item);
    };
    const history=new Map(),rest=new Map(),path=new WeakMap(),epilogue=new Set();
    const cx=CanvasRenderingContext2D.prototype,clear=cx.clearRect,translate=cx.translate;
    cx.clearRect=function(...args){
      path.delete(this);
      return clear.apply(this,args);
    };
    cx.translate=function(x,y){
      if(this.canvas.classList?.contains('cqc-transition')&&!path.has(this))path.set(this,[x,y]);
      return translate.call(this,x,y);
    };
    const sample=document.createElement('canvas'),context=sample.getContext('2d',{willReadFrequently:true});
    const paint=api.drawFitted;
    const touches=new Set();
    function measure(f,box,face,pose,x,y){
      const {width:w,height:h}=box;
      // At 55 px, a fully visible wing can reach the outermost column.
      // Render beyond the viewport to detect actual clipping on all sides.
      const pad=essaim&&w===55?8:0;
      sample.width=w+2*pad;sample.height=h+2*pad;
      context.translate(x+pad,y+pad);
      if(!paint(context,f,box,face,pose))throw Error('Pose absente '+f.uid);
      if(pad){
        const {width,height}=sample;
        const pixels=context.getImageData(0,0,width,height).data;
        for(let row=0;row<height;row++)for(let col=0;col<width;col++){
          if(col>=pad&&row>=pad&&col<pad+w&&row<pad+h)continue;
          if(pixels[(row*width+col)*4+3]>=64)
            throw Error(['Contour hors cadre',f.uid,f.costume,face,pose.action,col-pad,row-pad].join(' '));
        }
      }
      const {data}=context.getImageData(pad,pad,w,h);
      let top=h,bottom=-1;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        if(data[(j*w+i)*4+3]<64)continue;
        if(!i||!j||i===w-1||j===h-1){
          if(!pad)throw Error('Contour rogné '+f.uid+' '+f.costume);
          touches.add([f.uid,f.costume,face,pose.action].join('/'));
        }
        top=Math.min(top,j);bottom=Math.max(bottom,j);
      }
      const belt=[];
      // A biped's median can fall on either side of the gap between its
      // legs. Track the continuous armoured shell on this particular model.
      const shell=f.uid==='pass19__wanderer_survive'&&f.costume==='oc-metalgear-archive';
      const [from,to]=shell?[.25,.40]:[.47,.65];
      for(let j=Math.round(top+(bottom-top)*from);j<=Math.round(top+(bottom-top)*to);j++){
        const xs=[];
        for(let i=0;i<w;i++)if(data[(j*w+i)*4+3]>=64)xs.push(i);
        if(xs.length)belt.push(xs[Math.floor(xs.length/2)]);
      }
      if(!belt.length)throw Error('Silhouette vide '+f.uid);
      belt.sort((a,b)=>a-b);
      return {axis:belt[Math.floor(belt.length/2)],bottom};
    }
    api.drawFitted=function(c,f,box,face,pose){
      const drawn=paint.apply(this,arguments);
      if(!drawn||!path.has(c))return drawn;
      const entry=api.getPlayableEntry(f.uid,f);
      const {frame}=api.selectFrame(entry,pose);
      const key=[f.uid,f.costume,face].join('/');
      if(f.costume===bed.id){
        if(frame!==entry.actions.idle.frames[0])throw Error('Lit remplacé en sélection');
        epilogue.add(face);
        return drawn;
      }
      if(frame.file!==entry.archiveActionFrame?.file)return drawn;
      const id=key+'/'+frame.rect.join();
      if(checkCues&&pending.delete(id+'/'+pose.entityKey.split('-')[0]))verified++;
      if(history.has(id))return drawn;
      const [dx,dy]=path.get(c),matrix=c.getTransform();
      if(matrix.a!==1||matrix.d!==1)throw Error('Agrandissement temporaire '+key);
      if(!rest.has(key))rest.set(key,measure(f,box,face,{action:'idle',time:0},0,0));
      const original=rest.get(key),live=measure(f,box,face,pose,matrix.e-dx,matrix.f-dy);
      history.set(id,{key,x:Math.abs(live.axis-original.axis),y:Math.abs(live.bottom-original.bottom)});
      return drawn;
    };
    window.overview=()=>{
      const rows=[...history.values()];
      const summary={...(essaim?{edgeContacts:[...touches]}:{}),faces:epilogue.size,appearances:rest.size,poses:rows.length,
        ...(checkCues?{verified,pending:[...pending]}:{}),
        meanX:rows.reduce((s,r)=>s+r.x,0)/rows.length,
        maxX:Math.max(...rows.map(r=>r.x)),maxY:Math.max(...rows.map(r=>r.y))};
      history.clear();rest.clear();epilogue.clear();verified=0;
      return summary;
    };
  },{checkCues,phare,essor,envol,bastion,relais,binome,escale,essaim});
  await page.clock.install({time:new Date('2026-12-20T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-20T12:00:02Z'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Every gesture must play on both sides, including the widest crouch and
  // guard. Maximum belt shifts are measured in pixels for each camera.
  const expected=essaim?[
    [0,'Essaim',576,18,972,126]
  ]:escale?[
    [0,'Camp de Dité',216,18,360,48]
  ]:binome?[
    [0,'D-Dog et Snake',72,18,144,18]
  ]:relais?[
    [0,'Big Shell, VR, SaintLogic et Zanzibar',192,18,272,32]
  ]:bastion?[
    [0,'Captain',108,18,162,27]
  ]:envol?[
    [0,'Ninja, Wolf et Elisa',98,18,182,21],
    [1,'Elsie et Frances, Gustava et Pliskin',98,18,168,21],
    [2,'Ishmael, Beauty et Octopus',98,18,140,21],
    [3,'Volgin, Otacon et Raging Beauty',112,18,182,21],
    [4,'Screaming Beauty, Tatyana et Raven',112,18,154,21],
  ]:essor?[
    [0,'Armored et Big Mouth',60,18,90,10],[1,'Crawler et Frostbite',40,18,70,10],
    [2,'Mortar et Tracker',40,18,70,10],[3,'Wanderer et Scout',50,18,80,10],
    [4,'Bomber et Scout',50,18,70,10]
  ]:phare?[
    [0,'Chico et Double Tripod',60,hd?2:4,108],[1,'Eli et Owl',48,hd?5:2,84],
    [2,'Parallaxe et Paz GZ',48,hd?5:7,84],[3,'Paz Phantom et Gálvez',48,hd?2:3,72],
    [4,'Skull Armure, Sunny et Tretij',84,hd?3:8,144,18]
  ]:vigie?[
    [0,'Vigie · Snake et Running Man',72,hd?3:2,96],[1,'Vigie · Red Blaster et Jungle Evil',60,hd?11:15,96],
    [2,'Vigie · Snake AC!D et Clown',72,hd?12:15,96],[3,'Vigie · Lucy et Mantis',36,hd?2:1,60]
  ]:[
    [0,'Sillage',60,hd?8:12],[1,'Ressac',48,hd?13:18],
    [2,'Balise · Détention et poste de tir',60,hd?5:6],[3,'Balise · Galerie et captifs',60,hd?7:11]
  ];
  for(const [lot,name,count,max,cues,looks=12] of expected){
    for(let i=0;i<(bastion?2*looks:looks+1);i++){
      await page.evaluate(pair=>nextPair(pair),[lot,i]);
      if(checkCues){
        // Even the shortest departure beat lasts over 120 ms.
        // Sample every 64 ms and check the full cue list against the atlas.
        for(let tick=0;tick<40;tick++)await page.clock.fastForward(64);
      }else await page.clock.runFor(2500);
      assert.equal(await page.locator('.cqc-transition').count(),0);
    }
    const metrics=await page.evaluate(()=>overview());
    console.log(name,metrics);
    assert.deepEqual(errors,[]);
    assert.equal(metrics.faces,2);
    assert.equal(metrics.appearances,looks*2);
    if(checkCues){
      assert.deepEqual(metrics.pending,[]);
      assert.equal(metrics.verified,cues);
    }
    assert.equal(metrics.poses,count);
    assert.ok(metrics.meanX<=3&&metrics.maxX<=max&&metrics.maxY<=2);
  }
  const denied=await page.evaluate(async()=>{
    const api=CQC_COMBAT_SPRITES,{uid,id}=CQC_PRISME_ACTIONS[0];
    const frame=api.getPlayableEntry(uid,{costume:id}).archiveActionFrame;
    await api.whenReady(uid,{action:'attack',costume:id,face:1});
    const context=CanvasRenderingContext2D.prototype,get=context.getImageData;
    let reads=0;
    try{
      context.getImageData=()=>{reads++;throw new DOMException('Denied','SecurityError')};
      return [api.selectionGestureAxis(frame),api.selectionGestureAxis(frame),reads];
    }finally{context.getImageData=get}
  });
  assert.deepEqual(denied,[null,null,1]);
}finally{
  await browser?.close();
  server.close();
}
