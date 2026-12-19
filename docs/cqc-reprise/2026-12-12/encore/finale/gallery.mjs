// Exports a portable, offline viewer. No bundle enters public/ or the service worker.
import fs from 'node:fs';
import {resolve} from 'node:path';
const target = process.argv[2];
if (!target?.endsWith('.html')) throw Error('Specify an output .html path');
const read = path => fs.readFileSync(resolve('public/cqc',path));
const runtime = name => read('originals/veilbreak/battle-'+name).toString();
const data = JSON.parse(read('data/veilbreak-content.json'));
const paths = new Set();
const actor = ({id,name,realName,accent,portrait,visual,neutralisations}) => {
  paths.add(portrait);
  const actions=neutralisations?.map(({id,name,imageAsset})=>{
    paths.add(imageAsset);
    return {id,name,imageAsset};
  });
  return {id,name,realName,portrait,accent,visual:{kind:visual.kind},neutralisations:actions};
};
const agents=data.fighters.map(actor);
const machine=actor(data.bosses.find(m=>m.id==='vb_boss_stilt_04'));
if(paths.size!==41)throw Error('Missing portrait or victory plate');
const art=Object.fromEntries([...paths].map(path=>[path,'data:image/webp;base64,'+read(path).toString('base64')]));
const payload=JSON.stringify({agents,machine,art}).replaceAll('<','\\u003c');
fs.writeFileSync(target,`<!doctype html>
<html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>VEILBREAK · Les nuits de Nacre</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--a:#f2c887;--b:#839894;--ink:#071414;--paper:#f7f1df}
body{margin:0;background:radial-gradient(ellipse at 42% 0%,#1f3736,transparent 71%),#061010;color:var(--paper);font:500 16px/1.35 system-ui,sans-serif;min-height:100vh}
button{color:inherit;cursor:pointer;background:transparent;border:none;font:inherit;padding:0;touch-action:manipulation}
button:focus-visible{outline:2px solid #fff;outline-offset:3px}
main{width:min(94%,149vh,1680px);margin:auto;padding:2vh 0}
header,footer,.row,.stamp,.brand,nav,.frame,.meta{display:flex;align-items:center}
header,footer,.row,.meta{justify-content:space-between}
header{margin-bottom:2vh;gap:14px}
.brand{font-size:clamp(19px,2.4vw,36px);font-weight:920;letter-spacing:-.06em;gap:12px}
.brand svg{height:1em;fill:var(--a)}
.meta,.stamp,footer,.caps,.tools{font:650 clamp(10px,1vw,14px)/1.3 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.13em}
.stamp{gap:1em;color:#aac0bb}
.stamp::before{content:"";width:3.3em;height:1em;background:repeating-linear-gradient(115deg,#82938d 0 3px,transparent 3px 6px)}
.tools{display:flex;gap:9px}
.tools button,footer button{padding:9px 14px;min-height:42px;border:1px solid #536963;letter-spacing:inherit}
.tools button:hover,footer button:hover{border-color:var(--a)}
#lead{display:grid;grid-template-columns:2.26fr 1fr;border-block:1px solid #79908b73;background:#0d1d1c}
.poster{position:relative;min-width:0;isolation:isolate;overflow:hidden;aspect-ratio:16/9;align-self:stretch}
.poster>img,.poster::after{position:absolute;inset:0;height:100%;width:100%;object-fit:cover;z-index:-1}
.poster::after{content:"";background:linear-gradient(0deg,#020b0af0,transparent 56%),linear-gradient(120deg,#06161680,transparent 42%)}
.panel{position:absolute;bottom:7%;left:5%;right:5%}
.meta{color:var(--a);margin-bottom:9px;justify-content:start;gap:1em}
.meta::before{content:"";width:24px;border-top:2px solid}
h1{font-size:clamp(30px,min(4.5vw,7.6vh),78px);line-height:1;letter-spacing:-.06em;margin:0 0 .45em}
#play{padding:0 20px;min-height:46px;color:#0c1a18;background:var(--a);font-size:15px;font-weight:750;display:inline-flex;align-items:center;gap:14px}
#play:hover{background:#fff3dc}
#play::before{content:"";width:0;height:0;border-left:10px solid;border-block:6px solid transparent}
.runtime{color:#d6e2d9;margin-left:12px;font:14px ui-monospace,monospace}
aside{min-width:0;padding:clamp(14px,2vw,34px);display:flex;flex-direction:column;justify-content:center;gap:1.55vh}
aside h2{margin:0;font:900 clamp(21px,2.8vw,42px)/1 system-ui,sans-serif;letter-spacing:-.045em}
aside .caps{color:var(--a)}
#real{margin:4px 0 0;color:#a8bdb8;font-size:clamp(14px,1.3vw,20px)}
#choices{display:grid;gap:1vh}
.frame{width:100%;text-align:left;background:#112625;line-height:1.15;gap:10px;border-left:3px solid transparent;padding:8px;font-size:clamp(12px,1.18vw,20px)}
.frame[aria-pressed=true]{border-color:var(--a);color:var(--a);background:#253d36}
.frame:hover{background:#263f3e}
.frame img{width:31%;aspect-ratio:16/9;object-fit:cover}
.frame b{display:block;color:#a2bab4;font:11px ui-monospace,monospace;margin-bottom:4px}
nav{display:grid;grid-template-columns:1fr 1fr;border:1px solid #506760}
nav button{font:650 13px ui-monospace,monospace;min-height:42px}
nav button[aria-pressed=true]{background:#98d2c8;color:var(--ink)}
.row{margin:2.2vh auto 1.4vh;color:#dfe3d8;gap:14px}
.row::before{content:"";flex:1;order:1;border-top:1px solid #445d56}
#pos{order:2;color:#8aa79e}
#agents{display:grid;grid-template-columns:repeat(10,1fr);gap:clamp(4px,.6vw,11px)}
#agents button{position:relative;min-width:0;overflow:hidden;background:#18302e}
#agents img{width:100%;aspect-ratio:1.22;object-fit:cover;display:block;opacity:.76;filter:saturate(.6)}
#agents span{display:block;font:700 clamp(9px,.86vw,14px)/1 ui-monospace,monospace;letter-spacing:.015em;text-align:center;padding:9px 0}
#agents button[aria-pressed=true]{color:var(--ink);background:var(--a)}
#agents button[aria-pressed=true] img,#agents button:hover img{opacity:1;filter:none}
footer{color:#8faaa3;padding-top:1.7vh;letter-spacing:.07em}
@media(min-width:861px) and (max-height:650px){main{width:94%}.frame img{width:22%}}
@media(max-width:860px) and (orientation:portrait),(max-width:639px){
 main{width:94%;padding:14px 0}.stamp,.runtime,footer span:first-child{display:none}
 .brand{gap:6px}.tools button{padding:6px 9px;font-size:11px}.tools{gap:5px}
 #lead{grid-template-columns:1fr}.poster{aspect-ratio:16/10}
 aside{gap:12px;padding:13px 10px}aside>div:first-child{display:flex;justify-content:space-between;align-items:center}
 #real{margin:0}#choices{grid-template-columns:repeat(3,1fr);gap:6px}
 .frame{display:block;height:100%;padding:5px;border-left:0;border-bottom:3px solid transparent}
 .frame b{display:none}.frame img{width:100%;margin-bottom:4px;display:block}
 #agents{grid-template-columns:repeat(5,1fr)}#agents span{letter-spacing:-.03em;font-size:clamp(8px,2.12vw,12px);padding:7px 0}
 .row{margin:14px 0 8px}#play{font-size:13px;min-height:42px}
 h1{font-size:clamp(25px,7vw,47px)}footer{justify-content:end}
}
@media(min-width:640px) and (max-width:940px) and (orientation:landscape){
 main{width:96%;padding:8px 0}
 .stamp,footer span:first-child{display:none}
 header{margin-bottom:8px}
 #lead{grid-template-columns:1.9fr 1fr}
 .poster{aspect-ratio:auto}
 aside{padding:10px;gap:6px}
 aside>div:first-child{display:flex;justify-content:space-between;align-items:center}
 aside h2{font-size:17px}
 #real{font-size:12px}
 .frame{min-height:44px;padding:4px 6px}
 .frame b{display:none}
 #agents span{font-size:clamp(7.5px,1vw,10px)}
 footer{justify-content:end}
}
@media(max-width:400px){.brand svg{display:none}.brand{font-size:18px}.frame{font-size:11.5px}#agents span{min-height:28px;padding-block:4px}}
${runtime('finale.css')}
</style>
<body><main>
<header>
<div class="brand"><svg viewBox="0 0 36 32" aria-hidden="true"><path d="M0 0h8l10 19 10-19h8L18 32zm12 0h12l-6 11z"/></svg>VEILBREAK</div>
<div class="stamp">Les nuits de Nacre</div>
<div class="tools"><button id="sound" aria-label="Activer ou couper le son">Son</button><button id="zoom">Agrandir</button></div>
</header>
<section id="lead">
<div class="poster"><img id="image" alt=""><div class="panel">
<div class="meta" id="mark"></div>
<h1 aria-live="polite"></h1>
<button id="play">Voir la victoire</button><span class="runtime">3,2 s</span>
</div></div>
<aside>
<div><h2 id="name"></h2><p id="real"></p></div>
<div id="choices" aria-label="Séquences"></div>
<div class="caps">Adversaire</div>
<nav aria-label="Type d’adversaire"><button id="human">Agent</button><button id="mech">Machine</button></nav>
</aside>
</section>
<div class="row caps">Équipe de terrain<span id="pos"></span></div>
<div id="agents" aria-label="Agents"></div>
<footer><span>← → Agent &nbsp; / &nbsp; 1 2 3 Séquence &nbsp; / &nbsp; Espace Lecture</span><button id="next">AGENT SUIVANT →</button></footer>
</main>
<script>
${runtime('audio.js')}
${runtime('finale.js')}
const {agents,machine,art}=${payload};
const $=id=>document.getElementById(id);
const sound=VeilbreakAudio.create($('sound'));
const player=VeilbreakFinale.create({assetURL:key=>art[key],sound,reduced:()=>matchMedia('(prefers-reduced-motion: reduce)').matches});
let agent=0,index=0,mechanical=false;
function item(parent,title,img,action){
 const button=document.createElement('button');
 const icon=document.createElement('img'),label=document.createElement('span');
 icon.src=art[img];icon.alt='';label.textContent=title;
 button.append(icon,label);button.onclick=action;parent.append(button);
 return button;
}
agents.forEach((f,i)=>item($('agents'),f.name,f.portrait,()=>pick(i)));
function pick(n){
 agent=(n+agents.length)%agents.length;
 const f=agents[agent];
 $('name').textContent=f.name;$('real').textContent=f.realName;
 $('pos').textContent=String(agent+1).padStart(2,'0')+' / 10';
 Array.from($('agents').children).forEach((el,i)=>el.setAttribute('aria-pressed',i===agent));
 $('choices').replaceChildren();
 f.neutralisations.forEach((s,i)=>{
  const el=item($('choices'),s.name,s.imageAsset,()=>choose(i));
  el.className='frame';
  const num=document.createElement('b');num.textContent='0'+(i+1);
  el.querySelector('span').prepend(num);
 });
 choose(index);
}
function choose(n){
 index=n;
 const person=agents[agent],plate=person.neutralisations[index];
 $('mark').textContent=person.name+'   /   0'+(index+1);
 $('image').src=art[plate.imageAsset];document.querySelector('h1').textContent=plate.name;
 Array.from($('choices').children).forEach((el,i)=>el.setAttribute('aria-pressed',i===index));
}
function type(m){
 mechanical=m;
 $('mech').setAttribute('aria-pressed',m);
 $('human').setAttribute('aria-pressed',!m);
}
function play(){
 const rival=mechanical?machine:agents[(agent+1)%agents.length];
 sound.unlock();
 player.play({...VeilbreakFinale.plan(agents[agent],rival,index),preview:true});
}
$('mech').onclick=()=>type(true);$('human').onclick=()=>type(false);
$('play').onclick=play;$('next').onclick=()=>pick(agent+1);
$('zoom').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
 catch{$('zoom').hidden=true;}
};
if(!document.fullscreenEnabled)$('zoom').hidden=true;
document.addEventListener('fullscreenchange',()=>{$('zoom').textContent=document.fullscreenElement?'Réduire':'Agrandir';});
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||player.active||e.repeat)return;
 if(e.key==='ArrowRight')pick(agent+1);
 else if(e.key==='ArrowLeft')pick(agent-1);
 else if(['1','2','3'].includes(e.key))choose(Number(e.key)-1);
 else if(e.code==='Space'&&e.target.tagName!=='BUTTON')play();
 else return;
 e.preventDefault();
});
pick(0);type(false);
</script>
</body></html>`);
