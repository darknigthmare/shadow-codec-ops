/* Autres vies · décomposition du geste à l'échelle de la planche.
 * Le trajet est raccourci pour l'examen. Aucun acteur ni tir simulé ici. */
(function(root){
  'use strict';
  const release=root.CQC_AGE_RELEASE;
  const fall=new Set(['wire','zgMine','ohPlastic','charge','coldField','flamePatch']);
  const arc=new Set(['ball','marble','balloon','bear','football','cube','duck','bag','top','snowball']);
  const air=new Set(['frag-grenade','launcher-grenade','pineapple-grenade','telekinetic-fragment']);
  const flash=new Set(['pistol-tracer','rifle-tracer','sniper-tracer','shotgun-pellets','tranquilizer-dart']);
  const cache=new WeakMap();
  function inspect(s){
    if(cache.has(s))return cache.get(s);
    const {uid,id,file,sha256,x,y,w,h,tip,pivot,clipPolygon}=s;
    const frame={file,sha256,rect:[x,y,w,h],pivot,clipPolygon,muzzleLocal:true,muzzle:[x+tip[0],y+tip[1],tip[2]]};
    const slot=Object.keys(s.slots||{})[0],tag=slot?s.slots[slot]:s.kind;
    const cmd=!slot&&root.CQC_AGE_CORE?.[uid]?.commands.find(c=>!c.from&&c.kind===s.kind);
    let toy,effect;
    if(id==='oc-child'){
      const items=root.CQC_AGE_TOYS?.[uid];
      toy=slot?items?.versus[slot]:cmd&&items?.arcade[cmd.move+':'+(cmd.card??'')];
    }else{
      // The hospital uniform inherits the same launch template as in Versus.
      const owner=uid==='archive__xof_hospital_1984'?'npc53__mosquito_tpp':uid;
      const vfx=root.CQC_PASS18_VFX;
      effect=slot?vfx.versusEffect({def:{kind:'projectile',tag,id:owner+'::'+slot},x:0,y:0}):
        vfx.coreEffect({kind:s.kind,move:cmd?.move,x:0,y:0},{id:uid.slice(6)});
    }
    const gear=cmd&&root.CQC_AGE_PROPS?.device(uid,id,cmd.move,tag);
    const atlas=!gear&&root.CQC_PASS18_VFX_CATALOG?.effects?.[effect];
    const anchored=fall.has(tag),lob=!anchored&&(toy?arc.has(toy[1]):air.has(effect));
    const poses=release.follow(frame)?.poses||[];
    const shot={uid,id,gear,frame,poses,tag,toy,atlas,effect,anchored,lob,tip,base:s.standingHeight};
    cache.set(s,shot);return shot;
  }
  function position(c,tick,still){
    const {base,tip:[x,y,angle],anchored,lob,toy,tag,atlas}=c.shot;
    const k=tick/8;
    // Keep a dropped item on the floor. An airborne one first clears the
    // fingers, then follows either a straight vector or a short arc.
    const distance=anchored?0:base*(.036+.34*k),bow=lob?.10*base:0;
    const u=x+distance*Math.cos(angle);
    const floor=c.h*c.pivot[1],clearance=base*(toy?.066:anchored?.013:.049);
    const foot=toy?root.CQC_AGE_PROPS.sole(toy)*base/222:0;
    const v=anchored?floor-foot:tag==='fissure'&&!toy?floor:Math.min(floor-clearance,y+Math.sin(angle)*distance-4*k*(1-k)*bow);
    const slope=anchored||tag==='fissure'&&!toy?0:Math.atan2(.34*Math.sin(angle)-(4-8*k)*bow/base,.34*Math.cos(angle));
    const item=toy||[tag,'release','#cfe6dc'];
    const cue={uid:c.uid,costume:c.id,tick,still:false,item,
      line:!still&&!anchored&&tick<4?[u-c.w*c.pivot[0],v-floor]:null};
    const follow=release.after(c.shot.frame,cue);
    const zoom=toy?base/222:atlas?base/314:1;
    return {u,v,angle:slope,zoom,cue,follow};
  }
  function margins(c){
    const center=c.previewDatumX??c.pivot[0]*c.w;
    let left=center/c.stature,right=(c.w-center)/c.stature,head=c.pivot[1]*c.h/c.stature;
    if(c.shot){
      for(const p of c.shot.poses){
        left=Math.max(left,p.pivot[0]*p.w/p.standingHeight);
        right=Math.max(right,(1-p.pivot[0])*p.w/p.standingHeight);
        head=Math.max(head,p.pivot[1]*p.h/p.standingHeight);
      }
      const {atlas,toy}=c.shot;
      const radius=c.shot.gear?.width?c.shot.gear.width/294:toy?.10:atlas?Math.max(.085,.62*atlas.displayWidth/314):.085;
      for(const t of [0,2,5,8]){
        const {u,v}=position(c,t,true);
        head=Math.max(head,(c.pivot[1]*c.h-v)/c.stature+radius);
        right=Math.max(right,(u-center)/c.stature+radius);
      }
    }
    return {left,right,head};
  }
  // A separately decoded prop must never leave the previous costume in
  // a new frame. The gallery owns its LRU and the request serial number.
  function settings(){
    const read=key=>{try{return JSON.parse(root.localStorage.getItem(key))||{};}catch{return {};}};
    const motion=read('cqc-v044-profile').settings;
    const reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||motion?.motion===false||!!motion?.reducedMotion;
    const opts=root.CQC_OPTIQUE_OPTIONS?.get?.()||{};
    return {reducedMotion:reduced,noFlash:reduced||!!read('cqc-pass17-match-settings').noFlash,spray:!reduced&&opts.spray!==false};
  }
  async function prepare(c,tick,bitmap){
    const shot=c.shot;
    if(!shot||tick==null)return;
    const opts=settings();
    const pos=position(c,tick,opts.reducedMotion||opts.noFlash||!opts.spray);
    const [image,prop]=await Promise.all([
      pos.follow&&bitmap(pos.follow.file),
      shot.gear?bitmap(shot.gear.page.file):shot.atlas&&bitmap(shot.atlas.file)
    ]);
    return {...pos,tick,image,prop,opts};
  }
  function illustrate(g,c,source,detail){
    const {frame}=c.shot;
    const {cue,image}=detail;
    g.save();
    try{
      g.translate(c.pivot[0]*c.w,c.pivot[1]*c.h);
      const drawn=release.paint(g,source,frame,1,cue,1,()=>({state:'ready',image}));
      return drawn;
    }finally{g.restore();}
  }
  function fly(g,c,detail){
    const {toy,atlas,tag,effect,anchored,tip,gear,base}=c.shot;
    const {u,v,angle,zoom,prop,tick,opts}=detail;
    g.save();
    try{
      g.translate(u,v);
      if(toy){
        root.CQC_AGE_PROPS.preview(g,toy,anchored?0:tick,angle,zoom,opts);
        return;
      }
      if(gear){
        g.scale(base/255,base/255);
        root.CQC_AGE_PROPS.lay(g,gear,prop,opts,tick+1);
        return;
      }
      if(!atlas||!prop)return;
      const n=opts.reducedMotion?1:tick<2?0:tick<5?1:tick<8?2:3;
      const cell=root.CQC_PROJECTILE_FLIGHT.cell(atlas,n,false)||atlas.frames[n];
      const [x,y,w,h]=cell.rect;
      const scale=atlas.displayWidth/atlas.sourceScaleReferenceWidth*zoom;
      g.rotate(angle);
      if(cell.masks)root.CQC_PROJECTILE_FLIGHT.clipCell(g,cell,scale);
      if(atlas.bright)g.globalAlpha*=.78;
      g.drawImage(prop,x,y,w,h,-cell.pivot[0]*w*scale,-cell.pivot[1]*h*scale,w*scale,h*scale);
    }finally{g.restore();}
    if(flash.has(effect)&&!opts.noFlash){
      g.save();g.translate(tip[0],tip[1]);g.rotate(tip[2]);
      root.CQC_PROJECTILE_FLIGHT.muzzle(g,{tag},tick,zoom,opts);
      g.restore();
    }
  }
  root.CQC_AGE_FLIGHT_PREVIEW=Object.freeze({inspect,settings,prepare,margins,illustrate,fly});
})(globalThis);
