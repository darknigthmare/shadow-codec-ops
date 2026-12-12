// Runs in Chromium after the measured runtime has passed its contact checks.
export async function sheet(root){
  const db=await (await fetch(root+'data/veilbreak-content.json')).json();
  const c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=1810;c.height=1520;
  const paths=db.fighters.map(f=>f.sprite);
  const load=async path=>{
    const image=new Image();image.src=root+path;await image.decode();
    return {image};
  };
  const walk=await VeilbreakWalk.load(paths,load);
  const light=await VeilbreakPoses.load(paths,load);
  if(walk.size!==db.fighters.length)throw Error('Missing service gait');
  const box=(x,y,w,h,tint)=>{g.fillStyle=tint;g.fillRect(x,y,w,h)};
  const text=(s,x,y,style,color,align='left')=>{
    g.font=style+' "Open Sans",sans-serif';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y);
  };
  const labels=['Garde','Premier appui','Passage','Appui opposé','Frappe'];
  box(0,0,c.width,c.height,'#0c1919');
  text('VEILBREAK',33,60,'italic 800 43px','#fff4dc');
  text('LES APPUIS AU SOL',348,58,'700 31px','#ffc275');
  text('TENUES DE SERVICE',1770,55,'700 25px','#9fd9ca','right');
  labels.forEach((s,i)=>text(s,395+309*i,118,'700 24px','#d7e3de','center'));
  for(const [i,f] of db.fighters.entries()){
    const y=137+136*i;
    const o=f.costumes[0],{image}=await load(o.sprite);
    const [sx,sy,sw,sh]=o.bounds,h=297,w=h*sw/sh;
    const steps=walk.get(o.sprite).cells;
    const poses=[null,steps[0],steps[2],steps[4],light.get(o.sprite).cells[1]];
    text(f.name,31,y+72,'800 23px','#fcefd6');
    for(const [j,cell] of poses.entries()){
      const x=246+309*j;
      g.save();g.beginPath();g.rect(x,y,300,126);g.clip();
      box(x,y,300,126,'#3b5055');
      box(x,y+76,300,50,'#788d8c');
      g.translate(x+150,y+102);
      VeilbreakGround.draw(g,o.sprite,cell,h);
      g.translate(-o.pivot*w,-h);
      if(cell)VeilbreakPoses.draw(g,cell,w,h,o.pivot);
      else g.drawImage(image,sx,sy,sw,sh,0,0,w,h);
      g.restore();
    }
  }
  return c.toDataURL('image/jpeg',.91).split(',')[1];
}
