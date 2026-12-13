/* A gesture is presentation only. The replay records its input edge, never
 * the text, timing state or any new action on the combatant. */
(function(root){
  'use strict';
  const matches=new WeakMap();
  const quiet=(s,p)=>s.phase==='fight'&&!s.finished&&p?.life>0&&p.onGround&&
    !(p.vx||p.attack||p.hit||p.blockstun||p.block||p.cool||p.crouch||p.buffs?.cloak);
  const interrupts=i=>i.left||i.right||i.down||i.jump||i.dash||i.guard||i.slot||i.teamAction||i.tech;
  function subtitle(p){return root.CQC_REPLIQUES[p?.f?.uid]||''}
  function age(s,p){
    const slot=matches.get(s)?.[p===s.a?0:1];
    if(!slot||slot.actor!==p||slot.round!==s.round||slot.start==null||!quiet(s,p))return null;
    const elapsed=s.frame-slot.start;
    return elapsed>=0&&elapsed<root.CQC_RITUELS_MATCH.tauntFrames?elapsed:null;
  }
  function step(s,inputs){
    if(!matches.has(s))matches.set(s,[{},{}]);
    const slots=matches.get(s);
    for(const [n,p] of [s.a,s.b].entries()){
      const slot=slots[n],i=inputs[n];
      const edge=i.taunt&&!slot.held;
      slot.held=!!i.taunt;
      if(slot.actor!==p||slot.round!==s.round){
        slot.actor=p;slot.round=s.round;slot.start=null;slot.ready=0;
      }
      if(!quiet(s,p)||interrupts(i)){
        slot.start=null;
      }else if(edge&&s.frame>=slot.ready&&subtitle(p)){
        slot.start=s.frame;
        slot.ready=s.frame+150;
      }
    }
  }
  function draw(c,s,reduced){
    for(const [n,p] of [s.a,s.b].entries()){
      const t=age(s,p);
      if(t===null)continue;
      // Letterboxed phones still render at 1280 × 720. Stack the two
      // captions so the smallest landscape view gets the entire line width.
      const narrow=Math.min(c.canvas.clientWidth,c.canvas.clientHeight*16/9)<850;
      const accent=n?'#eac392':'#b3eaca';
      const x=narrow?34:(n?698:34),y=narrow?86+n*63:91;
      const w=narrow?1212:548,h=narrow?54:42,indent=narrow?92:60;
      c.save();
      if(!reduced)c.globalAlpha*=Math.min(1,(t+1)/5,(root.CQC_RITUELS_MATCH.tauntFrames-t)/9);
      c.fillStyle='#061510ec';c.fillRect(x,y,w,h);
      c.fillStyle=accent;c.fillRect(x,y,narrow?6:3,h);
      c.textAlign='left';c.textBaseline='middle';
      c.font=narrow?'bold 32px ui-monospace,monospace':'bold 17px ui-monospace,monospace';
      c.fillText('J'+(n+1),x+16,y+h/2+1);
      c.fillRect(x+indent-15,y+10,2,h-20);
      c.fillStyle='#fff9df';c.font=narrow?'600 39px system-ui,sans-serif':'600 21px system-ui,sans-serif';
      c.fillText(subtitle(p),x+indent,y+h/2,w-indent-14);
      c.restore();
    }
  }
  // A player may have bound the new default keys to another action in v0.48.
  function restore(defaults,saved){
    const maps={p1:{...defaults.p1,...saved.p1},p2:{...defaults.p2,...saved.p2}};
    const used=new Set(Object.values(maps).flatMap(map=>Object.values(map)));
    for(const id of ['p1','p2']){
      if(saved[id].taunt)continue;
      const code=defaults[id].taunt;
      if(Object.values(saved).some(map=>Object.values(map).includes(code))){
        const free=Array.from('34567890',digit=>'Digit'+digit).find(key=>!used.has(key));
        maps[id].taunt=free||'';
        if(free)used.add(free);
      }
    }
    return maps;
  }
  root.CQC_PROVOCATION=Object.freeze({step,age,draw,restore});
})(globalThis);
