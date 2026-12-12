import {join} from 'node:path';

export async function boards(browser,base,fighters,outfits,folder=import.meta.dirname){
  const page=await browser.newPage({viewport:{width:1660,height:1180}});
  await page.goto(base+'data/veilbreak-content.json');
  for(const script of ['battle-poses.js','battle-low.js']){
    await page.addScriptTag({url:base+'originals/veilbreak/'+script});
  }
  for(const fighter of fighters)for(const slot of ['low','specialDown']){
    const list=outfits.filter(o=>o.fighter===fighter.id&&o.slot===slot);
    if(!list.length)continue;
    await page.evaluate(async ({fighter,slot,list})=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      document.body.replaceChildren(canvas);
      document.body.style.margin=0;
      canvas.width=innerWidth;canvas.height=innerHeight;
      ctx.fillStyle='#102229';ctx.fillRect(0,0,canvas.width,canvas.height);
      const load=async path=>{const image=new Image();image.src='/'+path;await image.decode();return {image};};
      const packs=await VeilbreakLow.load(list.map(f=>f.sprite),load);
      const labels=['Préparation','Mouvement','Reprise'];
      ctx.fillStyle='#e3c991';ctx.font='bold 14px monospace';ctx.textAlign='center';
      for(let j=0;j<6;j++)ctx.fillText(labels[j%3],138+j*276,30);
      for(const [i,d] of list.entries()){
        const costume=fighter.costumes.find(c=>c.id===d.id);
        const [,,sw,sh]=costume.bounds,h=230,w=h*sw/sh,pivot=costume.pivot;
        const pack=packs.get(d.sprite)[slot];
        const x=i%2*830,y=Math.floor(i/2)*282+312;
        ctx.fillStyle=i%2?'#203840':'#142e37';ctx.fillRect(x+4,y-264,822,278);
        ctx.fillStyle='#b9e8d9';ctx.font='bold 14px monospace';ctx.textAlign='left';
        ctx.fillText(fighter.name+'  /  '+costume.name+'  /  '+fighter.combat.moves[slot].name,x+16,y-244);
        ctx.fillStyle='#a5d6cd88';ctx.fillRect(x+4,y,822,1);
        for(const [j,cell] of pack.cells.entries()){
          const middle=x+129+j*276;
          ctx.fillStyle='#a5d6cd';ctx.fillRect(middle,y,1,7);
          ctx.save();
          ctx.translate(middle-w*pivot,y-h);
          VeilbreakPoses.draw(ctx,cell,w,h,pivot);
          ctx.restore();
          if(cell.contact){
            ctx.beginPath();ctx.strokeStyle='#e3c991';ctx.lineWidth=1.5;
            ctx.arc(middle+cell.contact[0],y+cell.contact[1],5,0,Math.PI*2);ctx.stroke();
          }
        }
      }
    },{fighter,slot,list});
    await page.screenshot({path:join(folder,fighter.id+'_'+slot+'.jpg'),quality:83});
  }
  await page.close();
}
