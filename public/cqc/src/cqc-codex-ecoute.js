/* The wardrobe advances this reader only while playing a painted sequence.
 * The reader owns neither a simulation clock nor the match's audio graph. */
(function(root){
  'use strict';
  function bind(button,dialog){
    if(!button||!dialog)return;
    const frame=root.document.getElementById('fightFrame');
    let bus,view,scene;
    function pressed(on,message){
      button.setAttribute('aria-pressed',String(on));
      button.setAttribute('aria-label',message||(on?'Couper les bruitages des gestes':'Écouter les bruitages des gestes'));
      button.title=button.getAttribute('aria-label');
    }
    function stop(){
      bus?.silence();
      scene=null;
    }
    function close(){
      stop();
      view?.removeEventListener?.('storage',sync);
      bus?.close();
      bus=view=null;
      pressed(false);
    }
    function visible(){
      return dialog.open&&!root.document.hidden&&root.document.hasFocus?.()!==false;
    }
    pressed(false);
    button.addEventListener('click',e=>{
      if(!e.isTrusted)return;
      if(bus)return close();
      if(!visible())return;
      view=frame?.contentWindow;
      bus=view?.CQC_BRUITAGES?.preview?.(e);
      if(bus){view.addEventListener('storage',sync);pressed(true);}
      else pressed(false,'Écoute indisponible. Vérifiez le son et le volume des effets.');
    });
    frame?.addEventListener('load',close);
    dialog.addEventListener('close',close);
    root.addEventListener('blur',close);
    root.addEventListener('pagehide',close);
    root.document.addEventListener('visibilitychange',()=>{if(root.document.hidden)close();});
    function sync(){if(bus&&!bus.ready())close();}
    root.addEventListener('storage',sync);

    // Each event list is a read-only snapshot of the same technique as the
    // visual layer. Replace the burst allocation with each actual discharge.
    function technique(s,t){
      const shot=view.CQC_CODEX_VISEE?.sample(s.f,s.key,t,s.face);
      if(!shot)return;
      const {actor,shots,projectiles,events,fx,traps}=shot;
      Object.assign(actor.slot===1?s.b:s.a,actor);
      s.projectiles=projectiles.filter(q=>q.age>0&&q.kind!=='chaff');
      s.pass7Chaff={grenades:projectiles.filter(q=>q.kind==='chaff')};
      s.traps=traps;
      s.fx=fx;
      s.events=[];
      for(const e of events)if(e.type!=='projectile'&&e.type!=='chaffProjectile')
        s.events.push({...e,frame:s.frame});
      for(const q of shots)s.events.push({frame:s.frame,slot:s.key,actor:actor.slot,id:q.id,
        type:q.kind==='chaff'?'chaffProjectile':'projectile'});
      bus.versus(s,()=>({toX:x=>640+x-actor.x}));
    }

    // The preview has no world displacement. Supply the native clip cursor
    // or the two-bit support mask to the same contact detector as the duel.
    function walk(s,t,p,gait){
      const actor=s.face===1?s.a:s.b,motion={worldX:s.frame*s.face};
      let phase;
      if(gait.machine){
        let mask=0;
        if(gait.travel){
          const foot=view.CQC_PASS34_LIGHT_ARTICULATION.gait;
          const travel=t/gait.ticks*s.face*gait.travel;
          for(let i=0;i<2;i++)if(foot(travel,.5*i,gait.stride,0).stance)mask|=1<<i;
        }else if(p.codexPaws)for(const paw of p.codexPaws){
          if(paw.contact&&paw.name.startsWith('front'))mask|=paw.name.endsWith('far')?2:1;
        }
        if(!mask)return;
        bus.markSupport(motion,mask);
      }else if(gait.articulated){
        const drive=view.CQC_APPUIS?.get(s.f.uid+':'+s.f.costume)?.rig?.[6]?.propulse;
        if(drive&&!drive.talon&&!drive.walker)return;
        phase=s.frame/gait.ticks;
      }else{
        const sprites=view.CQC_COMBAT_SPRITES;
        const entry=sprites.getPlayableEntry(s.f.uid,s.f);
        const actions=s.face!==entry.facing&&entry.oppositeActions||entry.actions;
        const clip=actions.walk;
        if(!clip?.loop)return;
        const {index}=sprites.selectFrame(actions===entry.actions?entry:{...entry,actions},
          {...p,time:t/60,actionTime:t/60});
        // Sample inside this exposure. At seven drawings per second the
        // exact boundary can round back into the previous turn.
        const elapsed=(s.round*clip.frames.length+index+.5)/clip.fps;
        bus.markFoot(motion,clip,elapsed,index);
      }
      bus.stride(s,actor,motion,phase);
    }
    function jump(s,t,max,p){
      const actor=s.face===1?s.a:s.b;
      actor.x=640+(t-max/2)*(p.nativeSpriteMotion?.velocityX||0);
      actor.onGround=t===0||t===max;
      s.events=t===1?[{type:'jump',actor:actor.slot,frame:s.frame}]:[];
      bus.versus(s);
    }
    function step(runtime,f,p,t,before,max,gait,study){
      if(!bus)return;
      if(view!==runtime||!visible()||!bus.ready())return close();
      if(t===before)return;
      if(p.study&&(!study||p.reducedMotion)){
        if(scene)stop();
        return;
      }
      const key=p.study?study:p.moveSlot||(p.walk?'walk':p.airSpeed?'jump':null);
      if(!key)return;
      const face=p.face;
      const same=scene&&scene.f===f&&scene.key===key&&scene.face===face;
      if(same&&scene.tick===t)return;
      if(!same||scene.tick!==before){
        stop();
        const a={f,x:640,y:view.CQCCombat048Pass8?.FLOOR??568,face,life:1,slot:0,onGround:true,vx:face};
        scene={key,f,face,phase:'fight',a,b:{...a,slot:1},round:0,projectiles:[],fx:[],events:[]};
      }
      const s=scene;
      if(t<before)s.round++;
      const base=s.round*(max+1);
      const first=s.tick===undefined;
      s.tick=t;
      // A late paint can cross a real pressure peak. On resuming inside
      // an existing recoil, never play the initial contact retroactively.
      if(p.study){
        for(let i=t<before?0:Math.max(t-6,before+1);i<=t;i++)
          bus.study?.(f,face,study[i],study[i-1],base+i);
        return;
      }
      if(key==='walk'){
        // A paw pose belongs to the painted drawing. Never reuse it for
        // skipped ticks, or move an audible foot while only lifting one.
        if(first&&before>=0&&!p.codexPaws){s.frame=before;walk(s,before,p,gait);}
        s.frame=base+t;walk(s,t,p,gait);
        return;
      }
      if(first&&key==='jump'&&before>0&&before<max){
        s.frame=before;(face===1?s.a:s.b).onGround=false;bus.versus(s);
      }
      // A late paint can cross a release or a lock. Bound the catch-up by
      // the viewer's 100 ms clock cap, never by the distance of a seek.
      const from=t<before?0:Math.max(t-6,first&&before===0?0:before+1);
      for(let i=from;i<=t;i++){
        s.frame=base+i;
        if(key==='jump')jump(s,i,max,p);else technique(s,i);
      }
    }
    return Object.freeze({stop,step});
  }
  root.CQC_CODEX_ECOUTE=Object.freeze({bind});
})(globalThis);
