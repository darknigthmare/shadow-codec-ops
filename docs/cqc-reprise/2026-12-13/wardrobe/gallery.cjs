// From the repository root: TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-13/wardrobe/gallery.cjs [output.html]
// The optional --cache=FILE keeps an intermediate thumbnail set for local layout checks.
const {readFileSync,writeFileSync,mkdirSync,existsSync}=require('node:fs');
const {resolve,dirname,join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const sharp=require('sharp');
sharp.cache(false);
sharp.concurrency(1);
const base=resolve(__dirname,'../../../../public/cqc');
const options=process.argv.slice(2);
const cache=options.find(v=>v.startsWith('--cache='))?.slice(8);
const target=resolve(options.find(v=>!v.startsWith('--'))||'Galerie.html');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const index=readFileSync(join(base,'src/cqc-wardrobe-pages.js'),'utf8');
const poses=JSON.parse(index.slice(index.indexOf('['),index.lastIndexOf(']')+1));
const sheets=Object.groupBy(poses,row=>row.file);
const identity=row=>row.uid+'|'+row.id;
const signature=hash(index+'|202x216q74v1');
assert.equal(new Set(poses.map(identity)).size,poses.length);

// Expand each packed game page just once, then reuse its RGBA pixels for every pose.
async function thumbnails(){
  if(cache&&existsSync(cache)){
    const saved=JSON.parse(readFileSync(cache,'utf8'));
    if(saved.signature===signature)return saved.images;
  }
  const images={};
  let count=0,total=0;
  for(const [path,group] of Object.entries(sheets)){
    assert.match(path,/^assets\/wardrobe-archive\/(atelier|gala|oc|of)-\d+\.png$/);
    const bytes=readFileSync(join(base,path));
    const digest=hash(bytes);
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    for(const row of group){
      assert.equal(row.sha256,digest);
      const {x,y,w,h,clipPolygon}=row;
      assert(x>=0&&y>=0&&x+w<=info.width&&y+h<=info.height);
      const pixels=Buffer.allocUnsafe(w*h*4);
      for(let j=0;j<h;j++){
        const start=((y+j)*info.width+x)*4;
        data.copy(pixels,j*w*4,start,start+w*4);
      }
      if(clipPolygon){
        const points=clipPolygon.map(([u,v])=>[u*w,v*h].join(',')).join(' ');
        const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><polygon points="'+points+'" fill="white"/></svg>';
        const alpha=await sharp(Buffer.from(svg)).extractChannel(3).raw().toBuffer();
        for(let i=0;i<alpha.length;i++)pixels[4*i+3]=Math.round(pixels[4*i+3]*alpha[i]/255);
      }
      const highlight=path.includes('atelier')||path.includes('gala');
      const {data:thumb,info:size}=await sharp(pixels,{raw:{width:w,height:h,channels:4}})
        .resize(highlight?430:202,highlight?458:216,{fit:'inside',withoutEnlargement:true})
        .webp({quality:highlight?89:74,alphaQuality:highlight?92:53,effort:3})
        .toBuffer({resolveWithObject:true});
      images[identity(row)]=[size.width,size.height,thumb.toString('base64')];
      total+=images[identity(row)][2].length;
    }
    count++;
    if(count%30===0)console.log(count,'pages',Object.keys(images).length,'poses',(total/1048576).toFixed(2),'Mio');
  }
  assert.equal(Object.keys(images).length,poses.length);
  if(cache)writeFileSync(cache,JSON.stringify({signature,images}));
  return images;
}
async function main(){
  const images=await thumbnails();
  if(options.includes('--prepare'))return;
  // Preserve the first page and compact only the most expensive thumbnails.
  // A second pass over WebP bytes keeps the source page decodes single-pass.
  const first=new Set(ordered().slice(0,24).map(identity));
  const candidates=Object.entries(images).filter(([id])=>!first.has(id)).sort((a,b)=>b[1][2].length-a[1][2].length);
  let budget=candidates.reduce((sum,[,image])=>sum+image[2].length,0);
  budget+=[...first].reduce((sum,id)=>sum+images[id][2].length,0);
  for(const [id,[,,encoded]] of candidates){
    if(budget<13.55*1048576)break;
    const {data,info}=await sharp(Buffer.from(encoded,'base64')).resize(166,180,{fit:'inside',withoutEnlargement:true})
      .webp({quality:67,alphaQuality:50,effort:4}).toBuffer({resolveWithObject:true});
    const packed=data.toString('base64');
    if(packed.length>=encoded.length)continue;
    budget-=encoded.length-packed.length;
    images[id]=[info.width,info.height,packed];
  }
  const page=assemble(images);
  const size=Buffer.byteLength(page);
  assert(size<=25*1024*1024);
  mkdirSync(dirname(target),{recursive:true});
  writeFileSync(target,page);
  console.log(target,poses.length,'tenues',new Set(poses.map(p=>p.uid)).size,'incarnations',Object.keys(sheets).length,'pages',(size/1048576).toFixed(2),'Mio');
}
main().catch(e=>{console.error(e);process.exitCode=1;});

// Front-load the studio sheet. The other families alternate instead of listing
// hundreds of closely related poses of the same character one after another.
function ordered(){
  const remaining=new Set(poses);
  const order=[];
  function show(row){if(remaining.delete(row))order.push(row)}
  for(const row of poses)if(row.file.includes('/atelier-'))show(row);
  for(const [uid,id] of [
    ['core__meryl_mgs1','official--deguisement-genome'],
    ['core__snake_pw','oc-tuxedo-archive'],
    ['core__raiden','official--business-suit'],
    ['archive__gray_fox_mg1','oc-retro-archive'],
    ['archive__naked_delta','official--tiger-stripe'],
    ['archive__ddog','oc-metalgear-archive'],
    ['archive__raiden_vr','oc-survive-archive'],
    ['core__snake','oc-tuxedo-archive']
  ])show(poses.find(r=>r.uid===uid&&r.id===id));
  for(const row of poses)if(row.file.includes('/gala-'))show(row);
  const groups=Object.groupBy([...remaining],p=>p.family);
  const keys=new Map([...remaining].map(row=>[row,hash(identity(row))]));
  for(const rows of Object.values(groups))rows.sort((a,b)=>keys.get(a)<keys.get(b)?-1:1);
  while(remaining.size)for(const rows of Object.values(groups))show(rows.pop());
  assert.equal(order.length,poses.length);
  return order;
}
function assemble(images){
  const uids=[...new Set(poses.map(row=>row.uid))];
  const data=ordered().map(row=>[
    uids.indexOf(row.uid),row.name,row.label,row.family,row.origin==='official'?'OF':'OC',
    row.file.includes('/atelier-')?1:0,...images[identity(row)]
  ]);
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<meta name="theme-color" content="#080e13"><title>CQC Versus · Vestiaire</title><style>'+style+'</style></head>'+
    '<body>'+markup+'<script>('+gallery.toString()+')('+JSON.stringify(data).replaceAll('<','\\u003c')+');</script></body></html>';
}
const style=`
:root{color-scheme:dark;--bg:#080e13;--card:#111c25;--text:#eff4f4;--muted:#a6b8c6;--line:#344652;--gold:#f1d283;--mono:ui-monospace,"SFMono-Regular",Consolas,monospace;font:16px/1.4 "Segoe UI",Arial,sans-serif;background:var(--bg);color:var(--text)}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(ellipse 90% 650px at 80% 0,#1a303e80,transparent),linear-gradient(120deg,#0e171e,transparent 62%);background-attachment:fixed}
button,input,select{font:inherit;color:inherit;accent-color:var(--gold);border:1px solid var(--line);border-radius:4px;background:#0f1921;min-height:42px;padding:8px 14px}
button,select{cursor:pointer}
button:hover:not(:disabled),select:hover{border-color:var(--gold);color:var(--gold)}
button:disabled{opacity:.38;cursor:default}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
[hidden]{display:none!important}
body:has(dialog[open]){overflow:hidden}
main,.bar{width:min(1300px,92%);margin:auto}
header{border-bottom:1px solid #31506180;background:#050a0eb0}
.bar,.mast,.toolbar,.summary,.scope,footer,.paging,.switch,.dialogFoot,.dialogHead{display:flex;align-items:center;justify-content:space-between;gap:14px}
.bar{height:62px}
.logo{font-size:24px;font-weight:950;font-style:italic;letter-spacing:-.06em}
.logo em,.badge{color:var(--gold)}
.stamp,.badge,.view,.mark,.hint,.ref{font:700 .73rem/1.3 var(--mono);letter-spacing:.12em;text-transform:uppercase}
.stamp{display:flex;gap:12px;align-items:center;color:#afc0ce}
.stamp::before{content:"";height:9px;width:40px;background:repeating-linear-gradient(115deg,var(--gold) 0 3px,transparent 3px 6px)}
.mast{padding:26px 0 22px}
h1,h2,p{margin:0}
h1{font-size:clamp(2.15rem,4.15vw,4rem);line-height:1.05;letter-spacing:-.06em;font-weight:900}
.title p,.tip{font-size:.92rem;color:var(--muted);margin-top:7px}
.view{display:flex;align-items:center;gap:14px;color:var(--muted)}
.switch{gap:0;background:#091017;border:1px solid #364754;border-radius:5px;padding:3px}
.switch button{border:0;min-height:36px;background:transparent;font-weight:700;padding:8px 16px;white-space:nowrap}
.switch button[aria-pressed=true]{background:var(--gold);color:#151711}
.toolbar{display:grid;grid-template-columns:minmax(190px,1fr) auto minmax(165px,.52fr);gap:12px}
.toolbar input,.toolbar select{width:100%;min-width:0;height:44px}
input::placeholder{color:#a2b4be}
.search{position:relative}
.search svg{position:absolute;left:14px;top:13px;width:18px;height:18px;stroke:#abbcc6;fill:none;stroke-width:2;pointer-events:none}
.search input{padding-left:42px}
.scope,.paging,.toolbar{font-size:.92rem}
.summary{margin:20px 0 15px}
.scope{gap:10px;color:var(--muted)}
.scope strong{color:var(--text);font-weight:650}
.scope button{min-height:32px;padding:3px 9px;font-size:.88rem}
.paging{gap:6px}
.paging button{display:grid;place-items:center;width:40px;min-height:38px;padding:0;font-size:1.05rem}
.paging select{min-height:38px;min-width:110px;padding:6px 10px}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;scroll-margin-top:16px}
.card{--accent:#a7ded0;--wash:#244849;position:relative;display:flex;flex-direction:column;min-width:0;padding:0;text-align:left;overflow:hidden;background:#0e171e;box-shadow:0 10px 32px #0002;border-color:#2d424d;transition:background-color .15s,border-color .15s}
.card.of{--accent:#b4d6fe;--wash:#204663}
.card.studio{--accent:var(--gold);--wash:#574d37;border-color:#625338}
.stage{position:relative;display:grid;place-items:center;isolation:isolate;background:radial-gradient(ellipse at 50% 56%,var(--wash),#101d27 71%,#0b141d)}
.stage::before,.stage::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:-1}
.stage::before{background:linear-gradient(#a0c5d40e 1px,transparent 1px),linear-gradient(90deg,#a0c5d40e 1px,transparent 1px);background-size:32px 32px;background-position:center}
.stage::after{background:radial-gradient(ellipse 37% 4% at center calc(100% - 16px),#020509bd,transparent),linear-gradient(transparent 83%,#0c151e99)}
.card .stage{height:clamp(228px,20vw,292px);width:100%;padding:28px 18px 15px}
.stage img{display:block;width:100%;height:100%;object-fit:contain;object-position:center bottom;min-width:0;min-height:0}
.stage{grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(0,1fr)}
body.reverse .card img,.reversePose img{transform:scaleX(-1)}
.mark,.expand{position:absolute;top:12px;color:var(--accent)}
.mark{left:13px;font-size:.68rem;display:flex;align-items:center;gap:7px}
.mark::before{content:"";width:5px;height:5px;background:currentColor;transform:rotate(45deg)}
.expand{right:13px;font-size:18px;line-height:13px;font-weight:500}
.caption{display:block;width:100%;padding:15px 16px 16px;border-top:1px solid #30404c;flex:1}
.caption strong{display:block;line-height:1.25;letter-spacing:-.015em;font-size:1rem}
.caption small{display:block;margin-top:5px;font-size:.88rem;color:#b8c7d3;line-height:1.35}
.card:hover .caption{background:#17252f}
.card:hover .expand{color:white}
footer{padding:24px 0 45px}
footer p{font-size:.85rem;color:var(--muted);max-width:68ch}
#empty{text-align:center;padding:42px 14px;border:1px dashed var(--line)}
#empty p{color:var(--muted);margin:8px auto 16px}
dialog{width:min(900px,95vw);border:1px solid #4c606d;border-radius:6px;padding:0;background:#0d171f;color:var(--text);max-height:92dvh}
dialog::backdrop{background:#020609e0;backdrop-filter:blur(5px)}
.dialogHead,.dialogFoot{padding:18px 24px}
.dialogHead h2{font-size:clamp(1.25rem,3vw,1.75rem);line-height:1.15;letter-spacing:-.04em;margin:6px 0 4px}
.dialogHead p{color:#cad6e0;font-size:.95rem}
.dialogHead button,.dialogFoot button{min-width:42px;min-height:42px;padding:7px 12px}
.compare{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:var(--line);border-block:1px solid var(--line)}
.compare .stage{--wash:#264454;height:clamp(180px,51vh,470px);padding:34px 12px 14px}
.compare .mark{color:#bfd6e4}
.dialogFoot{flex-wrap:wrap}
.dialogFoot button{font-size:.93rem}
#same{border-color:var(--gold);color:var(--gold)}
@media(max-width:1000px){
  .toolbar{grid-template-columns:1fr auto}
  .search{grid-column:1/-1}
  .grid{gap:12px}
  .caption{padding:12px}
  .caption strong{font-size:.92rem}
}
@media(max-width:760px){
  .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .view>span,.title p{display:none}
  .mast{padding:20px 0}
  .toolbar{display:flex;flex-wrap:wrap;gap:9px}
  .toolbar>*{width:100%}
  .switch button{padding:7px 10px}
  .toolbar .switch button{flex:1;font-size:.85rem}
  .summary{margin:12px 0}
  .scope{flex-direction:column;gap:4px;align-items:start}
  .card .stage{height:clamp(174px,48vw,264px);padding:28px 6px 13px}
  .caption{padding:11px}
  .caption strong{font-size:.84rem}
  .caption small{font-size:.8rem}
  .mark{left:10px;top:10px;font-size:.6rem}
  .expand{top:10px;right:10px}
  .bar{height:48px}
  .logo{font-size:21px}
  .stamp{font-size:.6rem}
  footer{align-items:flex-start;flex-direction:column-reverse}
  footer .paging{align-self:center}
  .dialogHead,.dialogFoot{padding:14px;gap:9px}
  .dialogFoot button{padding:5px 9px;font-size:.82rem}
  .compare .stage{height:clamp(190px,65vw,340px)}
}
@media(max-width:405px){
  .stamp::before{display:none}
  .toolbar .switch button{padding-inline:4px;font-size:.8rem}
  .grid{gap:8px}
  .scope,.paging select{font-size:.8rem}
  .paging select{min-width:0;padding-inline:5px}
  .paging button{width:34px}
  .dialogFoot #same{max-width:54%}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;
const markup=`
<header><div class="bar"><div class="logo">CQC <em>VERSUS</em></div><div class="stamp">13 décembre 2026</div></div></header>
<main>
  <section class="mast">
    <div class="title"><h1>Vestiaire</h1><p id="total"></p></div>
    <div class="view"><span>Orientation</span>
      <div role="group" aria-label="Orientation des tenues" class="switch">
        <button data-side="1" aria-pressed="true" title="Vue du premier joueur">J1 →</button>
        <button data-side="2" aria-pressed="false" title="Vue en miroir du deuxième joueur">← J2</button>
      </div>
    </div>
  </section>
  <section class="toolbar" aria-label="Filtrer les tenues">
    <label class="search">
      <svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="9" cy="9" r="7"/><path d="m14 14 6 6"/></svg>
      <input aria-label="Rechercher un personnage ou une tenue" type="search" id="query" placeholder="Personnage ou tenue…" autocomplete="off">
    </label>
    <div role="group" aria-label="Origine des tenues" class="switch">
      <button data-origin="" aria-pressed="true">Toutes</button>
      <button data-origin="OC" aria-pressed="false">Créations · OC</button>
      <button data-origin="OF" aria-pressed="false">Jeux · OF</button>
    </div>
    <select id="family" aria-label="Famille de tenues"></select>
  </section>
  <div class="summary">
    <div class="scope">
      <strong id="count" role="status"></strong>
      <button id="reset" hidden>Tout afficher</button>
    </div>
    <div class="paging" aria-label="Parcourir le vestiaire"></div>
  </div>
  <section id="grid" class="grid" aria-label="Tenues disponibles"></section>
  <section id="empty" hidden><h2>Aucune tenue trouvée</h2><p>Essaie un autre nom ou retire un filtre.</p><button id="clear">Tout afficher</button></section>
  <footer>
    <p>OC regroupe les créations de CQC. OF désigne les tenues inspirées des jeux. Ces vignettes montrent des poses fixes, avec un reflet pour J2.</p>
    <div class="paging" aria-label="Suite du vestiaire"></div>
  </footer>
</main>
<dialog aria-labelledby="name" aria-describedby="costume">
  <div class="dialogHead">
    <div><div id="origin" class="badge"></div><h2 id="name"></h2><p id="costume"></p></div>
    <button id="close" aria-label="Fermer" autofocus>✕</button>
  </div>
  <div class="compare">
    <div class="stage"><span class="mark">J1 →</span><img alt="Vue du premier joueur"></div>
    <div class="stage reversePose"><span class="mark">← J2</span><img alt="Vue en miroir du deuxième joueur"></div>
  </div>
  <div class="dialogFoot">
    <button id="prev" aria-label="Tenue précédente">←</button>
    <button id="same">Même personnage</button>
    <button id="next" aria-label="Tenue suivante">→</button>
  </div>
</dialog>`;

function gallery(raw){
  'use strict';
  const one=selector=>document.querySelector(selector);
  const all=selector=>[...document.querySelectorAll(selector)];
  const query=one('#query'),family=one('#family'),grid=one('#grid'),dialog=one('dialog');
  const categories={
    '':'Toutes les familles',studio:'Atelier',canonical:'Tenues des jeux',cyborg:'Châssis cybernétique',
    metalgear:'Metal Gear',furry:'Furry',retro:'Rétro',survive:'Expédition Dité',tuxedo:'Tenue de soirée'
  };
  const groups=new Map();
  const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const number=n=>n.toLocaleString('fr-FR');
  const rows=raw.map(([uid,name,label,kind,origin,studio,w,h,bytes])=>{
    groups.set(uid,(groups.get(uid)||0)+1);
    const search=normalize([name,label,categories[kind],origin,studio?'atelier':'',kind==='tuxedo'?'tuxedo smoking':''].join(' '));
    return {uid,name,label,kind,origin,studio,w,h,search,url:'data:image/webp;base64,'+bytes};
  });
  raw.length=0;
  const pageSize=24;
  let page=0,match=[],selected=0,origin='',incarnation=null;
  one('#total').textContent='Choisis une tenue pour comparer les deux orientations.';
  function node(tag,className,content){
    const element=document.createElement(tag);
    if(className)element.className=className;
    if(content)element.textContent=content;
    return element;
  }
  function variantOptions(){
    const previous=family.value;
    family.replaceChildren();
    for(const [key,label] of Object.entries(categories)){
      if(key&&origin==='OF')continue;
      if(key==='canonical'&&origin==='OC')continue;
      family.add(new Option(label,key));
    }
    family.value=[...family.options].some(o=>o.value===previous)?previous:'';
    family.disabled=origin==='OF';
  }
  function setOrigin(value){
    origin=value;
    all('[data-origin]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.origin===origin)));
    variantOptions();
  }
  function search(){
    const terms=normalize(query.value).split(' ');
    match=rows.filter(row=>(incarnation===null||row.uid===incarnation)&&(!origin||row.origin===origin)
      &&(!family.value||(family.value==='studio'?row.studio:row.kind===family.value))
      &&terms.every(term=>row.search.includes(term)));
    page=0;
    render();
  }
  function reset(uid=null){
    query.value='';family.value='';incarnation=uid;
    setOrigin('');
    search();
  }
  function step(to){
    page=to;
    render();
    one('.summary').scrollIntoView({block:'start'});
    grid.firstElementChild?.focus({preventScroll:true});
  }
  function render(){
    grid.replaceChildren();
    one('#count').textContent=number(match.length)+(match.length===1?' tenue':' tenues')+(incarnation!==null&&match.length?' · '+match[0].name:match.length===rows.length?' · '+number(groups.size)+' incarnations':'');
    one('#empty').hidden=!!match.length;
    one('#reset').hidden=!(query.value||family.value||origin||incarnation!==null);
    const pages=Math.ceil(match.length/pageSize);
    for(const nav of all('.paging')){
      nav.hidden=pages<=1;
      if(nav.hidden)continue;
      const prev=node('button','','←'),next=node('button','','→'),select=node('select');
      for(let i=0;i<pages;i++)select.add(new Option('Page '+(i+1)+' / '+pages,String(i)));
      select.value=String(page);
      prev.disabled=page===0;next.disabled=page===pages-1;
      prev.setAttribute('aria-label','Page précédente');
      next.setAttribute('aria-label','Page suivante');
      select.setAttribute('aria-label','Choisir une page');
      prev.onclick=()=>step(page-1);
      next.onclick=()=>step(page+1);
      select.onchange=()=>step(Number(select.value));
      nav.replaceChildren(prev,select,next);
    }
    const offset=page*pageSize;
    match.slice(offset,offset+pageSize).forEach((row,index)=>{
      const card=node('button','card '+(row.studio?'studio':row.origin==='OF'?'of':'oc'));
      const stage=node('span','stage');
      const img=node('img');
      img.alt='';img.width=row.w;img.height=row.h;img.src=row.url;
      const expand=node('span','expand','＋');
      expand.setAttribute('aria-hidden','true');
      stage.append(img,node('span','mark',row.studio?'Atelier · OC':row.origin),expand);
      const caption=node('span','caption');
      caption.append(node('strong','',row.name),node('small','',row.label));
      card.append(stage,caption);
      card.setAttribute('aria-haspopup','dialog');
      card.onclick=()=>open(offset+index);
      grid.append(card);
    });
  }
  function open(index){
    selected=index;
    const row=match[index];
    one('#name').textContent=row.name;
    one('#costume').textContent=row.label;
    one('#origin').textContent=row.origin==='OF'?'OF · Tenue des jeux':row.studio?'OC · Atelier':'OC · Création CQC';
    for(const img of all('dialog img'))img.src=row.url;
    one('#prev').disabled=index===0;one('#next').disabled=index===match.length-1;
    const count=groups.get(row.uid);
    one('#same').hidden=count===1||incarnation===row.uid;
    one('#same').textContent='Ses '+count+' tenues';
    if(!dialog.open)dialog.showModal();
  }
  all('[data-side]').forEach(b=>b.onclick=()=>{
    document.body.classList.toggle('reverse',b.dataset.side==='2');
    all('[data-side]').forEach(option=>option.setAttribute('aria-pressed',String(option===b)));
  });
  all('[data-origin]').forEach(b=>b.onclick=()=>{setOrigin(b.dataset.origin);search()});
  query.oninput=()=>{incarnation=null;search()};
  family.onchange=search;
  one('#clear').onclick=one('#reset').onclick=()=>reset();
  one('#close').onclick=()=>dialog.close();
  one('#prev').onclick=()=>open(selected-1);
  one('#next').onclick=()=>open(selected+1);
  one('#same').onclick=()=>{
    dialog.close();
    reset(match[selected].uid);
    window.scrollTo(0,0);
  };
  dialog.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      const target=selected+(event.key==='ArrowLeft'?-1:1);
      if(target>=0&&target<match.length)open(target);
    }
  });
  dialog.onclick=event=>{if(event.target===dialog)dialog.close()};
  variantOptions();
  search();
}
