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
      return {
        idle:pose(idle),guard:pose(guard),crouch:pose(crouch),hit:pose(hit),ko:pose(down),jump:pose(jump),
        walk:{frames:[start,pass,end,lift],fps:8,loop:true},
        attack,heavy,low:clip(crouch,low,deploy),
        throw:clip(guard,grab,crouch),deploy:clip(crouch,short,trigger),
        reload:clip(optic,trigger,guard),shoot:clip(guard,aim,guard),roll:clip(crouch,pass,guard),
        charge:clip(optic,deploy,trigger),optic:clip(trigger,optic,idle)
      };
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
