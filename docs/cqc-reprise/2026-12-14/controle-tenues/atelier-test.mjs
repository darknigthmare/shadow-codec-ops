import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from '../../2026-12-12/scale/archive/local-browser.mjs';

export async function testWorkshop({actors,outfits,leftViews,variants,duel,families,expanded=false,complete=false},path=process.argv[2]){
  if(!path)throw Error('Indiquer le fichier autonome produit par atelier.mjs.');
  const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1280,height:850}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.setContent(await readFile(path,'utf8'));
    await page.waitForFunction(()=>document.getElementById('a1')?.textContent.length>0);
    for(const width of [1280,320,390,768]){
      await page.setViewportSize({width,height:850});
      const horizontal=await page.evaluate(()=>document.body.scrollWidth-innerWidth);
      assert.ok(horizontal<=0,'overflow '+width+' '+horizontal);
    }
    await page.evaluate(async({actors,outfits,leftViews,expanded,complete})=>{
      if(data.actors.length!==actors||data.actors.reduce((n,f)=>n+f.looks.length,0)!==outfits)throw Error('Effectif');
      const commands=['special','specialDown','specialForward','specialBack','super'];
      if(expanded)commands.unshift('light','heavy');
      if(complete)commands.unshift('light','heavy','low','throw','utility');
      if((complete||expanded)&&data.techniques.join()!==commands.join())throw Error('Commandes');
      for(let i=0;i<actors;i++){
        players[0].selectedIndex=i;players[0].onchange();
        for(let j=0;j<actor(0).looks.length;j++){
          costumes[0].selectedIndex=j;costumes[0].onchange();
          for(let n=0;n<10;n++){
            select(n);seek(data.durations[n]-1);
            if(tick.max!=data.durations[n]-1)throw Error('duration');
          }
          for(let n=10;n<10+commands.length;n++){
            select(n);
            const parts=look(0).tracks[n];
            if(parts.length!==3||parts[0].start!==0||parts[1].start!==parts[0].end||
              parts[2].start!==parts[1].end||new Set(parts.map(p=>p.action)).size!==3)throw Error('Timing '+n);
            seek(parts[1].start);
            if(tick.max!=span()-1||frame!==parts[1].start)throw Error('Transition '+n);
            if(expanded){
              const slot=commands[n-10],active=slot==='specialForward'?undefined:slot;
              if(parts[0].technique||parts[2].technique||parts[1].technique!==active)throw Error('Dessin '+slot);
              if(active&&(!look(0).pictures[slot]||parts[1].action!==(slot==='specialBack'?'guard':'attack')))
                throw Error('Action '+slot);
              if(slot==='light'&&(parts[0].action!=='guard'||parts[2].action!=='walk')||
                 slot==='heavy'&&(parts[0].action!=='crouch'||parts[2].action!=='guard'))throw Error('Enchaînement '+slot);
            }
          }
          if(expanded&&new Set(Object.values(look(0).pictures)).size<13+Number(!!look(0).pictures.leftIdle))
            throw Error('Dessin répété '+actor(0).name+' '+look(0).label);
          await Promise.all(Object.values(look(0).pictures).map(url=>prepare(url).decode()));
        }
      }
      if(cache.size<outfits*7+leftViews)throw Error('incomplete');
    },{actors,outfits,leftViews,expanded,complete});
    for(const [index,[uid,caption]] of variants.entries()){
      const id='#p'+(index%2+1);
      if(actors===1){
        assert.ok(await page.locator(id).isHidden());
        assert.equal(await page.inputValue(id),uid);
        assert.equal(await page.locator('.side b').nth(index).textContent(),'J'+(index+1)+' · '+caption);
      }else await page.selectOption(id,uid);
      assert.equal(await page.locator(id+' option:checked').textContent(),caption);
    }
    if(families){
      for(const select of ['#c1','#c2']){
        const labels=await page.locator(select+' optgroup').evaluateAll(groups=>groups.map(g=>[g.label,g.children.length]));
        assert.deepEqual(labels,families);
      }
      await page.evaluate(outfits=>{
        const looks=actor(0).looks;
        if(!actor(0).zoom||new Set(looks.map(o=>o.label)).size!==outfits||
            new Set(looks.flatMap(o=>Object.values(o.pictures))).size!==7*outfits)throw Error('Tenues répétées');
        if(data.scenes.length!==4||new Set(looks.map(o=>o.scene)).size!==4)throw Error('Décors de Dité');
      },outfits);
      // Select and swap every pair by actual menu index, including optgroup boundaries.
      for(let i=0;i<outfits;i++){
        const j=(i+Math.floor(outfits/2))%outfits;
        await page.selectOption('#c1',{index:i});
        await page.selectOption('#c2',{index:j});
        await page.click('#swap');
        await page.waitForFunction(([j,i])=>costumes[0].selectedIndex===j&&costumes[1].selectedIndex===i&&
          byId('place').textContent===look(0).place,[j,i]);
      }
    }
    for(const [index,uid] of duel.entries()){
      const id='#p'+(index%2+1);
      if(actors===1)assert.equal(await page.inputValue(id),uid);
      else await page.selectOption(id,uid);
    }
    const short=complete||expanded?14:11;
    await page.click('#techniques');await page.click('#moves button:nth-child('+(short+1)+')');
    for(const width of [320,390,768,1280]){
      await page.setViewportSize({width,height:850});
      assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
      for(const i of [0,1]){
        await page.locator('#details button').nth(i).click();
        await page.waitForFunction(i=>byId('details').children[i].dataset.active==='true'&&
          Number(tick.value)===look(i).tracks[choice][1].start,i);
      }
    }
    await page.evaluate(short=>{
      const parts=look(0).tracks[short];
      if(parts[1].end-parts[1].start!==1)throw Error('Short move');
      seek(parts[1].end);
    },short);
    await page.waitForFunction(()=>byId('details').children[0].dataset.active==='false');
    for(const value of ['walk','guard','crouch','attack','hit','ko','idle']){
      await page.click('#poses button[value="'+value+'"]');
      await page.waitForFunction(key=>[0,1].every(i=>byId('a'+(i+1)).textContent===names[key]),value);
    }
    // Compare the complete J2 composite, including the floor shadow and translucent pixels.
    await page.evaluate(async({leftViews,expanded,complete})=>{
      let left=0;
      const canvas=document.createElement('canvas');
      canvas.width=1280;canvas.height=384;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      // The original Delta export embedded its scene on the fighter.
      let backdrop=prepare(data.scenes?.[look(0).scene]??actor(0).scene);
      await backdrop.decode();
      function check(key,flip){
        const pic=prepare(look(1).pictures[key]);
        render();
        c.clearRect(0,0,1280,384);
        c.drawImage(backdrop,0,0);
        c.fillStyle='#00131133';c.fillRect(0,0,1280,384);
        c.fillStyle='#0009';c.beginPath();c.ellipse(932,345,90,9,0,0,Math.PI*2);c.fill();
        const area=[680,0,560,384];
        const background=c.getImageData(...area).data;
        const scale=Math.min(1,(actor(0).zoom||1)/(actor(1).zoom||1));
        c.save();c.translate(932,345);if(flip)c.scale(-1,1);
        c.scale(scale,scale);c.drawImage(pic,-320,-345);c.restore();
        const expected=c.getImageData(...area).data,actual=ctx.getImageData(...area).data;
        let changed=0;
        for(let i=0;i<expected.length;i++){
          if(expected[i]!==actual[i])throw Error('J2 '+key+' '+actor(1).name+' '+i);
          if(expected[i]!==background[i])changed++;
        }
        if(changed<6000)throw Error('Missing J2 silhouette '+actor(1).name+' '+key);
      }
      for(let i=0;i<data.actors.length;i++){
        players[1].selectedIndex=i;options(1);
        for(let j=0;j<actor(1).looks.length;j++){
          costumes[1].selectedIndex=j;
          if(look(1).pictures.leftIdle){
            left++;compare('idle');check('leftIdle',false);
          }
          if(!expanded&&!complete)continue;
          for(const [n,slot] of data.techniques.entries()){
            select(data.durations.length+n);
            const parts=look(1).tracks[choice];
            seek(parts[1].start-1);check(parts[0].action,true);
            seek(parts[1].start);check(parts[1].technique||parts[1].action,true);
            seek(parts[1].end);check(parts[2].action,true);
          }
        }
      }
      if(left!==leftViews)throw Error('Repos gauche '+left);
      // Check the away fighter under each shared zoom, not only at native size.
      const cameras=new Map(data.actors.map((a,i)=>[a.zoom,i]));
      if(cameras.size>1){
        players[1].selectedIndex=cameras.get(Math.max(...cameras.keys()));options(1);
        for(const i of cameras.values()){
          players[0].selectedIndex=i;options(0);
          backdrop=prepare(data.scenes[look(0).scene]);await backdrop.decode();
          for(const key of ['idle','walk','attack','ko']){
            compare(key);
            const native=key==='idle'&&!!look(1).pictures.leftIdle;
            check(native?'leftIdle':key,!native);
          }
        }
        compare(null);
      }
    },{leftViews,expanded,complete});
    await page.click('#rituals');
    await page.click('#swap');
    await page.click('#moves button:nth-child(4)');
    await page.click('#play');
    await page.waitForFunction(()=>Number(tick.value)>0);
    await page.click('#play');
    const t=Number(await page.inputValue('#tick'));
    assert.equal(await page.textContent('#play'),'Lecture');
    await page.click('#next');assert.equal(await page.inputValue('#tick'),String(Math.min(t+1,71)));
    await page.click('#prev');assert.equal(await page.inputValue('#tick'),String(Math.min(t,70)));
    assert.deepEqual(errors,[]);
    console.log('Contrôle hors ligne réussi', {largeurs:4,tenues:outfits,gestes:10*outfits,techniques:(complete?10:expanded?7:5)*outfits,poses:7,reposGauche:leftViews});
  }finally{await browser.close()}
}
