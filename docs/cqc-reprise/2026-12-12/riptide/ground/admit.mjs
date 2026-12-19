// --write publishes all 88 sheets in one operation. --inspect checks a
// partial set without touching either the runtime or historical receipts.
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {strict as assert} from 'node:assert';
import {chromium, server} from '../../scale/archive/local-browser.mjs';
import {measure} from './measure.mjs';
import {proof} from './proof.mjs';
const writing=process.argv.includes('--write');
const inspect=process.argv.includes('--inspect');
assert(!(writing&&inspect));
const game=resolve(import.meta.dirname,'../../../../../public/cqc/originals/veilbreak');
const filename=resolve(game,'battle-ground.js');
const receipt=resolve(import.meta.dirname,'contacts.json');
const current=await readFile(filename,'utf8');
const tags=['    // BEGIN LOW','    // END LOW'];
assert(current.includes(tags[0])&&current.includes(tags[1]));
let browser;
try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const root='http://127.0.0.1:'+server.address().port+'/';
  browser=await chromium.launch({
    ...(process.env.CQC_BROWSER_PATH?{executablePath:process.env.CQC_BROWSER_PATH}:{}),
    args:['--disable-dev-shm-usage','--disable-gpu']
  });
  const page=await browser.newPage();
  await page.goto(root+'originals/veilbreak/veilbreak.css');
  for(const name of ['battle-poses','battle-low'])
    await page.addScriptTag({url:root+'originals/veilbreak/'+name+'.js'});
  const {rows,summary,...diagnostics}=await page.evaluate(measure,root);
  if(inspect||diagnostics.warnings.length)console.log(JSON.stringify({summary,...diagnostics},null,2));
  if(!inspect){
    assert.equal(summary.outfits,80);
    assert.equal(summary.files,88);
    assert.equal(summary.low,240);
    assert.equal(summary.specialDown,24);
    assert.equal(summary.poses,264);
    assert.equal(summary.oneFoot+summary.twoFeet,summary.poses);
    assert.equal(diagnostics.warnings.length,0,'Missing or ambiguous contact');
  }
  if(!diagnostics.warnings.length){
    const table=rows.map(row=>'    '+JSON.stringify(row)).join(',\n');
    const next=current.split(tags[0])[0]+tags[0]+'\n'+table+'\n'+tags[1]+current.split(tags[1])[1];
    await page.addScriptTag({content:next});
    const checks=await page.evaluate(rows=>{
      const c=document.createElement('canvas');c.width=800;c.height=48;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const phases=['low-anticipation','low-active','low-recovery',
        'specialDown-anticipation','specialDown-active','specialDown-recovery'];
      let count=0;
      for(const [sprite,row] of rows){
        for(const [i,marks] of row.entries()){
          if(!marks)continue;
          for(const direction of [1,-1])for(const h of [104,230]){
            ctx.clearRect(0,0,800,48);
            ctx.save();ctx.translate(400,24);ctx.scale(direction,1);
            const n=VeilbreakGround.draw(ctx,sprite,{phase:phases[i]},h);
            ctx.restore();
            if(n*4!==marks.length)throw Error('Contact count '+sprite+' '+phases[i]);
            for(let j=0;j<marks.length;j+=4){
              const cx=Math.floor(400+direction*h*marks[j]/1000);
              const cy=Math.floor(24+h*marks[j+1]/1000);
              if(!(ctx.getImageData(cx,cy,1,1).data[3]>55))throw Error('Missed sole '+sprite+' '+phases[i]);
            }
            count++;
          }
        }
      }
      return count;
    },rows);
    assert.equal(checks,4*summary.poses);
    const record=JSON.stringify({...summary,drawChecks:checks},null,2)+'\n';
    if(writing){
      const jpeg=Buffer.from(await page.evaluate(proof,{root,rows}),'base64');
      await writeFile(filename,next);
      await writeFile(receipt,record);
      await writeFile(resolve(import.meta.dirname,'contacts.jpg'),jpeg);
    }else if(!inspect){
      assert.ok(current===next,'Stale contact geometry');
      assert.equal(await readFile(receipt,'utf8'),record);
    }
    console.log(record.trim());
  }
}finally{await browser?.close();server.close()}
