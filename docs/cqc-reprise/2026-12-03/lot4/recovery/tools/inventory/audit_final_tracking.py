import json,csv,hashlib,collections,re
from pathlib import Path
from PIL import Image
from openpyxl import load_workbook
repo=Path('/workspace/shadow-codec-ops');work=Path('/tmp/cqc-lot4-20261203');dest=repo/'docs/cqc-reprise/2026-12-03/lot4';report_path=work/'inventory/final-tracking-review.json'
checks=[];findings=[]
def check(name,condition,detail=None):
 checks.append({'name':name,'passed':bool(condition),'detail':detail})
 if not condition:findings.append({'severity':'blocking','name':name,'detail':detail})
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
files={name:dest/name for name in ['README.md','etat-lot4.json','etat-lot4.csv','CQC_SUIVI_LOT4_GLOBAL_20261203.xlsx']}
x=json.loads(files['etat-lot4.json'].read_text());co=json.loads((work/'integration/normalized-additions.json').read_text());N=len(co);key=lambda r:r['uid']+':'+r.get('id',r.get('option',{}).get('id',''))
co_keys={key(r)for r in co};delivery_keys={key(r)for r in x['costumes']};s=x['summary'];current=x['currentOriginalInventory'];base=x['baselineOriginalInventory'];world=x['worldRequestReconciliation']
check('cohort has unique accepted keys',len(co_keys)==N)
check('cohort delivery exactly matches compiled additions',delivery_keys==co_keys,{'expected':N,'actual':len(delivery_keys)})
check('summary count and views match accepted cohort',s['costumesAccepted']==N and s['nativeStaticViews']==2*N)
canon=sum(r['canonical']for r in x['costumes']);orig=N-canon
check('official/original partition matches',s['officialCostumesAccepted']==canon and s['originalCostumesAccepted']==orig)
check('roster scopes preserved',s['standardProfiles']==380 and s['accessibleProfilesIncludingOptionalOC']==381)
check('source family ledger has 381 identities and 3048 cells',len(current['rows'])==381 and len(current['cells'])==3048)
base_states={(r['uid'],r['family']):r['state']for r in base['cells']};states={(r['uid'],r['family']):r['state']for r in current['cells']}
check('all baseline cell identities preserved',set(base_states)==set(states))
check('base gap count preserved',base['missingOriginalFamilyRequests']==2299)
check('current gaps agree with cell states',current['missingOriginalFamilyRequests']==sum(v=='missing_native_art'for v in states.values())==s['missingOriginalArtAfter'])
check('all original cohort cells were genuine art gaps',all(base_states[(r['uid'],r['family'])]=='missing_native_art'for r in x['costumes']if not r['canonical']))
check('original gap reduction equals original deliveries',s['missingOriginalArtAfter']==2299-orig)
check('style qualifiers are retained',current['originalFamilyCellStates'].get('provisional_original_style_requires_visual_audit')==97)
check('not applicable original cells preserved',current['originalFamilyCellStates'].get('not_applicable')==58)
check('canonical catalog grows only by official delivered options',x['officialCandidateReconciliation']['currentCanonicalOptions']==90+canon)
check('315 official candidates remain a separate table',len(x['officialCandidateReconciliation']['rows'])==315)
check('world historical stage table preserved',len(world['stages'])==113)
check('nine stage deliveries and137native definitions',len(x['stages'])==9 and s['sharedNativeStageDefinitionsAfter']==137)
check('historical stage gaps are101 after eight dedicated closures',world['historicalRequestsWithoutDedicatedMatch']==101)
tts=next(r for r in world['stages']if r['id']=='tts_edition')
check('TTS aggregate remains partial',not tts['currentExistsInSourceCatalogue'] and 'not_closed'in tts['currentState'])
check('world machine request table preserved',len(world['machines'])==54)
check('two new rigs and66sharedtechnical definitions',len(x['machines'])==2 and s['sharedTechnicalRigDefinitionsAfter']==66)
check('machine articulation node and image counts',s['newMachineArticulationNodes']==28 and s['machinePNGFiles']==7)
check('machine editions stay separate',set(r['queueID']for r in x['machines'])=={'ray_mgs2_prototype','rex_tts'})
for m in x['machines']:
 check('qualified scale '+m['queueID'],m['metric'].get('canonicalScaleCertified')is False and m['metric'].get('wholeMachineHeightMeasured')is False and m['metric'].get('heightM')is None)
 check('machine metric not falsely complete '+m['queueID'],m.get('absolute1to1Certified')is False and m.get('nativeUHD')is False)
 check('machine route receipt '+m['queueID'],m['realRouteQA']['status']=='PASS')
check('forty-two coordination lots retained',len(x['cahierLotsCurrentStates']['lots'])==42)
check('global completion not claimed',s['wholeProjectCompleted']is False and s['nativeUHDFinished']is False and s['absolute1to1Certified']is False and s['costumeAnimationsFinished']is False)

images={}
for section in ['costumes','stages']:
 for row in x[section]:
  for im in row['images']:images[im['file']]=im
for row in x['machines']:
 for im in row['nativeImages']:images[im['file']]=im
for file,im in images.items():
 p=repo/file;check('native file '+file,p.is_file())
 if not p.is_file():continue
 check('native checksum '+file,sha(p)==im['sha256'])
 with Image.open(p)as image:
  check('native dimensions '+file,list(image.size)==im['dimensions'])
  check('native mode '+file,image.mode==im['mode'])
for c in x['costumes']:
 for side in ['right','left']:
  f=c['frames'][side][0];im=next(v for v in c['images']if v['file'].endswith(f['file'])) if not f['file'].startswith('public/')else next(v for v in c['images']if v['file']==f['file'])
  a,b,w,h=f['rect'];iw,ih=im['dimensions'];check('native crop '+key(c)+':'+side,a>=0 and b>=0 and w>0 and h>0 and a+w<=iw and b+h<=ih)

csvdata=list(csv.DictReader(files['etat-lot4.csv'].open(encoding='utf-8')))
check('CSV is LF',b'\r\n'not in files['etat-lot4.csv'].read_bytes())
cats=collections.Counter(r['category']for r in csvdata)
check('CSV section counts match JSON',cats['original-family']==3048 and cats['official-candidate']==315 and cats['stage-request']==113 and cats['machine-request']==54 and cats['cahier-lot']==42 and cats['LOT4-costume-delivery']==N and cats['LOT4-stage-delivery']==9 and cats['LOT4-machine-delivery']==2,dict(cats))
check('CSV costume identities match JSON',{r['id']for r in csvdata if r['category']=='LOT4-costume-delivery'}==co_keys)
check('CSV family states match JSON',{(r['uid'],r['family']):r['currentState']for r in csvdata if r['category']=='original-family'}==states)

wb=load_workbook(files['CQC_SUIVI_LOT4_GLOBAL_20261203.xlsx'],read_only=True,data_only=False)
expected={'Costumes LOT4':N+1,'Originals global':3049,'Profils global':382,'Officiels candidats':316,'Stages demandes':114,'Stages LOT4':10,'Machines demandes':55,'Machines LOT4':3,'Cahier 42 lots':43}
check('XLSX14tabs',len(wb.sheetnames)==14,wb.sheetnames)
for name,rows in expected.items():check('XLSX row count '+name,name in wb and wb[name].max_row==rows,{'expected':rows,'actual':wb[name].max_row if name in wb else None})
excelkeys={str(r[0])+':'+str(r[1])for r in wb['Costumes LOT4'].iter_rows(min_row=2,values_only=True)}
check('XLSX costume keys match cohort',excelkeys==co_keys)
excelstates={(r[0],r[2]):r[3]for r in wb['Originals global'].iter_rows(min_row=2,values_only=True)}
check('XLSX family states match JSON',excelstates==states)
leaks=[];formulas=[]
for ws in wb:
 for row in ws:
  for cell in row:
   if cell.data_type=='f':formulas.append((ws.title,cell.coordinate))
   if isinstance(cell.value,str)and re.search(r'/(tmp|workspace|home)/',cell.value):leaks.append((ws.title,cell.coordinate))
check('XLSX contains no private workspace paths',not leaks,leaks[:10]);check('XLSX has no unexpected executable formulas',not formulas,formulas[:10])
for name in ['README.md','etat-lot4.json','etat-lot4.csv']:check('public text path hygiene '+name,not re.search(r'/(tmp|workspace|home)/',files[name].read_text()))
readme=files['README.md'].read_text();check('README states native resolution and open UHD',all(t in readme for t in ['4K native','poses statiques','pas déclarée terminée']))
report={'schema':'cqc.lot4-independent-final-tracking-review/1','status':'PASS'if not findings else'FINDINGS','cohort':N,'costumesOriginal':orig,'costumesOfficial':canon,'checksPassed':sum(c['passed']for c in checks),'checksFailed':sum(not c['passed']for c in checks),'checks':checks,'findings':findings,'publicFileSHA256':{name:sha(path)for name,path in files.items()},'limits':['Material data/hash/scope review only; independent visual source and actual gameplay receipts are separate.','No whole-project completion, UHD, canonical metric or animation certification.']}
report_path.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items()if k not in ['checks','publicFileSHA256']},ensure_ascii=False,indent=2))
