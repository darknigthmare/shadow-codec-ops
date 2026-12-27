/* Cosmetic world-space scenery. A match owns the damage; sprites, attacks
 * and the simulation's collision boxes remain untouched. */
(function(root){
  'use strict';
  const matches=new WeakMap(),floor=568,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const warm=[1,.79,.51],cold=[.62,.87,1];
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
      if(a===b){if(a<min||a>max)return false;continue;}
      const t=(min-a)/(b-a),q=(max-a)/(b-a);
      lo=Math.max(lo,Math.min(t,q));hi=Math.min(hi,Math.max(t,q));
      if(lo>hi)return false;
    }
    return true;
  }
  function mark(d,x,size){
    const old=d.marks.find(m=>Math.abs(m.x-x)<10);
    if(old){old.size=Math.max(size,old.size);return;}
    d.marks.push({x,size});
    if(d.marks.length>16)d.marks.shift();
  }
  function strike(d,p,source,x,y,power,tag){
    if(!p.hp||p.seen.has(source))return;
    p.seen.add(source);
    p.hp=Math.max(0,p.hp-power);
    const pole=p.type==='lamp'&&y>p.y-140;
    p.hits.push({x:pole?0:clamp(x-p.x,-p.w*.4,p.w*.4),y:clamp(y-p.y,8-p.h,-8),frame:d.frame,tag});
    if(!p.hp){p.brokenAt=d.frame;mark(d,p.x,p.w*.61);}
  }
  function record(s,stage=s.stage){
    const d=world(s,stage),engine=root.CQCCombat048Pass8;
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
        if(!p.hp||p.seen.has(q)||!cross(p,x,y,q.x,q.y,clamp(m.radius||4,2,20)))continue;
        strike(d,p,q,q.x,q.y,/rail|rocket|explosive/.test(tag)?2:1,tag);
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
        if(Math.hypot(f.x-x,f.y-y)>(blast?126:15))continue;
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
  function status(s){
    const d=matches.get(s);
    if(!d)return {props:[],broken:0,marks:0};
    const props=d.props.map(({type,x,y,w,h,hp,max,material,brokenAt})=>({type,x,y,w,h,hp,max,material,brokenAt}));
    return {props,broken:props.filter(p=>!p.hp).length,marks:d.marks.length};
  }

  function line(c,x,y,u,v,color,w){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function shadow(c,x,y,w,h,ink){
    c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  function crate(c,p,d){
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
      for(const x of [l+20,-l-25]){
        c.fillStyle='#192327';c.fillRect(x,-h+6,7,h-11);
        c.fillStyle=edge;c.fillRect(x-2,-h+13,11,8);
        line(c,x,-h+18,x+7,-h+18,'#252b2a',3);
        line(c,x,-h+14,x+7,-h+14,'#bec9bb',1);
      }
      c.fillStyle='#172321';c.fillRect(-18,-h+20,36,7);
      line(c,-18,-h+28,18,-h+28,edge,1);
      c.fillStyle='#c1bd90';c.font='bold 10px monospace';c.textAlign='center';
      c.fillText(d.dock?'D-04':grid?'VR':'A-17',0,-h*.5);
      for(let i=0;i<5;i++)line(c,-19+i*8,-23,-14+i*8,-32,d.dock?'#d6a53f':edge,4);
    }
    // Chipped lower edges and an uneven snow cap follow the lid.
    for(let i=0;i<11;i++){
      const x=l+5+((i*37)%(w-14)),y=-4-i%3;
      line(c,x,y,x+2+i%4,y-1,i%2?'#2126199c':'#dcd3af82',1);
    }
    if(d.snow)for(let i=0;i<10;i++)shadow(c,l+11+i*(w-22)/9,-h+4,10,3+i%3,'#cadbe1');
  }
  function lamp(c,p,d,muted){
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
    for(let x=-15;x<=18;x+=9)line(c,x,-12,x,12,'#27303373',2);
    if(!muted){
      const glow=c.createRadialGradient(0,0,0,0,0,51);
      glow.addColorStop(0,'rgba('+rgb+',.42)');glow.addColorStop(1,'rgba('+rgb+',0)');
      c.fillStyle=glow;c.fillRect(-51,-51,102,102);
    }
    c.restore();
  }
  function debris(c,p,d,moving,quality){
    const wood=p.material==='wood',lamp=p.type==='lamp';
    const age=moving?d.frame-p.brokenAt:60;
    for(let i=0;i<(quality===2?9:15);i++){
      const sign=i%2?1:-1,start=lamp?158:p.h*(.28+(i%6)*.12);
      const vy=1.5+(i*7%11)*.54,t0=(vy+Math.sqrt(vy*vy+1.14*start))/.57;
      const t=Math.min(t0,age),u=clamp(age-t0,0,8);
      const y=-start-vy*t+.285*t*t-.14*u*(8-u);
      c.save();c.translate(sign*(t*(.56+(i*5%9)*.3)+u*.6),y-3);
      c.rotate((t<t0?t*.15+i:Math.PI*.06*(i%3-1))*sign);
      c.fillStyle=wood?'#86582d':lamp&&i%3===0?'#84a4a8':'#263336';
      const w=4+i%5*2;
      c.fillRect(-w,-4,w*2,7);
      line(c,-w,-4,w,-4,wood?'#ca9961':'#788586',1.4);c.restore();
    }
  }
  function draw(c,s,view,settings={},stage=s?.stage){
    if(!s||!view)return;
    const d=world(s,stage),z=view.zoom||1;
    const muted=view.noFlash||view.reducedMotion;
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
        if(p.type==='lamp')lamp(c,p,d,muted);
        else if(p.hp)crate(c,p,d);
        else{
          c.fillStyle='#302f27';c.fillRect(-p.w*.46,-12,p.w*.92,12);
        }
        if(!p.hp)debris(c,p,d,!view.reducedMotion,settings.quality);
        else for(const hit of p.hits){
          shadow(c,hit.x,hit.y,7,5,'#12100ee8');
          line(c,hit.x-3,hit.y-4,hit.x+4,hit.y+2,'#b4ac89',1.4);
        }
        c.restore();
      }
    }finally{c.restore();}
  }
  root.CQC_DEGATS_DECOR=Object.freeze({record,draw,lamps,status});
})(globalThis);
