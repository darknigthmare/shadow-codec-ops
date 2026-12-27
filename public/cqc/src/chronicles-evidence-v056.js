/* Painted details for the narrative reader. The scene, actor and object all
 * come from the current card. No opponent or simulation is inferred here. */
((root)=>{
  'use strict';
  const files=[
    '../assets/chroniques-lucarne/preuves.webp',
    '../assets/chroniques-lucarne/traces.webp',
    '../assets/chroniques-lucarne/signaux.webp'
  ];
  const subjects=['radio','letter','map','book','terminal','gear','glove','photo','helmet',
    'card','key','mask','rifle','flower','tape','medal','dogtag','chain','blade','drone'];
  const labels=['Radio portable','Lettre','Carte','Carnet','Terminal','Engrenage','Gant','Photo du littoral','Casque',
    'Badge','Clé','Masque','Fusil','Fleur','Cassette','Médaille','Plaques','Chaîne','Lame','Drone',
    'Poste de liaison','Photo de groupe','Plan du pont','Magnétophone','Gourde','Dossier','Câblage'];
  function subject(card){
    const words=card.title+' '+card.text;
    switch(card.prop){
      case 'radio':if(/fréquence|station|poste|antenne|intercept|liaison/i.test(words))return 20;break;
      case 'photo':if(!/côte|plage|mer\b|baie|littoral|île|océan/i.test(words))return 21;break;
      case 'map':if(/pont\b/i.test(words))return 22;break;
      case 'tape':if(/bobine|bande|magnéto/i.test(words))return 23;break;
      case 'letter':case 'book':
        if(/registre/i.test(words))return subjects.indexOf('book');
        if(/rapport|formulaire|dossier|liste|inventaire|contrat/i.test(words))return 25;
        break;
      case 'gear':case 'terminal':if(/courant|câbl|branchement|boîtier|fusible|électri/i.test(words))return 26;break;
    }
    if(/gourde/i.test(words))return 24;
    return subjects.indexOf(card.prop);
  }
  // Coordinates use the 1280 × 720 illustration, including the area that
  // becomes visible when opening a page from the gallery without its text.
  const layouts={
    close:[608,345,235,206],wide:[432,288,310,254],
    profile:[525,308,265,215],overhead:[385,285,426,262],
    silhouette:[505,300,262,231]
  };
  function plan(story,phase,index){
    if(story.edition==='simulation'||!['intro','outro'].includes(phase))return null;
    const card=story[phase]?.[index];
    if(!card||card.visual?.fullScene||root.CQC56_PLATE_CATALOG?.[card.visual?.set]?.fullScene)return null;
    const cell=subject(card);
    if(cell<0)return null;
    const shot=card.camera,ending=phase==='outro';
    const [size,center,detail,level]=layouts[shot]||layouts.wide;
    const right=ending?index!==1:index===1;
    const x=center+[0,130,48][index];
    return {cell,label:labels[cell],shot,size,x:right?1280-x:x,y:[300,345,322][index],
      detail:detail+[24,0,46][index],dx:right?300:980,dy:level+[30,76,0][index],
      angle:(ending?-1:1)*[-.075,.068,-.023][index]};
  }

  const images=[],subscriptions=new WeakMap(),layers=new WeakMap();
  function cancel(canvas){
    subscriptions.get(canvas)?.waiting.delete(canvas);
    subscriptions.delete(canvas);
  }
  function load(n,canvas,redraw){
    let source=images[n];
    if(!source){
      const image=new Image();
      source=images[n]={image,state:'loading',waiting:new Map()};
      const end=state=>{
        source.state=state;
        for(const [target,paint] of [...source.waiting]){
          if(subscriptions.get(target)!==source)continue;
          cancel(target);
          if(target.isConnected!==false)paint();
        }
      };
      image.decoding='async';
      image.onload=()=>end('ready');
      image.onerror=()=>end('failed');
      image.src=files[n];
    }
    if(source.state==='loading'){
      source.waiting.set(canvas,redraw);
      subscriptions.set(canvas,source);
    }
    return source;
  }
  function surface(){
    const canvas=root.document.createElement('canvas');
    canvas.width=canvas.height=512;
    return canvas.getContext('2d');
  }
  function fade(ctx,portrait){
    const mask=ctx.createRadialGradient(256,portrait?204:256,58,256,256,262);
    mask.addColorStop(0,'#000');mask.addColorStop(portrait?.51:.38,'#000');
    mask.addColorStop(.82,'#0007');mask.addColorStop(1,'#0000');
    ctx.save();ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;
    ctx.fillRect(0,0,512,512);ctx.restore();
  }
  function reader(p,narrow){
    // The full gallery is unobscured. In a chapter, the reader overlays the
    // lower right on desktop, then moves below a 29%-centred crop on phones.
    const inset=Math.min(p.x,1280-p.x);
    if(narrow)return {...p,x:382+(inset-320)*.45,y:470+(p.y-315)*.54,
      size:Math.min(p.size,472),dx:752,dy:452,detail:Math.min(p.detail,228)};
    return {...p,x:Math.min(364,320+(inset-320)*.6),y:p.y+98,
      size:Math.min(p.size,538),dx:951,dy:139,detail:Math.min(p.detail,183)};
  }
  function paint(c,uid,p,redraw){
    const canvas=c.canvas,source=load(Math.floor(p.cell/9),canvas,redraw);
    if(canvas.id==='sceneArt')p=reader(p,root.matchMedia('(max-width:720px)').matches);
    let pair=layers.get(canvas);
    if(!pair){pair={face:surface(),prop:surface()};layers.set(canvas,pair);}
    const {face,prop}=pair;
    if(pair.uid!==uid){
      face.clearRect(0,0,512,512);pair.uid=null;
      // The machine bridge draws a loading label and returns true before the
      // articulated parts have decoded. Never retain that frame as a portrait.
      const machines=root.CQC_PASS18_MACHINES;
      if((!machines?.hasComposite(uid)||machines.ready(uid))&&
          root.CQC56_PORTRAITS.draw(face,uid,0,0,512,512,{small:true})){
        fade(face,true);pair.uid=uid;
      }
    }
    if(source.state==='ready'&&pair.cell!==p.cell){
      const img=source.image,w=img.naturalWidth/3,h=img.naturalHeight/3,t=p.cell%9;
      prop.clearRect(0,0,512,512);
      prop.drawImage(img,t%3*w+5,Math.floor(t/3)*h+5,w-10,h-10,0,0,512,512);
      fade(prop,false);pair.cell=p.cell;
    }
    if(pair.uid===uid){
      c.save();
      const tone=c.createLinearGradient(0,0,0,720);
      tone.addColorStop(0,'#020a1657');tone.addColorStop(.43,'#020a1608');tone.addColorStop(1,'#02061182');
      c.fillStyle=tone;c.fillRect(0,0,1280,720);
      c.globalAlpha=p.shot==='silhouette'?.69:1;
      c.drawImage(face.canvas,p.x-p.size/2,p.y-p.size/2,p.size,p.size);
      c.restore();
    }
    if(source.state==='ready'){
      c.save();c.translate(p.dx,p.dy);c.rotate(p.angle);
      const n=p.detail*1.48;
      c.drawImage(prop.canvas,-n/2,-n/2,n,n);c.restore();
    }
    return {portrait:pair.uid===uid,evidence:source.state};
  }
  root.CQC56_EVIDENCE=Object.freeze({plan,paint,cancel,reader});
})(globalThis);
