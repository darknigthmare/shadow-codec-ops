// Reuse the same connected-alpha scan as the walking sprites. Here the
// center of support is between both boots, even when the head leans back.
export {measure} from '../../breakwater/walk/measure.mjs';

export function cells({sheet}){
  const {W,H,clear,parts}=sheet;
  if(W<=H||W<1250||H<440)throw Error('Planche trop petite');
  if(clear<.25)throw Error('Fond résiduel');
  if(parts.length!==4)throw Error(parts.length+' silhouettes au lieu de quatre');
  const heights=parts.map(p=>p.bounds[3]);
  const [high,low,guard,recoil]=heights;
  const tall=(high+recoil)/2;
  if(Math.min(high,recoil)<.65*H||Math.abs(high-recoil)>.18*tall)throw Error('Hauteurs debout incohérentes');
  if(Math.max(low,guard)>.78*tall||Math.min(low,guard)<.40*tall)throw Error('Hauteurs basses incohérentes');
  if(Math.abs(low-guard)>.14*tall)throw Error('Écart excessif entre les deux accroupissements');
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const short=clamp((low+guard)/2/tall,.525,.665);
  // Only small changes of scale between the two low states. Preserve the
  // drawn aspect ratio, ending both soles at the same world baseline.
  const ratios=[1,short+clamp((low-guard)/(2*tall),-.016,.016),
    short+clamp((guard-low)/(2*tall),-.016,.016),clamp(recoil/high,.95,1.005)];
  return parts.map((p,i)=>{
    const [,,w]=p.bounds;
    if(p.other)throw Error('Découpe empiétant sur une autre silhouette');
    if(p.edge>4)throw Error('Silhouette coupée au bord de la planche');
    if(w>W*.4||w<tall*.20)throw Error('Largeur anormale');
    const [left,right]=p.feet;
    if(left<0||right>=w||right-left<.23*tall)throw Error('Appuis trop rapprochés ou absents');
    const sole=(left+right+1)/2;
    return [...p.bounds,sole,Math.round(ratios[i]*1000)/1000];
  });
}
