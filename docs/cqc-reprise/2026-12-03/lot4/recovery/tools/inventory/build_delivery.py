import json,csv,hashlib,re,collections,copy
from pathlib import Path
from datetime import datetime
from PIL import Image
from openpyxl import Workbook,load_workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter
repo=Path('/workspace/shadow-codec-ops');work=Path('/tmp/cqc-lot4-20261203');inv=work/'inventory';dest=repo/'docs/cqc-reprise/2026-12-03/lot4';dest.mkdir(parents=True,exist_ok=True)
BASE='af9c87ebe5e3f83af48df00c4331a4f1560cff80'
def read(p):return json.loads(Path(p).read_text())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def clean(value):
 if isinstance(value,dict):
  out={}
  for k,v in value.items():
   if isinstance(v,str)and v.startswith(('/tmp/','/home/','/workspace/generated_images/')):continue
   if isinstance(v,str)and v.startswith(str(repo)+'/'):v=v[len(str(repo))+1:]
   elif isinstance(v,str)and v.startswith('/workspace/'):continue
   out[k]=clean(v)
  return out
 if isinstance(value,list):return [clean(v)for v in value if not(isinstance(v,str)and v.startswith(('/tmp/','/home/','/workspace/')))]
 return value

def prosetext(text):
 replacements={'avantLOT4':'avant le LOT4','Avantcorrection':'Avant correction','LOT4':'LOT4','380profils':'380 profils','1OCopt-in':'1 OC opt-in','381politiques':'381 politiques','97couvertures':'97 couvertures','sansrenderStyleexplicite':'sans renderStyle explicite','sontprovisoires':'sont provisoires','389paires':'389 paires','396avecOC':'396 avec OC','90options':'90 options','306autres':'306 autres','1520finishers':'1520 finishers','380fiches':'380 fiches','380techniques':'380 techniques','CampbellMGS1':'Campbell MGS1','Galaest':'Gala est','AucunRétro':'Aucun Rétro','cetUID':'cet UID','PortraitHideoPW':'Portrait Hideo PW','PortraitHideoGZ':'Portrait Hideo GZ','PortraitHideoTPP':'Portrait Hideo TPP','TT77Nosorog':'TT77 Nosorog','UTH66Blackfoot':'UTH-66 Blackfoot','leM1MGS1':'le M1 MGS1','leHindMGS1':'le Hind MGS1','OCopt-in':'OC opt-in','128définitions':'128 définitions','sourcebody':'source body','RaptorChronicles':'Raptor Chronicles','HideoPW/GZ/TPP':'Hideo PW/GZ/TPP','TurtleArmor':'Turtle Armor','PowerArmor':'Power Armor','BattleDress':'Battle Dress','Huitfamilles':'Huit familles','parUID':'par UID','2299cellules':'2299 cellules','dansl’étatdebase':'dans l’état de base','conceptsCQC':'concepts CQC','Rétro/Gala':'Rétro/Gala','276demandesRétro':'276 demandes Rétro','278demandesGala':'278 demandes Gala','sansart':'sans art','lesprésences':'les présences','stylesd’origine':'styles d’origine','TuxedoofficielMGS3':'Tuxedo officiel MGS3','mêmeintention':'même intention','pourNakedSnake':'pour Naked Snake','créerun':'créer un','lePWA':'le PWA','duclasseur':'du classeur','despacks':'des packs','desréceptions':'des réceptions','anciensrapports':'anciens rapports','lescompteurs':'les compteurs','référenceJPEG':'référence JPEG','Les620références':'Les 620 références','SHAdu':'SHA du','1:1 absolu/UHD':'1:1 absolu / UHD','parlivraison':'par livraison'}
 for old,new in replacements.items():text=text.replace(old,new)
 text=re.sub(r'(?<=\d)(?=[A-Za-zÀ-ÿ])',' ',text)
 return text

def frame_rows(row):
 frames=row.get('directions',row.get('frames',[]))
 if isinstance(frames,dict):return [dict(v,direction=k)for k,v in frames.items()]
 return frames

def image_records(frames):
 out={}
 for frame in frames:
  value=frame.get('file');expected=frame.get('sha256')
  if not value:continue
  path=Path(value)
  if not path.is_absolute():path=repo/value if value.startswith('public/')else repo/'public/cqc'/value
  if not path.is_file():continue
  digest=sha(path)
  if expected and expected!=digest:raise ValueError('Handoff image SHA mismatch '+str(path))
  with Image.open(path)as im: dimensions=list(im.size);mode=im.mode
  key=path.relative_to(repo).as_posix();out[key]={'file':key,'sha256':digest,'bytes':path.stat().st_size,'dimensions':dimensions,'mode':mode,'nativeUHD':False}
 return list(out.values())

global_orig=read(inv/'missing-original-families.json');world=read(inv/'world-reconciliation.json');official=read(inv/'official-reconciliation.json');cahier=read(inv/'cahier-reconciliation.json')
for row in cahier['lots']:row['currentEvidence']=prosetext(row['currentEvidence'])
costumes=[];deliveries=[];stage_delivery=[];machine_delivery=[];retraces=[]
for group in ['original-a','original-b','official']:
 p=work/group/'handoff.json'
 if not p.exists():continue
 data=read(p);rows=data.get('costumes',data.get('items',[]))
 for row in rows:
  frames=frame_rows(row);images=image_records(frames)
  if not images:continue
  entry=clean(row);entry['images']=images;entry['producerGroup']=group;entry['sourceStaticViews']=len(frames);entry['runtimeState']='generated_pending_final_root_receipt';entry['coverage']='static-pose';entry['nativeUHD']=False;entry['absolute1to1Certified']=False;entry['coreCompatibleByExistingUID']=row['uid'].startswith('core__');costumes.append(entry)
 deliveries.append({'group':group,'count':len(rows),'source':'producer-handoff','freshRootRuntimeAcceptanceFinalized':False})
 if group=='official':retraces=clean(data.get('generationAttemptTrace',[]))
p=work/'stages/handoff.json'
if p.exists():
 for row in read(p).get('stages',[]):
  data=clean(row);data['runtimeState']='source_reviewed_pending_final_root_receipt';data['images']=image_records(row.get('images',[]));stage_delivery.append(data)
for p in (work/'machines').glob('*handoff*.json') if (work/'machines').exists()else []:
 data=read(p)
 if isinstance(data,dict):machine_delivery.append(clean(data))
summary={'costumesGeneratedObserved':len(costumes),'officialCostumesObserved':sum(bool(c.get('canonical'))for c in costumes),'originalCostumesObserved':sum(not c.get('canonical')for c in costumes),'staticNativeViews':sum(c['sourceStaticViews']for c in costumes),'uniqueSourceCostumeImages':len({im['file']for c in costumes for im in c['images']}),'stagesObservedInHandoff':len(stage_delivery),'sourceStageImages':len({im['file']for s in stage_delivery for im in s.get('images',[])}),'machineHandoffsObserved':len(machine_delivery),'globalStandardProfiles':380,'globalProfilesWithOptionalOC':381,'originalFamilyCells':3048,'baseMissingOriginalArtRequests':global_orig['missingOriginalFamilyRequests'],'baseOriginalStylesRequiringVisualAudit':global_orig['originalFamilyCellStates']['provisional_original_style_requires_visual_audit'],'currentCanonicalOptionsBeforeLOT4':90,'historicalOfficialCandidates':315,'baseNativeStageDefinitions':128,'historicalStageRequests':113,'historicalStageRequestsWithoutDedicatedMatch':109,'historicalMachineRequests':54,'baseSharedTechnicalRigDefinitions':64,'absolute1to1Certified':False,'nativeUHDFinished':False,'costumeAnimationsFinished':False,'finalRuntimeAcceptancePending':True}
verification={'status':'root_final_receipts_pending','systemContractTests':{'command':'node --test scripts/test-lot4-system-links-20261203.mjs','passed':5,'failed':0,'scope':'Real sprite catalogs, renderer, native roster builders, R00 admission and compact mode links; no image decoding or full gameplay certification.'},'oldSourcePins':clean(world['sourcePins']),'freshGlobalBuild':False,'freshGlobalBrowserRoutes':False,'oldLotsPreserved':True}
result={'schema':'cqc.suivi-lot4-global.20261203/1','dateLocale':'2026-12-03','fuseau':'Europe/Paris','baseCommit':BASE,'branch':'codex/cqc-lot4-missing-20261203','status':'draft_waiting_final_runtime_receipts','scope':'All original appearance families for381accessible identities, official historical candidates, stage/machine historical requests and42coordination lots. Current production deliveries are distinct from global completion. No separate game bible is invented.','summary':summary,'baselineOriginalInventory':global_orig,'officialCandidateReconciliation':official,'worldRequestReconciliation':world,'cahierLotsCurrentStates':cahier,'producerDeliveries':deliveries,'costumes':costumes,'stages':stage_delivery,'machineHandoffs':machine_delivery,'refusedGenerationRetryTrace':retraces,'verification':verification,'limits':['All actual sprite dimensions are measured from unchanged native PNG files; no UHD or certified absolute1:1 inferred.','Static costume views are not complete action animations.','A generated image is not counted as integrated until API, asset load and relevant route receipts confirm it.','Global original art gaps and provisional style reviews remain open; a whole-project completion is not claimed.','The315official candidates and54machine requests are not counts of absent assets.','Optional Parallaxe is separate from the380standard roster.']}
result=clean(result)
(dest/'etat-lot4.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
columns=['category','id','uid','name','game','family','currentState','scope','evidence','details']
csvrows=[]
for cell in result['baselineOriginalInventory']['cells']:
 row=next(r for r in global_orig['rows']if r['uid']==cell['uid']);csvrows.append({'category':'original-family','id':cell['uid']+':'+cell['family'],'uid':cell['uid'],'name':cell['name'],'game':row['game'],'family':cell['family'],'currentState':cell['state'],'scope':row['rosterScope'],'evidence':json.dumps(cell['catalogueOptions'],ensure_ascii=False),'details':json.dumps(cell,ensure_ascii=False)})
for row in result['officialCandidateReconciliation']['rows']:
 csvrows.append({'category':'official-candidate','id':row['id'],'uid':row['uid_cible'],'name':row['nom'],'game':row['jeu'],'family':'canonical','currentState':row['currentState'],'scope':'historical-candidate-not-assumed-missing','evidence':json.dumps(row['currentOptionMatches'],ensure_ascii=False),'details':json.dumps(row,ensure_ascii=False)})
for kind in ['stages','machines']:
 for row in result['worldRequestReconciliation'][kind]:csvrows.append({'category':kind[:-1]+'-request','id':row['id'],'uid':'','name':row['nom'],'game':row['opus'],'family':'','currentState':row['currentState'],'scope':'historical-request-current-reconciliation','evidence':json.dumps(row.get('currentMatchingNativeIDs',row.get('relatedRigIDs',[])),ensure_ascii=False),'details':json.dumps(row,ensure_ascii=False)})
for row in result['cahierLotsCurrentStates']['lots']:csvrows.append({'category':'cahier-lot','id':row['id'],'uid':'','name':row['sujet'],'game':'CQC','family':'','currentState':row['currentState'],'scope':'coordination-not-additional-assets','evidence':row['currentEvidence'],'details':json.dumps(row,ensure_ascii=False)})
for row in costumes:csvrows.append({'category':'lot4-costume-delivery','id':row['uid']+':'+row['id'],'uid':row['uid'],'name':row['name'],'game':row['game'],'family':row['family'],'currentState':row['runtimeState'],'scope':'static-pose','evidence':json.dumps(row['images'],ensure_ascii=False),'details':json.dumps(clean(row),ensure_ascii=False)})
with(dest/'etat-lot4.csv').open('w',newline='',encoding='utf-8')as f:
 writer=csv.DictWriter(f,fieldnames=columns,lineterminator='\n');writer.writeheader();writer.writerows(csvrows)
wb=Workbook();wb.remove(wb.active)
def sheet(name,headers,rows,widths=None):
 ws=wb.create_sheet(name);ws.append(headers)
 for row in rows:ws.append([json.dumps(v,ensure_ascii=False)if isinstance(v,(dict,list))else v for v in row])
 ws.freeze_panes='A2';ws.auto_filter.ref=ws.dimensions
 for c in ws[1]:c.fill=PatternFill('solid',fgColor='183D30');c.font=Font(color='FFFFFF',bold=True);c.alignment=Alignment(wrap_text=True,vertical='top')
 for row in ws.iter_rows(min_row=2):
  for c in row:c.alignment=Alignment(wrap_text=True,vertical='top')
 for i in range(1,len(headers)+1):ws.column_dimensions[get_column_letter(i)].width=(widths or{}).get(i,28)
 return ws
sheet('Bilan',['Mesure','Valeur'],[[k,v]for k,v in summary.items()],{1:58,2:40})
sheet('Costumes LOT4',['UID','Costume','Famille','Nom','Jeu','État','Vues','Images natives','Limites'],[[r['uid'],r['id'],r['family'],r['name'],r['game'],r['runtimeState'],r['sourceStaticViews'],r['images'],'Pose statique, UHD non certifié, fidélité absolue non certifiée']for r in costumes],{1:34,2:34,4:32,5:38,6:42,8:70,9:60})
sheet('Originals global',['UID','Personnage','Famille','État actuel','Options cataloguées','Statut historique'],[[c['uid'],c['name'],c['family'],c['state'],c['catalogueOptions'],c['historicalRequestStatus']]for c in global_orig['cells']],{1:40,2:36,4:54,5:70})
sheet('Lots 20 UID',['Lot','Propriétaire','UID','Personnage','Familles sans art','Déjà cataloguées','Style source provisoire'],[[batch['id'],batch['owner'],uid,next(r for r in global_orig['rows']if r['uid']==uid)['name'],next(r for r in global_orig['rows']if r['uid']==uid)['missingFamilies'],list(next(r for r in global_orig['rows']if r['uid']==uid)['presentFamilies']),next(r for r in global_orig['rows']if r['uid']==uid)['nativeOriginalStyleEvidence']]for batch in global_orig['batchesOf20Profiles']for uid in batch['uids']],{1:20,2:28,3:38,4:35,5:55,6:50,7:65})
sheet('Officiels candidats',['Candidat','UID','Nom','Jeu','Type','État actuel','Correspondances','Preuve historique'],[[r['id'],r['uid_cible'],r['nom'],r['jeu'],r['type'],r['currentState'],r['currentOptionMatches'],r['preuve_existence']]for r in official['rows']],{2:38,3:55,6:65,7:70,8:55})
sheet('Stages demandes',['ID','Nom','Opus','État actuel','Matching exact','Historique','Critère réception'],[[r['id'],r['nom'],r['opus'],r['currentState'],r['currentMatchingNativeIDs'],r['historicalStatus'],r['fermeture']]for r in world['stages']],{1:35,2:55,4:65,6:60,7:90})
sheet('Machines demandes',['ID','Nom','Opus','État actuel','Rigs liés','Profils déjà jouables','Limites'],[[r['id'],r['nom'],r['opus'],r['currentState'],r['relatedRigIDs'],r['currentPlayableUIDs'],r['ecart_ou_limite']]for r in world['machines']],{1:35,2:55,4:70,5:55,6:55,7:90})
sheet('Cahier 42 lots',['Lot','Sujet','État actuel','Preuve actuelle','Source','Clôture globale'],[[r['id'],r['sujet'],r['currentState'],r['currentEvidence'],r['source'],False]for r in cahier['lots']],{2:40,3:65,4:110,5:65})
sheet('Reprises refus',['Identité','Costume','Génération','État runtime','Trace'],[[r['uid'],r['id'],'réussie observée','en attente réception finale',r.get('retry',r.get('rejectedAttempts',[]))]for r in costumes if r.get('retry')or r['id']in['mgs3-camo-snow','mgs3-camo-ga-ko']],{1:35,2:35,4:45,5:100})
sheet('Vérifications',['Contrôle','État','Détail'],[['Systèmes vrais modules','5 tests PASS',verification['systemContractTests']],['Anciennes sources images','620 déclarations PASS',world['sourcePins']],['Build global LOT4','en attente racine','Ne pas confondre avec le build LOT3 validé.'],['Parcours source/compilés LOT4','en attente racine','Aucune certification déduite des seules métadonnées.'],['1:1 absolu / UHD / animation','non terminés',result['limits']]],{1:45,2:35,3:120})
wb.save(dest/'CQC_SUIVI_LOT4_GLOBAL_20261203.xlsx')
loaded=load_workbook(dest/'CQC_SUIVI_LOT4_GLOBAL_20261203.xlsx',read_only=True,data_only=True);assert len(loaded.sheetnames)==10
assert loaded['Originals global'].max_row==len(global_orig['cells'])+1;assert loaded['Officiels candidats'].max_row==316
csvread=list(csv.DictReader((dest/'etat-lot4.csv').open(encoding='utf-8')));assert len(csvread)==len(csvrows);assert b'\r\n'not in(dest/'etat-lot4.csv').read_bytes()
assert not re.search(r'/(tmp|workspace|home)/',(dest/'etat-lot4.json').read_text())
summary_readback={'status':'DRAFT','costumes':len(costumes),'nativeViews':summary['staticNativeViews'],'csvRows':len(csvrows),'xlsxSheets':loaded.sheetnames,'originalFamilyCells':len(global_orig['cells']),'baseMissingOriginalArt':global_orig['missingOriginalFamilyRequests'],'sourceSnapshotsPreserved':True,'freshRootReceiptsFinalized':False}
(inv/'delivery-readback.json').write_text(json.dumps(summary_readback,ensure_ascii=False,indent=2)+'\n');print(json.dumps(summary_readback,ensure_ascii=False,indent=2))
