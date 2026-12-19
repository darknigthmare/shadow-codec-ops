// Defense-only measurement. Keep the existing breakwater rows intact.
// --write publishes all 80 outfits. --inspect checks sheets in progress.
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {strict as assert} from 'node:assert';
import {chromium, server} from '../../scale/archive/local-browser.mjs';
import {proof} from './proof.mjs';
const writing=process.argv.includes('--write');
const inspect=process.argv.includes('--inspect');
assert(!(writing&&inspect));
const game=resolve(import.meta.dirname,'../../../../../public/cqc/originals/veilbreak');
const filename=resolve(game,'battle-ground.js');
const receipt=resolve(import.meta.dirname,'contacts.json');
const current=await readFile(filename,'utf8');
const tags=['    // BEGIN DEFENSE','    // END DEFENSE'];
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
  for(const name of ['battle-poses','battle-defense'])
    await page.addScriptTag({url:root+'originals/veilbreak/'+name+'.js'});
  const data=await page.evaluate(async root=>{
    const db=await (await fetch(root+'data/veilbreak-content.json')).json();
    const sheet=document.createElement('canvas'),g=sheet.getContext('2d',{willReadFrequently:true});
    const rows=[],warnings=[];
    const summary={outfits:0,defense:0,guard:0,crouch:0,'low-guard':0,stagger:0,oneFoot:0,twoFeet:0};
    async function load(path){
      const image=new Image();
      image.src=root+path;
      await image.decode();
      return {image};
    }
    function measure(name,cell){
      const {x,y,w,h,sole,ratio,offset,image}=cell;
      if(!(x>=0&&y>=0&&x+w<=image.naturalWidth&&y+h<=image.naturalHeight))
        throw Error('Invalid sprite bounds '+name);
      // The visible pose can be short. Use standing-body units for the strip,
      // tread spacing and shadow size as well as for the final translation.
      const unit=h/ratio,strip=Math.ceil(.047*unit);
      sheet.width=w;sheet.height=strip;
      g.drawImage(image,x,y+h-strip,w,strip,0,0,w,strip);
      const rgba=g.getImageData(0,0,w,strip).data;
      // Only the bottom tread matters. A wider projection of an entire boot
      // can include a hanging sleeve or connect the soles via a long coat.
      const contour=[];
      for(let u=0;u<w;u++){
        for(let v=strip-1;v>=0;v--){
          if(rgba[4*(v*w+u)+3]<100)continue;
          contour.push([u,v]);
          break;
        }
      }
      function supports(){
        for(const depth of [.014,.012,.019,.026,.034,.047]){
          const top=strip-Math.ceil(depth*unit);
          for(const gap of [.012,.016,.024,.035]){
            const spans=[];
            for(const [u,v] of contour){
              if(v<top)continue;
              if(!spans.length||u-spans.at(-1).end>gap*unit)
                spans.push({start:u,end:u,lowest:v});
              const span=spans.at(-1);
              span.end=u;
              span.lowest=Math.max(span.lowest,v);
            }
            // Ignore loose ribbons and the centre panel between the knees.
            const boots=spans.filter(({start,end})=>end-start>.055*unit&&end-start<.235*unit);
            if(boots.length<2)continue;
            const left=boots[0],right=boots.at(-1);
            if((left.start+left.end)/2<sole&&(right.start+right.end)/2>sole)return [left,right];
          }
        }
        return [];
      }
      const feet=supports();
      if(feet.length!==2)warnings.push({name,feet,width:w,height:h});
      if(feet.length===2)summary.twoFeet++;
      if(feet.length===1)summary.oneFoot++;
      return feet.flatMap(({start,end,lowest})=>{
        const centre=offset+((start+end+1)/2-sole)/unit;
        // A visible tread must also be present around the projected centre.
        const tolerance=.019*unit;
        if(!contour.some(([u,v])=>Math.abs(u-(start+end)/2)<=tolerance&&v>=lowest-tolerance))
          throw Error('Unsupported shadow centre '+name);
        const radius=Math.min(.215,Math.max(.085,(end-start+1)/unit*.95+.034));
        const depth=(lowest+1-strip)/unit;
        const alpha=90-55*(1-lowest/strip);
        return [Math.round(centre*1000),Math.round(depth*1000),Math.round(radius*1000),Math.round(alpha)];
      });
    }
    for(const f of db.fighters){
      const packs=await VeilbreakDefense.load(f.costumes.map(o=>o.sprite),load);
      for(const outfit of f.costumes){
        const pack=packs.get(outfit.sprite);
        if(!pack)continue;
        if(pack.id!==f.id||pack.cells.length!==4)throw Error('Incorrect defense '+outfit.id);
        const row=pack.cells.map(cell=>{
          summary.defense++;summary[cell.phase]++;
          return measure(outfit.id+' '+cell.phase,cell);
        });
        rows.push([outfit.sprite,row]);summary.outfits++;
      }
    }
    return {rows,summary,warnings};
  },root);
  const {rows,summary,warnings}=data;
  if(inspect||warnings.length)console.log(JSON.stringify({summary,warnings},null,2));
  if(!inspect){
    assert.equal(summary.outfits,80);
    for(const label of ['guard','crouch','low-guard','stagger'])assert.equal(summary[label],80);
    assert.equal(summary.defense,320);
    assert.equal(warnings.length,0,'Each defense pose must have two distinct soles');
  }
  if(!warnings.length){
    const table=rows.map(row=>'    '+JSON.stringify(row)).join(',\n');
    const next=current.split(tags[0])[0]+tags[0]+'\n'+table+'\n'+tags[1]+current.split(tags[1])[1];
    await page.addScriptTag({content:next});
    const checks=await page.evaluate(rows=>{
      const c=document.createElement('canvas');c.width=640;c.height=48;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const phases=['guard','crouch','low-guard','stagger'];
      let count=0;
      for(const [sprite,row] of rows){
        for(const [i,marks] of row.entries()){
          for(const direction of [1,-1])for(const h of [104,230]){
            ctx.clearRect(0,0,640,48);
            ctx.save();ctx.translate(320,24);ctx.scale(direction,1);
            const n=VeilbreakGround.draw(ctx,sprite,{phase:phases[i]},h);
            ctx.restore();
            if(n*4!==marks.length)throw Error('Contact count '+sprite+' '+phases[i]);
            for(let j=0;j<marks.length;j+=4){
              const cx=Math.floor(320+direction*h*marks[j]/1000);
              const cy=Math.floor(24+h*marks[j+1]/1000);
              if(!(ctx.getImageData(cx,cy,1,1).data[3]>55))throw Error('Missed sole '+sprite+' '+phases[i]);
            }
            count++;
          }
        }
      }
      return count;
    },rows);
    const record=JSON.stringify({...summary,drawChecks:checks},null,2)+'\n';
    if(writing){
      const jpeg=Buffer.from(await page.evaluate(proof,root),'base64');
      await writeFile(filename,next);
      await writeFile(receipt,record);
      await writeFile(resolve(import.meta.dirname,'contacts.jpg'),jpeg);
    }else if(!inspect){
      assert.ok(current===next,'Stale defense geometry');
      assert.equal(await readFile(receipt,'utf8'),record);
    }
    console.log(record.trim());
  }
}finally{await browser?.close();server.close()}
