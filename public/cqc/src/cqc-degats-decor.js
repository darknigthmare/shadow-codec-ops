/* Cosmetic world-space scenery. A match owns the damage; sprites, attacks
 * and the simulation's collision boxes remain untouched. */
(function(root){
  'use strict';
  const matches=new WeakMap(),floor=568,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const warm=[1,.79,.51],cold=[.62,.87,1],fire=[1,.4,.11];
  function create(s,id,stage){
    const arena=root.VeilbreakSpace?.view?.(s)||s.spatialArena;
    const left=arena?.left??65,right=arena?.right??1215;
    const at=x=>left+(right-left)*(x-65)/1150;
    const info=stage?.legacyVisualDefinition||stage;
    const site=[id,info?.family,stage?.weather?.type||info?.weather].join(' ');
    const field=/flower|jungle|forest|river|grove|garden|mountain|swamp|ravine|desert|village/.test(site);
    const virtual=/(^|[ _])vr([ _-]|$)|simulation|training_grid/.test(site);
    const snow=/snow|heliport|arctic|glacier|ice_/.test(site);
    const dock=/tanker|deck|harbor|ocean|carrier|dock|pier|ferry|causeway|wharf|ship|terminal/.test(site);
    const props=[];
    function add(type,x,w,h,hp,material){
      props.push({type,x:at(x),y:floor,w,h,hp,max:hp,material,seen:new WeakSet(),hits:[]});
    }
    if(!field&&!virtual)add('lamp',240,74,178,2,'steel');
    else add('crate',240,96,88,2,virtual?'grid':'wood');
    add('crate',1035,116,110,field?2:3,virtual?'grid':field?'wood':'steel');
    // Fuel is stored only on cargo decks, in depots and at heavy plant.
    // Spacing is in world units, even with a giant machine in the arena.
    if(!field&&!virtual&&/tanker|depot|hangar|carrier|mother_base|dry_dock|gantry|marshalling_yard|evac_runway|barge|refinery|fuel/.test(site)){
      const crate=props[1];
      crate.fuel=true;
      for(const side of [-1,1]){
        add('drum',1035,54,86,2,'steel');
        const drum=props.at(-1);
        drum.x=crate.x+side*162;drum.fuel=true;
      }
    }
    return {id,props,marks:[],snow,dock,color:snow||!dock?cold:warm,round:s.round||1,frame:s.frame||0,
      shots:new WeakMap(),blasts:new WeakSet()};
  }
  function world(s,stage){
    let d=matches.get(s);
    const id=stage?.id||stage||d?.id||'';
    if(!d||d.id!==id||d.frame>s.frame||d.round>(s.round||1)||(d.finished&&!s.finished)){
      d=create(s,id,stage);matches.set(s,d);
    }
    d.frame=s.frame||0;d.round=s.round||1;d.finished=!!s.finished;
    return d;
  }
  // Clip the whole shot segment to the expanded prop. Fast rounds can cross
  // a complete crate between two observations, including on their first tick.
  function cross(p,x,y,u,v,r){
    let lo=0,hi=1;
    for(const [a,b,min,max] of [[x,u,p.x-p.w/2-r,p.x+p.w/2+r],[y,v,p.y-p.h-r,p.y+r]]){
      if(a===b){if(a<min||a>max)return null;continue;}
      const t=(min-a)/(b-a),q=(max-a)/(b-a);
      lo=Math.max(lo,Math.min(t,q));hi=Math.min(hi,Math.max(t,q));
      if(lo>hi)return null;
    }
    return lo;
  }
  function mark(d,x,size){
    const old=d.marks.find(m=>Math.abs(m.x-x)<10);
    if(old){old.size=Math.max(size,old.size);return;}
    d.marks.push({x,size});
    if(d.marks.length>16)d.marks.shift();
  }
  function destroy(d,p,frame,depth=0){
    p.hp=0;p.brokenAt=frame;p.depth=depth;p.fuse=null;
    mark(d,p.x,p.w*.61);
    if(!p.fuel)return;
    // A pressure wave arms its nearest neighbours. At most one fuse per
    // prop, with a precise simulation deadline independent of render rate.
    for(const next of d.props){
      if(!next.hp||!next.fuel||next.fuse)continue;
      const distance=Math.abs(next.x-p.x);
      if(distance>190)continue;
      next.fuse={start:frame,due:frame+Math.round(distance/8),depth:depth+1};
    }
  }
  function advance(d){
    // If a replay skips rendered frames, process pending contacts in order,
    // including fuses lit by an earlier contact within the same interval.
    for(;;){
      let next;
      for(const p of d.props){
        if(p.fuse&&p.fuse.due<=d.frame&&(!next||p.fuse.due<next.fuse.due))next=p;
      }
      if(!next)return;
      destroy(d,next,next.fuse.due,next.fuse.depth);
    }
  }
  function strike(d,p,source,x,y,power,tag){
    if(!p.hp||p.seen.has(source))return;
    p.seen.add(source);
    p.hp=Math.max(0,p.hp-power);
    const pole=p.type==='lamp'&&y>p.y-140;
    p.hits.push({x:pole?0:clamp(x-p.x,-p.w*.4,p.w*.4),y:clamp(y-p.y,8-p.h,-8),frame:d.frame,tag});
    if(!p.hp)destroy(d,p,d.frame);
  }
  function record(s,stage=s.stage){
    const d=world(s,stage),engine=root.CQCCombat048Pass8;
    advance(d);
    const actors=engine?.onField?.(s)||[s.a,s.b];
    for(const actor of actors){
      const a=actor?.attack,m=a?.def;
      if(!m||m.kind!=='melee'||a.t<m.startup||a.t>=m.startup+m.active||m.level==='throw'||actor.hit||actor.life<=0)continue;
      const b=engine?.hitbox?.(actor);
      if(!b)continue;
      for(const p of d.props){
        if(!p.hp||p.seen.has(a)||b.x>p.x+p.w/2||b.x+b.w<p.x-p.w/2||b.y>p.y||b.y+b.h<p.y-p.h)continue;
        strike(d,p,a,b.x+b.w/2,b.y+b.h/2,m.tag==='impact'||m.tag==='hammer'?2:1,m.tag);
      }
    }
    for(const q of s.projectiles||[]){
      if(q.dead||q.delay>0||q.age===0||q.life<=0||!Number.isFinite(q.x+q.y))continue;
      const prev=d.shots.get(q),m=q.def||{},tag=m.tag||q.kind;
      const x=prev?.x??q.x-(q.vx||0),y=prev?.y??q.y-(q.vy||0);
      for(const p of d.props){
        if(!p.hp||p.seen.has(q))continue;
        const t=cross(p,x,y,q.x,q.y,clamp(m.radius||4,2,20));
        if(t===null)continue;
        strike(d,p,q,x+(q.x-x)*t,y+(q.y-y)*t,/rail|rocket|explosive/.test(tag)?2:1,tag);
      }
      d.shots.set(q,{x:q.x,y:q.y});
    }
    for(const f of s.fx||[]){
      const blast=f.kind==='blast';
      if((!blast&&f.kind!=='hit')||f.t<=0||!Number.isFinite(f.x+f.y))continue;
      if(blast&&!d.blasts.has(f)){
        d.blasts.add(f);
        if(Math.abs(floor-f.y)<175)mark(d,f.x,47);
      }
      for(const p of d.props){
        if(!p.hp||p.seen.has(f))continue;
        const x=clamp(f.x,p.x-p.w/2,p.x+p.w/2),y=clamp(f.y,p.y-p.h,p.y);
        // Fuel ignition requires the pressure front to reach the contents.
        // An edge alone may be in range when a neighbouring drum explodes.
        const dist=blast&&p.fuel?Math.hypot(f.x-p.x,f.y-(p.y-p.h*.5)):Math.hypot(f.x-x,f.y-y);
        if(dist>(blast?126:15))continue;
        // A hit effect is often the second representation of a contact.
        if(!blast&&(p.hits.some(h=>h.frame===d.frame&&h.tag===f.tag)||
          actors.some(a=>a?.attack?.def?.tag===f.tag&&p.seen.has(a?.attack)))){
          p.seen.add(f);continue;
        }
        strike(d,p,f,x,y,blast?3:1,f.tag);
      }
    }
  }
  function lamps(s,view,stage=s?.stage){
    if(!s||!view)return [];
    const d=world(s,stage),lamp=d.props.find(p=>p.type==='lamp'&&p.hp);
    if(!lamp)return [];
    return [{x:view.toX(lamp.x),y:view.toY(lamp.y-158),dx:.6,dy:.8,color:d.color.slice()}];
  }
  // Only for the reflected-light term. Neither the simulation's FX list
  // nor the six direct light slots are consumed by decorative sources.
  function reflectors(s,view){
    const d=matches.get(s),out=[];
    if(!d||!view)return out;
    for(const p of d.props){
      const z=view.zoom||1;
      if(p.type==='lamp'&&p.hp)out.push({x:view.toX(p.x),y:view.toY(p.y-158),radius:460*z,color:d.color.slice(),intensity:.65,lamp:true});
      if(!p.fuel||p.hp||view.noFlash||view.reducedMotion)continue;
      const t=(d.frame-p.brokenAt)/36;
      if(t>0&&t<1)out.push({x:view.toX(p.x),y:view.toY(p.y-p.h*.62),radius:310*z,color:fire.slice(),
        intensity:Math.min(1,t*6)*(1-t)*(1-t)});
    }
    return out;
  }
  function status(s){
    const d=matches.get(s);
    if(!d)return {props:[],broken:0,marks:0,pending:0,chained:0};
    const props=d.props.map(({type,x,y,w,h,hp,max,material,brokenAt,fuel,fuse,depth})=>
      ({type,x,y,w,h,hp,max,material,brokenAt,fuel:!!fuel,due:fuse?.due,depth:depth||0}));
    return {props,broken:props.filter(p=>!p.hp).length,marks:d.marks.length,
      pending:props.filter(p=>p.due!=null).length,chained:props.filter(p=>p.depth>0).length};
  }

  function line(c,x,y,u,v,color,w){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function shadow(c,x,y,w,h,ink){
    c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  // Reflect a narrow field of the already painted action layer. The HUD
  // and stage are absent, and no canvas readback is needed for the mirror.
  function mirror(c,p,r,x,y,w,h,opacity){
    if(!r)return;
    c.save();
    c.beginPath();c.rect(x,y,w,h);c.clip();
    const cx=r.view.toX(p.x),cy=r.view.toY(p.y),z=r.view.zoom||1;
    if(r.action){
      c.save();c.globalAlpha=opacity;
      c.translate(x+w,y);c.scale(-1,1);
      c.drawImage(r.action,cx-365*z,cy-325*z,730*z,325*z,0,0,w,h);
      c.restore();
    }
    // Curved or polished metal concentrates the nearest light in a narrow
    // highlight. Its horizontal position changes with the reflected source.
    c.globalCompositeOperation='lighter';
    for(const light of r.lights){
      if(light.lamp&&p.type==='lamp')continue;
      const dx=light.x-cx,dy=light.y-(cy+(p.type==='lamp'?-158:y+h*.5)*z);
      const falloff=1-(dx*dx+dy*dy)/(light.radius*light.radius);
      if(falloff<=0)continue;
      c.globalAlpha=opacity*light.intensity*falloff;
      const u=x+w*(.5-.46*dx/light.radius);
      const ink='rgb('+light.color.map(v=>Math.round(v*255)).join(',')+')';
      line(c,u-1,y+h,u+3,y,ink,w*.19);
      line(c,u+1,y+h,u+5,y,ink,1.7);
    }
    c.restore();
  }
  function hazard(c,x,y){
    c.save();c.translate(x,y);c.rotate(Math.PI/4);
    c.fillStyle='#24282a';c.fillRect(-10,-10,20,20);
    c.fillStyle='#e49d42';c.fillRect(-8,-8,16,16);
    c.rotate(-Math.PI/4);line(c,0,-6,0,2,'#262125',3);
    shadow(c,0,5,1.5,1.5,'#262125');c.restore();
  }
  function drum(c,p,r){
    const h=p.h,w=p.w;
    const finish=c.createLinearGradient(-w/2,0,w/2,0);
    for(const [x,color] of [[0,'#2c201e'],[.24,'#7c3d30'],[.4,'#a35540'],[.84,'#532c27'],[1,'#291c1f']]){
      finish.addColorStop(x,color);
    }
    c.fillStyle=finish;c.fillRect(-w/2,-h+4,w,h-8);
    shadow(c,0,-h+4,w/2,5,'#754033');shadow(c,0,-h+3,w*.42,3,'#462524');
    shadow(c,11,-h+3,4,2,'#9b795a');
    shadow(c,0,-4,w/2,4,'#382421');
    mirror(c,p,r,2-w/2,-h+6,w-4,h-12,.3);
    for(const y of [-7,-h*.29,-h*.72,9-h]){
      line(c,-w/2,y,w/2,y,'#2c2927',5);line(c,-w/2+2,y-2,w/2-2,y-2,'#9b7460',1.8);
    }
    hazard(c,0,-h*.5);
  }
  function crate(c,p,d,r){
    const wood=p.material==='wood',grid=p.material==='grid',w=p.w,h=p.h,l=-w/2;
    const edge=grid?'#59c9ce':wood?'#af8654':'#778078';
    const panel=c.createLinearGradient(0,-h,0,0);
    panel.addColorStop(0,grid?'#154055':wood?'#876237':'#47564e');
    panel.addColorStop(1,grid?'#132532':wood?'#442e1b':'#1c2929');
    c.fillStyle=panel;c.fillRect(l,-h+6,w,h-6);
    c.fillStyle=wood?'#9a7244':grid?'#477e85':'#546361';
    c.beginPath();c.moveTo(l,-h+7);c.lineTo(l+9,-h);c.lineTo(-l-9,-h);
    c.lineTo(-l,-h+7);c.closePath();c.fill();
    for(let i=1;i<6;i++)line(c,l,-h*i/6,-l,-h*i/6,'#08101189',2);
    for(const x of [l+5,-l-6]){
      line(c,x,-h+7,x,0,'#1b2320',10);line(c,x-1,-h+7,x-1,0,edge,4);
      for(const y of [-h+12,-11])shadow(c,x,y,2,2,'#141914');
    }
    for(const y of [-h+9,-5])line(c,l,y,-l,y,edge,6);
    if(wood){
      for(const dir of [-1,1])line(c,dir*(l+9),-8,-dir*(l+9),-h+7,edge,6);
    }else{
      if(!grid)mirror(c,p,r,l+8,-h+12,w-16,h-20,.2);
      for(const x of [l+20,-l-25]){
        c.fillStyle='#192327';c.fillRect(x,-h+6,7,h-11);
        c.fillStyle=edge;c.fillRect(x-2,-h+13,11,8);
        line(c,x,-h+18,x+7,-h+18,'#252b2a',3);
        line(c,x,-h+14,x+7,-h+14,'#bec9bb',1);
      }
      c.fillStyle='#172321';c.fillRect(-18,-h+20,36,7);
      line(c,-18,-h+28,18,-h+28,edge,1);
      c.fillStyle='#c1bd90';c.font='bold 10px monospace';c.textAlign='center';
      if(p.fuel)hazard(c,0,-h*.51);
      else c.fillText(d.dock?'D-04':grid?'VR':'A-17',0,-h*.5);
      for(let i=0;i<5;i++)line(c,-19+i*8,-23,-14+i*8,-32,d.dock?'#d6a53f':edge,4);
    }
    // Chipped lower edges and an uneven snow cap follow the lid.
    for(let i=0;i<11;i++){
      const x=l+5+((i*37)%(w-14)),y=-4-i%3;
      line(c,x,y,x+2+i%4,y-1,i%2?'#2126199c':'#dcd3af82',1);
    }
    if(d.snow)for(let i=0;i<10;i++)shadow(c,l+11+i*(w-22)/9,-h+4,10,3+i%3,'#cadbe1');
  }
  function lamp(c,p,d,muted,r){
    c.strokeStyle='#101616';c.lineWidth=3;c.beginPath();c.moveTo(-7,-135);
    c.bezierCurveTo(-31,-126,-6,-49,-8,-14);c.bezierCurveTo(-12,6,-55,-12,-62,0);c.stroke();
    for(const x of [-32,32]){
      line(c,0,-68,x,-3,'#151d22',8);line(c,0,-68,x,-3,'#626968',3);
      c.fillStyle='#162025';c.fillRect(x-5,-5,11,5);
    }
    line(c,0,-3,0,-144,'#162025',10);line(c,-2,-3,-2,-144,'#778184',2);
    c.fillStyle='#bc8b38';c.fillRect(-8,-98,16,12);
    c.fillStyle='#1a2021';c.fillRect(-13,-144,26,12);
    shadow(c,0,-138,4,4,'#757e7d');
    for(let i=0;i<3;i++)line(c,-7+i*5,-88,-3+i*5,-96,'#352f22',2);
    if(!p.hp)return;
    const rgb=d.color.map(n=>Math.round(n*255)).join(',');
    c.save();c.translate(0,-158);c.rotate(.19);
    c.fillStyle='#222a2e';c.fillRect(-34,-20,68,40);
    c.fillStyle='#495358';c.fillRect(-30,-18,60,35);
    c.fillStyle='#10171c';c.fillRect(-27,-15,54,30);
    c.fillStyle='rgb('+rgb+')';c.fillRect(-23,-11,46,22);
    mirror(c,p,r,-23,-11,46,22,.46);
    for(let x=-15;x<=18;x+=9)line(c,x,-12,x,12,'#27303373',2);
    if(!muted){
      const glow=c.createRadialGradient(0,0,0,0,0,51);
      glow.addColorStop(0,'rgba('+rgb+',.42)');glow.addColorStop(1,'rgba('+rgb+',0)');
      c.fillStyle=glow;c.fillRect(-51,-51,102,102);
    }
    c.restore();
  }
  function chips(c,p,hit,age,muted,quality){
    const wood=p.material==='wood';
    const ink=wood?'#ba8b57':muted?'#737977':p.type==='lamp'?'#addde4':'#ffc779';
    c.save();c.globalAlpha=1-age/16;
    for(let i=0;i<(quality===2?3:6);i++){
      const vx=(i%2===0?1:-1)*(.9+i*.6),vy=1.5+(i*3%7)*.56;
      const x=hit.x+vx*age,y=hit.y-vy*age+.21*age*age;
      if(y<-3)line(c,x,y,x-vx*1.6,y+(vy-.42*age)*1.6,ink,wood?2.8:1.6);
    }
    c.restore();
  }
  function combustion(c,p,d,view,quality){
    if(!p.fuel||view.reducedMotion)return;
    const fuse=p.fuse;
    if(!fuse&&p.hp)return;
    const age=d.frame-(fuse?fuse.start:p.brokenAt);
    if(age<0||age>=66)return;
    const t=age/66;
    c.save();
    if(fuse){
      c.translate(p.w*.22,4-p.h);
      const progress=clamp(age/(fuse.due-fuse.start),0,1);
      c.globalAlpha=progress;
      if(!view.noFlash)shadow(c,0,0,4+progress*4,5+progress*7,'#e57436');
    }else{
      c.translate(0,-p.h*.52);
      if(!view.noFlash&&age<36){
        const r=30+87*Math.sqrt(age/36);
        const glow=c.createRadialGradient(0,0,0,0,0,r);
        glow.addColorStop(0,'#ffd472');glow.addColorStop(.36,'#ef7523d9');glow.addColorStop(1,'#b52f1000');
        c.globalAlpha=Math.min(1,age/6)*(1-age/36);
        c.fillStyle=glow;c.fillRect(-r,-r,r*2,r+p.h*.52);
      }
    }
    c.globalAlpha=Math.min(1,age/8)*(1-t)*(fuse ? .18 : .48);
    for(let i=0;i<(quality===2?3:6);i++){
      const r=(fuse?4:18)*(1+t*1.6);
      shadow(c,Math.sin(i*7+p.x)*r*.9+age*.16,-age*(.65+i*.23),r,r*.83,i%2?'#312b28':'#534c47');
    }
    c.restore();
  }
  // One ballistic model for the fragments and their first contact with
  // water. Evaluate from the destruction tick even after skipped frames.
  function fragment(p,i,age){
    const sign=i%2?1:-1,start=p.type==='lamp'?158:p.h*(.28+(i%6)*.12);
    const vy=1.5+(i*7%11)*.54+(p.fuel?1.4:0),vx=sign*(.56+(i*5%9)*.3);
    const land=(vy+Math.sqrt(vy*vy+1.14*start))/.57;
    const t=Math.min(land,age),u=clamp(age-land,0,8);
    return {x:vx*t+sign*u*.6,y:-start-vy*t+.285*t*t-.14*u*(8-u),
      turn:(age<land?t*.15+i:Math.PI*.06*(i%3-1))*sign,land,impact:vx*land};
  }
  function splashes(s,quality){
    const d=matches.get(s),out=[];
    if(!d||d.frame!==s.frame)return out;
    for(const p of d.props){
      if(p.hp||p.material==='grid')continue;
      const age=d.frame-p.brokenAt;
      if(age<0||age>84)continue;
      if(p.fuel&&age<30)out.push({x:p.x,age,duration:30,radius:155});
      for(let i=0;i<(quality===2?2:5);i++){
        const f=fragment(p,i,age);
        if(age>=f.land&&age<f.land+18)out.push({x:p.x+f.impact,age:age-f.land,duration:18,radius:18+4*i});
      }
    }
    return out;
  }
  function debris(c,p,d,moving,quality,climate){
    const wood=p.material==='wood',lamp=p.type==='lamp';
    const age=moving?d.frame-p.brokenAt:90;
    for(let i=0;i<(quality===2?9:15);i++){
      const f=fragment(p,i,age);
      c.save();c.translate(f.x,f.y-3);c.rotate(f.turn);
      const w=4+i%5*2;
      if(wood||lamp&&i%3===0){
        c.fillStyle=wood?'#86582d':'#83c3d6c0';
        c.beginPath();c.moveTo(-w,-3);c.lineTo(w,wood?-1:2);
        c.lineTo(wood?w*.42:-w,4);c.closePath();c.fill();
        line(c,-w,-3,w,wood?-1:2,wood?'#dbb374':'#b8ecfc',1.25);
      }else{
        c.fillStyle='#263336';c.fillRect(-w,-4,w*2,7);
        line(c,-w,-4,w,-4,'#788586',1.4);
      }
      c.restore();
      if(!moving||!climate||i>=(quality===2?2:5))continue;
      const t=age-f.land;
      if(t<0||t>=14)continue;
      c.save();c.globalAlpha=.78*(1-t/14);
      if(climate==='wet'){
        for(const sign of [-1,1]){
          const x=f.impact+sign*t*1.6,y=t*(.3*t-4.1);
          line(c,x,y,x-sign*1.6,y+3,'#b1daee',1.5);
        }
      }else{
        shadow(c,f.impact+t*.8,-2-t*.82,3+t,2+t*.44,climate==='snow'?'#dcebf9':'#b99b78');
      }
      c.restore();
    }
  }
  function environment(scene){
    if(scene?.wet)return 'wet';
    if(scene?.weather==='snow')return 'snow';
    if(['dust','sand','ash'].includes(scene?.weather))return 'dust';
  }
  function spray(c,p,age,climate,quality){
    if(age<0||age>=33||p.material==='grid')return;
    c.save();
    // Snow, sand and spray have different weight, colour and spread.
    const wet=climate==='wet',snow=climate==='snow',t=age/33;
    c.globalAlpha=.6*(1-t);
    for(let i=0;i<(quality===2?6:14);i++){
      const sign=i%2?1:-1,x=sign*(p.w*.23+age*(1.15+(i*3%7)*.53));
      const y=age*(.19*age-(2+(i*11%9)*.42));
      if(wet){
        if(y<0)line(c,x,y,x-sign*2,y+5,'#c7e8f4',1.8);
      }else{
        const r=(snow?2.2:5)+t*(snow?6:15);
        shadow(c,x,Math.min(-3,y)*.46,r,r*.79,snow?'#e7f2ff':'#b89a77');
      }
    }
    c.restore();
  }
  function draw(c,s,view,settings={},stage=s?.stage,sources=[],action,scene){
    if(!s||!view)return;
    const d=world(s,stage),z=view.zoom||1;
    const muted=view.noFlash||view.reducedMotion;
    const climate=settings.weather&&environment(scene);
    const r=settings.reflections?{view,action,lights:muted?[]:sources.concat(reflectors(s,view))}:null;
    c.save();
    try{
      c.translate(view.toX(0),view.toY(floor));c.scale(z,z);
      for(const m of d.marks){
        shadow(c,m.x,2,m.size,9,'#0c09069f');
        shadow(c,m.x-3,-1,m.size*.76,5,'#1414149f');
      }
      for(const p of d.props){
        c.save();c.translate(p.x,0);
        shadow(c,0,2,p.w*.66,7,'#04080a97');
        if(p.type==='lamp')lamp(c,p,d,muted,r);
        else if(p.hp&&p.type==='drum')drum(c,p,r);
        else if(p.hp)crate(c,p,d,r);
        else{
          c.fillStyle='#302f27';c.fillRect(-p.w*.46,-12,p.w*.92,12);
        }
        combustion(c,p,d,view,settings.quality);
        if(!p.hp){
          if(climate&&!view.reducedMotion)spray(c,p,d.frame-p.brokenAt,climate,settings.quality);
          debris(c,p,d,!view.reducedMotion,settings.quality,climate);
        }
        else for(const hit of p.hits){
          if(!view.reducedMotion&&d.frame-hit.frame<16)chips(c,p,hit,d.frame-hit.frame,muted,settings.quality);
          shadow(c,hit.x,hit.y,7,5,'#12100ee8');
          line(c,hit.x-3,hit.y-4,hit.x+4,hit.y+2,'#b4ac89',1.4);
        }
        c.restore();
      }
    }finally{c.restore();}
  }
  root.CQC_DEGATS_DECOR=Object.freeze({record,draw,lamps,reflectors,status,splashes});
})(globalThis);
