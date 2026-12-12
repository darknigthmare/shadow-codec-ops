// Alpha components, never assumed to lie on exact quarter-sheet boundaries.
export async function measure(url){
  const image=new Image();
  image.src=url;
  await image.decode();
  const canvas=document.createElement('canvas'),W=canvas.width=image.naturalWidth,H=canvas.height=image.naturalHeight;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(image,0,0);
  const rgba=c.getImageData(0,0,W,H).data,N=W*H;
  const labels=new Int32Array(N),todo=new Int32Array(N),parts=[];
  const solid=i=>rgba[4*i+3]>24;
  let component=0,clear=0;
  for(let i=0;i<N;i++){
    if(!solid(i)){if(rgba[4*i+3]===0)clear++;continue;}
    if(labels[i])continue;
    let x0=W,y0=H,x1=0,y1=0,count=1;
    todo[0]=i;labels[i]=++component;
    for(let k=0;k<count;k++){
      const n=todo[k],x=n%W,y=(n-x)/W;
      x0=Math.min(x,x0);x1=Math.max(x,x1);
      y0=Math.min(y,y0);y1=Math.max(y,y1);
      for(let j=Math.max(0,y-1);j<=Math.min(H-1,y+1);j++){
        for(let l=Math.max(0,x-1);l<=Math.min(W-1,x+1);l++){
          const idx=j*W+l;
          if(!labels[idx]&&solid(idx)){labels[idx]=component;todo[count++]=idx;}
        }
      }
    }
    if(count<N*.01)continue;
    const w=x1-x0+1,h=y1-y0+1;

    let mass=0,head=0,torso=0,waist=0,left=W,right=0,edge=0;
    for(let k=0;k<count;k++){
      const n=todo[k],x=n%W,y=(n-x)/W;
      if(rgba[4*n+3]<128)continue;
      if(!x||!y||x===W-1||y===H-1)edge++;
      const v=(y-y0)/h;
      if(v<.13){head+=x+.5;mass++;}
      if(v>.455&&v<.565){waist+=x+.5;torso++;}
      if(v>.916){left=Math.min(left,x);right=Math.max(right,x);}
    }
    const crown=head/mass,hip=waist/torso;
    const fx=Math.max(crown-.108*h,Math.min(crown+.025*h,.65*hip+.35*(crown-.042*h)));
    parts.push({bounds:[x0,y0,w,h],center:Math.round((fx-x0)*10)/10,feet:[left-x0,right-x0],
      legSpan:Math.round((right-left)/h*1000)/1000,edge,component});
  }
  for(const p of parts){
    const [x0,y0,w,h]=p.bounds;
    p.other=0;
    for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
      const id=labels[y*W+x];
      if(id>0&&id!==p.component&&parts.some(q=>q.component===id))p.other++;
    }
  }
  for(const p of parts)delete p.component;
  canvas.width=canvas.height=1;
  return {W,H,clear:Math.round(clear/N*1000)/1000,parts:parts.sort((a,b)=>a.bounds[0]-b.bounds[0])};
}

// Profile walks alternate contact and passing poses. Keep the pelvis
// underneath the head even when a coat, an arm, or the lifted foot trails.
export function cells(row){
  const {W,H,parts,clear}=row.sheet;
  if(W<=H||W<1250||H<440)throw Error('Format de planche insuffisant');
  if(parts.length!==4)throw Error(parts.length+' silhouette(s) au lieu de quatre');
  if(clear<.25)throw Error('Fond résiduel');
  for(const p of parts){
    const [,y,w,h]=p.bounds;
    if(p.other)throw Error('Silhouette empiétant sur une découpe voisine');
    if(p.edge>4)throw Error('Silhouette rognée en bordure');
    if(h<H*.6||w>W*.4||y>H*.29||w<h*.14)throw Error('Proportions anormales');
    if(!Number.isFinite(p.center)||p.center<0||p.center>w)throw Error('Centre de gravité indéterminé');
  }
  const heights=parts.map(p=>p.bounds[3]);
  if(Math.max(...heights)-Math.min(...heights)>.17*H)throw Error('Écart de taille excessif');
  if(!row.between){
    const span=parts.map(p=>p.legSpan);
    if(Math.min(span[0],span[2])<Math.max(span[1],span[3])+.10)throw Error('Appuis insuffisamment différenciés');
  }
  const ratio=row.between?[.967,1.022,.967,1.022]:[.986,1.009,.986,1.009];
  return parts.map((p,i)=>[...p.bounds,p.center,ratio[i]]);
}
