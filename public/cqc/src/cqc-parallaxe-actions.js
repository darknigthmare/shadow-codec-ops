/* One cast of moves for Station Méridien. Each orientation uses its own
 * drawings, sole lines, belt anchors and point of exit for the carbine. */
(function(root){
  'use strict';
  function motion(uid,pages){
    const heights={},regions=[],sides={};
    function moves(face){
      const front=face===1,side=front?0:1;
      function frame(name,index){
        const {file,sha256,height,cells}=pages[name];
        const [x,y,w,h,bodyX]=cells[index];
        const rect=[x,y,w,h];
        heights[file]=height;
        regions.push({file,sha256,rect,face});
        return {file,sha256,rect,pivot:[(bodyX-x)/w,1-2/h],previewDatumX:bodyX-x};
      }
      const main=front?'droite':'gauche';
      const [idle,start,pass,end,guard,crouch,elbow,hit]=pages[main].cells.map((_,i)=>frame(main,i));
      function pair(name,row){return frame(name,row*2+side);}
      const lift=pair('appuis',0),short=pair('appuis',1);
      const jump=pair('signal',0),optic=pair('signal',1),down=pair('signal',2);
      const aim=pair('balise',0),low=pair('balise',1),deploy=pair('balise',2);
      const punch=pair('contact',0),grab=pair('contact',1),trigger=pair('contact',2);
      // Three additional drawings per side. The original contact still
      // lands on the first active tick, independent of display frequency.
      const trio=name=>[0,1,2].map(index=>frame(name,3*side+index));
      let attack=clip(guard,punch,idle),heavy=clip(start,elbow,guard);
      if(pages.direct && pages.coude){
        const [coil,extend,fold]=trio('direct');
        const [load,pivot,release]=trio('coude');
        attack=clip(guard,coil,extend,punch,fold,idle);
        heavy=clip(start,load,pivot,elbow,release,fold,guard,idle);
      }
      const [x,y,w,h]=aim.rect,[tipX,tipY]=pages.balise.muzzles[side];
      sides[front?'right':'left']={carbine:{file:aim.file,sourceSHA256:aim.sha256,
        rect:aim.rect,pivot:aim.pivot,frameFraction:[(tipX-x)/w,(tipY-y)/h]}};
      const pose=f=>({frames:[f],fps:0,loop:true});
      function clip(...frames){return {frames,fps:13,loop:false};}
      const actions={
        idle:pose(idle),guard:pose(guard),crouch:pose(crouch),hit:pose(hit),ko:pose(down),jump:pose(jump),
        walk:{frames:[start,pass,end,lift],fps:8,loop:true},
        attack,heavy,low:clip(crouch,low,deploy),
        throw:clip(guard,grab,crouch),deploy:clip(crouch,short,trigger),
        reload:clip(optic,trigger,guard),shoot:clip(guard,aim,guard),roll:clip(crouch,pass,guard),
        charge:clip(optic,deploy,trigger),optic:clip(trigger,optic,idle)
      };
      // Keep slots 0/1/2 as the first frames of each phase. In particular
      // the projectile socket and the two sensors stay on frame 1. Only
      // the order in phaseMap is chronological. Repeats hold key poses.
      if(pages.prise && pages.capteur && pages.affut){
        const twins=(name,row)=>[0,1].map(n=>frame(name,4*row+2*side+n));
        const [dip,brace]=twins('prise',0),[reach,draw]=twins('prise',1),[cross,back]=twins('prise',2);
        const [unclip,rise]=twins('capteur',0),[press,clear]=twins('capteur',1),[scan,shade]=twins('capteur',2);
        const [unsling,ready]=twins('affut',0),[shoulder,kick]=twins('affut',1),[lower,sling]=twins('affut',2);
        // The supports stay on the ground through the sweep. The rear
        // hand catches the body before the free leg returns underneath.
        function path(slot,start,hit,exit){
          const frames=[...new Set([start[0],hit[0],exit[0],...start,...hit,...exit])];
          const track=list=>list.map(f=>frames.indexOf(f));
          phaseMap[slot]={startup:track(start),active:track(hit),recovery:track(exit)};
          const [startup,active,recovery]=actions[slot].frames;
          // The arena still resolves the legacy silhouette in each
          // phase, including where a giant sets a wider arena limit.
          actions[slot]={...clip(...frames),footprint:{startup,active,recovery}};
        }
        path('low',[guard,cross,crouch,dip,dip],[low],[brace,brace,dip,crouch,cross,guard,idle]);
        path('throw',[guard,cross,reach],[grab],[draw,draw,draw,back,back,cross,guard,guard,idle]);
        path('roll',[guard,dip,cross],[pass,back,back,back],[cross,cross,end,guard,idle]);
        path('deploy',[guard,clear,clear,unclip,unclip,unclip],[short],[rise,rise,clear,press,trigger,trigger,clear,guard,idle]);
        path('reload',[guard,clear,press,press],[trigger],[press,clear,clear,cross,guard,idle]);
        // The field scanner is put away before the long placement. The
        // release tick still uses the outstretched hand at the far beacon.
        path('charge',[guard,scan,optic,shade,shade,scan,clear,unclip,unclip,unclip],[deploy],
          [rise,rise,clear,press,trigger,trigger,clear,cross,guard,idle]);
        path('optic',[guard,clear,scan,scan,shade,shade],[optic],[shade,shade,scan,scan,clear,cross,guard,idle]);
        // Follow the barrel while the carbine is still hot. The middle
        // pair belongs to the same side as the active drawing.
        [shoulder.muzzle,kick.muzzle]=pages.affut.muzzles.slice(2*side,2*side+2);
        path('shoot',[guard,unsling,unsling,ready,ready,shoulder,shoulder],[aim],
          [kick,kick,shoulder,shoulder,lower,lower,sling,sling,unsling,guard,idle,idle]);
      }
      return actions;
    }
    const actionMap={light:'attack',heavy:'heavy',low:'low',throw:'throw',special:'deploy',
      specialDown:'reload',specialForward:'shoot',specialBack:'roll',super:'charge',utility:'optic'};
    const phaseMap={};
    for(const name of Object.values(actionMap))phaseMap[name]={startup:[0],active:[1],recovery:[2]};
    if(pages.direct && pages.coude){
      phaseMap.attack={startup:[0,1,2],active:[3],recovery:[4,4,0,5]};
      phaseMap.heavy={startup:[0,1,1,2],active:[3],recovery:[4,4,5,6,6,7]};
    }
    return {
      coverage:'action-frames',displayHeight:230,baseFrameHeight:pages.droite.height,facing:1,mirror:false,
      renderStyle:'painted',fallbackMissingActions:false,sourceFrameHeights:heights,
      actions:moves(1),oppositeActions:moves(-1),actionMap,phaseMap,
      nativeAttachments:{sides},
      nativeDirectionRegions:{schema:'cqc.native-direction-regions/1',uid,regions}
    };
  }
  root.CQC_PARALLAXE_ACTIONS=motion;
})(globalThis);
