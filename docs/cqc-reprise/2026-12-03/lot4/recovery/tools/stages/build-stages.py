import json,hashlib,copy
from pathlib import Path
from PIL import Image
R=Path('/workspace/shadow-codec-ops');W=Path('/tmp/cqc-lot4-20261203/stages');A=R/'public/cqc/assets/lot4-20261203/stages';D=R/'docs/cqc-reprise/2026-12-03/lot4/references/stages'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
refs=json.loads((W/'references.json').read_text())
for row in refs:row['viewed']=True
(W/'references.json').write_text(json.dumps(refs,ensure_ascii=False,indent=2)+'\n')
inc='Metal Gear Solid (1998 original PlayStation visual geometry); original-model captures reproduced in 2023 Master Collection walkthroughs; exact playback hardware not independently certified'
configs=[
 dict(slug='blast-furnace',id='mgs1_blast_furnace',name='FOURNAISE · BASSINS DE FUSION',core='Fournaise — bassins de fusion',color='#24140d',archEnd=803,template='hangar',weather={'type':'embers','enabled':True,'count':14,'color':'#d99b42','label':'sparse furnace embers','sourceCanonicalTiming':False},capture=['blast-furnace/blast-capture.jpg'],maps=[('blast-furnace/furnace-warehouse-geometry.png','blast-furnace/furnace-study.png',[180,335,1190,1330])],notes='Preserved original copper-brown reinforced wall bays, clustered pipes, grated back catwalk, long right-descending stair, yellow crane beam and two rectangular bright molten-metal baths from original-game capture and extracted geometry. The top-down original arrangement is deliberately projected into a side-on combat lane: exact bath dimensions, hidden walls, relative depth and the foreground lane are adaptations. The original moving crane arm, ledge traversal and furnace hazard collision are not implemented by this art extension. The beam and rigid architecture remain stationary; authored ember motion does not certify original timing.'),
 dict(slug='cargo-elevator',id='mgs1_cargo_elevator',name='MONTE-CHARGE · PUITS INDUSTRIEL',core='Monte-charge — puits industriel',color='#0a141b',archEnd=941,archTop=-80,template='hangar',weather={'type':'dust','enabled':True,'count':5,'color':'#72909c','label':'sparse shaft dust','sourceCanonicalTiming':False},capture=['cargo-elevator/elevator-capture.jpg'],maps=[('blast-furnace/furnace-warehouse-geometry.png','cargo-elevator/elevator-study.png',[800,1150,2010,1970])],notes='Preserved the large square blue-grey freight deck, faded white cross deck marking, dense vertical shaft pipes, black guide rails, massive riveted square supports, low safety edge, two cool wall lamps and small right control box. Original top-down cage geometry is reprojected to a lateral arena, with authored shaft breadth, exposed rear wall and a clear foreground lane. The original descending elevator ride, enemies and control-panel interaction are not implemented by this art extension. The floor is fixed in world coordinates during fighting; no artificial up/down platform oscillation or moving architecture is claimed. Sparse dust is authored ambiance.'),
 dict(slug='wolf-cave',id='mgs1_wolf_cave',name='CAVERNE · REPAIRE DES LOUPS',core='Caverne — repaire des loups',color='#10211f',archEnd=941,archTop=-80,template='cave',weather={'type':'dust','enabled':True,'count':4,'color':'#a0bac0','label':'subtle cold cave motes','sourceCanonicalTiming':False},capture=['wolf-cave/wolf-capture-71.png','wolf-cave/wolf-capture-74.png'],maps=[('wolf-cave/cave-passage-geometry.png','wolf-cave/cave-study.png',[0,2090,1510,3154])],notes='Preserved the original low angular dark olive rock, cyan-white snow tongues, narrow low crawl opening and green military door frame at the Underground Passage side. Actual normal-view original-model cave screenshots and a secondary original-geometry reconstruction were compared; the night-vision capture is retained as contextual reference only, not a color target. This lateral fighting view combines the attested cave material and two endpoints into a widened clear lane. Relative doorway/opening position, unseen ceiling surfaces, precise rock contours, hidden wet patch and brightness balance are authored adaptations. No wolves, pups, Meryl, Snake, box, HUD or item icons are painted into the scene. The original eye adaptation and wolf/box interaction remain gameplay systems outside this art extension. Fine cold dust is authored ambiance, not falling snow or canonical timing.'),
 dict(slug='jeep-escape',id='mgs1_jeep_escape',name='VOIE DE RAVITAILLEMENT · TUNNEL DE FUITE',core='Voie de ravitaillement — tunnel de fuite',color='#241c13',archEnd=697,template='hangar',weather={'type':'dust','enabled':True,'count':5,'color':'#96806a','label':'subtle supply-tunnel dust','sourceCanonicalTiming':False},capture=['jeep-escape/escape-capture.jpg'],maps=[('jeep-escape/escape-route-geometry.png',None,None)],notes='Preserved the original supply-route pursuit tunnel identity: dirty brown-grey square concrete piers, dark rectangular recessed wall bays, plain low concrete impact curb, overhead beams, warm simple wall lamps and faded broken white road line. The selected location is the interior tunnel, not the REX garage, snowy exit or Twin Snakes remake. Actual original-model forward-driving capture and original-geometry reconstruction inform this lateral reprojected fighting lane. Wall bay spacing, lamp count within the wider composition, unseen lateral surfaces, road breadth and light-cone positions are adaptations. No jeep, Liquid, companion, driver, guns, countdown, HUD or checkpoint enemies are baked into the background. The original vehicle chase, scrolling journey and branching endings are not implemented by this art extension. The fixed floor remains camera-aligned; sparse dust is authored ambiance.')]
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
 for layer in layers:layer['referenceURLs']=[r['url'] for r in captures]
 notes=c['notes']+common;ground=layers[1]
 stage={'id':c['id'],'name':c['name'],'incarnation':inc,'targetCoreIDs':[c['id']],'targetEpisodeIDs':[c['id']],'approved':True,'candidateOnly':False,'status':'native_source_reviewed_runtime_QA_pending','review':{'status':'accepted_closest','absolute1to1Certified':False,'fidelity':'closest_supported','notes':notes,'reviewer':'2026-12-03 lot4_stages comparison of original-model captures, original-geometry reconstruction and independent native planes; parent route QA pending','runtimeIntegrationValidated':False},'references':captures,'supplementaryGeometryReferences':maps,'layers':layers,'fillColor':c['color'],'registration':{'groundY':568,'markersReviewed':True,'nativeGroundSourceY':ground['sourceRect']['y'],'nativeGroundAtlasY':ground['sourceRect']['y'],'sourceRectAtlas':True,'sharedNativePixelScale':2200/1672,'pixelsEdited':False},'renderHints':{'coreGroundY':578,'foregroundClipY':609},'geometry':{'width':1280,'height':720,'ground':568,'cameraMin':-220,'cameraMax':220,'collisionChange':False},'weather':c['weather'],'legacyVisualDefinition':{'id':c['id'],'name':c['name'],'ep':'MGS1','family':'natural' if slug=='wolf-cave' else 'industrial','sky':[c['color']]*3,'weather':'none','props':[]},'coreVisualDefinition':{'id':c['id'],'episodeId':'mgs1','name':c['core'],'template':c['template'],'theme':'natural' if slug=='wolf-cave' else 'industrial','status':'playable-adaptation','artStatus':'native-painted','sourceStatus':'Modèles PS1 de1998, captures originales reproduites et relevé VGCartography ; adaptation latérale CQC.','notes':'Sol stable568, architecture rigide et trois plans indépendants. Les acteurs, véhicules et objectifs du jeu original restent des systèmes indépendants du décor.'}}
 addition={'version':'cqc-lot4-'+slug+'-20261203/1','coordinates':{'width':1280,'height':720,'ground':568},'stages':[stage]}
 source='''/* Original1998PS1 geometry, explicitly adapted to lateral CQC combat. */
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
 handoff={'schema':'cqc.lot4-stages.20261203/1','stage':stage,'script':script.relative_to(R).as_posix(),'stageID':c['id'],'nativeUHD':False,'images':images,'sourceFiles':[r['file'] for r in captures]+[r['file'] for r in maps]+[m['studyCrop']['file'] for m in maps if m.get('studyCrop')],'notes':notes,'status':'source-planes-contract-pending-isolated-QA','qa':{}}
 (W/(slug+'-handoff.json')).write_text(json.dumps(handoff,ensure_ascii=False,indent=2)+'\n');allhandoffs.append(handoff)
 provenance={'schema':'cqc.reference-provenance/1','stage':c['id'],'incarnation':inc,'references':captures,'supplementaryGeometryReferences':maps,'generation':'Three native image-generation results retained unchanged, source pixels copied directly to runtime PNG files. Metadata crops only.','nativeUHD':False,'absolute1to1Certified':False,'adaptationNotes':c['notes']}
 (D/slug/'provenance.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2)+'\n')
 print(c['id'],[(x['id'],x['sourceRect']['y'],x['rect']['height']) for x in layers])
(W/'handoff.json').write_text(json.dumps({'schema':'cqc.lot4-stage-batch/1','stages':allhandoffs},ensure_ascii=False,indent=2)+'\n')
