"""Build the portable French counter guide from observed VEILBREAK duels."""
from pathlib import Path
import base64
import json
import sys

root = Path(__file__).resolve().parents[1]
get = lambda f: json.loads((root / f).read_text(encoding="utf-8"))
normal = get("arena/openings.json")["sessions"]
quiet = get("arena/openings-reduced.json")["sessions"]
points = {
    "vb_boss_stilt_04": "Genou avant",
    "vb_boss_drydock_goliath": "Vérin chargé",
    "vb_boss_custodian_k8": "Collecteur central",
}


def observations(session):
    assert not session["errors"] and not session.get("failure")
    duel = session["qa"]["rounds"][0]
    hits = [h for g in duel["groups"] for h in g["impacts"] if h["slot"] != "heavy"]
    assert session["final"]["weakContacts"] == len(duel["phases"]) == len(hits) == 3
    phases = []
    for n, (step, hit) in enumerate(zip(duel["phases"], hits)):
        weak = step["weak"]
        assert step["phase"] == hit["phaseBefore"] == n
        assert hit["slot"] == ("low" if weak["index"] else "light") and hit["combo"] == 1
        phases.append(dict(action=weak["action"], bonus=weak["bonus"], damage=hit["lost"],
                           title=step["hud"]["name"].split(" / ")[-1]))
    return dict(name=duel["phases"][0]["hud"]["name"].split(" / ")[0],
                point=points[session["id"]], low=hits[0]["slot"] == "low", phases=phases)


data = []
for key in points:
    a, b = [observations(next(row for row in sessions if row["id"] == key))
            for sessions in (normal, quiet)]
    assert a == b
    picture = root / "arena" / (key + "-window.jpg")
    a["photo"] = "data:image/jpeg;base64," + base64.b64encode(picture.read_bytes()).decode()
    data.append(a)

html = """<!doctype html>
<html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>VEILBREAK · Les trois géantes</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--signal:#ffca74;--a:#9ee1d7;--edge:#37504e;--ink:#071414}
body{margin:0 auto;width:min(1240px,93%);background:radial-gradient(ellipse at 30% 0,#173433 0,transparent 65%),#061010;color:#e3eeeb;font:16px/1.5 system-ui,sans-serif;min-height:100vh;padding:clamp(14px,4vw,48px) 0}
header,footer,.line,nav{display:flex;align-items:center;justify-content:space-between;gap:12px}
header,footer,small{font:600 12px/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.11em;color:var(--a)}
header span{color:#c1ceca}
h1{font-size:clamp(2rem,4.7vw,4.4rem);line-height:1.04;letter-spacing:-.05em;margin:.4em 0}
h2{font-size:clamp(1.3rem,2.4vw,2.2rem);line-height:1.18;margin:5px 0 16px}
nav{border-block:1px solid var(--edge);gap:0}
button{border:none;background:none;cursor:pointer;color:#d4e4e0;font:700 clamp(12px,1.35vw,16px)/1.28 system-ui;min-height:52px;padding:12px 6px;flex:1}
button:hover{background:#ffffff10}
button:focus-visible{outline:2px solid white;outline-offset:-4px}
button[aria-pressed=true]{color:var(--ink);background:var(--a)}
main{display:grid;grid-template-columns:1.85fr 1fr;gap:clamp(16px,3vw,42px);align-items:start;margin:28px 0}
figure{margin:0}img{border:1px solid var(--edge);width:100%;height:auto;display:block}
figcaption{padding:10px 0;color:#acc3bf;font-size:14px}
#phases{margin:0 0 22px}#phases button[aria-pressed=true]{background:var(--signal)}
#hint{font-size:17px;margin:12px 0 22px}
kbd{border:1px solid #759b96;border-bottom-width:3px;display:inline-block;text-align:center;min-width:34px;padding:3px 8px;font:bold 17px/1.4 monospace;margin:0 2px;color:#edfffc}
#keys{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.line{margin:16px 0 0;border-top:1px solid var(--edge);padding-top:10px;justify-content:flex-start;gap:12%}
strong{font-size:clamp(24px,2.8vw,40px);font-variant-numeric:tabular-nums;color:var(--signal);display:block}
p{margin:10px 0;color:#c1d0cc}
#note{font-size:14px;line-height:1.55}
footer{padding-top:16px;border-top:1px solid var(--edge);font-size:11px;flex-wrap:wrap}
@media(max-width:850px){main{grid-template-columns:1fr;margin:15px 0;gap:8px}#phases{margin-bottom:14px}header{font-size:10px}#hint{font-size:16px}nav button{min-height:48px}figcaption{font-size:13px}}
</style>
<header>VEILBREAK <span>Guide de duel &nbsp; / &nbsp; 01–03</span></header>
<h1>Lire les géantes</h1>
<nav id="bosses" aria-label="Adversaire"></nav>
<main>
<figure><img id="photo" width="1366" height="768" alt=""><figcaption id="caption"></figcaption></figure>
<section>
<nav id="phases" aria-label="Vie restante de la machine"></nav>
<div aria-live="polite" aria-atomic="true">
<small id="phase"></small><h2 id="action"></h2>
<p id="hint"></p><div id="keys"></div>
<div class="line"><div><small>Bonus</small><strong id="bonus"></strong></div><div><small>Dégâts relevés</small><strong id="damage"></strong></div></div>
<p id="note"></p>
</div></section>
</main>
<footer><span>Versus local · Blind Ledger · Joueur 1</span><span id="counter"></span></footer>
<script>
const data=__DATA__, el=id=>document.getElementById(id);
let boss=0,phase=0;
function select(id,options,choose){
  options.forEach((text,i)=>{
    const button=document.createElement('button');
    button.textContent=text;
    button.addEventListener('click',()=>{choose(i);paint()});
    el(id).appendChild(button);
  });
}
function pressed(id,at){
  Array.from(el(id).children).forEach((b,n)=>b.setAttribute('aria-pressed',String(n===at)));
}
function paint(){
  const m=data[boss],n=m.phases[phase];
  pressed('bosses',boss);pressed('phases',phase);
  if(el('photo').dataset.name!==m.name){
    el('photo').src=m.photo;
    el('photo').dataset.name=m.name;
    el('photo').alt=m.name+' en duel. Le losange ambré indique le point faible.';
  }
  el('caption').textContent=m.point+' · Le losange indique la zone à surveiller. Capture de la première phase.';
  el('phase').textContent='0'+(phase+1)+' / '+n.title;
  el('action').textContent=n.action;
  el('hint').textContent='Attendez la fin de la manœuvre. Dès que le losange brille, '+(m.low?'frappez bas sur les appuis.':'touchez la coque avec un coup haut ou médian.');
  el('keys').innerHTML=m.low?'<kbd>S</kbd> + <kbd>J</kbd> Coup bas':'<kbd>J</kbd> Coup léger';
  el('bonus').textContent='+'+n.bonus+' %';
  el('damage').textContent=n.damage;
  el('note').textContent='Le bonus vaut pour la première riposte adaptée qui passe la garde.'+(!m.low&&phase===2?' Ici, les 18 % de la coque brisée s’ajoutent aux 20 % de l’ouverture.':' Les dégâts correspondent à un coup isolé de Blind Ledger.');
  el('counter').textContent=m.name+' · Phase '+(phase+1)+' / 3';
}
select('bosses',data.map(d=>d.name),i=>{boss=i});
select('phases',['Départ','Vie ≤ 67 %','Vie ≤ 34 %'],i=>{phase=i});
paint();
</script></html>"""
Path(sys.argv[1]).write_text(html.replace("__DATA__", json.dumps(data, ensure_ascii=False).replace("<", r"\u003c")), encoding="utf-8")
