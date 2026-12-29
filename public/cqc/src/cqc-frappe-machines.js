/* CQC · décharges et chocs des machines pilotables.
 * Native plate pixels and the tangent in the plate's painted axes.
 * The last tuple, when present, is the alternate planted hand. */
(function(root){
  'use strict';
  const byRig=new Map(),contacts=new WeakMap();
  const finite=Number.isFinite,rad=Math.PI/180;
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  for(const [id,face,height,tint,projected,slots] of [
    ["patriot_jd_authored_vr",1,237,"#b2ff9e",1,{"light":["network_projection",403.5,295.5,0.0,"data"],"heavy":["network_projection",237.5,347.5,0.0,"data"],"low":["network_projection",345.5,481.5,0.0,"data"]}],
    ["patriot_jd_authored_vr",-1,237,"#b2ff9e",1,{"light":["network_projection",69.5,296.5,180.0,"data"],"heavy":["network_projection",237.5,347.5,180.0,"data"],"low":["network_projection",131.5,478.5,180.0,"data"]}],
    ["patriot_gw_authored_vr",1,281,"#62eba8",1,{"light":["network_projection",811.5,292.5,0.0,"data"],"heavy":["network_projection",805.5,345.5,0.0,"data"],"low":["network_projection",814.5,397.5,0.0,"data"]}],
    ["patriot_gw_authored_vr",-1,281,"#62eba8",1,{"light":["network_projection",530.5,293.5,180.0,"data"],"heavy":["network_projection",537.5,344.5,180.0,"data"],"low":["network_projection",530.5,399.5,180.0,"data"]}],
    ["patriot_tj_authored_vr",1,284,"#b6f7ae",1,{"light":["network_projection",1246.5,257.5,0.0,"data"],"heavy":["network_projection",1093.5,347.5,0.0,"data"],"low":["network_projection",1244.5,436.5,0.0,"data"]}],
    ["patriot_tj_authored_vr",-1,284,"#b6f7ae",1,{"light":["network_projection",940.5,257.5,180.0,"data"],"heavy":["network_projection",1093.5,347.5,180.0,"data"],"low":["network_projection",938.5,436.5,180.0,"data"]}],
    ["patriot_tr_authored_vr",1,258,"#9af9cb",1,{"light":["network_projection",1701.5,342.5,0.0,"data"],"heavy":["network_projection",1509.5,344.5,0.0,"data"],"low":["network_projection",1635.5,478.5,0.0,"data"]}],
    ["patriot_tr_authored_vr",-1,258,"#9af9cb",1,{"light":["network_projection",1314.5,341.5,180.0,"data"],"heavy":["network_projection",1509.5,344.5,180.0,"data"],"low":["network_projection",1380.5,479.5,180.0,"data"]}],
    ["patriot_al_authored_vr",1,283,"#c8f590",1,{"light":["network_projection",2079.5,222.5,0.0,"data"],"heavy":["network_projection",1937.5,417.5,0.0,"data"],"low":["network_projection",2099.5,325.5,0.0,"data"]}],
    ["patriot_al_authored_vr",-1,283,"#c8f590",1,{"light":["network_projection",1799.5,222.5,180.0,"data"],"heavy":["network_projection",1937.5,417.5,180.0,"data"],"low":["network_projection",1780.5,324.5,180.0,"data"]}],
    ["reptile_pod_pw2010",1,238,"#f9be70",1,{"light":["casing",1110.5,499.5,0.0,"coil"],"heavy":["top_cap",1194.5,463.5,-10.0,"coil"],"low":["lower_cap",1202.5,717.5,8.0,"coil"]}],
    ["reptile_pod_pw2010",-1,238,"#f9be70",1,{"light":["casing",1110.5,499.5,180.0,"coil"],"heavy":["top_cap",1106.5,462.5,-170.0,"coil"],"low":["lower_cap",1125.5,718.5,172.0,"coil"]}],
    ["avian_pod_pw2010",1,236,"#96daf0",1,{"light":["casing",567.5,179.5,0.0,"coil"],"heavy":["top_cap",636.5,47.5,-10.0,"coil"],"low":["lower_cap",631.5,260.5,8.0,"coil"]}],
    ["avian_pod_pw2010",-1,236,"#96daf0",1,{"light":["casing",567.5,179.5,180.0,"coil"],"heavy":["top_cap",574.5,47.5,-170.0,"coil"],"low":["lower_cap",567.5,260.5,172.0,"coil"]}],
    ["arthropod_pod_pw2010",1,234,"#bddca0",1,{"light":["casing",431.5,348.5,0.0,"coil"],"heavy":["top_cap",492.5,321.5,-10.0,"coil"],"low":["lower_cap",496.5,534.5,8.0,"coil"]}],
    ["arthropod_pod_pw2010",-1,234,"#bddca0",1,{"light":["casing",431.5,348.5,180.0,"coil"],"heavy":["top_cap",429.5,321.5,-170.0,"coil"],"low":["lower_cap",438.5,535.5,172.0,"coil"]}],
    ["mammal_pod_pw2010",1,238,"#91ecf6",1,{"light":["casing",689.5,178.5,0.0,"coil"],"heavy":["casing",689.5,178.5,0.0,"coil"],"low":["casing",689.5,178.5,0.0,"coil"]}],
    ["mammal_pod_pw2010",-1,238,"#91ecf6",1,{"light":["casing",689.5,178.5,180.0,"coil"],"heavy":["casing",689.5,178.5,180.0,"coil"],"low":["casing",689.5,178.5,180.0,"coil"]}],
    ["pass19__gekko_suicide_mgs4_right",1,504,"#ffaa63",0,{"light":["near_foot",930.5,553.5,-3.0,"sole"],"heavy":["near_lower",414.5,298.5,-12.57,"ram"],"low":["near_foot",1055.5,649.5,4.0,"sole"],"special":["near_lower",435.5,253.5,-9.81,"burst"],"specialDown":["near_foot",992.5,583.5,4.0,"sole"],"specialForward":["near_foot",1046.5,616.5,-7.0,"sole"],"specialBack":["near_lower",441.5,247.5,-30.18,"ram"],"super":["near_lower",458.5,208.5,-15.32,"burst"]}],
    ["pass19__gekko_suicide_mgs4",-1,508,"#ffaa63",0,{"light":["near_foot",774.5,559.5,-177.0,"sole"],"heavy":["near_lower",140.5,265.5,-167.33,"ram"],"low":["near_foot",635.5,650.5,176.0,"sole"],"special":["near_lower",133.5,236.5,-170.1,"burst"],"specialDown":["near_foot",722.5,586.5,176.0,"sole"],"specialForward":["near_foot",639.5,635.5,-173.0,"sole"],"specialBack":["near_lower",128.5,238.5,-149.72,"ram"],"super":["near_lower",119.5,211.5,-164.58,"burst"]}],
    ["pass19__gekko_missile_mgs4_right",1,507,"#e4c4a0",0,{"light":["near_foot",966.5,640.5,-2.0,"sole"],"heavy":["near_foot",966.5,640.5,7.0,"sole"],"low":["near_foot",966.5,640.5,11.0,"sole"],"specialDown":["near_foot",966.5,640.5,11.0,"sole"],"specialForward":["near_foot",966.5,640.5,3.0,"sole"],"specialBack":["near_foot",966.5,640.5,6.0,"sole"],"super":["near_foot",966.5,640.5,4.0,"sole"]}],
    ["pass19__gekko_missile_mgs4",-1,502,"#e4c4a0",0,{"light":["near_foot",692.5,627.5,-178.0,"sole"],"heavy":["near_foot",692.5,627.5,173.0,"sole"],"low":["near_foot",692.5,627.5,169.0,"sole"],"specialDown":["near_foot",692.5,627.5,169.0,"sole"],"specialForward":["near_foot",692.5,627.5,177.0,"sole"],"specialBack":["near_foot",692.5,627.5,174.0,"sole"],"super":["near_foot",692.5,627.5,176.0,"sole"]}],
    ["pass19__gekko_mgr_right",1,509,"#e0b788",0,{"light":["near_foot",955.5,650.5,-0.0,"sole"],"heavy":["near_foot",955.5,650.5,10.0,"sole"],"low":["near_foot",955.5,650.5,12.0,"sole"],"special":["near_foot",955.5,650.5,5.0,"sole"],"specialDown":["near_foot",955.5,650.5,21.0,"sole"],"specialBack":["near_foot",955.5,650.5,8.0,"sole"],"super":["near_foot",955.5,650.5,6.0,"sole"]}],
    ["pass19__gekko_mgr",-1,504,"#e0b788",0,{"light":["near_foot",709.5,685.5,-180.0,"sole"],"heavy":["near_foot",709.5,685.5,170.0,"sole"],"low":["near_foot",709.5,685.5,168.0,"sole"],"special":["near_foot",709.5,685.5,175.0,"sole"],"specialDown":["near_foot",709.5,685.5,159.0,"sole"],"specialBack":["near_foot",709.5,685.5,172.0,"sole"],"super":["near_foot",709.5,685.5,174.0,"sole"]}],
    ["pass19__dwarf_gekko_trenchcoat_mgs4_right",1,462,"#c9d2b9",0,{"light":["near_lower",496.5,1196.5,56.52,"cloth"],"heavy":["near_lower",496.5,1196.5,76.2,"cloth"],"low":["near_lower",496.5,1196.5,56.84,"cloth"],"special":["near_lower",496.5,1196.5,64.92,"coil"],"specialDown":["near_lower",496.5,1196.5,63.93,"cloth"],"specialForward":["near_lower",496.5,1196.5,65.43,"cloth"],"super":["near_lower",496.5,1196.5,82.79,"cloth"]}],
    ["pass19__dwarf_gekko_trenchcoat_mgs4",-1,488,"#c9d2b9",0,{"light":["near_lower",455.5,1287.5,101.85,"cloth"],"heavy":["near_lower",455.5,1287.5,82.62,"cloth"],"low":["near_lower",455.5,1287.5,101.18,"cloth"],"special":["near_lower",455.5,1287.5,93.48,"coil"],"specialDown":["near_lower",455.5,1287.5,94.17,"cloth"],"specialForward":["near_lower",455.5,1287.5,93.11,"cloth"],"super":["near_lower",455.5,1287.5,76.27,"cloth"]}],
    ["pass19__dwarf_gekko_humanoid_mgr_right",1,454,"#c5ded5",0,{"light":["near_foot",98.5,1288.5,-7.0,"sole"],"heavy":["near_foot",98.5,1288.5,-2.0,"sole"],"low":["near_foot",98.5,1288.5,9.0,"sole"],"special":["near_foot",98.5,1288.5,-2.0,"coil"],"specialDown":["near_foot",98.5,1288.5,9.0,"sole"],"specialForward":["near_foot",98.5,1288.5,-2.0,"sole"],"specialBack":["near_foot",98.5,1288.5,-2.0,"sole"],"super":["near_foot",98.5,1288.5,-2.0,"sole"]}],
    ["pass19__dwarf_gekko_humanoid_mgr",-1,455,"#c5ded5",0,{"light":["near_foot",241.5,1267.5,-173.0,"sole"],"heavy":["near_foot",241.5,1267.5,-178.0,"sole"],"low":["near_foot",241.5,1267.5,171.0,"sole"],"special":["near_foot",241.5,1267.5,-178.0,"coil"],"specialDown":["near_foot",241.5,1267.5,171.0,"sole"],"specialForward":["near_foot",241.5,1267.5,-178.0,"sole"],"specialBack":["near_foot",241.5,1267.5,-178.0,"sole"],"super":["near_foot",241.5,1267.5,-178.0,"sole"]}],
    ["pass19__fenrir_mgr:right",1,286,"#bbe6ec",0,{"light":["front_near_paw",728.5,215.5,6.0,"clamp"],"heavy":["head",490.5,489.5,-9.69,"ram"],"low":["front_near_paw",728.5,215.5,6.0,"sole"],"specialForward":["front_near_upper",229.5,80.5,-23.72,"ram"]}],
    ["pass19__fenrir_mgr:left",-1,296,"#bbe6ec",0,{"light":["front_near_paw",579.5,696.5,174.0,"clamp"],"heavy":["head",616.5,675.5,-171.53,"ram"],"low":["front_near_paw",579.5,696.5,174.0,"sole"],"specialForward":["front_near_upper",80.5,574.5,-161.23,"ram"]}],
    ["pass19__hammerhead_mgr_right",1,392,"#e0e9fa",0,{"light":["gun",1247.5,698.5,-4.86,"jet"],"heavy":["gun",1247.5,698.5,4.22,"jet"],"low":["gun",1249.5,697.5,5.37,"jet"],"specialForward":["gun",1247.5,698.5,-1.5,"jet"],"specialBack":["gun",1249.5,702.5,-4.48,"jet"],"super":["gun",1247.5,698.5,9.25,"jet"]}],
    ["pass19__hammerhead_mgr",-1,360,"#e0e9fa",0,{"light":["gun",795.5,669.5,-174.79,"jet"],"heavy":["gun",795.5,669.5,176.56,"jet"],"low":["gun",795.5,669.5,175.27,"jet"],"specialForward":["gun",795.5,669.5,-177.5,"jet"],"specialBack":["gun",791.5,667.5,-174.48,"jet"],"super":["gun",795.5,669.5,172.04,"jet"]}],
    ["dwalker_mgsv_right",1,374,"#dcb685",0,{"light":["far_upper",377.5,862.5,-4.16,"ram"],"heavy":["far_foot",940.5,986.5,3.0,"sole"],"low":["far_foot",940.5,986.5,12.0,"sole"],"throw":["far_upper",374.5,848.5,-9.99,"ram"],"specialForward":["far_upper",374.5,848.5,-17.78,"ram"]}],
    ["dwalker_mgsv2015",-1,376,"#dcb685",0,{"light":["near_upper",46.5,397.5,-149.88,"ram"],"heavy":["near_foot",777.5,542.5,177.0,"sole"],"low":["near_foot",777.5,542.5,168.0,"sole"],"throw":["near_upper",46.5,397.5,-149.59,"ram"],"specialForward":["near_upper",46.5,397.5,-157.06,"ram"]}],
    ["walker_gear_mgsv_right",1,382,"#a7ddcf",0,{"light":["far_upper",364.5,815.5,-14.87,"ram"],"heavy":["far_foot",1025.5,955.5,4.0,"sole"],"low":["far_foot",1025.5,955.5,13.0,"sole"],"throw":["far_upper",398.5,787.5,-21.07,"ram"],"specialForward":["far_upper",393.5,791.5,-25.52,"ram"]}],
    ["walker_gear_mgsv2015",-1,368,"#a7ddcf",0,{"light":["near_upper",85.5,468.5,171.99,"ram"],"heavy":["near_foot",830.5,507.5,176.0,"sole"],"low":["near_foot",830.5,507.5,167.0,"sole"],"throw":["near_upper",128.5,555.5,165.82,"ram"],"specialForward":["near_upper",116.5,507.5,163.12,"ram"]}],
    ["virgil_at9_survive2018",1,258,"#f39686",1,{"light":["red_optic",399.5,727.5,8.74,"coil"],"heavy":["red_optic",399.5,727.5,0.0,"coil"],"low":["pedestal",561.5,511.5,-3.0,"coil"],"throw":["red_optic",399.5,727.5,-8.82,"coil"],"special":["red_optic",399.5,727.5,11.42,"coil"],"super":["red_optic",399.5,727.5,0.0,"coil"]}],
    ["virgil_at9_survive2018",-1,258,"#f39686",1,{"light":["red_optic",399.5,727.5,171.26,"coil"],"heavy":["red_optic",399.5,727.5,180.0,"coil"],"low":["pedestal",281.5,513.5,-177.0,"coil"],"throw":["red_optic",399.5,727.5,-171.18,"coil"],"special":["red_optic",399.5,727.5,168.58,"coil"],"super":["red_optic",399.5,727.5,180.0,"coil"]}],
    ["mk2_mgs4_right",1,315,"#76dfe8",0,{"light":["manipulator_near_finger_native",1468.5,329.5,-18.68,"clamp"],"heavy":["manipulator_near_finger_native",1468.5,329.5,-7.6,"clamp"],"low":["manipulator_near_finger_native",1468.5,329.5,-2.78,"clamp"],"throw":["hull",454.5,284.5,8.0,"ram"],"special":["manipulator_near_finger_native",1460.5,338.5,-11.71,"coil"],"super":["manipulator_near_finger_native",1460.5,338.5,-12.0,"coil"]}],
    ["mk2_mgs4_ps3_2008",-1,331,"#76dfe8",0,{"light":["manipulator_near_finger_native",706.5,1177.5,-161.24,"clamp"],"heavy":["manipulator_near_finger_native",706.5,1177.5,-166.41,"clamp"],"low":["manipulator_near_finger_native",706.5,1177.5,-177.17,"clamp"],"throw":["hull",65.5,221.5,172.0,"ram"],"special":["manipulator_cable_native",411.5,1143.5,-172.0,"coil"],"super":["manipulator_cable_native",411.5,1143.5,-172.0,"coil"]}],
    ["mk3_mgs4_right",1,313,"#fa9b87",0,{"light":["manipulator_near_finger_native",1469.5,298.5,-19.68,"clamp"],"heavy":["manipulator_near_finger_native",1469.5,298.5,-7.66,"clamp"],"low":["manipulator_near_finger_native",1469.5,298.5,3.13,"clamp"],"throw":["hull",460.5,250.5,8.0,"ram"],"special":["manipulator_near_finger_native",1456.5,313.5,-11.71,"coil"],"super":["manipulator_near_finger_native",1456.5,313.5,-12.0,"coil"]}],
    ["mk3_mgs4_ps3_2008",-1,347,"#fa9b87",0,{"light":["manipulator_near_finger_native",694.5,1169.5,178.02,"clamp"],"heavy":["manipulator_near_finger_native",694.5,1169.5,173.04,"clamp"],"low":["manipulator_near_finger_native",694.5,1169.5,162.02,"clamp"],"throw":["hull",62.5,221.5,172.0,"ram"],"special":["manipulator_cable_native",381.5,1087.5,-172.0,"coil"],"super":["manipulator_cable_native",381.5,1087.5,-172.0,"coil"]}],
    ["gekko_mgs4_right",1,378,"#f5cd9c",0,{"light":["far_foot",898.5,932.5,1.0,"sole"],"heavy":["far_foot",898.5,932.5,7.0,"sole"],"low":["far_foot",898.5,932.5,12.0,"sole"],"throw":["far_foot",898.5,932.5,10.0,"sole"],"specialDown":["far_foot",898.5,932.5,8.0,"sole"],"specialForward":["far_foot",898.5,932.5,2.0,"sole"],"super":["far_foot",898.5,932.5,9.0,"sole"]}],
    ["gekko_mgs4_ps3_2008",-1,393,"#f5cd9c",0,{"light":["near_foot",720.5,567.5,179.0,"sole"],"heavy":["near_foot",720.5,567.5,173.0,"sole"],"low":["near_foot",720.5,567.5,168.0,"sole"],"throw":["near_foot",720.5,567.5,170.0,"sole"],"specialDown":["near_foot",720.5,567.5,172.0,"sole"],"specialForward":["near_foot",720.5,567.5,178.0,"sole"],"super":["near_foot",720.5,567.5,171.0,"sole"]}],
    ["dwarf_gekko_mgs4_ps3_2008",1,277,"#8bdad0",0,{"light":["arm2_hand",854.5,1091.5,151.19,"clamp",["arm1_hand",932.5,832.5,174.0,"clamp"]],"heavy":["arm2_hand",854.5,1091.5,169.78,"clamp",["arm1_hand",932.5,832.5,174.0,"clamp"]],"low":["arm2_hand",854.5,1091.5,174.91,"clamp",["arm1_hand",932.5,832.5,-171.0,"clamp"]],"throw":["sphere",352.5,199.5,-2.0,"ram"],"special":["arm2_hand",710.5,1002.5,-141.94,"coil"],"super":["arm2_hand",703.5,1084.5,-155.0,"coil"]}],
    ["dwarf_gekko_mgs4_ps3_2008",-1,326,"#8bdad0",0,{"light":["arm2_hand",861.5,1089.5,-83.19,"clamp",["arm0_hand",914.5,579.5,-112.0,"clamp"]],"heavy":["arm2_hand",861.5,1089.5,-101.78,"clamp",["arm0_hand",914.5,579.5,-112.0,"clamp"]],"low":["arm2_hand",861.5,1089.5,-106.91,"clamp",["arm0_hand",914.5,579.5,-127.0,"clamp"]],"throw":["sphere",79.5,240.5,-178.0,"ram"],"special":["arm2_hand",712.5,1038.5,-172.4,"coil"],"super":["arm2_hand",712.5,1038.5,-158.0,"coil"]}],
    ["khamsin_mgr2013_right",1,600,"#ffb161",0,{"specialForward":["far_foot",2090.5,376.5,-3.0,"sole"]}],
    ["khamsin_mgr2013_left",-1,573,"#ffb161",0,{"specialForward":["near_foot",785.5,446.5,-177.0,"sole"]}],
    ["cunningham_hover_platform_mpo2006",1,177,"#dfc9aa",0,{"light":["far_weapon",908.5,1083.5,0.09,"ram"],"heavy":["casing",451.5,373.5,-4.0,"ram"],"low":["perimeter_rails",475.5,1077.5,3.0,"jet"],"throw":["casing",451.5,373.5,-4.0,"ram"]}],
    ["cunningham_hover_platform_mpo2006",-1,177,"#dfc9aa",0,{"light":["near_weapon",697.5,829.5,-175.13,"ram"],"heavy":["casing",130.5,381.5,-176.0,"ram"],"low":["perimeter_rails",105.5,1082.5,177.0,"jet"],"throw":["casing",130.5,381.5,-176.0,"ram"]}]
  ])byRig.set(id+'/'+face,{height,tint,projected,slots});

  // Keep the draw token, never the actor. A Codex seek can draw either
  // camera first, change outfits or use a different canvas for the effect.
  function capture(c,pose,model,parts,rig=pose){
    const token=pose?.nativeSpriteMotion,move=pose?.versusMove;
    if(!token||typeof token!=='object'||pose.attackPhase!=='active'||
       move?.kind!=='melee'||move.level==='throw'||pose.hit||pose.ko||
       !(move.active>0)||!finite(pose.phaseProgress)||!c?.getTransform||!model)return false;
    const face=pose.face===-1?-1:1,slot=pose.moveSlot;
    const rule=byRig.get(model.id+'/'+face),pin=rule?.slots[slot];
    if(!Array.isArray(pin))return false;
    const [part,u,v,theta,style]=pin[5]&&!pose.commandMotion?pin[5]:pin;
    const cell=parts.pose(model,rig).get(part);
    if(!cell?.visible||!(cell.opacity>0)||!cell.rect)return false;
    const [left,top,w,h]=cell.rect;
    if(u<left||v<top||u>=left+w||v>=top+h)return false;
    // Rotate about the native pivot before converting into screen space.
    // In particular a reflected camera is not a negated pixel coordinate.
    const base=c.getTransform(),m=cell.matrix;
    const a=base.a*m[0]+base.c*m[1],b=base.b*m[0]+base.d*m[1];
    const d=base.b*m[2]+base.d*m[3],k=base.a*m[2]+base.c*m[3];
    const angle=(cell.textureRotation||0)*rad,cos=Math.cos(angle),sin=Math.sin(angle);
    const ox=(u-left-cell.pivot[0])*cell.imageScale,oy=(v-top-cell.pivot[1])*cell.imageScale;
    const i=cos*ox-sin*oy,j=sin*ox+cos*oy;
    const x=base.e+base.a*m[4]+base.c*m[5]+a*i+k*j;
    const y=base.f+base.b*m[4]+base.d*m[5]+b*i+d*j;
    const tx=Math.cos(angle+theta*rad),ty=Math.sin(angle+theta*rad);
    const dx=a*tx+k*ty,dy=b*tx+d*ty;
    const scale=Math.hypot(base.c,base.d)*rule.height/216;
    if(!(scale>0&&Math.hypot(dx,dy)>0)||!finite(x+y+dx+dy+scale))return false;
    const t=clamp(pose.phaseProgress+.5/move.active,0,1);
    contacts.set(token,{x,y,angle:Math.atan2(dy,dx),scale,style,face,t,slot,
      tint:rule.tint,projected:rule.projected,opacity:cell.opacity});
    return true;
  }

  function discharge(s,view,actor,hit){
    const box=hit||(actor&&root.CQCCombat048Pass8?.hitbox?.(actor));
    if(!box||!view.toX||!view.toY)return;
    const left=view.toX(box.x),right=view.toX(box.x+box.w);
    const top=view.toY(box.y),bottom=view.toY(box.y+box.h);
    if(!finite(left+right+top+bottom)||right<=left||bottom<=top)return;
    const x=left+(right-left)*(s.face>0 ? .69:.31);
    const y=clamp(s.y,top+(bottom-top)*.22,bottom-(bottom-top)*.22);
    return {x,y};
  }

  function draw(c,token,view={},actor,hit,optics){
    const s=contacts.get(token);
    if(!s||!c?.setTransform)return false;
    const target=s.projected&&discharge(s,view,actor,hit);
    if(s.projected&&!target)return false;
    const {x,y,scale,face,style,tint,slot}=s;
    const quiet=view.reducedMotion||view.noFlash||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false;
    const t=quiet ? .46:s.t,pulse=Math.sin(Math.PI*t),end=t*(2-t);
    const opacity=(finite(c.globalAlpha)?c.globalAlpha:1)*s.opacity*(quiet ? .46:.49+.50*pulse);
    const ink=style==='burst'?'#ffba61':style==='coil'&&!s.projected?'#8ff5fc':tint;
    const angle=target?Math.atan2(target.y-y,target.x-x):s.angle;
    const power=slot==='super'?1.26:slot==='light'?.83:slot==='heavy'?1.14:1;
    const reach=power*(quiet ? .62:.72+.25*pulse+.18*end);
    const width=clamp(.7/scale+.82,1,1.83);
    const floor=actor&&finite(actor.y)&&view.toY?.(actor.y);
    const spray=!quiet&&(optics?.spray??view.spray)!==false;
    const glow=!quiet&&c.createRadialGradient&&(optics?.lights??view.lights)!==false;
    const signal=style==='data'||style==='coil';
    function pool(u,r,alpha){
      // Limited to a small patch of the emitting part. No canvas filter
      // or full-screen bloom pass, even on a high-density Codex preview.
      const g=c.createRadialGradient(u,0,0,u,0,r);
      g.addColorStop(0,ink);g.addColorStop(.33,ink+'85');g.addColorStop(1,ink+'00');
      c.globalAlpha=opacity*alpha;c.fillStyle=g;c.fillRect(u-r,-r,r*2,r*2);
    }
    function line(stroke,alpha=1,color=ink){
      if(!quiet&&alpha>.73&&stroke>=1.12){
        c.strokeStyle='#112323';c.lineWidth=width*(stroke+1.6);c.globalAlpha=opacity*.54;c.stroke();
      }
      c.strokeStyle=color;c.lineWidth=width*stroke;c.globalAlpha=opacity*alpha;c.stroke();
    }
    function arc(cx,cy,r,theta,alpha,stroke=1,color=ink){
      c.beginPath();c.arc(cx,cy,r,-theta,theta);line(stroke,alpha,color);
    }
    function trail(z,u,v,r,alpha,stroke=1,color=ink){
      c.beginPath();c.moveTo(u,z);c.quadraticCurveTo(u*.45+v*.55,z+r*.08,v,z+r);
      line(stroke,alpha,color);
    }
    c.save();
    try{
      c.setTransform(1,0,0,1,0,0);
      if(c.canvas?.width>8&&c.canvas?.height>8){
        const edge=4,w=c.canvas.width-2*edge,h=c.canvas.height-edge;
        const maxY=finite(floor)&&floor>=y-2?Math.min(h,floor+1):h;
        c.beginPath();c.rect(edge,edge,w,Math.max(0,maxY-edge));c.clip();
      }
      c.translate(x,y);c.rotate(angle);c.scale(scale,face*scale);
      c.lineJoin='round';c.lineCap='round';
      const position=target?Math.hypot(target.x-x,target.y-y)/scale:0;
      // The confirmed hit, sparks and guard ring belong to CQC_IMPACTS.
      // These short paths are also visible when a strike misses.
      if(glow){
        pool(0,(signal?13:style==='burst'?30:16)*reach,signal ? .8:.52);
        if(target&&position>9)pool(position,14*reach,.69);
      }
      if(!quiet&&!target&&!signal){
        // A short, tapered wake follows the tangent.
        const len=(style==='jet'?42:style==='clamp'?26:36)*reach;
        for(const z of [-1,1]){
          c.beginPath();c.moveTo(2,0);
          c.quadraticCurveTo(-len*.34,z*2,-len,z*(5+7*pulse));
          c.quadraticCurveTo(-len*.45,z*3,-len*.04,z*4);
          c.closePath();c.fillStyle=ink;c.globalAlpha=opacity*.41;c.fill();
        }
      }
      if(style==='data'){
        const step=position*.39,off=(slot==='heavy'?-1:1)*(3+pulse*3);
        c.beginPath();c.moveTo(0,0);c.lineTo(step,0);c.lineTo(step+4,off);
        c.lineTo(Math.max(step+4,position-5),off);c.lineTo(position,0);
        line(5.2,.33);line(1.37,.96,'#edffee');
        const q=position*end;
        c.beginPath();c.rect(q-1.6,(end>.48?off:0)-1.6,3.2,3.2);line(1.3,1);
        c.beginPath();c.rect(position-4,-4,8,8);line(1.2,.85);
        if(spray)for(const side of [-1,1])trail(8*side,position+1,position-9,0,pulse*.8,.85);
      }else if(style==='coil'){
        const z=target?position:16*reach;
        c.beginPath();c.moveTo(0,0);
        for(let i=1;i<6;i++)c.lineTo(z*i/6,(i%2?1:-1)*reach*(1+2*Math.cos(i*1.3+t*6)));
        c.lineTo(z,0);line(5,.36);line(1.43,.97,'#e6fcff');
        if(spray&&z>13){
          const fork=.39+.1*pulse;
          for(const d of [-1,1]){
            c.beginPath();c.moveTo(z*fork,0);c.lineTo(z*(fork+.06),d*4);
            c.lineTo(z*(fork+.14),d*3);c.lineTo(z*(fork+.22),d*(7+3*pulse));
            line(1,.87);
          }
        }
        arc(-2,0,4,.95,.9,1.5);
        arc(z-4,0,5+3*pulse,1.43,.93,1.24);
        if(spray)for(const side of [-1,1])trail(side*3,z-1,z-6-end*8,side*4,.6);
      }else if(style==='burst'){
        const r=(7+10*end)*reach;
        arc(-3,0,r,1.61,.64,3.5,'#dc6832');arc(-3,0,r,1.32,.82,1.28,'#ffe9ae');
        arc(-3,0,r*.45,1.72,.92,1.9);
        if(spray)for(let i=-3;i<=3;i++){
          const k=(i%2===0 ? .81:1)*r;
          trail(i*k*.21,.65*k,k*1.5,i*2.35,.8,.93);
        }
      }else if(style==='jet'){
        for(let i=0;i<3;i++){
          const d=(i+1)*(6+end*4)*reach;
          arc(-d*1.39,0,d,.78,.9-.19*i,2-i*.47);
          if(spray)for(const side of [-1,1])trail(side*d*.74,-d*.74,-d*1.74,side*2,.4);
        }
      }else if(style==='clamp'){
        for(const side of [-1,1]){
          const z=side*(6.4-4.1*end)*reach;
          trail(z,2,-19*reach,side*7.7,.76,1.65);
          trail(z*.55,4,-12*reach,side*5.2,.9,.98,'#efffff');
        }
        arc(-5,0,7,pulse*.76+.31,.89,1.18);
      }else if(style==='sole'){
        const turn=slot==='low'?-1:1;
        for(const side of [-1,1]){
          const z=side*5*reach;
          trail(z,3,-30*reach,turn*10,.69,1.37);
          if(!quiet)trail(z*1.6,-4,-25*reach,turn*11,.4,.89);
        }
        arc(-6,0,8+end*3,.85,.85,1.82,'#fff1c8');
      }else if(style==='cloth'){
        for(let i=-1;i<=1;i++)trail(i*3*reach,1,-(28+i*4)*reach,
          Math.sin(i*1.8+t*4)*9-6,.54+.2*i,1.04,'#d1e4ce');
      }else{
        arc(-9,0,11+end*3,.91,.87,2);
        arc(-6,0,8,.78,.91,1,'#fcfff2');
        for(const side of [-1,1]){
          trail(side*5,0,-26*reach,side*3,.72,1.61);
          if(!quiet)trail(side*9,-3,-18*reach,side*4,.46);
        }
      }
      return true;
    }finally{c.restore();}
  }
  root.CQC_FRAPPE_MACHINES=Object.freeze({capture,draw});
})(typeof window!=='undefined'?window:globalThis);
