/* VEILBREAK · Ressac, an optional, through-composed 24-bar epilogue in 3/4.
   The reader alone authorises the chapter. This player never touches its save. */
(function(root) {
  'use strict';
  const button = root.document.getElementById('storyMusicButton');
  const dialog = root.document.getElementById('storyDialog');
  const battle = root.document.getElementById('battleOverlay');
  const Context = root.AudioContext || root.webkitAudioContext;
  const PROFILE = 'cqc-v044-profile', eighth = 30/76, bar = 6*eighth;
  // A minor-coloured descent answers the arena's D-F-A. At the two suspended
  // cadences, the agent answers in three notes before the final D major chord.
  const answers = new Map([
    ['vb_latch',[62,69,64]], ['vb_breakwater',[57,62,69]],
    ['vb_switchback',[69,64,69]], ['vb_pale_current',[74,69,64]],
    ['vb_blind_ledger',[64,62,57]], ['vb_redline',[62,64,74]],
    ['vb_stillwell',[64,69,62]], ['vb_rookglass',[69,62,64]],
    ['vb_lockstep',[57,64,62]], ['vb_morrow_6',[74,64,62]]
  ]);
  const chords = {
    d:[38,53,57,62], b:[34,50,53,57], f:[41,48,57,60],
    c:[36,52,55,60], g:[31,50,58,65], a:[33,49,55,64],
    m:[33,48,55,64], s:[38,52,57,62], D:[38,54,57,62]
  };
  const harmony = 'dbfcgads' + 'bcfmgdba' + 'dfbgassD';
  // Eighth-note position, pitch, and length. Empty bars leave the theme to
  // the low strings, or to the individual three-note answer.
  const line = [
    [[0,69,2],[2,65,1],[3,62,3]], [[0,65,4],[5,62,1]],
    [[0,60,2],[2,65,2],[4,69,2]], [[0,67,5]],
    [[1,62,1],[2,67,2],[4,70,2]], [[0,69,3],[3,64,2],[5,61,1]],
    [[0,62,5]], [],
    [[0,70,3],[3,69,1],[4,65,2]], [[0,67,3],[3,64,2],[5,67,1]],
    [[0,69,2],[2,72,3],[5,69,1]], [[0,64,4]],
    [[0,67,2],[2,70,1],[3,74,3]], [[0,72,2],[2,69,2],[4,65,2]],
    [[0,62,2],[2,65,2],[4,70,2]], [[0,69,3],[3,64,2],[5,61,1]],
    [[0,69,2],[2,65,1],[3,62,3]], [[1,60,2],[3,65,3]],
    [[0,62,2],[2,65,2],[4,69,2]], [[0,67,4],[4,62,2]],
    [[0,64,3],[3,61,3]], [[0,62,5]], [], [[0,66,2],[2,69,2],[4,74,6]]
  ];
  const duration = bar*line.length+3.05;

  function score(ctx,agent) {
    const out=ctx.createGain(), echo=ctx.createDelay(1), air=ctx.createGain();
    out.gain.value=0;
    out.connect(ctx.destination);
    echo.delayTime.value=eighth*1.5;
    air.gain.value=.18;
    echo.connect(air);
    air.connect(out);
    function instrument(pan,partials,attack,decay,wet) {
      const strip=ctx.createStereoPanner?.() || ctx.createGain();
      if (strip.pan) strip.pan.value=pan;
      strip.connect(out);
      if (wet) strip.connect(echo);
      const wave=ctx.createPeriodicWave(new Float32Array(partials.length+1),Float32Array.of(0,...partials));
      return {strip,wave,attack,decay};
    }
    const piano=instrument(-.1,[1,.38,.16,.12,.04,.027,.02],.008,.038,true);
    const chime=instrument(.42,[1,.12,.25,0,.07,0,.04],.012,.025,true);
    const bow=instrument(-.35,[1,.26,.18,.075,.05,.024],.36,.62,false);
    const cello=instrument(.07,[1,.5,.18,.065,.036],.12,.33,false);
    function note(voice,key,t,len,level) {
      const src=ctx.createOscillator(), amp=ctx.createGain(), end=t+len;
      src.setPeriodicWave(voice.wave);
      src.frequency.value=440*2**((key-69)/12);
      amp.gain.setValueAtTime(0,t);
      amp.gain.linearRampToValueAtTime(level,t+voice.attack);
      amp.gain.exponentialRampToValueAtTime(level*voice.decay,end);
      amp.gain.linearRampToValueAtTime(0,end+.17);
      src.connect(amp);
      amp.connect(voice.strip);
      src.onended=()=>{ src.disconnect(); amp.disconnect(); };
      src.start(t);
      src.stop(end+.18);
    }
    function measure(i,t) {
      const keys=chords[harmony[i]], last=i===23, central=i>=8 && i<16;
      const length=last ? bar+1.6 : bar-.07;
      note(cello,keys[0],t,length,.124);
      note(bow,keys[1]-.045,t+.015,length,.078);
      note(bow,keys[2]+.045,t+.065,length,.073);
      if (i===7 || i===22) {
        answers.get(agent).forEach((key,n)=>note(chime,key+(i===7?0:12),t+2*n*eighth,1.56,.156));
      } else {
        for (const [pos,key,len] of line[i]) {
          note(piano,key,t+pos*eighth,len*eighth+.5,.215);
          if (central && pos===0) note(chime,key+12,t+.032,1.24,.061);
        }
      }
      if (!last && i!==22) {
        const pattern=central?[1,2,3,2,1,2]:[1,2,3];
        pattern.forEach((v,n)=>note(chime,keys[v],t+n*eighth*(central?1:2)+.028,1.04,.071));
      }
    }
    return {out,measure};
  }

  let agent=null, current=null, volume=0, supported=!!Context, disposed=false;
  function paint() {
    if (!button) return;
    button.hidden=!agent;
    button.disabled=!supported || !volume;
    button.setAttribute('aria-pressed',String(!!current));
    button.textContent=current?'Couper le thème':'Écouter le thème';
    button.title=!supported?'Musique indisponible sur cet appareil':
      !volume?'Volume à zéro dans les options CQC':'Ressac · Épilogue de VEILBREAK';
  }
  function stop() {
    const session=current;
    current=null;
    if (session) {
      root.clearInterval(session.timer);
      session.mix?.out.disconnect();
      session.ctx.close().catch(()=>{});
    }
    paint();
  }
  function close() { agent=null; stop(); }
  function refresh() {
    let settings;
    try { settings=JSON.parse(root.localStorage.getItem(PROFILE))?.settings; } catch { /* Optional. */ }
    const percent=(n,fallback)=>Number.isFinite(n)?Math.max(0,Math.min(100,n)):fallback;
    volume=percent(settings?.masterVolume,80)*percent(settings?.musicVolume,65)/10000;
    if (!volume) stop();
    else if (current?.mix) current.mix.out.gain.setTargetAtTime(volume,current.ctx.currentTime,.018);
    paint();
  }
  function readable() {
    return agent && !disposed && dialog?.open && !root.document.hidden && (!battle || battle.hidden);
  }
  function fail(session) {
    if (current!==session) return;
    supported=false;
    stop();
  }
  function begin(session) {
    if (current!==session) return;
    if (!readable()) { stop(); return; }
    const ctx=session.ctx;
    session.mix=score(ctx,agent);
    session.mix.out.gain.setTargetAtTime(volume,ctx.currentTime,.014);
    const first=ctx.currentTime+.04;
    let index=0;
    function next() {
      if (current!==session) return;
      const now=ctx.currentTime;
      if (!readable() || now>=first+duration) { stop(); return; }
      // Schedule at most the next bar. Never compress old measures into a
      // burst if a device was interrupted or the main thread fell behind.
      try {
        while (index<line.length && first+index*bar<now+.8) {
          const at=first+index*bar;
          if (at>=now) session.mix.measure(index,at);
          index++;
        }
      } catch { fail(session); }
    }
    session.timer=root.setInterval(next,180);
    next();
  }
  function toggle() {
    if (current) { stop(); return; }
    if (!supported || !volume || !readable()) return;
    try {
      const session=current={ctx:new Context({latencyHint:'playback'})};
      paint();
      session.ctx.resume().then(()=>begin(session)).catch(()=>fail(session));
    } catch { fail(current); }
  }
  function open(id) {
    if (disposed) return;
    stop();
    agent=answers.has(id)?id:null;
    refresh();
  }
  button?.addEventListener('click',toggle);
  dialog?.addEventListener('close',()=>{ if (!dialog.open) close(); });
  root.document.addEventListener('visibilitychange',()=>{ if (root.document.hidden) stop(); });
  root.addEventListener('pagehide',e=>{
    if (e.persisted) stop();
    else { disposed=true; close(); }
  });
  root.addEventListener('storage',e=>{ if (!e.key || e.key===PROFILE) refresh(); });
  if (battle && root.MutationObserver) {
    new root.MutationObserver(()=>{ if (!battle.hidden) close(); }).observe(battle,{attributes:true,attributeFilter:['hidden']});
  }
  paint();
  root.VeilbreakStoryMusic=Object.freeze({
    open,close,
    snapshot:()=>({agent,enabled:supported && volume>0,playing:!!current,context:current?.ctx.state||'idle',duration,volume})
  });
})(globalThis);
