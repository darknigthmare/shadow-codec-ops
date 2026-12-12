// Presentation only. Preserve the cut, scale and sole registration of every
// outfit and the original phase name used by VeilbreakGround.
(function(root){
  'use strict';
  const records=new WeakMap(), cells=new WeakMap();
  function free(state,p){
    return state.phase==='fight'&&!state.finished&&p.f.playable&&
      p.f.visual?.kind!=='machine'&&p===(p.slot?state.b:state.a)&&
      state.teams?.[p.slot]?.assist?.actor!==p&&!state.teams?.[p.slot]?.pending&&
      p.life>0&&!p.attack&&!p.hit&&!p.blockstun&&!p.block&&!p.crouch;
  }

  // A launch from an attack and a tag cooldown are not a jump and a dash.
  // Read only events of the current simulation tick. Never consume the queue.
  function command(state,p){
    for(let i=state.events.length-1;i>=0;i--){
      const e=state.events[i];
      if(e.frame<state.frame)break;
      if(e.frame===state.frame&&e.actor===p.slot&&(e.type==='jump'||e.type==='dash'))return e.type;
    }
  }

  function advance(state,present){
    const {round,frame}=state;
    for(const p of present){
      const r=records.get(p);
      if(!r||r.state!==state||r.round!==round||r.frame>frame||r.frame<frame-1){
        // Sample before the first tick. A new round or a return from the
        // reserve has no continuous travel to measure against the last tick.
        records.set(p,{state,round,frame,x:p.x});
        continue;
      }
      if(!free(state,p)){r.x=p.x;r.frame=frame;r.action=null;continue;}
      if(r.frame===frame)continue;
      const travel=(p.x-r.x)*p.face;
      r.frame=frame;r.x=p.x;
      const start=command(state,p);
      if(start){
        r.action=start;r.start=frame;r.face=p.face;
      }
      if(r.action==='jump'&&p.onGround){
        r.action='land';r.start=frame;
      }
      if(r.action==='land'){
        // A running landing only gets the touchdown frame. Give walking,
        // new inputs and their synchronised footsteps priority immediately.
        if(!p.onGround||frame-r.start>=6||(frame!==r.start&&Math.abs(p.vx)>.01))r.action=null;
      }else if(r.action==='dash'){
        if(!p.onGround||!p.cool||p.face!==r.face||!(travel>.01&&p.vx*p.face>0)||
            frame-r.start>=11)r.action=null;
      }
    }
  }

  // Never leak attack contact metadata or a defense flag into a movement.
  // Tuck moves the whole drawing vertically only in flight. Keeping the head
  // near its previous trajectory lets the knees fold upwards at the apex.
  function cell(source,mobility){
    if(!source)return null;
    let variants=cells.get(source);
    if(!variants){variants={};cells.set(source,variants);}
    if(!variants[mobility]){
      const {image,phase,x,y,w,h,sole,ratio,offset}=source;
      const tuck=mobility==='apex'||mobility==='fall'?Math.max(0,.945-ratio):0;
      variants[mobility]=Object.freeze({image,phase,x,y,w,h,sole,ratio,offset,mobility,
        tuck:source.tuck??tuck,elevation:!!source.elevation});
    }
    return variants[mobility];
  }

  // Some sweep recoveries still pivot on a trailing boot well behind the
  // torso. Use the same outfit's forward preparation for those silhouettes:
  // a jump has no rear-foot pivot to pull the character off centre.
  function release(low){
    const c=low?.[2];
    if(!c)return;
    const left=c.offset-c.sole*c.ratio/c.h;
    const centre=left+.5*c.w*c.ratio/c.h;
    return left<-.48||centre<-.13?low[0]:c;
  }

  function pose(p,art,packs,reduced=false){
    const r=records.get(p);
    if(reduced||!r?.action||!art?.path||!packs||r.frame!==r.state.frame||
        r.round!==r.state.round||!free(r.state,p))return null;
    const age=r.frame-r.start;
    const sheet=packs.jump?.get(art.path);
    if(sheet?.id===p.f.id){
      const {cells:air,impulse}=sheet;
      if(r.action==='jump'&&!p.onGround){
        // Spring as the feet leave the floor. Switch from the tuck to the
        // open descent by vertical velocity, even on a skipped display frame.
        if(p.vy< -3.3)return cell(age<2&&impulse?impulse[1]:air[0],'rise');
        if(p.vy<=3.2)return cell(air[1],'apex');
        return cell(impulse?.[0]||air[0],'fall');
      }
      if(p.onGround){
        if(r.action==='land')return cell(age>=4&&impulse?impulse[1]:air[2],'land');
        if(r.action==='dash'&&impulse){
          if(age<3)return cell(impulse[1],'dash');
          if(age<7)return cell(impulse[2],'dash');
        }
      }
    }
    const read=kind=>{
      const pack=packs[kind]?.get(art.path);
      if(pack?.id!==p.f.id)return;
      return kind==='low'?pack.low?.cells:pack.cells;
    };
    if(r.action==='jump'&&!p.onGround){
      // A single extension, knee lift, tuck and opening. No loop in the air.
      if(p.vy< -3.2)return cell(read('walk')?.[p.vy< -7.5?2:6],'rise');
      if(p.vy<=3.2)return cell(read('defense')?.[2],'apex');
      return cell(p.vy<8?release(read('low')):read('poses')?.[0],'fall');
    }
    if(!p.onGround)return null;
    if(r.action==='land'){
      const rolling=age===0&&Math.abs(p.vx)>.01;
      if(!rolling&&age<3)return cell(read('defense')?.[1],'land');
      const settle=release(read('low'));
      return cell(rolling&&settle?.ratio<.8?read('poses')?.[0]:settle,'land');
    }
    if(r.action==='dash'){
      // Deep sweeps start too close to the floor to be a running start.
      const lean=read('low')?.[0];
      if(age<3)return cell(lean?.ratio>=.8?lean:read('poses')?.[0],'dash');
      return cell(age<7?read('walk')?.[4]:read('poses')?.[2],'dash');
    }
    return null;
  }

  root.VeilbreakMobility=Object.freeze({advance,pose});
})(globalThis);
