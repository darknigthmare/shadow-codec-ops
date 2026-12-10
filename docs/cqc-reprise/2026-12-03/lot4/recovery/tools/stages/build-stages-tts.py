import json,hashlib,copy
from pathlib import Path
from PIL import Image
R=Path('/workspace/shadow-codec-ops');W=Path('/tmp/cqc-lot4-20261203/stages');A=R/'public/cqc/assets/lot4-20261203/stages';D=R/'docs/cqc-reprise/2026-12-03/lot4/references/stages'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
refs=json.loads((W/'references-tts.json').read_text())
for row in refs:row['viewed']=True
(W/'references-tts.json').write_text(json.dumps(refs,ensure_ascii=False,indent=2)+'\n')
inc='Metal Gear Solid:TheTwinSnakes (2004GameCube edition); contemporary GameSpot2004 original-game capture and edition-attested combat photo from RetroAchievements; exact replay hardware for the latter not certified'
configs=json.loads('[{"slug": "tts-rex-hangar", "id": "tts_rex_hangar", "name": "VOIE DE RAVITAILLEMENT · ARÈNE REX", "core": "The Twin Snakes — arène REX", "color": "#0e1a18", "archEnd": 941, "archTop": -100, "template": "hangar", "weather": {"type": "dust", "enabled": true, "count": 5, "color": "#74908c", "label": "sparse REX-arena dust", "sourceCanonicalTiming": false}, "capture": ["tts-rex-hangar/rex-fight-2004.jpg", "tts-rex-hangar/rex-fight-camera.png"], "maps": [], "notes": "GameCube2004 TheTwinSnakes edition only. Preserved the actual SupplyRoute REX-fight rear wall seen in the combat photo: recessed rectangular horizontal-louver banks, a narrow central vertical pipe/rib cluster and small rectangular white fixture on its horizontal beam. The contemporary GameSpot2004 REX cutscene establishes high steel ceiling trusses, plain square building supports, cool white wall lights and the broad grey industrial arena floor. The photo-album foreground angled hydraulic masses are REX legs, not building pillars, and are deliberately absent from the newly drawn scene. This is not the pre-PAL UndergroundBase catwalk/control-room chamber, the1998PS1 arena or the ruined2014MGS4 hangar. The attested rear-wall motif is extended laterally for CQC. Exact bay counts, obscured side walls, light positions/counts, distant floor-panel relief, drainage fascia and apparent room breadth are authored adaptations because REX obscures these surfaces in the references. No REX, Snake, ghost portrait, boss health, album frame, logos or HUD is painted into the backdrop. SupplyRoute is the source guide\'s fight-location name; the stageID uses the established REX-hangar convention without merging editions. This art extension does not implement the original PAL puzzle, cutscenes, boss behavior or scripted destruction. Sparse dust is authored ambiance; the building and floor remain fixed."}]')
common=' Three separate independently generated native1672x941PNG planes retain unchanged source pixels. Metadata source crops preserve aspect ratio and use a fully opaque horizontal ground row as support; no image resampling, color editing or fake UHD enlargement was performed. Ground registration is568, ground overscan2200, architecture overscan1520, foreground starts620 and clips below609. Camera +/-220 at zoom0.9..1.15 is covered without repeating architecture. These images are not native UHD4K. Full Core/Versus/Academy/Chronicles route and live-combat QA remains pending parent integration.'
allhandoffs=[]
for c in configs:
 slug=c['slug'];layers=[];images=[]
 for kind in ['architecture','ground','foreground']:
  p=A/slug/(kind+'.png');im=Image.open(p).convert('RGBA');width,height=im.size;assert(width,height)==(1672,941)
  if kind=='architecture':
   y=0;h=c['archEnd'];outwidth=1520;x=-120;outy=c.get('archTop',568-h*outwidth/width);role='architecture';depth=.18;phase='background';transparent=False
   assert im.getchannel('A').getextrema()==(255,255)
  else:
   alpha=im.getchannel('A');assert alpha.getextrema()[0]==0
   y=next(y for y in range(height) if sum(v>=250 for v in alpha.crop((0,y,width,y+1)).get_flattened_data())>=width*.999)
   h=height-y;outwidth=2200 if kind=='ground' else 2000;x=(1280-outwidth)/2;outy=568 if kind=='ground' else 620;role=kind;depth=1 if kind=='ground' else 1.15;phase='background' if kind=='ground' else 'foreground';transparent=True
  layers.append({'id':'architecture' if kind=='architecture' else 'playable-ground' if kind=='ground' else 'near-ground-edge','file':p.relative_to(R/'public/cqc').as_posix(),'sha256':sha(p),'bytes':p.stat().st_size,'width':width,'height':height,'role':role,'phase':phase,'parallax':depth,'transparent':transparent,'sourceRect':{'x':0,'y':y,'width':width,'height':h},'rect':{'x':x,'y':outy,'width':outwidth,'height':h*outwidth/width},'referenceURLs':[],'pixelsEdited':False})
  images.append({'file':p.relative_to(R/'public/cqc').as_posix(),'bytes':p.stat().st_size,'sha256':sha(p),'dimensions':[width,height],'nativeUHD':False,'pixelsEdited':False})
 captures=[]
 for rel in c['capture']:
  row=next(row for row in refs if row['file'].endswith('/'+rel));captures.append({'url':row['url'],'file':row['file'],'sha256':row['sha256'],'incarnation':inc,'source':row['scope'],'sourceType':'original_game_capture','viewed':True,'exactHardwareCertified':False})
 maps=[]
 for rel,study,bounds in c['maps']:
  row=next(row for row in refs if row['file'].endswith('/'+rel));m={'url':row['url'],'file':row['file'],'sha256':row['sha256'],'source':row['scope'],'type':'secondary_extracted_game_geometry','viewed':True}
  if study:
   p=D/study;m['studyCrop']={'file':p.relative_to(R).as_posix(),'sha256':sha(p),'sourcePixelBounds':bounds,'purpose':'Reference inspection/input crop only; not generated art or modified runtime pixels. Original map preserved unchanged.'}
  maps.append(m)
 captures[1]['studyCrop']={'file':(D/'tts-rex-hangar/rear-wall-study.png').relative_to(R).as_posix(),'sha256':sha(D/'tts-rex-hangar/rear-wall-study.png'),'sourcePixelBounds':[470,195,1250,765],'purpose':'Reference inspection/input crop only; excludes foreground REX legs and album UI. Original capture retained unchanged.'}
 for layer in layers:layer['referenceURLs']=[r['url'] for r in captures]
 notes=c['notes']+common;ground=layers[1]
 stage={'id':c['id'],'name':c['name'],'incarnation':inc,'targetCoreIDs':[c['id']],'targetEpisodeIDs':[c['id']],'approved':True,'candidateOnly':False,'status':'native_source_reviewed_runtime_QA_pending','review':{'status':'accepted_closest','absolute1to1Certified':False,'fidelity':'closest_supported','notes':notes,'reviewer':'2026-12-03 lot4_stages comparison of original-model captures, original-geometry reconstruction and independent native planes; parent route QA pending','runtimeIntegrationValidated':False},'references':captures,'supplementaryGeometryReferences':maps,'layers':layers,'fillColor':c['color'],'registration':{'groundY':568,'markersReviewed':True,'nativeGroundSourceY':ground['sourceRect']['y'],'nativeGroundAtlasY':ground['sourceRect']['y'],'sourceRectAtlas':True,'sharedNativePixelScale':2200/1672,'pixelsEdited':False},'renderHints':{'coreGroundY':578,'foregroundClipY':609},'geometry':{'width':1280,'height':720,'ground':568,'cameraMin':-220,'cameraMax':220,'collisionChange':False},'weather':c['weather'],'legacyVisualDefinition':{'id':c['id'],'name':c['name'],'ep':'TTS','family':'natural' if slug=='wolf-cave' else 'industrial','sky':[c['color']]*3,'weather':'none','props':[]},'coreVisualDefinition':{'id':c['id'],'episodeId':'twin','name':c['core'],'template':c['template'],'theme':'natural' if slug=='wolf-cave' else 'industrial','status':'playable-adaptation','artStatus':'native-painted','sourceStatus':'Édition GameCube2004 TheTwinSnakes, capture GameSpot2004 et photographie de combat de la même édition ; adaptation latérale CQC.','notes':'Sol stable568, architecture rigide et trois plans indépendants. Les acteurs, véhicules et objectifs du jeu original restent des systèmes indépendants du décor.'}}
 addition={'version':'cqc-lot4-'+slug+'-20261203/1','coordinates':{'width':1280,'height':720,'ground':568},'stages':[stage]}
 source='''/* Original2004GameCube geometry, explicitly adapted to lateral CQC combat. */
(function (root) {
  'use strict';
  const addition = '''+json.dumps(addition,ensure_ascii=False,indent=2)+''';
  const previous = root.CQC_STAGE_LAYER_DATA || { stages: [] };
  const existing = (previous.stages || []).find(stage => stage.id === addition.stages[0].id);
  if (existing && JSON.stringify(existing) !== JSON.stringify(addition.stages[0])) {
    throw Error('Conflicting lot4 stage registration.');
  }
  if (!existing) {
    root.CQC_STAGE_LAYER_DATA = { ...previous, stages: [...(previous.stages || []), ...addition.stages] };
    if (root.CQC_STAGE_LAYER_ENGINE?.createRenderer) {
      root.CQC_STAGE_LAYERS = root.CQC_STAGE_LAYER_ENGINE.createRenderer(root.CQC_STAGE_LAYER_DATA);
    }
  }
  root.CQC_LOT4_'''+slug.replace('-','_').upper()+'''_20261203 = Object.freeze(addition);
})(typeof globalThis === 'object' ? globalThis : this);
'''
 script=R/('public/cqc/src/cqc-lot4-'+slug+'-20261203.js');script.write_text(source)
 handoff={'schema':'cqc.lot4-stages.20261203/1','stage':stage,'script':script.relative_to(R).as_posix(),'stageID':c['id'],'nativeUHD':False,'images':images,'sourceFiles':[str((D/'tts-rex-hangar/rear-wall-study.png').relative_to(R))]+[r['file'] for r in captures]+[r['file'] for r in maps]+[m['studyCrop']['file'] for m in maps if m.get('studyCrop')],'notes':notes,'status':'source-planes-contract-pending-isolated-QA','qa':{}}
 (W/(slug+'-handoff.json')).write_text(json.dumps(handoff,ensure_ascii=False,indent=2)+'\n');allhandoffs.append(handoff)
 provenance={'schema':'cqc.reference-provenance/1','stage':c['id'],'incarnation':inc,'references':captures,'supplementaryGeometryReferences':maps,'generation':'Three native image-generation results retained unchanged, source pixels copied directly to runtime PNG files. Metadata crops only.','nativeUHD':False,'absolute1to1Certified':False,'adaptationNotes':c['notes']}
 (D/slug/'provenance.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2)+'\n')
 print(c['id'],[(x['id'],x['sourceRect']['y'],x['rect']['height']) for x in layers])
(W/'handoff-tts.json').write_text(json.dumps({'schema':'cqc.lot4-stage-batch/1','stages':allhandoffs},ensure_ascii=False,indent=2)+'\n')
