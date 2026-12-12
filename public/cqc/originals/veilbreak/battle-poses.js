// Optional illustrated light gestures. All geometry is in source pixels.
(function(root) {
  'use strict';
  const assets='originals/veilbreak/assets/';
  const phases=['anticipation','active','recovery'];
  // Sheet width, height, service sole offset / height, then the three poses.
  // Each rectangle follows its alpha silhouette. Its last two fields locate
  // the midsole in that rectangle and set height relative to the service pose.
  const atlas={
    vb_latch:[1942,809,-0.00123,[
      [66,7,488,784,230.2,1.007],[661,6,573,785,233,1.005],[1327,7,493,784,232.5,1.004]
    ]],
    vb_breakwater:[1942,809,-0.00063,[
      [63,29,512,761,243.6,1.0019],[672,23,612,767,242.9,1.0118],[1359,22,511,768,243.5,1.0118]
    ]],
    vb_switchback:[1942,809,-0.00282,[
      [74,41,482,750,230.6,0.9519],[699,8,562,783,229.6,0.9916],[1363,10,480,781,228.5,0.9937]
    ]],
    vb_pale_current:[1942,809,0.00093,[
      [79,41,512,752,240.3,0.955],[704,20,531,773,238.7,0.988],[1349,21,510,772,238.8,0.988]
    ]],
    vb_blind_ledger:[1942,809,-0.00073,[
      [71,39,430,740,216.8,0.92],[709,20,542,759,212.5,0.9724],[1375,17,412,761,206.6,1.001]
    ]],
    vb_redline:[1942,809,-0.00031,[
      [55,42,539,743,253.3,0.9937],[695,23,561,762,255.5,1.0092],[1362,20,543,765,255,1.018]
    ]],
    vb_stillwell:[1942,809,-0.00259,[
      [78,46,477,737,220.1,0.9859],[690,17,565,766,221.6,1.018],[1368,22,485,761,223.3,0.9997]
    ]],
    vb_rookglass:[1942,809,-0.0028,[
      [82,36,472,758,225.1,0.958],[715,13,520,781,225.3,0.988],[1385,14,469,780,223,0.992]
    ]],
    vb_lockstep:[1942,809,0.00082,[
      [77,36,451,755,210.5,0.976],[685,25,568,766,210.1,0.989],[1372,25,451,766,210.4,0.989]
    ]],
    vb_morrow_6:[1942,809,-0.00227,[
      [55,48,532,730,249.8,0.9802],[670,22,584,756,248.2,1.018],[1333,26,537,752,252.4,0.9987]
    ]]
  };
  // Literal paths keep every sheet discoverable by the runtime manifest.
  const sheets={
    vb_latch:'originals/veilbreak/assets/poses/vb_latch.png',
    vb_breakwater:'originals/veilbreak/assets/poses/vb_breakwater.png',
    vb_switchback:'originals/veilbreak/assets/poses/vb_switchback.png',
    vb_pale_current:'originals/veilbreak/assets/poses/vb_pale_current.png',
    vb_blind_ledger:'originals/veilbreak/assets/poses/vb_blind_ledger.png',
    vb_redline:'originals/veilbreak/assets/poses/vb_redline.png',
    vb_stillwell:'originals/veilbreak/assets/poses/vb_stillwell.png',
    vb_rookglass:'originals/veilbreak/assets/poses/vb_rookglass.png',
    vb_lockstep:'originals/veilbreak/assets/poses/vb_lockstep.png',
    vb_morrow_6:'originals/veilbreak/assets/poses/vb_morrow_6.png'
  };
  // An exact sprite path keeps both sides of a mirror match independent.
  // Loading only the service catalogue remains supported.
  const sources=new Map(Object.keys(atlas).map(id=>[
    assets+'fighters/'+id+'.png',{id,path:sheets[id],geometry:atlas[id]}
  ]));
  for(const [sprite,entry] of Object.entries(root.VeilbreakOutfitPoses||{})){
    if(!sources.has(sprite))sources.set(sprite,entry);
  }

  async function load(outfits,loadImage){
    const packs=new Map();
    await Promise.all([...new Set(outfits)].map(async source=>{
      const entry=sources.get(source);
      if(!entry)return;
      const {id,path,geometry}=entry;
      const [width,height,offset,parts]=geometry;
      let sheet;
      try{sheet=await loadImage(path);}catch{return;}
      const image=sheet?.image;
      if(image?.naturalWidth!==width||image.naturalHeight!==height)return;
      const cells=parts.map(([x,y,w,h,sole,ratio],i)=>({
        phase:phases[i],image,x,y,w,h,sole,ratio,offset
      }));
      packs.set(source,{id,path,cells});
    }));
    return packs;
  }

  function frame(packs,p,art){
    const a=p.attack;
    if(a?.name!=='light'||a.t<1||p.life<=0||p.hit||p.blockstun||p.crouch)return null;
    const pack=packs.get(art?.path);
    if(!pack||pack.id!==p.f.id)return null;
    const {startup,active,recovery}=a.def;
    if(a.t>=startup+active+recovery)return null;
    return pack.cells[a.t<startup?0:a.t<startup+active?1:2];
  }

  // The host has already mirrored the actor and translated to the top left
  // of the selected sprite. Pin both sole midpoints to the same world point.
  // Scale uniformly so that arm extension never resizes the body.
  function draw(ctx,cell,w,h,pivot){
    const scale=h*cell.ratio/cell.h;
    const left=pivot*w+h*cell.offset-cell.sole*scale;
    ctx.drawImage(cell.image,cell.x,cell.y,cell.w,cell.h,left,h-cell.h*scale,cell.w*scale,cell.h*scale);
  }
  root.VeilbreakPoses=Object.freeze({load,frame,draw});
})(globalThis);
