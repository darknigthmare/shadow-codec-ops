// Test the real Codex selection and the first active frame, one outfit at a time.
// The optional interval allows the full sweep to run in several browser processes.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {appendFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
const [start=0,stop=382]=process.argv.slice(2).filter(a=>!a.startsWith('--')).map(Number);
const mode=process.argv.includes('--native')?'native':process.argv.includes('--local')?'local':'all';
// Only allow the immutable wardrobe URLs from this repository. The native
// loader verifies byte count and SHA-256 before registering any response.
async function pinned(route){
  const url=route.request().url();
  if(mode==='local'||!/^https:\/\/raw\.githubusercontent\.com\/darknigthmare\/shadow-codec-ops\/[a-f0-9]{40}\/[a-zA-Z0-9_.\/-]+\.(png|json)$/.test(url))return route.abort();
  try{
    const {stdout}=await run('curl',['--max-time','35','--fail','--silent','--show-error',url],{maxBuffer:32*1024*1024,encoding:'buffer'});
    await route.fulfill({body:stdout,headers:{'access-control-allow-origin':'*'},contentType:url.endsWith('.json')?'application/json':'image/png'});
  }catch{console.log('Indisponible',url);await route.abort();}
}
assert(start>=0&&stop<=382&&start<stop&&Number.isInteger(start)&&Number.isInteger(stop));
const output=process.env.CQC_CAPTURE&&join(process.env.CQC_CAPTURE,'variantes-'+mode+'-'+start+'-'+stop+'.jsonl');
if(output)await writeFile(output,'');
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
const errors=[],issues=[];
const chunk=mode==='native'?100:16;
let outfits=0,actions=0,roster=0;
try{
 for(let base=start;base<stop;base+=chunk){
  const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
  page.setDefaultTimeout(95000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,185));});
  await page.route(/^https:/,pinned);
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.click('#tenue-open');
  const total=await page.evaluate(mode=>{
    const el=id=>document.getElementById('tenue-'+id);
    const list=el('fighter'),look=el('look'),move=el('move'),canvas=el('plan');
    const capture=document.createElement('canvas');capture.width=105;capture.height=98;
    const c=capture.getContext('2d',{willReadFrequently:true});
    function change(input,key){input.value=key;input.dispatchEvent(new Event('change'));}
    function visible(){
      c.clearRect(0,0,105,98);c.drawImage(canvas,0,0,105,98);
      const data=c.getImageData(0,0,105,98).data;
      let count=0;
      for(let j=3;j<data.length;j+=4)if(data[j]>35)count++;
      return count>12;
    }
    window.checkVariants=async index=>{
      const uid=list.options[index].value;
      if(mode==='native'&&!document.getElementById('fightFrame').contentWindow.CQC_NATIVE_WARDROBE.availableFor(uid).length)return [];
      change(list,uid);
      const rows=[];
      for(const opt of Array.from(look.options)){
        if(opt.value==='original')continue;
        const known=document.getElementById('fightFrame').contentWindow.CQC_NATIVE_WARDROBE.known(uid,opt.value);
        if(mode==='native'&&!known||mode==='local'&&known)continue;
        move.value='idle';
        change(look,opt.value);
        const row={uid,id:opt.value,commands:[],issues:[]};
        rows.push(row);
        const deadline=performance.now()+95000;
        while(canvas.dataset.ready!=='true'&&el('retry').hidden&&performance.now()<deadline)
          await new Promise(resolve=>setTimeout(resolve,12));
        if(canvas.dataset.ready!=='true'||canvas.dataset.uid!==uid||canvas.dataset.costume!==row.id||!visible()){
          row.issues.push('repos');continue;
        }
        for(const m of Array.from(move.options).slice(1)){
          change(move,m.value);
          if(canvas.dataset.ready!=='true'||canvas.dataset.pose!=='active'||!visible())row.issues.push(m.value);
          else row.commands.push(m.value);
        }
        if(row.commands.length!==10&&!row.issues.length)row.issues.push('commandes');
      }
      return rows;
    };
    return list.length;
  },mode);
  assert.equal(total,382);
  for(let i=base;i<Math.min(stop,base+chunk);i++){
    const rows=await page.evaluate(i=>window.checkVariants(i),i);
    for(const row of rows){
      if(row.issues.length){console.log('Écart',row.uid,row.id,row.issues);issues.push([row.uid,row.id,row.issues]);}
      actions+=row.commands.length;
    }
    if(output)await appendFile(output,rows.map(row=>JSON.stringify(row)+'\n').join(''));
    outfits+=rows.length;roster++;
    if(roster%10===0)console.log({roster,outfits,actions,issues:issues.length});
  }
  await page.close();
 }
 console.log({roster,outfits,actions,issues:issues.length,errors:errors.length});
 assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
 assert.equal(roster,stop-start);
 assert.equal(actions,outfits*10);
 if(roster===382&&mode==='all')assert(outfits>=3059);
}finally{await browser.close();server.close()}
