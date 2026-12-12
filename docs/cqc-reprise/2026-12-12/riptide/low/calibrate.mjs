const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const round=v=>Math.round(v*100000)/100000;
export function calibrate(row,f,costume){
  const {reference,sheet:{W,H,clear,parts}}=row;
  const sliding=row.slot==='specialDown',deep=!!f.combat.moves.low.lowProfile;
  if(W<=H||W<1250||H<440)throw Error('Small sheet');
  if(clear<.25)throw Error('Residual background');
  if(parts.length!==3)throw Error('Expected three silhouettes');
  for(const p of parts){
    const [,,w,h]=p.bounds;
    if(p.other||p.edge>4)throw Error('Overlapping or clipped artwork');
    if(w>W*.54||w<H*.25||h<H*.43)throw Error('Unexpected width or height');
    if(p.sole<=0||p.sole>=w)throw Error('Missing support');
  }
  const [a,b,r]=parts,[,,rw,rh]=reference.bounds;
  // Stillwell’s frayed coat hangs below the ankle on the active drawing.
  // Its narrow train is the first isolated patch, before the planted boot.
  if(row.key==='vb_stillwell_derive_low'&&b.boots.length===3){
    const [left,right]=b.boots[1];
    b.sole=(left+right+1)*.5;
  }
  const standing=230*(f.loreHeightMeters||1.78)/1.78;
  const stance=(a.bounds[3]+r.bounds[3])/2;
  const baseline=(reference.sole-costume.pivot*rw)/rh;
  if(sliding){
    // In a sliding step the front boot accepts the weight. Keep the pelvis
    // above the support area; the engine supplies all forward movement.
    const cells=parts.map((p,i)=>{
      const h=p.bounds[3];
      const sole=(p.feet[0]+p.feet[1]+1)*.5;
      const ratio=clamp(.685*h/stance,i===1 ? .46 : .615,i===1 ? .58 : .742);
      return [...p.bounds,sole,round(ratio),0];
    });
    return {cells,contact:null};
  }
  // Standing alpha area gives a scale estimate independent of extended
  // limbs. Damp changes caused by fabric overlap or a folded leg.
  const norm=Math.sqrt(reference.area/((a.area+r.area)/2))/rh;
  const scale=clamp(norm*stance*(deep ? .835 : .97),deep ? .62 : .81,deep ? .682 : .98)/stance;
  const reach=f.reach*f.combat.moves.low.reach/standing;
  const [tipX,tipY]=b.toe,extension=tipX-b.sole;
  if(extension<.46*stance)throw Error('No extended shoe');
  const nativeScale=scale*clamp(Math.sqrt((a.area+r.area)/(2*b.area)),.84,1.04);
  const target=reach+.016;
  // Anchor the planted shoe at the same local offset in all three phases.
  // Allow a slight change of stance from rest for each new action.
  const support=clamp(target-extension*nativeScale,baseline-.051,baseline+.045);
  const contactScale=clamp((target-support)/extension,nativeScale*.91,nativeScale*1.065);
  // The toe may protrude past the active region by part of one boot. Pin
  // particularly wide stances further back, consistently across the strip.
  const offset=round(Math.min(support,reach+15.5/standing-extension*contactScale));
  const cells=parts.map((p,i)=>{
    const ratio=p.bounds[3]*(i===1?contactScale:scale);
    return [...p.bounds,p.sole,round(ratio),offset];
  });
  const drawnScale=cells[1][5]/b.bounds[3];
  const contact=[Math.round((offset+extension*drawnScale)*standing),Math.round((tipY-b.bounds[3])*drawnScale*standing)];
  return {cells,contact};
}
