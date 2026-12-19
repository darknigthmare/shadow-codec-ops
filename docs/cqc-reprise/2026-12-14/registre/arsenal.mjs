/* One P50 request belongs only to Arsenal. Check its actual appearance in the
 * RAY scenario without admitting the outfit to an unrelated Versus profile. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

export async function arsenal(browser,base){
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try{
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    await page.goto(base+'modules/arsenal-files-v044.html',{waitUntil:'domcontentloaded'});
    const {uid,costume,views}=await page.evaluate(async()=>{
      const mode=window.__CQC044Arsenal;
      const link=CQC_PASS31_R00_COSTUME_LINK;
      const {uid,costume,installed}=link.status().r00;
      const ray=mode.data.machines.find(def=>def.id==='ray_mgR');
      const engine=CQC_COMBAT_SPRITES;
      const sprite=engine.getEntry(uid,{costume});
      if(!installed||!link.owns(ray)||!sprite||CQC_PASS31_RAIDEN_R00.option.label!=='Corps standard · R-00')throw Error('Corps de Raiden R-00 indisponible');
      const views=[];
      for(const face of [1,-1]){
        const actor={uid,costume};
        const request=link.requirements(ray).find(r=>r.face===face&&r.action==='idle');
        if(!request||request.uid!==uid||request.costume!==costume||!await engine.whenReady(uid,request))
          throw Error('Décodage de Raiden R-00 impossible');
        const canvas=document.createElement('canvas');
        canvas.width=720;canvas.height=420;
        const g=canvas.getContext('2d');
        const group=face===sprite.facing?sprite.actions:sprite.oppositeActions;
        const frame=group.idle.frames[0];
        let stamp;
        const paint=g.drawImage.bind(g);
        g.drawImage=(img,...args)=>{
          stamp=[new URL(img.src).pathname.slice(1),args.slice(0,4)];
          paint(img,...args);
        };
        if(!engine.draw(g,actor,360,360,face,1,{time:0})||stamp?.[0]!==frame.file||
           stamp[1].join()!==frame.rect.join()||
           !g.getImageData(0,0,720,420).data.some((v,i)=>i%4===3&&v>128))
          throw Error('Repos de Raiden R-00 absent ou incorrect');
        views.push([frame.file,frame.sha256]);
      }
      return {uid,costume,views};
    });
    assert.deepEqual(errors,[]);
    assert.deepEqual([uid,costume],['core__raiden','mgr_r00_standard']);
    for(const [i,[file,digest]] of views.entries()){
      assert.equal(file,'assets/combat-sprites-pass31/raiden-r00/'+(i?'left':'right')+'-v1.png');
      const bytes=await readFile(new URL('../../../../public/cqc/'+file,import.meta.url));
      assert.equal(createHash('sha256').update(bytes).digest('hex'),digest);
    }
    console.log('Arsenal',uid,costume,views.length,'repos vérifiés');
  }finally{
    await page.close();
  }
}
