import json,copy,hashlib,shutil
from pathlib import Path
repo=Path('/workspace/shadow-codec-ops');work=Path('/tmp/cqc-lot4-20261203/machines');measured=json.loads((work/'source-measurements.json').read_text())

def make_machine(id,edition,source_names):
 return {'id':id,'edition':edition,'origin':[0,0],'scale':[1,1],'lot4NativeVariant':True,'sources':[{'id':n,**{k:measured[n][k] for k in ['file','sha256','bytes','width','height']}} for n in source_names],'parts':[]}
def add(m,id,source,index,pivot,scale,parent=None,socket=None,offset=None,z=10,rect=None,clip=None):
 c=measured[source]['components'][index];r=rect or c['rect'];pv=[pivot[0]-r[0],pivot[1]-r[1]]
 p={'id':id,'source':source,'rect':r,'pivot':pv,'offset':offset or [0,0],'imageScale':scale,'z':z,'channels':{},'lot4NativePivot':pivot}
 if clip:p['sourceClipPolygonNativeXY']=clip
 elif rect is None and 3<=len(c['nativeClip'])<=64:p['sourceClipPolygonNativeXY']=c['nativeClip']
 if parent:
  pp=next(p for p in m['parts'] if p['id']==parent);nativep=[pp['rect'][0]+pp['pivot'][0],pp['rect'][1]+pp['pivot'][1]]
  p.update(parent=parent,offset=[(socket[0]-nativep[0])*pp['imageScale'],-(socket[1]-nativep[1])*pp['imageScale']],lot4ParentSocketNativeXY=socket)
 m['parts'].append(p);return p

def bind(p,prop,ch,f=1,cosmetic=False):p['channels'].setdefault(prop,[]).append({'channel':ch,'factor':f,**({'cosmetic':True} if cosmetic else {})})
ray=make_machine('ray_mgs2_prototype_ps2_2001','MGS2 Sons of Liberty (2001 PS2) manned US Marines prototype, source-led front-left 2D projection',['ray-core','ray-legs','ray-arms'])
add(ray,'torso','ray-core',0,[300,710],.25,offset=[0,175],z=20)
p=add(ray,'head','ray-core',1,[1290,167],.20,'torso',[300,120],z=45);bind(p,'rotation','lot4Aim')
p=add(ray,'lower_jaw','ray-core',2,[1216,438],.20,'head',[1290,197],z=44);bind(p,'rotation','lot4Jaw',24)
add(ray,'tail_root','ray-core',3,[625,717],.16,'torso',[430,800],z=4)
add(ray,'tail_middle','ray-core',4,[975,718],.16,'tail_root',[961,950],z=3)
add(ray,'tail_tip','ray-core',5,[1274,731],.16,'tail_middle',[1209,949],z=2)
for i,id in enumerate(['tail_root','tail_middle','tail_tip']):bind(next(p for p in ray['parts'] if p['id']==id),'rotation','lot4Tail'+str(i),1,True)
add(ray,'near_upper','ray-legs',0,[689,175],.26,'torso',[155,705],z=40)
add(ray,'near_lower','ray-legs',2,[507,547],.24,'near_upper',[398,438],z=41)
add(ray,'far_upper','ray-legs',1,[970,139],.24,'torso',[450,705],z=8)
add(ray,'far_lower','ray-legs',3,[1015,547],.25,'far_upper',[1183,418],z=9)
add(ray,'near_shoulder','ray-arms',0,[111,309],.16,'torso',[132,235],z=35)
add(ray,'near_wing','ray-arms',1,[1446,235],.20,'near_shoulder',[440,305],z=34)
add(ray,'far_shoulder','ray-arms',2,[107,748],.16,'torso',[451,235],z=10)
add(ray,'far_wing','ray-arms',3,[583,823],.20,'far_shoulder',[435,813],z=9)
for side in ['near','far']:
 for seg in ['upper','lower']:bind(next(p for p in ray['parts'] if p['id']==side+'_'+seg),'rotation','lot4'+side.title()+seg.title())
 bind(next(p for p in ray['parts'] if p['id']==side+'_shoulder'),'rotation','lot4Wing'+side.title(),1,True)

rex=make_machine('rex_tts_gc_2004','Metal Gear Solid The Twin Snakes (2004 GameCube), distinct original-edition source, fixed frontal 2D projection',['rex-core','rex-legs','rex-equipment','rex-open'])
# Keep rear engine frame and central pelvis; unused copied shoulder armor stays in native PNG.
bodyclip=[[130,189],[755,189],[812,420],[570,455],[570,840],[245,840],[245,455],[35,430],[35,390],[130,390]]
add(rex,'torso','rex-core',0,[420,740],.30,offset=[0,295],z=20,clip=bodyclip)
p=add(rex,'cockpit_lid','rex-core',1,[1195,80],.50,'torso',[420,430],z=62);bind(p,'rotation','lot4Cockpit',-25)
p=add(rex,'lower_jaw','rex-core',2,[1250,379],.20,'torso',[420,500],z=41);bind(p,'rotation','lot4Cockpit',20)
p=add(rex,'cockpit_interior','rex-core',3,[1220,740],.18,'torso',[420,505],z=30);p['showWhen']=['part0Destroyed']
add(rex,'near_upper','rex-legs',0,[490,130],.32,'torso',[175,680],z=45)
add(rex,'near_lower','rex-legs',1,[900,50],.29,'near_upper',[299,477],z=46)
add(rex,'near_foot','rex-legs',2,[1320,130],.25,'near_lower',[808,455],z=47)
add(rex,'far_upper','rex-legs',3,[430,650],.28,'torso',[652,680],z=5)
add(rex,'far_lower','rex-legs',4,[849,552],.29,'far_upper',[293,990],z=6)
add(rex,'far_foot','rex-legs',5,[1303,650],.25,'far_lower',[809,980],z=7)
for side in ['near','far']:
 for seg in ['upper','lower','foot']:bind(next(p for p in rex['parts'] if p['id']==side+'_'+seg),'rotation','lot4'+side.title()+seg.title())
p=add(rex,'railgun_breech','rex-equipment',0,[350,450],.18,'torso',[210,230],z=10);bind(p,'rotation','lot4Aim')
p=add(rex,'railgun_barrel','rex-equipment',1,[1410,400],.25,'railgun_breech',[160,280],z=11);bind(p,'x','lot4RecoilX');bind(p,'y','lot4RecoilY')
p=add(rex,'radome_support','rex-equipment',2,[205,888],.18,'torso',[625,225],z=35)
p=add(rex,'radome','rex-equipment',3,[1100,775],.24,'radome_support',[604,672],z=36)
p['detachment']={'when':'part0Destroyed','clock':'destroy0Frames','duration':100,'vx':1,'vy':1.4,'gravity':.07,'spin':1.5,'fade':24}
partmap={p['id']:p for p in ray['parts']}
partmap['tail_root']['rotation']=38
partmap['tail_middle']['rotation']=-12
partmap={p['id']:p for p in rex['parts']}
partmap['near_upper']['sourceClipPolygonNativeXY']=[[180,210],[400,210],[410,295],[355,495],[160,495],[135,330],[160,250]]
partmap['far_upper']['sourceClipPolygonNativeXY']=[[170,730],[440,730],[440,1012],[170,1012],[150,900]]
rex['parts']=[p for p in rex['parts'] if p['id']!='cockpit_interior']
for p in rex['parts']:
 if p['id'] in ['cockpit_lid','lower_jaw']:
  p['channels']={};p['hideWhen']=['part0Destroyed']
openpart=add(rex,'cockpit_open','rex-open',0,[755,235],.25,'torso',[420,430],z=62)
openpart['showWhen']=['part0Destroyed']
models=[ray,rex]
for m in models:
 for p in m['parts']:
  if p.get('detachment'):
   cursor=p;x=y=0
   while cursor:
    x+=cursor['offset'][0];y+=cursor['offset'][1]
    cursor=next((v for v in m['parts'] if v['id']==cursor.get('parent')),None)
   p['detachment']['anchor']=[x,y]
for m in models:
 for p in m['parts']:
  assert all(0<=v<=p['rect'][i+2] for i,v in enumerate(p['pivot'])),(m['id'],p['id'],p['pivot'],p['rect'])
(work/'native-models.json').write_text(json.dumps(models,ensure_ascii=False,indent=2)+'\n')
print('Built',[(m['id'],len(m['parts'])) for m in models])
