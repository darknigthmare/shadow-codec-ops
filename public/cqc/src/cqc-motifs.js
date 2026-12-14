/* Original stage accents for the Versus character scores. Positions are
 * measured from the actor's ground contact, never from the camera centre.
 * No bitmaps, emitters, random seeds, persistent particles or sound timers. */
(function(root){
  'use strict';
  const ink=Object.freeze({
    onde:'#87d8bc',cadran:'#f2cb8c',eclair:'#89d8ff',plume:'#ebdebe',
    neige:'#c7f4ff',ondelette:'#74cfef',note:'#ffdc9e',coeur:'#fd9893',
    carte:'#efc58a',griffe:'#f89972',brume:'#acc6ca',faille:'#ff9764',
    oeil:'#9be2cb',fleur:'#fff2e5',etincelle:'#ffda80',reseau:'#71e7cc',
    cible:'#ffa488',reflet:'#abddee',sable:'#eec589',spirale:'#d4b2ff',
    cristal:'#ed9f75',trace:'#cfe693',aile:'#a7cfee',echo:'#b9f1c7'
  });
  const {PI,cos,sin}=Math,tau=PI*2;
  const intensity={g:.53,i:.16,c:.35,w:.44,a:1,u:.85,h:.95,k:.04};
  const floorEffects=new Set(['ondelette','sable','trace','brume','cristal','faille']);
  function draw(c,motif,type,beat,t,phase,x,y,height,face){
    if(!Object.hasOwn(ink,motif)||t<0||t>=1||!Number.isFinite(height)||height<=0)return;
    const down=type==='ko'||type==='defaite',exit=type==='retrait',quiet=type==='nul';
    const release=exit||down;
    const power=intensity[beat.code]*(1-phase)**2;
    const size=Math.min(340,Math.max(94,height));
    const anchor=floorEffects.has(motif)?0:.62-.23*Number(beat.code==='c');
    const m=release?1-t:t,fade=Math.min(1,t*8,(1-t)*5);
    const tilt=face<0?-1:1;
    const pulse=.45+power*.55;
    const dist=27+13*m+power*6;
    c.save();
    c.translate(x,y);c.scale(tilt*size/100,size/100);
    c.lineJoin='round';c.lineCap='round';
    c.lineWidth=.66+.45*power;c.fillStyle=c.strokeStyle=ink[motif];
    c.globalAlpha*=fade*(quiet?.45:type==='final'?.93:.77)*(.65+.35*pulse);
    const alpha=c.globalAlpha;
    function path(...points){
      c.beginPath();c.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
      c.stroke();
    }
    function dot(a,b,r){c.beginPath();c.arc(a,b,r,0,tau);c.fill()}
    function arc(a,b,r,start=0,end=tau){c.beginPath();c.arc(a,b,r,start,end);c.stroke()}
    function spark(a,b,r){
      c.beginPath();c.moveTo(a,b-r);c.lineTo(a+r*.24,b-.4);c.lineTo(a+r,b);
      c.lineTo(a+.4*r,b+.3);c.lineTo(a,b+r);c.lineTo(a-.32*r,b+.4);
      c.lineTo(a-r,b);c.lineTo(a-.2*r,b-.45);c.closePath();c.fill();
    }
    // Contact effects stay below the stance. Other cues sit off the near
    // shoulder and yield to the actor when drawn through the body.
    if(anchor)c.translate((exit?-1:1)*dist,-anchor*100+ (down?30*t:0));
    switch(motif){
      case 'onde':
        for(let j=0;j<3;j++){
          const r=(m+j/3)%1;
          c.globalAlpha=alpha*(1-r);arc(-15,0,11+r*29,-1.1,.78);
        }
        break;
      case 'cadran':{
        arc(0,0,13,-PI*.7,PI*1.1);
        for(let j=0;j<12;j++)dot(11*cos(j*tau/12),11*sin(j*tau/12),j%3?.45:.95);
        const a=PI*(m*1.7-.9);path([0,0],[9*cos(a),9*sin(a)]);dot(0,0,1.45);break;
      }
      case 'eclair':
        for(let j=0;j<2;j++){
          const at=i=>sin(31*i+Math.floor(m*9)*13+j*2)*(2+4*power);
          c.globalAlpha=alpha*(1-j*.6);
          path([-12+j*2,22],[at(0),8],[at(1)-4,6],[at(2)+4,-6],[at(3),-8],[9+at(4),-24]);
        }
        break;
      case 'plume':
      case 'fleur':
      case 'neige':
        for(let j=0;j<6;j++){
          const p=(m+j*.17)%1;
          c.save();c.translate(-70+j*14+8*sin(j+5*p),-50+p*80);
          c.rotate(j+m*(j%2?3:-4));c.globalAlpha=alpha*sin(PI*p);
          if(motif==='neige'){
            for(let k=0;k<3;k++){path([0,-2.4],[0,2.4]);c.rotate(PI/3)}
          }else if(motif==='plume'){
            c.beginPath();c.moveTo(0,-6);c.quadraticCurveTo(5,0,0,5);c.quadraticCurveTo(-2,-4,0,-6);c.fill();
            path([0,0],[-1,7]);
          }else{
            c.scale(.9+sin(j+8*p)*.6,1);
            c.beginPath();c.moveTo(0,3);c.bezierCurveTo(-5,0,-2,-5,0,-2);
            c.bezierCurveTo(2,-5,5,0,0,3);c.fill();
          }
          c.restore();
        }
        break;
      case 'ondelette':
        for(let j=0;j<3;j++){
          const r=(m+j/3)%1;
          c.globalAlpha=alpha*(1-r);c.beginPath();c.ellipse(0,-1,12+53*r,2+8*r,0,0,tau);c.stroke();
        }
        break;
      case 'note':
        for(let j=0;j<3;j++){
          const p=(m+j/3)%1,a=3+j*5+5*sin(p*tau),b=10-39*p;
          c.globalAlpha=alpha*sin(PI*p);
          c.beginPath();c.ellipse(a,b,2.45,1.6,-.4,0,tau);c.fill();
          path([a+2,b],[a+2,b-10],[a+5,b-8]);
        }
        break;
      case 'coeur':
        c.translate(-11,0);path([-4,0],[4,0],[7,-3],[10,6],[13,-9-7*power],[16,2],[18,0],[32,0]);
        spark(-4+36*m,0,2+power);break;
      case 'carte':
        for(let j=-1;j<=1;j++){
          c.save();c.translate(j*(4+5*m),0);c.rotate(j*(.13+.4*m));
          c.globalAlpha=alpha*(j?.66:1);c.strokeRect(-5,-12,10,17);
          path([-2,-8],[2,-8]);c.restore();
        }
        break;
      case 'griffe':
        for(let j=0;j<3;j++){
          c.beginPath();c.moveTo(12+j*2,-22+5*j);c.quadraticCurveTo(10+5*j,1,9-m*32,3+m*14+j*4);
          c.quadraticCurveTo(16+4*j,1,12+j*2,-22+5*j);c.fill();
        }
        break;
      case 'brume':
        for(let j=0;j<9;j++){
          const p=(j*.17+m)%1,a=50*cos(j*7)+p*16,b=-5-31*p;
          const fog=c.createRadialGradient(a,b,0,a,b,13+16*p);
          fog.addColorStop(0,ink[motif]+'72');fog.addColorStop(1,ink[motif]+'00');
          c.globalAlpha=alpha*sin(PI*p);c.fillStyle=fog;c.fillRect(a-30,b-30,60,60);
        }
        break;
      case 'faille':
        for(const side of [-1,1]){
          path([0,-1],[side*22,-2],[side*25,-6],[side*31,-3],[side*(33+22*m),-6]);
          path([side*25,-6],[side*33,-10],[side*35,-10-9*power]);
        }
        break;
      case 'oeil':
        for(const side of [-1,1]){
          c.beginPath();c.moveTo(-14,0);c.quadraticCurveTo(0,side*16*sin(PI*t),14,0);c.stroke();
        }
        dot(4*sin(t*tau),0,2.6+pulse);break;
      case 'etincelle':
      case 'sable':
        for(let j=0;j<14;j++){
          const p=(m+j*.38197)%1,hot=motif==='etincelle';
          const a=hot?(p*30-13)*cos(j*9):((j%2?1:-1)*(13+44*p));
          const b=hot?10-33*p*(1+.33*sin(j*7)):-sin(PI*p)*(6+7*cos(j*4));
          c.globalAlpha=alpha*sin(PI*p);
          if(hot)spark(a,b,1.2+pulse);else path([a,b],[a-3,b-.4]);
        }
        break;
      case 'reseau':
        for(let j=0;j<6;j++){
          const a=tau*j/6+m*.55,r=12+3*sin(j*8+4*m);
          const u=r*cos(a),v=r*sin(a);
          path([0,0],[u,v],[13*cos(a+.9),13*sin(a+.9)]);dot(u,v,1.5);
        }
        break;
      case 'cible':
        c.rotate(.5*m);
        for(let j=0;j<4;j++){
          c.rotate(PI/2);const r=17-7*m;
          path([r-5,r],[r,r],[r,r-5]);
        }
        arc(0,0,4+pulse);break;
      case 'reflet':
        for(let j=-1;j<=1;j++){
          const a=24*m-14+j*5;c.globalAlpha=alpha*(j?.4:1);path([a-9,15],[a+7,-20]);
        }
        spark(24*m-16,0,4+power*4);break;
      case 'spirale':
        c.beginPath();
        for(let j=0;j<60;j++){
          const a=m*4+j*.194,r=(j/60)*(16+6*pulse);
          c.lineTo(r*cos(a),r*sin(a));
        }
        c.stroke();break;
      case 'cristal':
        for(let j=0;j<6;j++){
          const a=(j%2?1:-1)*(19+5*j),h=(12+8*sin(7*j))*sin(m*PI);
          path([a-3,0],[a,-h],[a+3,-h*.57],[a+3,0]);
        }
        break;
      case 'trace':
        for(let j=0;j<5;j++){
          const p=(j+m)/5;
          c.globalAlpha=alpha*(1-p);c.beginPath();
          c.ellipse(-57*p,-4-j%2*5,3.5,1.4,-.26,0,tau);c.fill();
        }
        break;
      case 'aile':
        c.translate(-50,-2);
        for(let j=0;j<4;j++){
          c.beginPath();c.moveTo(0,12);
          c.quadraticCurveTo(-15,10,-31+j*3,-(4+26*m)+7*j);
          c.quadraticCurveTo(-18,4,0,12);c.fill();
        }
        break;
      case 'echo':
        for(let j=0;j<10;j++){
          const a=j*3-14,b=1+(7+4*power)*Math.abs(sin(t*10+j*2.7))*sin(PI*j/10);
          path([a,-b],[a,b]);
        }
        break;
    }
    c.restore();
  }
  root.CQC_MOTIFS=Object.freeze({ink,draw});
})(globalThis);
