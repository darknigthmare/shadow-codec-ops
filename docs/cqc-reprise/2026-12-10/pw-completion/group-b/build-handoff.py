"""Read native pixels to measure frames. This does not edit or resample any image."""
import hashlib,json
from pathlib import Path
from PIL import Image
import numpy as np
REPO=Path(__file__).resolve().parents[5]
DOC=Path(__file__).resolve().parent
PUBLIC=REPO/'public/cqc'
selection=json.loads((DOC.parent/'input/selection.json').read_text())
rows=[r for r in selection['rows'] if r['productionGroup']=='B']
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
write=lambda p,x:p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
cells={'black':(0,0,512,1024),'yellow':(512,0,1024,1024),'khaki':(0,0,1024,1536),'leaf':(0,0,768,512),'tiger-stripe':(768,0,1536,512),'choco-chip':(0,512,768,1024),'squares':(768,512,1536,1024)}
def geometry(p,cell):
 im=Image.open(p);assert im.mode=='RGBA';alpha=np.array(im.getchannel('A'));assert alpha.min()==0
 x0,y0,x1,y1=cell;ys,xs=np.where(alpha[y0:y1,x0:x1]>24);assert xs.size
 minx,maxx=x0+int(xs.min()),x0+int(xs.max())+1;miny,maxy=y0+int(ys.min()),y0+int(ys.max())+1
 rx,ry=max(x0,minx-3),max(y0,miny-3);right,bottom=min(x1,maxx+3),min(y1,maxy+3);rw,rh=right-rx,bottom-ry
 band=max(12,round((maxy-miny)*.075));a=alpha[maxy-band:maxy,rx:right]>24
 occupied=np.where(a.any(axis=0))[0];gaps=np.where(np.diff(occupied)>1)[0];assert gaps.size,(str(p),'feet inseparable')
 gap=max(gaps,key=lambda k:occupied[k+1]-occupied[k]);split=(occupied[gap]+occupied[gap+1])/2;contacts=[]
 for lo,hi in [(0,int(split)+1),(int(split)+1,rw)]:
  b=a[:,lo:hi];fy,fx=np.where(b);assert fx.size
  local_bottom=int(fy.max())+1;sole_depth=max(3,round((maxy-miny)*.008));sy,sx=np.where(b[max(0,local_bottom-sole_depth):local_bottom]);assert sx.size
  left=rx+lo+int(sx.min());rightfoot=rx+lo+int(sx.max())+1;floor=maxy-band+local_bottom
  contacts.append({'left':left,'right':rightfoot,'bottom':floor,'centerX':(left+rightfoot)/2})
 datum=sum(c['centerX']for c in contacts)/2;floor=max(c['bottom']for c in contacts)
 bounds={'left':minx-rx,'top':miny-ry,'right':maxx-rx,'bottom':floor-ry}
 return {'rect':[rx,ry,rw,rh],'pivot':[(datum-rx)/rw,(floor-ry)/rh],'previewDatumX':datum-rx,'previewStatureBounds':bounds,'bodyHeight':bounds['bottom']-bounds['top'],'nativeDimensions':list(im.size),'sourceFootDatum':{'x':datum,'y':floor},'supportContacts':contacts,'measurement':'Read-only alpha>24 native bounds, three-pixel margin, separate boots in lowest7.5percent; sole spans in lowest0.8percent; horizontal datum mean of both sole centres. No pixels edited, mirrored, recolored or resampled.'}
refindex=json.loads((DOC/'references/index.json').read_text());khakirefs=json.loads((DOC/'references/khaki-texture-receipt.json').read_text())
identity={'url':'https://www.konami.com/mg/s/img/history/chara_pw/chara_01.png','file':'docs/cqc-reprise/2026-12-10/pw-official/references/chara_01.png','sha256':'411f962e0af37ecf01a01ce614ebe2118078f62ae4cc22399f010f5b054f8bf6','scope':'Primary Konami PeaceWalker BigBoss identity, JungleFatigues seams, anatomy and equipment. Does not attest every alternate pattern.','physicallyViewed':True}
items=[];frames=[]
for row in rows:
 ident=row['runtimeCostumeId'];slug=ident.removeprefix('pw-jungle-fatigues-');rp=Path(row['sourceLocalPath']);lp=PUBLIC/'assets/pw-completion-20261210/left'/(ident+'.png');assert sha(rp)==row['source']['sha256']
 right=geometry(rp,cells[slug]);left=geometry(lp,(0,0,*Image.open(lp).size))
 for d,f,p in [('right',right,rp),('left',left,lp)]:
  f.update({'direction':d,'sha256':sha(p),'sourceImage':str(p)})
  if p.is_relative_to(PUBLIC):f['file']=str(p.relative_to(PUBLIC))
  assert abs(f['pivot'][0]*f['rect'][2]-f['previewDatumX'])<.001
  assert abs(f['pivot'][1]*f['rect'][3]-f['previewStatureBounds']['bottom'])<.001
  frames.append({'id':ident,**f})
 historical={'url':row['sourcePinnedURL'],'sha256':row['source']['sha256'],'scope':'P50 generated right drawing preserved at pinned commit; drawing continuity only, not primary evidence of official pattern.','physicallyViewed':True}
 refs=[identity,historical];specific=slug in ('black','yellow','khaki')
 if slug in ('black','yellow'):
  ref=next(r for r in refindex if ('noir'if slug=='black'else'jaune')in r['file']);refs.append({**ref,'scope':'Original PSP official DLC screenshot hosted by secondary outlet; palette and garment attestation, not orthographic metric geometry.','physicallyViewed':True})
 elif slug=='khaki':
  refs += [{'url':z['uses'][0]['url'],'pinnedDownloadURL':z['pinnedDownloadURL'],'file':z['savedFile'],'sha256':z['sha256'],'sourceGitBlobOID':z['gitBlobOID'],'scope':'Historically decoded original PSP CMD00001 shirt/trousers pixels, copied byte-identically from c7e; proves tan/khaki palette despite green cast in photographed display. Decoder not independently rerun in this pass.','physicallyViewed':True}for z in khakirefs]
 limits=['One static pose per facing; no new animation or weapon timing certified.','Native generated left1080x1456; no native4K/UHD or absolute1to1 claim.','Historical right raster unchanged; left is image-generation redraw using an existing left pose as structure, not a horizontal mirror.','Primary Konami identity and harness topology reviewed; hidden/back geometry is adapted to 2D and not metric-certified.']
 if not specific:limits.append('Specific original-game texture or screenshot for this alternate pattern not recovered in this pass. Pattern approximates P50 drawing; keep primary-pattern review open, do not claim independently primary-certified1to1.')
 item={'uid':'core__snake_pw','runtimeCostumeId':ident,'id':ident,'historicalCostumeId':row['costumeId'],'label':row['costume']+' — Peace Walker','family':'canonical','canonical':True,'incarnation':'Adult BigBoss/NakedSnake age39,1974, original PSP2010 PeaceWalker; no merger with MGS3/Venom/OldSnake/MSF soldier identities.','sourceRightSHA':sha(rp),'sourceLeftSHA':sha(lp),'sourceRightNativeSHA256':sha(rp),'sourceLeftNativeSHA256':sha(lp),'historicalRightFrame':row['frame'],'directions':{'right':right,'left':left},'frames':[right,left],'sources':refs,'specificOfficialPatternEvidence':specific,'coverage':'static-pose','renderStyle':'painted','review':{'status':'producer-reviewed-awaiting-independent-admission','reviewer':'pw_completion_b','reviewedAt':'2026-12-10','absolute1to1Certified':False,'nativeUHD':False,'sourceKind':'primary-identity-plus-specific-palette'if specific else'primary-identity-plus-historical-pattern-only','sources':refs,'limits':limits},'assetReview':{'status':'pending-independent-review','independentArt':False},'provenance':{'kind':'canonical-game-costume','sourceUID':'core__snake_pw','originalDesign':False,'canonicalAppearanceAttested':specific,'sources':refs}}
 items.append(item)
write(DOC/'handoff.json',{'schema':'cqc.pw-completion-group-b/1','date':'2026-12-10','group':'B','status':'seven-pairs-await-independent-review','costumes':items,'counts':{'costumes':7,'views':14,'newLeftDrawings':7,'recoveredRightDrawings':7,'newAnimations':0,'specificOfficialPatternEvidence':3,'historicalPatternEvidenceOnly':4}})
write(DOC/'geometry-audit.json',{'schema':'cqc.native-frame-geometry/1','status':'PASS','views':14,'pixelsEdited':False,'frames':frames})
print(json.dumps({'status':'PASS','pairs':len(items),'views':len(frames),'leftSHA256':{i['id']:i['sourceLeftSHA']for i in items}}))
