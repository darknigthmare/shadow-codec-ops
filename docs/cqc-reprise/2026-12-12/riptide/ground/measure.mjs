// Runs in Chromium before publishing a contact table, never during play.
export async function measure(root){
  const db=await (await fetch(root+'data/veilbreak-content.json')).json();
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
  const rows=[],warnings=[],singlePrep=[],doubleExtension=[],doubleRecovery=[];
  const summary={outfits:0,files:0,poses:0,low:0,specialDown:0,oneFoot:0,twoFeet:0};
  async function load(path){
    const image=new Image();
    image.src=root+path;
    await image.decode();
    return {image};
  }
  function contacts(name,cell,index){
    const {x,y,w,h,sole,ratio,offset,image}=cell;
    if(!(x>=0&&y>=0&&x+w<=image.naturalWidth&&y+h<=image.naturalHeight))
      throw Error('Invalid pose bounds '+name);
    // h is the cropped sprite height. Boot widths, depth and the eventual
    // shadow positions are in units of *standing* height.
    const unit=h/ratio,strip=Math.ceil(.045*unit);
    canvas.width=w;canvas.height=strip;
    g.drawImage(image,x,y+h-strip,w,strip,0,0,w,strip);
    const rgba=g.getImageData(0,0,w,strip).data;
    const edge=[];
    for(let u=0;u<w;u++){
      for(let v=strip-1;v>=0;v--){
        if(rgba[4*(v*w+u)+3]<100)continue;
        edge.push([u,v]);break;
      }
    }
    // Bridge boot treads, then separate two adjacent boots if their
    // projections form a single silhouette in crouch or recovery.
    const slide=cell.slot==='specialDown',swing=!slide&&index===1;
    const plantedPair=slide||index===0;
    const top=strip-Math.ceil((plantedPair?.045:.025)*unit);
    function spans(points,gap){
      const ranges=[];
      for(const [u,v] of points){
        if(!ranges.length||u-ranges.at(-1).end>gap*unit)
          ranges.push({start:u,end:u,lowest:v});
        const r=ranges.at(-1);
        r.end=u;r.lowest=Math.max(r.lowest,v);
      }
      return ranges.filter(r=>r.end-r.start>.037*unit);
    }
    let tread=edge.filter(([u,v])=>v>=top);
    let feet=spans(tread,.036);
    if(!slide&&index===2&&feet.length===1){
      // A rear heel can be one tread higher than the front boot. Expand
      // the depth search only if the narrow band missed the actual pivot.
      const {start,end}=feet[0];
      if(Math.abs((start+end+1)/2-sole)>.045*unit){
        // Use the taller strip for both shoes, separated at the heel
        // crease. An overlapping front sole must not set the rear depth.
        tread=edge;feet=spans(tread,.036);
      }
    }
    if(swing){
      // A low extension can skim the baseline. Only the supporting sole
      // carries the actor in these frames. It is the registered pivot.
      feet=feet.filter(r=>r.start<=sole&&sole<=r.end);
    }
    if(!swing&&feet.length===1){
      const {start,end}=feet[0],width=end-start;
      // On recovery a rear heel can be behind the other boot in depth.
      // Its overlap shifts the merged midpoint away from the support pivot.
      const overlapping=!slide&&Math.abs((start+end+1)/2-sole)>.045*unit;
      if(width>((plantedPair||overlapping)?.196:.236)*unit){
        // Locate a break in the middle third. If soles touch, their
        // combined shadow is rendered as two soft, overlapping contacts.
        const low=start+.33*width,high=start+.67*width;
        const middle=.5*(end+start);
        let cut=middle,best=-1,previous=start;
        for(const [u] of tread){
          const midpoint=.5*(u+previous),score=u-previous;
          if(midpoint>=low&&midpoint<=high&&score>best&&score>1){
            best=score;cut=midpoint;
          }
          previous=u;
        }
        const side=left=>spans(tread.filter(([u])=>u>=start&&u<=end&&(left?u<=cut:u>cut)),.036);
        feet=[...side(true),...side(false)];
        if(overlapping&&tread===edge){
          for(const span of feet){
            const margin=(span.end-span.start)*.35;
            const bottom=tread.filter(([u])=>u>=span.start+margin&&u<=span.end-margin);
            if(bottom.length)span.lowest=Math.max(...bottom.map(([,v])=>v));
          }
        }
      }
    }
    if(!feet.length||feet.length>2||(plantedPair&&feet.length!==2)||(swing&&feet.length!==1))
      warnings.push({name,feet,width:w,height:h});
    if(feet.length===2){
      summary.twoFeet++;
      if(index===1)doubleExtension.push(name);
      if(index===2)doubleRecovery.push(name);
    }else if(feet.length===1){
      summary.oneFoot++;
      if(index===0)singlePrep.push(name);
    }
    return feet.flatMap(({start,end,lowest})=>{
      const centre=offset+((start+end+1)/2-sole)/unit;
      const tolerance=.021*unit;
      if(!edge.some(([u,v])=>Math.abs(u-(start+end)/2)<=tolerance&&v>=lowest-tolerance))
        warnings.push({name,start,end,issue:'Missing tread at centre'});
      const radius=Math.min(.215,Math.max(.085,(end-start+1)/unit*.95+.034));
      const depth=(lowest+1-strip)/unit;
      const alpha=90-55*(1-lowest/strip);
      return [Math.round(centre*1000),Math.round(depth*1000),Math.round(radius*1000),Math.round(alpha)];
    });
  }
  for(const f of db.fighters){
    const packs=await VeilbreakLow.load(f.costumes.map(o=>o.sprite),load);
    for(const outfit of f.costumes){
      const pack=packs.get(outfit.sprite);
      if(!pack)continue;
      if(pack.id!==f.id)throw Error('Incorrect character '+outfit.id);
      const row=[];
      for(const slot of ['low','specialDown']){
        const sheet=pack[slot];
        if(!sheet)continue;
        if(slot==='specialDown'&&f.id!=='vb_switchback')throw Error('Unknown slide '+outfit.id);
        if(sheet.cells.length!==3)throw Error('Incorrect pose count '+outfit.id);
        const first=slot==='low'?0:3;
        for(const [i,cell] of sheet.cells.entries()){
          row[first+i]=contacts(outfit.id+' '+cell.phase,cell,i);
          summary.poses++;summary[slot]++;
        }
        summary.files++;
      }
      rows.push([outfit.sprite,row]);summary.outfits++;
    }
  }
  return {rows,summary,warnings,singlePrep,doubleExtension,doubleRecovery};
}
