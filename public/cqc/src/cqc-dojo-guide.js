/* Guided practice. Match state and input stay owned by the Versus engine. */
(function (root) {
  'use strict';
  function begin(trial, commands, previous) {
    const [from, to] = trial.route || [trial.slot];
    return {
      from, to, commands, step: 'ready', window: 0, remaining: 0,
      note: to ? 'Commencez par ' + commands[from] : trial.type === 'confirm' ? 'Touchez sans être bloqué' : 'Exécutez la technique',
      speed: previous?.speed || 1, clears: previous?.clears || 0, next: 0
    };
  }

  function prompt(g, step, note) {
    g.step = step;
    g.note = note;
    if (step !== 'open') g.remaining = 0;
  }

  // The exercise evaluator, including the signature bonus, is the sole judge
  // of success. A started follow-up and a confirmed impact are distinct.
  function tick(g, trial, s, input, previous, engine) {
    if (g.step === 'success') return;
    if (trial.done) {
      g.clears++;
      prompt(g, 'success', g.clears === 1 ? 'Exercice réussi' : 'Exercice réussi · ' + g.clears + ' fois');
      return;
    }
    const actor = s.a, attack = actor.attack, first = attack?.name === g.from;
    const events = s.events;
    let start, hit, linked, denied;
    for (let i = events.length - 1; i >= 0 && events[i].frame === s.frame; i--) {
      const e = events[i];
      if (e.actor !== actor.slot) continue;
      if (e.type === 'start') start = e;
      if (e.type === 'damage') hit = e;
      if (e.type === 'confirmCancel' && e.from === g.from && e.slot === g.to) linked = true;
      if (e.type === 'denied') denied = e;
    }
    if (linked) {
      g.next = attack?.id;
      prompt(g, 'second', 'Seconde commande reçue');
    } else if (start) {
      g.next = 0;
      g.window = 0;
      if (start.slot === g.from) prompt(g, 'first', g.to ? 'Attendez le contact' : 'Action en cours');
      else if (start.slot === g.to && g.step === 'late') prompt(g, 'late', 'Trop tard · recommencez');
      else prompt(g, 'retry', 'Repartez de ' + g.commands[g.from]);
    }
    if (denied) {
      prompt(g, 'retry', denied.why);
      return;
    }
    if (hit?.blocked && (hit.slot === g.from || (g.next && hit.slot === g.to))) {
      prompt(g, 'blocked', 'Garde adverse · recommencez');
      return;
    }
    if (g.next && hit?.slot === g.to && actor.cooldowns.signature > 0) {
      prompt(g, 'retry', 'Bonus en recharge · réessayez');
      g.next = 0;
      return;
    }
    if (first && g.to) {
      const remaining = engine.linkFramesLeft(actor, g.to);
      if (remaining > 0) {
        if (!g.window) g.window = remaining;
        g.remaining = remaining;
        prompt(g, 'open', 'Maintenant · ' + g.commands[g.to]);
        return;
      }
      if (input?.slot === g.to && !attack.hit && !attack.confirmed) {
        prompt(g, 'early', 'Trop tôt · attendez le contact');
      }
    }
    if (g.step === 'open') prompt(g, 'late', 'Trop tard · recommencez');
    if (previous?.name === g.from && !first && (g.step === 'early' || g.step === 'first')) {
      // Projectiles and devices may still land after the actor recovers.
      if (previous.def.kind === 'melee') prompt(g, 'miss', 'Hors de portée · rapprochez-vous');
      else prompt(g, 'wait', 'En attente de l’effet');
    }
    if (g.step === 'second' && g.next !== attack?.id) prompt(g, 'miss', 'Second impact manqué');
  }

  function attach(element, retry) {
    const field = key => element.querySelector('[data-guide="' + key + '"]');
    const title = field('title'), line = field('hint'), meter = field('meter');
    const speed = field('speed'), reset = field('reset');
    let active;
    const setText = (el, value) => { if (el.textContent !== value) el.textContent = value; };
    function show(g, trial) {
      if (element.dataset.step !== g.step) element.dataset.step = g.step;
      setText(line, g.note);
      const width = g.step === 'success' ? 100 : g.step === 'open' ? 100 * g.remaining / g.window : g.step === 'second' ? 50 : 0;
      const value = Math.round(width) + '%';
      if (meter.style.width !== value) meter.style.width = value;
      if (active !== g) {
        active = g;
        setText(title, trial.label);
        title.title = trial.label;
        element.hidden = false;
        setTempo();
      }
    }
    function setTempo() {
      const slow = active.speed < 1;
      speed.setAttribute('aria-pressed', String(slow));
      setText(speed, slow ? '× 0,5' : '× 1');
    }
    speed.onclick = () => {
      if (!active) return;
      active.speed = active.speed === 1 ? 0.5 : 1;
      setTempo();
    };
    reset.onclick = () => { if (active) retry(); };
    return {show, clear() { element.hidden = true; active = null; }};
  }
  root.CQC_DOJO_GUIDE = Object.freeze({begin, tick, attach});
})(globalThis);
