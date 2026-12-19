// The same draw calls as the client, isolated from stage effects for visual QA.
export async function proof(root){
  const db=await (await fetch(root+'data/veilbreak-content.json')).json();
  const c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=1894;c.height=1922;
  const models=db.fighters.map((f,i)=>f.costumes[[0,1,3,7,5,4,2,6,5,1][i]]);
  const packs=await VeilbreakDefense.load(models.map(o=>o.sprite),async path=>{
    const image=new Image();image.src=root+path;await image.decode();
    return {image};
  });
  const box=(x,y,w,h,tint)=>{g.fillStyle=tint;g.fillRect(x,y,w,h)};
  const text=(s,x,y,style,color,align='left')=>{
    g.font=style+' "Open Sans",sans-serif';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y);
  };
  const labels=['Garde haute','Accroupissement','Garde basse','Recul'];
  box(0,0,c.width,c.height,'#0c1919');
  text('VEILBREAK',33,60,'italic 800 43px','#fff4dc');
  text('LES APPUIS EN DÉFENSE',348,58,'700 31px','#ffc275');
  text('DÉTAIL DES SEMELLES    × 2',1860,55,'700 22px','#9fd9ca','right');
  labels.forEach((s,i)=>text(s,450+404*i,118,'700 24px','#d7e3de','center'));
  for(const [i,o] of models.entries()){
    const y=137+177*i;
    const [,,sw,sh]=o.bounds;
    text(db.fighters[i].name,31,y+80,'800 21px','#fcefd6');
    text(o.name,31,y+109,'500 18px','#b5d5ca');
    for(const [j,cell] of packs.get(o.sprite).cells.entries()){
      const x=254+404*j;
      const render=(base,width,zoom)=>{
        const h=142*zoom,w=h*sw/sh;
        g.save();g.beginPath();g.rect(base,y,width,167);g.clip();
        box(base,y,width,167,'#3b5055');
        box(base,y+135, width,32,'#92a7a5');
        g.translate(base+width/2,y+152);
        if(VeilbreakGround.draw(g,o.sprite,cell,h)!==2)throw Error(o.id+' '+cell.phase);
        g.translate(-o.pivot*w,-h);
        VeilbreakPoses.draw(g,cell,w,h,o.pivot);
        g.restore();
      };
      render(x,151,1);render(x+153,241,2);
    }
  }
  return c.toDataURL('image/jpeg',.91).split(',')[1];
}
