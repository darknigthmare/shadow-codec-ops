/* VEILBREAK · victory cut-ins. Detached from the combat engine and the campaign save. */
(function(root){
  'use strict';
  const fallback=new Map();
  function read(key){
    if(fallback.has(key))return fallback.get(key);
    try{return root.localStorage.getItem(key);}catch{return null;}
  }
  function write(key,value){
    fallback.set(key,String(value));
    try{root.localStorage.setItem(key,String(value));fallback.delete(key);}catch{/* Session choices still work. */}
  }
  const key=(agent,side)=>'cqc.veilbreak.final.v1.'+side+'.'+agent.id;
  function preference(agent,side){
    const value=read(key(agent,side));
    return value==='off'||agent.neutralisations.some(n=>n.id===value)?value:'rotate';
  }
  function plan(winner,opponent,index,side=0){
    const action=winner?.neutralisations?.[index];
    if(!action||!opponent)return null;
    return {winner,opponent,action,index,side,machine:opponent.visual?.kind==='machine'};
  }
  function choose(state,mode){
    if(mode==='training'||!state?.finished||![0,1].includes(state.winner))return null;
    const side=state.winner,agent=(side?state.b:state.a).f,foe=(side?state.a:state.b).f;
    if(!agent.neutralisations?.length)return null;
    const selected=preference(agent,side);
    if(selected==='off')return null;
    const actions=agent.neutralisations;
    if(selected!=='rotate')return plan(agent,foe,actions.findIndex(n=>n.id===selected),side);
    const cursor=key(agent,side)+'.next';
    const index=Math.max(0,actions.findIndex(n=>n.id===read(cursor)));
    write(cursor,actions[(index+1)%actions.length].id);
    return plan(agent,foe,index,side);
  }
  function selector(agent,side){
    const label=document.createElement('label'),menu=document.createElement('select');
    label.className='final-preference';
    label.append('Après la victoire',menu);
    menu.setAttribute('aria-label','Séquence de '+agent.name+' · J'+(side+1));
    menu.add(new Option('À tour de rôle','rotate'));
    for(const n of agent.neutralisations)menu.add(new Option(n.name,n.id));
    menu.add(new Option('Sans séquence','off'));
    menu.value=preference(agent,side);
    menu.onchange=()=>write(key(agent,side),menu.value);
    return label;
  }
  // Foreground material and the contact point of each of the thirty illustrations.
  const plates={
    vb_latch:       [['water',.76,.89],['paper',.82,.32],['wire',.66,.42]],
    vb_breakwater:  [['water',.45,.88],['shard',.65,.86],['wire',.46,.46]],
    vb_switchback:  [['water',.8,.86],['paper',.81,.16],['water',.67,.84]],
    vb_pale_current:[['arc',.79,.39],['halo',.33,.31],['arc',.6,.92]],
    vb_blind_ledger:[['paper',.54,.87],['shard',.61,.12],['seal',.43,.91]],
    vb_redline:     [['arc',.75,.55],['steam',.81,.34],['seal',.78,.85]],
    vb_stillwell:   [['halo',.75,.58],['steam',.74,.35],['pulse',.67,.73]],
    vb_rookglass:   [['shard',.69,.27],['shard',.78,.53],['paper',.66,.15]],
    vb_lockstep:    [['halo',.65,.17],['water',.52,.95],['water',.31,.91]],
    vb_morrow_6:    [['paper',.62,.39],['shard',.79,.65],['pulse',.59,.24]]
  };
  // The field report names the outcome against the actual last opponent.
  const reports={
    vb_latch:[
      ['Personne à terre, état stable','Châssis au sol'],
      ['Contrat de reprise annulé','Licence de reprise révoquée'],
      ['Quai sous contrôle','Unité consignée au quai']
    ],
    vb_breakwater:[
      ['Équipage hors de danger','Charge déposée sur le quai'],
      ['Responsable interpellé','Soute mise sous scellés'],
      ['Accostage autorisé','Plateforme à quai']
    ],
    vb_switchback:[
      ['Poursuite terminée','Convoi à l’arrêt'],
      ['Bordereau rejeté','Retour au dépôt'],
      ['Passage piéton dégagé','Voie de fret dégagée']
    ],
    vb_pale_current:[
      ['Interface déconnectée','Circuit isolé'],
      ['Essai clinique suspendu','Banc d’essai au repos'],
      ['Porteur hors de danger','Charge résiduelle nulle']
    ],
    vb_blind_ledger:[
      ['Reddition enregistrée','Matériel inventorié'],
      ['Témoignage consigné','Journal de bord archivé'],
      ['Déposition authentifiée','Pièce à conviction récupérée']
    ],
    vb_redline:[
      ['Pilote évacué','Alerte thermique levée'],
      ['Fin de la démonstration','Essai de charge suspendu'],
      ['Équipe à l’abri','Chaîne de montage à l’arrêt']
    ],
    vb_stillwell:[
      ['Patient en sécurité','Accès aux soins rétabli'],
      ['Couloir médical dégagé','Accès au dispensaire rouvert'],
      ['Constantes stables','Diagnostic achevé']
    ],
    vb_rookglass:[
      ['Témoin retrouvé','Dernière image sauvegardée'],
      ['Contact visuel perdu','Prise de vue interrompue'],
      ['Identité confirmée','Négatif versé au dossier']
    ],
    vb_lockstep:[
      ['Personnel rappelé','Autorisation suspendue'],
      ['Contrôle levé','Poste de contrôle fermé'],
      ['Dernier civil passé','Couloir de sortie libre']
    ],
    vb_morrow_6:[
      ['Engagement rompu','Droit de reprise annulé'],
      ['Identité restituée','Numéro de parc retiré'],
      ['Intégrité préservée','Composants préservés']
    ]
  };
  const cues=[['start',0],['contact',960],['release',2150]];
  const duration=3200;
  const unit=t=>Math.max(0,Math.min(1,t));
  // The key paths run along lines in the prints, from a chosen edge to the
  // point of action. Coordinates are percentages. Last two values give the
  // spread (px on the master) and the signed turn of the contact flourish.
  const paths={
    vb_latch:       [[41,14,68,31,146,.37], [26,88,84,86,98,-.25], [2,48,31,38,124,-.18]],
    vb_breakwater:  [[81,26,70,80,186,-.38],[45,7,48,69,126,.19], [98,13,64,28,186,.14]],
    vb_switchback:  [[3,69,27,105,171,-.28],[7,29,44,-13,102,-.67],[11,44,55,26,161,.41]],
    vb_pale_current:[[44,99,68,81,98,.39], [18,95,12,53,105,-.75],[18,74,40,103,158,.28]],
    vb_blind_ledger:[[96,78,79,97,128,.36], [0,38,16,-4,150,-.42], [58,27,58,77,102,.05]],
    vb_redline:     [[70,28,69,48,104,-.94],[14,89,79,68,131,-.4],[37,25,66,21,155,.12]],
    vb_stillwell:   [[13,77,48,96,102,-.65],[13,50,53,67,163,.52],[79,66,75,79,101,-.48]],
    vb_rookglass:   [[94,91,67,53,169,.61],[0,2,47,105,181,-.45],[42,37,49,12,116,-.18]],
    vb_lockstep:    [[96,10,75,25,127,-.89],[22,14,32,54,151,.21],[98,90,54,104,181,-.34]],
    vb_morrow_6:    [[14,35,34,72,168,.62],[92,25,69,43,116,-.73],[31,6,46,16,134,.86]]
  };
  const full=Math.PI*2;
  const out=t=>1-(1-unit(t))**3;
  const tint={water:'#94ecff',shard:'#b8e3ff',wire:'#e6c58e',arc:'#8ebaff',
    halo:'#ffdeb2',steam:'#bbcfd9',paper:'#ffc57b',seal:'#ff845e',pulse:'#98e6b3'};

  function path(ctx,points,color,alpha,width=0){
    ctx.globalAlpha=unit(alpha);
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();}
    else{ctx.closePath();ctx.fillStyle=color;ctx.fill();}
  }
  function shine(ctx,color,r,alpha){
    const fog=ctx.createRadialGradient(0,0,0,0,0,r);
    fog.addColorStop(0,color);fog.addColorStop(.24,color+'80');fog.addColorStop(1,color+'00');
    ctx.fillStyle=fog;ctx.globalAlpha=unit(alpha);ctx.fillRect(-r,-r,r*2,r*2);
  }

  // Draw three tapered strokes along each quadratic. Their tails separate
  // during the approach, meet at the contact, then disappear from the rear.
  function trace(ctx,route,x,y,age,ink){
    if(age<-.64||age>.23)return;
    const [sx,sy,cx,cy,spread,turn]=route,w=ctx.canvas.width/100,h=ctx.canvas.height/100;
    const head=unit((age+.64)/.64)**2,tail=unit((age+.36)/.59)**2;
    for(const k of [-1,1,0]){
      const a=[],b=[];
      for(let j=0;j<=21;j++){
        const s=j/21,t=tail+(head-tail)*s,u=1-t;
        const bend=spread*turn*k;
        const ax=sx*w,ay=sy*h,bx=cx*w-bend*.42,by=cy*h+bend;
        const px=u*u*ax+2*t*u*bx+t*t*x,py=u*u*ay+2*t*u*by+t*t*y;
        const dx=u*(bx-ax)+t*(x-bx),dy=u*(by-ay)+t*(y-by);
        const width=(k?1.5:5)*s*Math.sqrt(Math.max(0,1-s))*2.5/Math.max(1,Math.hypot(dx,dy));
        a.push(px-width*dy,py+width*dx);b.unshift(px+width*dy,py-width*dx);
      }
      path(ctx,a.concat(b),k?'#fff5db':ink,(k?.75:.63)*(1-tail));
      if(!k)path(ctx,a,'#fff5db',(1-tail)*.82,1.3);
    }
  }

  // Each material has its own changing contours. No scaling, shaking or
  // warping of the painted figure. Only the new foreground is animated.
  function flourish(ctx,kind,route,t,ink,cool){
    if(t<0||t>=1.15)return;
    const [, , , ,radius,turn]=route;
    const progress=out(t/.64),r=radius*(.07+.93*progress);
    const fade=(1-t/1.15)**1.35;
    const white='#fffdf0';
    shine(ctx,ink,Math.max(46,r),.72*fade);
    if(t<.25){
      ctx.save();ctx.rotate(turn*.2);
      const flash=(1-t/.25)**2,s=radius*(1.9-flash);
      path(ctx,[-s,0,-13,-3,0,-29,6,-3,s,0,8,2,0,26,-9,4],white,flash);
      shine(ctx,white,70,flash*.9);
      ctx.restore();
    }
    if(kind==='water'){
      // Two outward sheets of spray break into a fine fringe and fall back.
      for(const sign of [-1,1]){
        const edge=[0,0],lower=[];
        for(let i=1;i<=38;i++){
          const a=i/38;
          const x=a*r*1.35*sign;
          const foam=Math.sin(a*Math.PI)**.8;
          const y=foam*(r*(.11+.17*a+Math.max(0,Math.sin(i*2.7+sign))**8*.21+sign*turn*.23)-112*t*t);
          edge.push(x,-y);lower.unshift(x,-y*.38);
        }
        path(ctx,edge.concat(lower),ink,fade*.33);
        path(ctx,edge,white,fade*.74,1.6);
      }
    }else if(kind==='arc'){
      // Forks form and subside independently, with a bright, short core.
      for(let i=0;i<6;i++){
        const a=i*full/6+turn,s=1-Math.max(0,t-.23)*1.3;
        const line=[0,0];
        for(let j=1;j<=7;j++){
          const angle=a+.41*Math.sin(i*4+j*19+Math.floor(t*13));
          const d=r*j/8*(i%2?.68:1);
          line.push(Math.cos(angle)*d,Math.sin(angle)*d);
        }
        path(ctx,line,ink,fade*s*.55,5);path(ctx,line,white,fade*s,1.6);
      }
    }else if(kind==='paper'||kind==='shard'){
      // Paper curls around the print. Glass breaks into radial facets.
      for(let j=0;j<12;j++){
        ctx.save();ctx.rotate(j*2.4+turn*progress);
        const d=r*(.44+(j*17%11)/17);
        if(kind==='paper'){
          const y=Math.sin(t*7+j)*d*.28;
          path(ctx,[d*.32,0,d*.74,y,d*1.35,y*.56,d*.7,y*.71],j%3?ink:cool,fade*.64);
        }else{
          path(ctx,[d*t,-1,d,-d*.22,d*.88,4],ink,fade*.4);
          path(ctx,[d*t,-1,d,-d*.22,d*.67,-d*.1],white,fade*.8,1.4);
        }
        ctx.restore();
      }
    }else if(kind==='wire'){
      for(const sign of [-1,1]){
        const line=[];
        for(let j=0;j<=40;j++){
          const x=j/20-1;
          const y=(1-x*x)*Math.sin(x*5+turn*3-t*16)*r*.34*fade;
          line.push(x*r*2.25,y*sign-x*turn*r*2);
        }
        path(ctx,line,sign<0?white:ink,fade*.8,sign<0?1.2:3);
      }
    }else if(kind==='steam'){
      for(let i=0;i<7;i++){
        const x=Math.sin(i*2.4)*r*.59,y=-t*(48+i*17);
        ctx.save();ctx.translate(x,y);
        shine(ctx,white,r*(.42+.2*Math.cos(i)),fade*.24);
        ctx.rotate(turn*i+t);ctx.beginPath();ctx.arc(0,0,r*.39,1.1,3.8-.2*i);
        ctx.lineWidth=1.5;ctx.strokeStyle=ink;ctx.globalAlpha=.35*fade;ctx.stroke();ctx.restore();
      }
    }else if(kind==='seal'){
      ctx.save();ctx.rotate(-.07+turn*fade);
      for(let j=0;j<24;j++){
        ctx.rotate(full/24);
        const length=j%3?8:21;
        path(ctx,[r*.57,0,r*.57+length,0],j%3?ink:cool,fade,j%3?2:4);
      }
      ctx.restore();
    }else if(kind==='pulse'){
      const a=turn>0?-1:1;
      path(ctx,[-r*1.5,0,-r*.54,0,-r*.35,-r*.12*a,-r*.22,r*.06*a,-r*.1,-r*.39*a,
        3,r*.31*a,r*.22,-r*.1*a,r*.45,0,r*1.5,0],ink,fade,3.2);
    }else{
      // Open iris, alternating short and long reflections.
      for(let k=0;k<8;k++){
        ctx.save();ctx.rotate(k*full/8+turn*progress);
        path(ctx,[r*.45,0,r*(k%2?.76:1.04),-7,r*.62,3,r*.5,12],k%2?white:ink,fade*.57);
        ctx.restore();
      }
    }
  }
  function paint(ctx,shot,ms){
    const {winner,machine,index}=shot;
    const [material,x,y]=plates[winner.id][index],w=ctx.canvas.width,h=ctx.canvas.height;
    const originX=x*w,originY=y*h,age=(ms-960)/1000;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    const cool=machine?'#a2edeb':'#ffe6b7';
    ctx.globalCompositeOperation='lighter';
    // Ambient rain above the quay. Vary depth instead of moving a painted backdrop.
    for(let i=0;i<42;i++){
      const depth=.35+(i*19%41)/52;
      const s=(ms*.45*depth+(i*317)%h)%h;
      const a=(i*127+w-s*.19)%w;
      ctx.strokeStyle='#c9e6ef';ctx.globalAlpha=.16*depth;ctx.lineWidth=depth;
      ctx.beginPath();ctx.moveTo(a,s);ctx.lineTo(a-depth*3,s+depth*18);ctx.stroke();
    }
    const route=paths[winner.id][index];
    const ink=winner.id==='vb_redline'&&index===0?'#ff4924':tint[material];
    trace(ctx,route,originX,originY,age,ink);
    if(age>=0&&age<1.9){
      const arc=material==='arc',steam=material==='steam',water=material==='water';
      const sheet=material==='paper'||material==='shard';
      const ring=['halo','seal','pulse','wire'].includes(material);
      const points=water?88:sheet?30:steam?16:42;
      ctx.translate(originX,originY);
      flourish(ctx,material,route,age,ink,cool);
      // The machine verdict scatters bright, beveled service tabs. A short
      // ballistic drift leaves the rest of the view clear for the report.
      if(machine&&age<.82)for(let i=0;i<8;i++){
        const angle=i*2.39+route[5],size=route[4]*(1+i%3)*.65;
        const x=Math.cos(angle)*size*age,y=Math.sin(angle)*size*age+170*age*age;
        const fade=unit(1.3-age*1.6);
        ctx.save();ctx.translate(x,y);ctx.rotate(angle+age*(i%2?-6:4));
        path(ctx,[-8,-3,3,-3,8,2,8,4,-3,4],cool,fade*.76);
        path(ctx,[-6,-1,2,-1,5,2],cool,fade,1.3);
        ctx.restore();
      }
      if(ring||water){
        for(let k=0;k<3;k++){
          const t=unit((age-.11*k)/.97);
          if(t<=0||t>=1)continue;
          const radius=12+190*(1-(1-t)**2);
          ctx.strokeStyle=k?cool:ink;ctx.lineWidth=2.7-t*1.6;ctx.globalAlpha=(1-t)**1.5*.85;
          ctx.beginPath();ctx.ellipse(0,0,radius,radius*(water?.18:material==='wire'?.38:1),0,0,Math.PI*2);ctx.stroke();
        }
      }
      for(let i=0;i<points;i++){
        const d=((i*43+index*7)%89)/89;
        const t=age-i%7*.014;
        const life=(.57+d*.9)*(steam?1.27:1);
        if(t<=0||t>=life)continue;
        const angle=(i*2.39996+route[5]*3),power=90+d*route[4]*2.33;
        const vx=Math.cos(angle)*power;
        const vy=water?-Math.abs(Math.sin(angle))*power:Math.sin(angle)*power*.75;
        const gravity=steam?-36:water?710:sheet?260:160;
        const px=vx*t*(steam?.47:1),py=(steam?-100:vy)*t+gravity*t*t*.5;
        ctx.globalAlpha=unit((life-t)*2)*(.25+d*.52);
        ctx.strokeStyle=ctx.fillStyle=i%3?cool:ink;ctx.lineWidth=.8+d;
        if(steam){
          const radius=28+t*64;
          const haze=ctx.createRadialGradient(px,py,0,px,py,radius);
          haze.addColorStop(0,'#e1e9e71d');haze.addColorStop(1,'#e1e9e700');
          ctx.fillStyle=haze;ctx.fillRect(px-radius,py-radius,2*radius,2*radius);
        }else if(sheet){
          ctx.save();ctx.translate(px,py);ctx.rotate(angle+t*(2+i%8));ctx.scale(Math.cos(angle+t*6),1);
          ctx.beginPath();ctx.moveTo(-7,-3);ctx.lineTo(7,-3);ctx.lineTo(material==='paper'?7:-3,6);ctx.lineTo(-7,4);ctx.closePath();ctx.fill();
          ctx.restore();
        }else{
          ctx.beginPath();ctx.moveTo(px,py);
          if(arc)ctx.lineTo(px+9*Math.sin(i+ms/68),py-9);
          ctx.lineTo(px-vx*(arc?.067:.024),py-(vy+gravity*t)*(arc?.067:.024));ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  function create({assetURL,sound,reduced}){
    let current=null,dialog,ctx,ui;
    const find=key=>dialog.querySelector('.final-'+key);
    function done(notify){
      const job=current;
      if(!job)return;
      current=null;
      root.cancelAnimationFrame(job.animation);
      root.clearTimeout(job.limit);
      dialog.close();
      sound?.silence();
      if(notify)job.end();
    }
    function arm(job){
      // A stalled image/renderer must not trap a finished match.
      root.clearTimeout(job.limit);
      job.limit=root.setTimeout(()=>{if(current===job&&!job.paused)done(true);},5250-job.elapsed);
    }
    function hold(paused,automatic=false){
      const job=current;
      if(!job||paused===job.paused)return;
      job.paused=paused;
      job.automatic=automatic;
      ui.hold.setAttribute('aria-pressed',String(paused));
      ui.hold.title=paused?'Reprendre (P)':'Pause (P)';
      ui.hold.setAttribute('aria-label',paused?'Reprendre':'Pause');
      dialog.classList.toggle('paused',paused);
      if(paused){
        root.clearTimeout(job.limit);
        sound?.silence();
      }else{
        job.last=null;
        arm(job);
      }
    }
    function mount(){
      if(dialog)return;
      dialog=document.createElement('dialog');
      dialog.className='final-scene';
      dialog.setAttribute('aria-labelledby','final-heading');
      dialog.setAttribute('aria-describedby','final-summary');
      dialog.innerHTML='<div class="final-picture"><img alt="" class="final-art"><canvas aria-hidden="true" width="1152" height="648"></canvas></div>'+
        '<div class="final-top"><span class="final-side"></span><span class="final-number"></span></div>'+
        '<div class="final-strip"><img class="final-face" alt=""><div><span class="final-owner"></span><h2 id="final-heading"></h2></div></div>'+
        '<div class="final-report" id="final-summary" aria-live="polite"><img class="final-rival" alt=""><div><span class="final-target"></span><p class="final-line"></p></div></div>'+
        '<div class="final-curtain" aria-hidden="true"></div>'+
        '<div class="final-controls"><span class="final-hold" role="button" aria-keyshortcuts="P Space" tabindex="0"></span>'+
        '<button type="button" class="final-next">Passer <kbd>Échap</kbd></button></div>'+
        '<div class="final-rail" aria-hidden="true"><div class="final-track"></div></div>';
      document.body.append(dialog);
      ctx=dialog.querySelector('canvas').getContext('2d');
      ui=Object.fromEntries(['next','hold','track','art','picture','report','strip','curtain'].map(k=>[k,find(k)]));
      ui.next.onclick=()=>done(true);
      ui.hold.onclick=()=>{if(current)hold(!current.paused);};
      dialog.addEventListener('keydown',e=>{
        if(e.altKey||e.ctrlKey||e.metaKey||!current)return;
        if(!['Escape','KeyP','Space','Enter','NumpadEnter'].includes(e.code))return;
        e.preventDefault();e.stopPropagation();
        if(e.repeat)return;
        if(e.code==='Escape')done(true);
        else if(e.code==='KeyP'||e.code==='Space'||e.target===ui.hold)hold(!current.paused);
        else done(true);
      });
      dialog.addEventListener('cancel',e=>{e.preventDefault();done(true);});
      document.addEventListener('visibilitychange',()=>{
        if(document.hidden)hold(true,true);
        else if(current?.automatic)hold(false);
      });
      root.addEventListener('pagehide',()=>done(false));
    }
    function pad(job){
      let skip=false,pause=false;
      try{
        for(const p of root.navigator.getGamepads?.()||[]){
          if(!p)continue;
          skip=skip||p.buttons[0]?.pressed||p.buttons[1]?.pressed;
          pause=pause||p.buttons[9]?.pressed;
        }
      }catch{/* Embedded clients may restrict gamepad access. */}
      // A held confirm at the end of the round must not dismiss the sequence.
      if(skip&&!job.confirm){done(true);return;}
      if(pause&&!job.menu)hold(!job.paused);
      job.confirm=skip;job.menu=pause;
    }

    function compose(job){
      // One clock drives the iris, the artwork, the verdict and the cut back.
      // No independent CSS animations can overrun a paused frame.
      const t=job.elapsed,quiet=job.quiet;
      const enter=quiet?1:out(t/560),cut=quiet?0:unit((t-2920)/280)**2;
      const verdict=quiet?1:out((t-2150)/265);
      const reveal=quiet?1:out((t-40)/430);
      const focus=quiet?0:unit((t-730)/225)*(1-unit((t-1980)/170));
      const clip=(1-enter)*50;
      ui.picture.style.clipPath=clip?'polygon(0 '+(clip*.84)+'%,100% '+(clip*1.16)+'%,100% '+(100-clip*.84)+'%,0 '+(100-clip*1.16)+'%)':'none';
      ui.strip.style.transform='translateX('+(-58*(1-reveal))+'px)';
      ui.strip.style.opacity=String(reveal*(1-focus));
      ui.report.style.transform='translateX('+(-35*(1-verdict))+'px)';
      ui.report.style.opacity=String(verdict);
      ui.curtain.style.transform='translateX('+(-100+100*cut)+'%)';
      ui.track.style.transform='scaleX('+unit(t/duration)+')';
      if(!quiet&&ctx)paint(ctx,job.shot,t);
    }

    function play(shot,end=()=>{}){
      done(false);
      if(!shot?.action?.imageAsset||!plates[shot.winner.id]?.[shot.index]){end();return;}
      const {winner,opponent,index,action,machine}=shot;
      mount();
      const quiet=!!reduced(),job={shot,end,beat:0,animation:0,elapsed:0,loadTime:0,last:null,
        paused:false,quiet,confirm:true,menu:true};
      current=job;
      sound?.silence();
      dialog.dataset.beat='load';
      dialog.classList.toggle('still',quiet);
      dialog.classList.toggle('hardware',machine);
      dialog.classList.remove('paused');
      dialog.style.setProperty('--agent',winner.accent);
      const image=ui.art;
      image.hidden=true;
      image.src=assetURL(action.imageAsset);
      dialog.style.setProperty('--plate','url("'+image.src+'")');
      find('face').src=assetURL(winner.portrait);
      find('rival').src=assetURL(opponent.portrait);
      find('side').textContent=shot.preview?'DOSSIER DE TERRAIN':'VICTOIRE  /  J'+(shot.side+1);
      find('number').textContent='NACRE   /   0'+(index+1);
      find('owner').textContent=winner.name;
      dialog.querySelector('h2').textContent=action.name;
      find('target').textContent=opponent.name;
      find('line').textContent=reports[winner.id][index][machine?1:0];
      ui.hold.setAttribute('aria-pressed','false');
      ui.hold.setAttribute('aria-label','Pause');
      ui.hold.title='Pause (P)';
      ui.next.firstChild.nodeValue='Passer ';
      if(ctx)ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ui.curtain.style.transform='translateX(-100%)';
      ui.strip.style.opacity=ui.report.style.opacity='0';
      ui.track.style.transform='scaleX(0)';
      dialog.showModal();
      ui.next.focus({preventScroll:true});
      function frame(now){
        if(current!==job)return;
        pad(job);
        if(current!==job)return;
        job.animation=root.requestAnimationFrame(frame);
        if(job.paused)return;
        const delta=job.last===null?0:Math.max(0,now-job.last);
        job.last=now;
        if(image.hidden){
          job.loadTime+=delta;
          if(image.complete&&image.naturalWidth)image.hidden=false;
          else if(image.complete||job.loadTime>1550){done(true);return;}
          if(image.hidden)return;
        }else job.elapsed+=delta;
        const t=job.elapsed;
        if(t>=duration){done(true);return;}
        while(job.beat<cues.length&&cues[job.beat][1]<=t){
          const [name,when]=cues[job.beat++];
          dialog.dataset.beat=name;
          if(name==='release')ui.next.firstChild.nodeValue=shot.preview?'Fermer ':'Suite ';
          if(t-when<260)sound?.finalCue(winner.id,index,machine,name);
        }
        compose(job);
      }
      arm(job);
      if(document.hidden)hold(true,true);
      job.animation=root.requestAnimationFrame(frame);
    }
    return Object.freeze({play,get active(){return !!current;},cancel:()=>done(false),
      pause:()=>hold(true),resume:()=>hold(false),
      snapshot:()=>current?{id:current.shot.action.id,beat:dialog.dataset.beat,machine:current.shot.machine,
        ms:current.elapsed,paused:current.paused}:null});
  }
  root.VeilbreakFinale=Object.freeze({create,selector,plan,choose,plates,reports,cues,duration});
})(globalThis);
