// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-13/complements/gallery.cjs [output.html] [--check]
// The proof and the exact game frames are the only source material.
// These source rectangles are pinned so that rebuilding does not depend on temporary files.
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const sharp=require('sharp');
sharp.cache(false);
sharp.concurrency(1);
const root=resolve(__dirname,'../../../..');
const output=resolve(process.argv.slice(2).find(s=>!s.startsWith('--'))||'CQC-Galerie-complements-20261213.html');
const originals={
  "core__mistral":["public/cqc/assets/combat-sprites-pass18/core__mistral/right-v1.png",[28,21,262,321],"002538032365c893d1173db6c466f5e1e95bf915c43f444e3e0194ecd65f5a8e"],
  "roster51__volgin_delta":["public/cqc/assets/combat-sprites-pass18/roster51__volgin_delta/right-v1.png",[78,0,142,331],"b612cc5f3cbbf28b283ab5c7181cbc47120c4ab02efce2ce791ce9ec916590ac"],
  "archive__naked_delta":["public/cqc/assets/combat-sprites-pass18/archive__naked_delta/right-v1.png",[94,13,135,326],"83dcdd149a80c265e89b4a693b158efcf0902de60deaefce59ef93590bcc7131"],
  "archive__snake_nes":["public/cqc/assets/combat-sprites-pass18/archive__snake_nes/right-v1.png",[54,32,183,343],"c22fd11eb9cc4cb88a1922e3786644ef7e087c902e9d1c1f5b04505a5cbba5b9"],
  "core__snake_mg2":["public/cqc/assets/combat-sprites-pass18/core__snake_mg2/right-v1.png",[73,43,175,322],"8ef8268753ad50e983d2a640132136bf8aa1f6cf3cf7fd86e0ac9815d72c4fbb"],
  "core__raiden_mgs2":["public/cqc/assets/combat-sprites/core__raiden_mgs2/a-right-v1.png",[107,16,219,357],"96ef82a78009cf1f0dce872be45efa4d5471996d858fc0f12c45fa62ed31e88b"],
  "archive__snake_tts":["public/cqc/assets/combat-sprites-pass18/archive__snake_tts/right-v1.png",[99,17,156,347],"81bb990fdf87a8f84390567bc992ce5bf5a5675ba567ad6e95f53a87bc497f6b"],
  "core__kaz_pw":["public/cqc/assets/combat-sprites-pass18/core__kaz_pw/right-v1.png",[80,10,163,351],"dbdc55a715e663de70a2ee77f0a10d2ec8225d048d79a31b8c70f48bfde4810c"],
  "completion44__diamond_dogs_scout_44":["public/cqc/assets/combat-sprites-pass18/completion44__diamond_dogs_scout_44/right-v1.png",[92,9,180,317],"d962c29a17ec5cb9ef3783ddf2ceb412b4da5aa18334c39d5941486296191225"],
  "core__quiet":["public/cqc/assets/combat-sprites/core__quiet/a-right-v1.png",[86,3,165,396],"fa9a9b1ef18731cd1b94f58d2c708acb052856b2291cdf8b9c7aef555042e13b"],
  "completion44__msf_soldier_44":["public/cqc/assets/combat-sprites-pass18/completion44__msf_soldier_44/right-v1.png",[73,3,207,322],"1f9407335d6f5fe84f82adc02c3b919eb957638773a9f692da67557658f3bced"],
  "core__amanda_pw":["public/cqc/assets/combat-sprites-pass18/core__amanda_pw/right-v1.png",[65,1,197,347],"43811dfaab49a0d736400256927e30c30ed22e17dbddc0c5c2f8e9f3dd2949f5"],
  "core__snake_acid2":["public/cqc/assets/combat-sprites-pass18/core__snake_acid2/right-v1.png",[72,14,191,296],"a7e3e38f0c400ff60e431838ab8436d11417a3a79d2dc92cb6918c9054e4c7cf"],
  "core__old_snake":["public/cqc/assets/combat-sprites/core__old_snake/a-right-v1.png",[134,0,149,387],"5a8cc41ddc1183135ef55d961d0e0d82bd552fbdd7aeb5f0f32abcc9a50feea5"],
  "archive__xof_hospital_1984":["public/cqc/assets/combat-sprites-xof-1984/right.png",[268,43,567,1459],"325d1f22246b7ca211762b413fac0196bf40be9bd463de523e2238eba4f56e8f"]
};
// Group by release, keeping incarnations in their own episodes.
const episodes=[
  [1987,'Metal Gear · NES',['archive__snake_nes']],
  [1990,'Metal Gear 2 · Solid Snake',['core__snake_mg2']],
  [2001,'Metal Gear Solid 2',['core__raiden_mgs2']],
  [2004,'Metal Gear Solid · The Twin Snakes',['archive__snake_tts']],
  [2005,'Metal Gear AC!D 2',['core__snake_acid2']],
  [2008,'Metal Gear Solid 4 · Guns of the Patriots',['core__old_snake']],
  [2010,'Metal Gear Solid · Peace Walker',['core__kaz_pw','core__amanda_pw','completion44__msf_soldier_44']],
  [2013,'Metal Gear Rising · Revengeance',['core__mistral']],
  [2015,'Metal Gear Solid V · The Phantom Pain',['core__quiet','completion44__diamond_dogs_scout_44','archive__xof_hospital_1984']],
  [2018,'Metal Gear Survive',[]],
  [2025,'Metal Gear Solid Δ · Snake Eater',['archive__naked_delta','roster51__volgin_delta']]
];
const digest=data=>createHash('sha256').update(data).digest('hex');
async function page(path,hash){
  assert(path.startsWith('public/cqc/assets/')&&!path.includes('..')&&path.endsWith('.png'));
  const bytes=fs.readFileSync(join(root,path));
  assert.equal(digest(bytes),hash,path);
  return sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
}
async function frame(sheet,rect,expected){
  const [x,y,w,h]=rect;
  const {data,info}=sheet;
  assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=info.width&&y+h<=info.height&&info.channels===4);
  const pixels=Buffer.alloc(w*h*4);
  for(let i=0;i<h;i++){
    const start=4*((y+i)*info.width+x);
    data.copy(pixels,i*w*4,start,start+w*4);
  }
  if(expected)assert.equal(digest(pixels),expected);
  const png=await sharp(pixels,{raw:{width:w,height:h,channels:4}}).png({adaptiveFiltering:true}).toBuffer();
  return {w,h,img:'data:image/png;base64,'+png.toString('base64')};
}
async function generate(){
  const proof=JSON.parse(fs.readFileSync(join(__dirname,'complement-proof.json'),'utf8'));
  const rows=[],reference={},seen=new Set();
  assert.equal(proof.count,proof.poses.length);
  for(const file of proof.pages){
    const sheet=await page('public/cqc/'+file.file,file.sha256);
    assert.equal(sheet.info.width,file.width);
    assert.equal(sheet.info.height,file.height);
    for(const pose of proof.poses.filter(r=>r.file===file.file)){
      const {uid,id,name,label,x,y,w,h,origin}=pose;
      assert.equal(pose.sha256,file.sha256);
      assert(!seen.has(uid+'|'+id));
      seen.add(uid+'|'+id);
      const virgil=/virgil/i.test(uid+' '+name);
      const episode=episodes.findIndex(([year,,uids])=>virgil?year===2018:uids.includes(uid));
      assert(episode>=0,'Unknown episode for '+uid);
      assert(['invented','official'].includes(origin));
      const view=await frame(sheet,[x,y,w,h],pose.rgba);
      if(pose.clipPolygon){
        // Clip at presentation time. No cropped frame pixels are repainted.
        view.mask='polygon('+pose.clipPolygon.map(([a,b])=>100*a+'% '+100*b+'%').join(',')+')';
      }
      rows.push({uid,name,label,episode,kind:origin==='invented'?'OC':'Adaptation',view});
      if(!virgil&&!reference[uid]){
        const source=originals[uid];
        assert(source,'Missing original for '+uid);
        const [path,rect,hash]=source;
        reference[uid]=await frame(await page(path,hash),rect);
      }
    }
  }
  assert.equal(rows.length,proof.count);
  const collator=new Intl.Collator('fr',{numeric:true});
  rows.sort((a,b)=>a.episode-b.episode||collator.compare(a.name,b.name)||collator.compare(a.label,b.label));
  const payload={episodes:episodes.map(([year,label])=>[year,label]),rows,reference};
  const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#070e13"><title>CQC Versus · Les tenues par épisode</title><style>'+css+'</style></head><body>'+markup+
    '<script>('+display.toString()+')('+JSON.stringify(payload).replaceAll('<','\\u003c')+');</script></body></html>';
  const bytes=Buffer.byteLength(html);
  console.log(rows.length,'tenues,',Object.keys(reference).length,'originaux,',(bytes/1048576).toFixed(2),'Mio');
  assert(bytes<28*1048576);
  fs.writeFileSync(output,html);
}
const markup=`
<header><div class="brand"><strong>CQC <i>VERSUS</i></strong><span>Vestiaire</span></div><small id="stats"></small></header>
<main>
  <aside>
    <h1>Tenues par épisode</h1>
    <div id="filter" role="group" aria-label="Origine des tenues">
      <button data-kind="" aria-pressed="true">Toutes</button>
      <button data-kind="Adaptation" aria-pressed="false">Adaptations</button>
      <button data-kind="OC" aria-pressed="false">OC</button>
    </div>
    <nav id="archive" aria-label="Tenues par épisode"></nav>
    <select id="chooser" aria-label="Choisir un épisode et une tenue"></select>
  </aside>
  <article>
    <div class="intro">
      <div aria-live="polite" aria-atomic="true">
        <div id="game"></div>
        <h2 id="fighter"></h2>
        <p id="label"></p>
      </div>
      <div class="pages">
        <button id="prev" aria-label="Tenue précédente">←</button>
        <span id="position"></span>
        <button id="next" aria-label="Tenue suivante">→</button>
      </div>
    </div>
    <section class="viewer" data-mode="pair" aria-label="Aperçu des tenues">
      <div class="scene">
        <div class="layer left" id="baseLayer">
          <div class="stage"><img id="baseImage" alt=""></div>
          <span class="tag">Original</span>
        </div>
        <div class="layer right">
          <div class="stage"><img id="newImage" alt=""></div>
          <span class="tag" id="newTag"></span>
        </div>
        <div class="seam" aria-hidden="true"></div>
        <input type="range" id="reveal" min="0" max="100" step="1" value="50" aria-label="Part visible de la tenue d’origine">
      </div>
      <div class="tools">
        <div id="compare" role="group" aria-label="Mode de comparaison">
          <button data-mode="pair" aria-pressed="true">Côte à côte</button>
          <button data-mode="split" aria-pressed="false">Curseur</button>
          <button data-mode="solo" aria-pressed="false">Tenue seule</button>
        </div>
        <p id="notice"></p>
      </div>
    </section>
    <p class="legend">Les adaptations s’inspirent des tenues des jeux. Les OC sont des créations de CQC. L’original correspond à la tenue de base de cette incarnation dans CQC.</p>
  </article>
</main>`;
const css=`
:root{color-scheme:dark;--line:#30414e;--gold:#f3d486;--muted:#afbfcb;--mono:ui-monospace,Consolas,monospace;font:16px/1.4 "Segoe UI",Arial,sans-serif;background:#070d13;color:#f1f4f6}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 75% 33%,#152933,transparent 65%);min-height:100vh}
button,select,input{font:inherit;cursor:pointer;color:inherit;accent-color:var(--gold)}
button,select{border:1px solid var(--line);background:#101b24;border-radius:4px;padding:8px 14px;min-height:42px}
button:hover,select:hover{color:var(--gold);border-color:var(--gold)}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
h1,h2,p{margin:0}
[hidden]{display:none!important}
header,.brand,.intro,.pages,#filter,#compare,.tools{display:flex;align-items:center;gap:14px}
header,.intro,.tools{justify-content:space-between}
header{height:68px;padding:0 clamp(18px,3.8vw,64px);background:#050b11b3;border-bottom:1px solid var(--line)}
.brand strong{font-style:italic;font-size:1.6rem;font-weight:950;letter-spacing:-.06em}
.brand i,#game,.right .tag{color:var(--gold)}
.brand span,.tag,#game,#position,#stats{font:700 .72rem/1.4 var(--mono);letter-spacing:.095em;text-transform:uppercase}
.brand span,#stats{color:var(--muted)}
.brand span{border-left:1px solid var(--line);padding:3px 0 3px 15px}
main{display:grid;grid-template-columns:minmax(278px,25%) minmax(0,1fr);gap:clamp(22px,3vw,56px);max-width:1890px;margin:auto;height:calc(100dvh - 68px);min-height:620px;padding:clamp(22px,3vh,48px) clamp(18px,3.8vw,64px)}
aside,article,.viewer{display:flex;flex-direction:column;min-height:0}
aside,article{gap:18px}
h1{font-size:clamp(1.2rem,1.7vw,1.7rem);letter-spacing:-.04em;line-height:1.1}
#filter,#compare{gap:3px;background:#070f15;border:1px solid var(--line);padding:3px;border-radius:5px}
#filter button,#compare button{flex:1;white-space:nowrap;font-size:.86rem;font-weight:650;line-height:1.2;background:none;border:0;min-height:35px;padding:8px 10px}
#filter [aria-pressed=true],#compare [aria-pressed=true]{background:var(--gold);color:#131c21}
#chooser{display:none}
nav{overflow:auto;scrollbar-width:thin;scrollbar-color:#4d626e #111b23;overscroll-behavior:contain;padding-right:10px;flex:1}
nav h3{display:flex;align-items:baseline;gap:10px;font-size:.8rem;line-height:1.3;color:#bad0dc;margin:24px 0 9px;letter-spacing:.015em}
nav h3:first-child{margin-top:2px}
nav h3 em{font:600 .73rem var(--mono);color:#93ded4}
.entry{width:100%;display:grid;grid-template-columns:44px minmax(0,1fr);align-items:center;gap:10px;text-align:left;border-radius:2px;padding:5px 12px 5px 6px;background:#101c25;border:1px solid #263a48;margin-bottom:5px}
.entry:focus-visible{outline-offset:-3px}
.entry img{width:44px;height:56px;object-fit:contain}
.entry strong{font-size:.82rem;letter-spacing:.01em;display:block}
.entry small{display:block;font-size:.8rem;line-height:1.28;color:var(--muted);margin-top:3px}
.entry[aria-current=true]{background:linear-gradient(93deg,#3c382a,#22231e);border-color:#8b7848;box-shadow:inset 3px 0 var(--gold)}
.entry[aria-current=true] strong{color:var(--gold)}
.entry[aria-current=true] small{color:#f2ebd8}
.intro{min-height:96px}
h2{font-size:clamp(1.7rem,2.7vw,3rem);line-height:1.05;letter-spacing:-.042em;margin:5px 0 7px;text-wrap:balance}
#label{font-size:clamp(1rem,1.2vw,1.25rem);color:#d8e2eb}
.pages{gap:10px;flex-shrink:0}
.pages button{padding:0;width:44px;line-height:1;font-size:1.2rem}
#position{letter-spacing:0;font-size:.84rem;min-width:56px;text-align:center;color:#d6e0e6}
.viewer{flex:1;background:#0b131a;border:1px solid #38515d;border-radius:5px;overflow:hidden}
.scene{flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:minmax(0,1fr);isolation:isolate;position:relative;background:radial-gradient(ellipse at 50% 33%,#273e49,#0a151f 83%);--pct:50%}
.scene::before,.scene::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:-1}
.scene::before{background:linear-gradient(#afdfec0b 1px,transparent 1px),linear-gradient(90deg,#afdfec0b 1px,transparent 1px);background-size:34px 34px;background-position:center bottom}
.scene::after{background:linear-gradient(transparent calc(100% - 37px),#5a727e80 calc(100% - 36px),#040e1755 calc(100% - 35px))}
.layer{position:relative;padding:62px clamp(20px,3.5vw,72px) 36px;display:flex;flex-direction:column;min-height:0;min-width:0}
.stage{position:relative;flex:1;container-type:size}
.stage::before{content:"";position:absolute;bottom:-10px;height:22px;left:12%;width:76%;background:radial-gradient(ellipse,#04070bb8,transparent 70%)}
.stage img{display:block;position:absolute;bottom:0;left:50%;transform:translateX(-50%);height:min(100cqh,calc(100cqw / var(--ratio)));max-width:100%;width:auto}
.tag{position:absolute;top:20px;color:#a5d9e8;background:#0a1620ca;padding:6px 10px;border:1px solid #415965;border-radius:3px;font-size:.77rem}
.left .tag{left:20px}
.right .tag{right:20px}
.seam{width:1px;background:#526570a6;position:absolute;top:0;left:50%;bottom:0;pointer-events:none}
#reveal{display:none}
.viewer[data-mode=solo] :is(.left,.seam),.viewer[data-mode=split] .layer .tag{display:none}
.viewer[data-mode=solo] .scene,.viewer[data-mode=split] .scene{grid-template-columns:100%}
.viewer[data-mode=solo] .right,.viewer[data-mode=split] .layer{grid-area:1/1/2/2}
.viewer[data-mode=split] .left .stage{clip-path:inset(0 calc(100% - var(--pct)) 0 0)}
.viewer[data-mode=split] .right .stage{clip-path:inset(0 0 0 var(--pct))}
.viewer[data-mode=split] .layer{padding-inline:0}
.viewer[data-mode=split] .layer .tag{display:block}
.viewer[data-mode=split] .seam{left:var(--pct);background:var(--gold)}
.viewer[data-mode=split] .seam::after{content:"↔";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);height:36px;width:36px;display:grid;place-items:center;border-radius:50%;color:#19212a;background:var(--gold);font-size:1.1rem;font-weight:bold}
.viewer[data-mode=split] #reveal{display:block;position:absolute;inset:0;margin:0;width:100%;height:100%;opacity:0;cursor:ew-resize;touch-action:pan-y}
.scene:has(#reveal:focus-visible){outline:2px solid var(--gold);outline-offset:-3px}
.tools{border-top:1px solid var(--line);padding:13px 18px}
#notice,.legend{font-size:.83rem;color:var(--muted)}
#notice{text-align:right}
.legend{max-width:90ch}
@media(max-width:1040px){
  .tools{flex-direction:column;gap:8px;padding:12px}
  #notice{text-align:center}
  main{grid-template-columns:minmax(250px,29%) minmax(0,1fr);padding-inline:20px;gap:22px}
  .intro h2{font-size:1.5rem}
  .pages{gap:6px}
  .pages button{width:38px}
  .layer{padding-inline:14px}
}
@media(max-width:815px){
  header{height:52px;padding:0 16px}
  .brand strong{font-size:1.25rem}
  .brand span,#stats{font-size:.62rem}
  main{display:block;padding:18px 15px 24px;min-height:0;height:auto;max-width:650px}
  aside,article{gap:12px}
  aside{margin-bottom:18px}
  h1{font-size:1.35rem}
  #filter button,#compare button{min-height:36px;padding:6px}
  #chooser{display:block;width:100%;min-width:0;font-size:.93rem;padding-inline:9px}
  nav{display:none}
  .intro{min-height:0;align-items:start;gap:8px}
  #game{font-size:.65rem;line-height:1.4}
  .intro h2{font-size:1.3rem;overflow-wrap:anywhere}
  #label{font-size:.94rem}
  .pages{display:grid;grid-template-columns:1fr 1fr;gap:5px}
  .pages button{width:42px;min-height:41px}
  #position{grid-row:2;grid-column:1/-1;font-size:.72rem}
  .viewer{flex:auto}
  .scene{flex:none;height:clamp(268px,78vw,445px)}
  .viewer:not([data-mode=pair]) .scene{height:clamp(315px,91vw,500px)}
  .layer{padding:46px 8px 36px}
  .tag{font-size:.65rem;top:11px;letter-spacing:.055em}
  .left .tag{left:9px}.right .tag{right:9px}
  .tools{padding:10px}
  #compare{width:100%}
  .legend,#notice{font-size:.79rem}
}
@media(max-width:420px){
  .brand span{display:none}
  #compare button,#filter button{font-size:.79rem}
}
`;
function display(data){
  'use strict';
  const {episodes,rows,reference}=data;
  const one=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const nav=one('#archive'), chooser=one('#chooser'), panel=one('.viewer'), range=one('#reveal');
  const tabs=all('#compare button');
  const title=row=>row.label.replace(/ · Adaptation$/,'');
  const make=(tag,content)=>{
    const element=document.createElement(tag);
    if(content)element.textContent=content;
    return element;
  };
  const two=n=>String(n).padStart(2,'0');
  one('#stats').textContent=rows.length+' tenues · '+new Set(rows.map(r=>r.episode)).size+' épisodes';
  let visible=rows,current=0,mode='pair';
  function picture(image,view,alt){
    image.alt=alt;
    if(!view){image.removeAttribute('src');return}
    image.style.setProperty('--ratio',view.w/view.h);
    image.style.clipPath=view.mask||'none';
    image.src=view.img;
  }
  function compare(){
    const available=!!reference[visible[current].uid];
    const layout=available?mode:'solo';
    panel.dataset.mode=layout;
    one('#compare').hidden=!available;
    for(const button of tabs)button.setAttribute('aria-pressed',String(button.dataset.mode===layout));
    one('#notice').textContent=!available?'Virgil AT-9 · Vue du pod ouvert.':layout==='split'?'Fais glisser la ligne pour comparer les tenues.':layout==='pair'?'Les silhouettes sont ajustées au cadre.':'La tenue sélectionnée occupe tout le cadre.';
    if(layout==='split'){range.value=50;setReveal()}
  }
  function setReveal(){
    one('.scene').style.setProperty('--pct',range.value+'%');
    range.setAttribute('aria-valuetext',range.value+' % de la tenue d’origine');
  }
  function select(index){
    current=(index+visible.length)%visible.length;
    const row=visible[current],original=reference[row.uid];
    const [year,episode]=episodes[row.episode];
    one('#game').textContent=year+'  /  '+episode;
    one('#fighter').textContent=row.name;
    one('#label').textContent=title(row);
    one('#newTag').textContent=row.kind;
    one('#position').textContent=two(current+1)+' / '+two(visible.length);
    picture(one('#newImage'),row.view,row.name+' · '+title(row));
    picture(one('#baseImage'),original,original?row.name+' · Original':'');
    chooser.value=String(current);
    const active=nav.querySelector('[aria-current=true]');
    if(active)active.removeAttribute('aria-current');
    const item=nav.querySelector('[data-index="'+current+'"]');
    item.setAttribute('aria-current','true');
    if(nav.clientHeight){
      const bounds=nav.getBoundingClientRect(),box=item.getBoundingClientRect();
      if(box.top<bounds.top)nav.scrollTop+=box.top-bounds.top-40;
      else if(box.bottom>bounds.bottom)nav.scrollTop+=box.bottom-bounds.bottom+4;
    }
    compare();
  }
  function filter(kind){
    const last=visible[current];
    visible=rows.filter(row=>!kind||row.kind===kind);
    for(const button of all('#filter button'))button.setAttribute('aria-pressed',String(button.dataset.kind===kind));
    nav.replaceChildren();
    chooser.replaceChildren();
    let previous=-1,group;
    visible.forEach((row,i)=>{
      if(previous!==row.episode){
        previous=row.episode;
        const [year,game]=episodes[previous];
        const heading=make('h3');
        heading.append(make('em',year),make('span',game));
        nav.append(heading);
        group=make('optgroup');group.label=year+' · '+game;
        chooser.append(group);
      }
      const entry=make('button');
      entry.className='entry';
      entry.dataset.index=i;
      const thumb=make('img'),words=make('span');
      thumb.alt='';
      thumb.src=row.view.img;
      words.append(make('strong',row.name),make('small',title(row)));
      entry.append(thumb,words);
      entry.onclick=()=>select(i);
      nav.append(entry);
      group.append(new Option(row.name+' · '+title(row),String(i)));
    });
    nav.scrollTop=0;
    select(Math.max(0,visible.indexOf(last)));
  }
  for(const b of tabs)b.onclick=()=>{mode=b.dataset.mode;compare()};
  for(const b of all('#filter button'))b.onclick=()=>filter(b.dataset.kind);
  range.oninput=setReveal;
  chooser.onchange=()=>select(Number(chooser.value));
  one('#prev').onclick=()=>select(current-1);
  one('#next').onclick=()=>select(current+1);
  document.addEventListener('keydown',e=>{
    if(e.target.matches('input,select')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      select(current+(e.key==='ArrowRight'?1:-1));
      if(e.target.closest('nav'))nav.querySelector('[aria-current=true]').focus({preventScroll:true});
    }
  });
  filter('');
}

async function check(){
  const {chromium}=require('playwright');
  const browser=await chromium.launch({executablePath:process.env.CQC_CHROMIUM||'/usr/bin/chromium',args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']});
  const server=require('node:http').createServer((req,res)=>{
    if(req.url!=='/'){res.writeHead(404).end();return}
    res.setHeader('Content-Type','text/html; charset=utf-8');
    fs.createReadStream(output).pipe(res);
  });
  try{
    await new Promise(done=>server.listen(0,'127.0.0.1',done));
    const page=await browser.newPage({viewport:{width:1366,height:832}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    await page.context().setOffline(true);
    const checkSize=async()=>{
      const layout=await page.evaluate(async()=>{
        const images=[...document.querySelectorAll('.stage img')].filter(img=>img.getAttribute('src'));
        await Promise.all(images.map(img=>img.decode()));
        return {fits:document.documentElement.scrollWidth<=innerWidth,heights:images.map(img=>img.clientHeight)};
      });
      assert(layout.fits);
      assert(layout.heights.every(x=>x>100));
    };
    const inspect=async()=>{
      if(process.argv.includes('--inspect'))console.log('image:'+ (await page.screenshot({type:'jpeg',quality:78})).toString('base64'));
    };
    await checkSize();
    await inspect();
    const counts=await page.evaluate(async()=>{
      let pairs=0,single=0;
      const buttons=[...document.querySelectorAll('.entry')];
      for(const button of buttons){
        button.click();
        const base=document.querySelector('#baseImage'),next=document.querySelector('#newImage');
        await next.decode();
        if(base.getAttribute('src')){await base.decode();pairs++}
        else{if(!document.querySelector('#fighter').textContent.includes('VIRGIL'))throw Error('Missing original');single++}
      }
      return [pairs,single];
    });
    assert.deepEqual(counts,[25,1]);
    await page.click('[data-kind=OC]');
    assert.equal(await page.locator('.entry').count(),7);
    await page.click('button[data-mode=split]');
    await page.locator('#reveal').fill('33');
    assert.equal(await page.locator('.scene').evaluate(el=>el.style.getPropertyValue('--pct')),'33%');
    await checkSize();
    await page.click('button[data-mode=solo]');
    assert(await page.locator('#baseLayer').isHidden());
    await page.click('[data-kind=Adaptation]');
    assert.equal(await page.locator('.entry').count(),19);
    await page.click('button[data-mode=pair]');
    for(const width of [390,320]){
      await page.setViewportSize({width,height:844});
      await page.selectOption('#chooser','1');
      await checkSize();
      if(width===390)await inspect();
      await page.click('#next');assert.equal(await page.locator('#chooser').inputValue(),'2');
    }
    assert.deepEqual(errors,[]);
    console.log('Contrôles réussis, 25 comparaisons, 1 vue seule, 19 adaptations et 7 OC, formats 1366, 390 et 320 px.');
  }finally{await browser.close();server.close()}
}
(async()=>{
  if(!process.argv.includes('--check-only'))await generate();
  if(process.argv.includes('--check')||process.argv.includes('--check-only'))await check();
})().catch(error=>{console.error(error);process.exitCode=1});
