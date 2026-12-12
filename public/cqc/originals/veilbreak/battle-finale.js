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
    const ink=winner.accent||cool;
    if(age>=0&&age<1.9){
      const arc=material==='arc',steam=material==='steam',water=material==='water';
      const sheet=material==='paper'||material==='shard';
      const ring=['halo','seal','pulse','wire'].includes(material);
      const points=water?88:sheet?30:steam?16:42;
      ctx.translate(originX,originY);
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
        const angle=(i*2.39996+index*1.42),power=120+d*330;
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
    let current=null,dialog,ctx;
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
    function mount(){
      if(dialog)return;
      dialog=document.createElement('dialog');
      dialog.className='final-scene';
      dialog.setAttribute('aria-labelledby','final-heading');
      dialog.innerHTML='<div class="final-picture"><img alt="" class="final-art"><canvas aria-hidden="true" width="1152" height="648"></canvas></div>'+
        '<div class="final-top"><span class="final-side"></span><span class="final-number"></span></div>'+
        '<div class="final-strip"><img class="final-face" alt=""><div><span class="final-owner"></span><h2 id="final-heading"></h2></div></div>'+
        '<div class="final-report"><img class="final-rival" alt=""><div><span class="final-target"></span><p class="final-line"></p></div></div>'+
        '<button type="button" class="final-next">Passer <kbd>Échap</kbd></button><div class="final-track"></div>';
      document.body.append(dialog);
      ctx=dialog.querySelector('canvas').getContext('2d');
      find('next').onclick=()=>done(true);
      dialog.addEventListener('cancel',e=>{e.preventDefault();done(true);});
      document.addEventListener('visibilitychange',()=>{if(document.hidden)done(true);});
      root.addEventListener('pagehide',()=>done(false));
    }
    function play(shot,end=()=>{}){
      done(false);
      if(!shot?.action.imageAsset||!plates[shot.winner.id]?.[shot.index]){end();return;}
      const {winner,opponent,index,action,machine}=shot;
      mount();
      const quiet=!!reduced(),job={shot,end,beat:0,animation:0,elapsed:0};
      current=job;
      sound?.silence();
      dialog.dataset.beat='load';
      dialog.classList.toggle('still',quiet);
      dialog.classList.toggle('hardware',machine);
      dialog.style.setProperty('--agent',winner.accent);
      const image=find('art');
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
      find('track').style.transform='scaleX(0)';
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      dialog.showModal();
      find('next').focus({preventScroll:true});
      const t0=root.performance.now();
      let previousButton=true;
      function frame(now){
        if(current!==job)return;
        // A held confirm at the end of the round must not dismiss the sequence.
        let pressed=false;
        try{
          pressed=Array.from(root.navigator.getGamepads?.()||[]).some(pad=>pad?.buttons[0]?.pressed||pad?.buttons[9]?.pressed);
        }catch{/* Embedded clients may restrict gamepad access. */}
        if(pressed&&!previousButton){done(true);return;}
        previousButton=pressed;
        if(job.start==null){
          if(image.complete&&image.naturalWidth)image.hidden=false;
          else if(image.complete||now-t0>1550){done(true);return;}
          if(image.hidden){job.animation=root.requestAnimationFrame(frame);return;}
          job.start=now;
        }
        const t=job.elapsed=now-job.start;
        if(t>=duration){done(true);return;}
        while(job.beat<cues.length&&cues[job.beat][1]<=t){
          const [name,when]=cues[job.beat++];
          dialog.dataset.beat=name;
          if(t-when<260)sound?.finalCue(winner.id,index,machine,name);
        }
        if(!quiet){
          find('track').style.transform='scaleX('+unit(t/duration)+')';
          paint(ctx,shot,t);
        }
        job.animation=root.requestAnimationFrame(frame);
      }
      job.limit=root.setTimeout(()=>{if(current===job)done(true);},5250);
      job.animation=root.requestAnimationFrame(frame);
    }
    return Object.freeze({play,get active(){return !!current;},cancel:()=>done(false),
      snapshot:()=>current?{id:current.shot.action.id,beat:dialog.dataset.beat,machine:current.shot.machine,ms:current.elapsed}:null});
  }
  root.VeilbreakFinale=Object.freeze({create,selector,plan,choose,plates,reports,cues,duration});
})(globalThis);
