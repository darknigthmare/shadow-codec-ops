/** La lecture d’un geste et les âges d’origine sont vérifiés dans la galerie. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium,server } from '../../2026-12-12/scale/archive/local-browser.mjs';

const read=file=>readFile(new URL(file,import.meta.url));
const errors=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+server.address().port+'/modules/';
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference',hasTouch:true});
  page.setDefaultTimeout(128000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,route=>route.abort());
  const role=await read('generations.json');
  const entries=JSON.parse(role);
  const file=root+'costume-ages.html?uid=core__liquid&tenue=oc-elder';
  await page.setViewportSize({width:1366,height:768});
  await page.goto(file,{waitUntil:'domcontentloaded'});
  const ready=(uid,id)=>page.waitForFunction(([uid,id])=>{
   const d=document.getElementById('art').dataset;
   return d.uid===uid&&d.pose===id;
  },[uid,id]);
  await ready('core__liquid','idle');
  await page.click('#canonical');
  await ready('archive__eli','original');
  assert.ok((await page.textContent('#list button[aria-current=true] small')).includes('Enfance d’origine'));
  const seen=await page.evaluate(async rows=>{
    const $=n=>document.getElementById(n),art=$('art');
    const idle=async(uid,pose)=>{
      const start=performance.now();
      while(art.dataset.uid!==uid||art.dataset.pose!==pose){
        if(performance.now()-start>16000)throw Error([uid,pose,$('feedback').textContent].join(' '));
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
    };
    const n={};
    const choose=val=>{$('category').value=val;$('category').dispatchEvent(new Event('change'));};
    for(const [name,age] of [['child','Enfance'],['elder','Âge avancé']]){
      const listed=rows.filter(v=>v[name].existing?.includes(v.uid));
      const links=rows.filter(v=>v[name].existing?.length&&!v[name].existing.includes(v.uid));
      choose('source-'+name);
      const index=[...$('list').children].map(el=>el.dataset.uid);
      if(index.length!==listed.length||!listed.every(m=>index.includes(m.uid)))throw Error('Fiches '+age);
      for(const uid of index){
        $('list').querySelector('[data-uid="'+uid+'"]').click();
        await idle(uid,'original');
        if(!$('trial').hidden||!$('kind').textContent.includes(age)||!$('canonical').hidden||
          new URL(location.href).searchParams.get('origine')!=='1')throw Error('Fiche d’origine '+uid);
        const section=art.getContext('2d').getImageData(0,0,art.width,art.height).data;
        if(!section.some((c,i)=>i%4===3&&c>50))throw Error('Dessin '+uid);
      }
      $('next').click();await idle(index[0],'original');
      $('prev').click();await idle(index.at(-1),'original');
      $('compare').click();await idle(index.at(-1),'idle');
      if($('trial').hidden||!$('category').value.startsWith('oc-'))throw Error('Retour vers la tenue');
      choose('');
      for(const row of links){
        const uid=row.uid;
        $('list').querySelector('[data-uid="'+uid+'"]').click();
        await idle(uid,'idle');
        const target=$('canonical').dataset.uid;
        if($('canonical').hidden||!row[name].existing.includes(target)||!$('canonical').textContent.includes(age))
          throw Error('Raccourci '+[uid,age,target].join(' '));
        $('canonical').click();await idle(target,'original');
        if(!$('trial').hidden||$('ages').querySelector('[aria-pressed=true]')||
          new URL(location.href).searchParams.get('uid')!==target)throw Error('Mauvais épisode '+target);
      }
      n[name]=[listed.length,links.length];
      console.log(age,listed.length,links.length);
    }
    return n;
  },entries);
  console.log(seen);
  assert.deepEqual(seen,{child:[12,5],elder:[32,31]});
  assert.deepEqual(errors,[]);

  const loadStudy=async (more={},viewport=[390,844])=>{
    const [width,height]=viewport;
    await page.setViewportSize({width,height});
    const args=new URLSearchParams({uid:'core__meryl_mgs1',tenue:'oc-child',geste:'technique',
      ordre:'vs.heavy',pose:'4',phase:'active',ralenti:'2',...more});
    await page.goto(root+'costume-ages.html?'+args,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(pair=>!!document.getElementById(pair?'pair-art':'art').dataset.uid,!!more.duo);
  };
  const at=()=>new URL(page.url()).searchParams;
  const isStopped=async id=>assert.equal(await page.getAttribute('#'+id+'play','aria-pressed'),'false');
  const moment=async (side,name,sub=0)=>{
    await page.waitForFunction(([side,name,sub])=>{
      const d=document.getElementById(side+'art').dataset;
      return d.pose===name&&Number(d.exposure)===sub;
    },[side,name,sub],{timeout:17000});
  };
  const slide=(side,direction)=>page.press('#'+side+'inspect',direction);
  const ink=async side=>page.evaluate(side=>{
    const art=document.getElementById(side+'art'),w=art.width,h=art.height;
    const data=art.getContext('2d').getImageData(0,0,w,h).data;
    let hash=0,left=0,right=0;
    for(let i=3;i<data.length;i+=4){
      hash=(31*hash+data[i])>>>0;
      if(data[i]<60)continue;
      if((i-3)/4%w<w*.5)left++;else right++;
    }
    return {hash,left,right};
  },side);
  await loadStudy();
  await moment('','attack');
  assert.equal(await page.textContent('#view'),'Contact');
  assert.ok(await page.isVisible('#inspect'));
  assert.ok((await page.locator('#order').boundingBox()).y<=800);
  assert.equal(await page.textContent('#speed'),'½×');
  const single=await ink('');
  await slide('','ArrowRight');
  await moment('','attack',1);
  assert.equal(at().get('instant'),'2');
  assert.equal(at().get('phase'),'active');
  assert.notEqual((await ink('')).hash,single.hash);
  await page.click('#side-by-side');
  await moment('pair-','attack',1);
  assert.equal(at().get('duo'),'oc-elder');
  const first=await ink('pair-');
  assert.ok(Math.min(first.left,first.right)>200);
  await slide('pair-','ArrowLeft');
  await moment('pair-','attack',0);
  const before=await ink('pair-');
  assert.notEqual(before.hash,first.hash);
  await slide('pair-','ArrowRight');
  await moment('pair-','attack',1);
  assert.equal((await ink('pair-')).hash,first.hash);
  await page.click('#pair-speed');
  assert.equal(at().get('ralenti'),'4');
  await page.reload({waitUntil:'domcontentloaded'});
  await moment('pair-','attack',1);
  assert.equal(await page.textContent('#pair-speed'),'¼×');
  assert.equal((await ink('pair-')).hash,first.hash);
  await page.click('#pair-play');
  await page.waitForFunction(()=>document.getElementById('pair-art').dataset.pose==='follow');
  await slide('pair-','Home');
  await moment('pair-','idle');
  await isStopped('pair-');
  await slide('pair-','End');
  await page.waitForFunction(()=>document.getElementById('pair-view').textContent==='Fin du geste');
  await isStopped('pair-');
  await page.click('#pair-prev');
  await page.click('#pair-prev');
  await page.click('#pair-prev');
  await moment('pair-','attack');
  assert.equal(at().get('phase'),'active');
  assert.equal(at().get('pose'),'4');
  await page.click('#leave-pair');
  await moment('','attack');
  await page.click('#ages button[data-costume=oc-elder]');
  await page.waitForFunction(()=>document.getElementById('art').dataset.costume==='oc-elder');
  assert.equal(at().get('ordre'),'vs.heavy');
  assert.equal(at().get('phase'),'active');
  await page.click('#compare');
  await page.waitForFunction(()=>document.getElementById('art').dataset.pose==='original');
  assert.equal(await page.isVisible('#inspect'),false);
  await page.click('#compare');
  await moment('','attack');
  assert.ok(await page.isVisible('#inspect'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload({waitUntil:'domcontentloaded'});
  await moment('','attack');
  await isStopped('');
  assert.equal(at().get('pose'),'3');
  assert.equal(await page.isVisible('#inspect'),false);
  await page.selectOption('#order','vs.light');
  await isStopped('');
  assert.equal(at().get('ordre'),'vs.light');
  assert.equal(at().has('phase'),false);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await loadStudy({duo:'oc-elder',geste:'walk',ordre:'',phase:'',pose:'3',instant:'2'},[320,640]);
  await moment('pair-','stride',1);
  assert.equal(await page.getAttribute('#pair-inspect','max'),'11');
  await slide('pair-','ArrowRight');
  await moment('pair-','stride',2);
  await slide('pair-','ArrowRight');
  await moment('pair-','passingBack');
  const formats=[[320,640],[390,844],[430,932],[844,390],[640,360],[780,420],[1080,620],[1366,768],[1920,1080]];
  await page.selectOption('#pair-motion','technique');
  await page.click('#pair-play');
  for(const [width,height] of formats){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>Math.abs(document.getElementById('pair-art').clientWidth-document.getElementById('pair-art').width)<1);
    const sizes=await page.evaluate(()=>{
      const $=n=>document.getElementById('pair-'+n),p=document.getElementById('pair');
      const next=$('next').getBoundingClientRect(),order=$('order').getBoundingClientRect();
      return [p.scrollWidth-p.clientWidth,p.scrollHeight-p.clientHeight,$('art').clientHeight,
        next.bottom,Math.abs(order.y-next.y),$('play').getAttribute('aria-pressed')];
    });
    assert.equal(sizes[0],0,width+' px');assert.equal(sizes[1],0,height+' px');
    assert.ok(sizes[2]>130&&sizes[3]<=height,JSON.stringify([width,height,sizes]));
    if(height<521)assert.ok(sizes[4]<3);
    assert.equal(sizes[5],'false');
  }
  await page.selectOption('#pair-motion','breath');
  await page.waitForFunction(()=>document.getElementById('pair-art').dataset.exposure==='2');
  await page.click('#pair-play');
  await isStopped('pair-');
  assert.ok(at().has('instant')||Number(await page.getAttribute('#pair-art','data-exposure'))===0);
  assert.deepEqual(errors,[]);
  console.log('Deux âges, lecture libre, curseur, reprise par lien, clavier et réduction des mouvements dans',formats.length,'formats');
}finally{
  await browser.close();server.closeAllConnections();server.close();
}
