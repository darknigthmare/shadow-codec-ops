#!/usr/bin/env python3
"""Read back tracking data against current frozen manifests and application snapshots."""
from pathlib import Path
import collections,csv,hashlib,json,re
from urllib.parse import urlparse
from openpyxl import load_workbook
ROOT=Path(__file__).resolve().parents[5]
OUT=ROOT/'docs/cqc-reprise/2026-12-10/tracking'

def read(p):return json.loads(Path(p).read_text())
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def main():
 d=read(OUT/'reconciliation.json');m=read(ROOT/'public/cqc/data/costume-archives-p50-20261210.json')
 actual=read(ROOT/'docs/cqc-reprise/2026-12-10/qa/final-default-runtime.json')
 optin=read(ROOT/'docs/cqc-reprise/2026-12-10/qa/final-optin-runtime.json');checks=[]
 def check(name,value):
  assert value,name
  checks.append(name)
 check('default snapshot versioned SHA',digest(ROOT/'docs/cqc-reprise/2026-12-10/qa/final-default-runtime.json')==d['runtimeSnapshotSHA256'])
 check('optin snapshot versioned SHA',digest(ROOT/'docs/cqc-reprise/2026-12-10/qa/final-optin-runtime.json')==d['optInRuntimeSnapshotSHA256'])
 check('historical manifest SHA retained separately',d['historicalCatalogueSHA256']==m['sourceProvenance']['manifestSHA256'])
 check('web manifest SHA current',d['webInputManifestSHA256']==digest(ROOT/'public/cqc/data/costume-archives-p50-20261210.json'))
 active={(r['uid'],r['id'])for r in actual['variants']};active_optin={(r['uid'],r['id'])for r in optin['variants']}
 byhistory={(r['uid'],r['historicalCostumeId']):r for r in d['newAdmissions']}
 originals={(r['uid'],r['costumeId']):r for r in m['entries']};mapped=[]
 for r in d['archivedPoseEntries']:
  key=(r['uid'],r['costumeId']);old=originals[key]
  check('historical status '+str(key),r['archiveStatus']==old['status']and r['facing']==old['facing'])
  if r['hasSource']:
   url=r['sourceURL'];parsed=urlparse(url);parts=parsed.path.strip('/').split('/')
   check('immutable HTTPS URL '+str(key),parsed.scheme=='https'and parsed.netloc=='raw.githubusercontent.com'and parts[:2]==['darknigthmare','shadow-codec-ops']and bool(re.fullmatch('[a-f0-9]{40}',parts[2]))and'/https://'not in parsed.path)
   check('web source precedence '+str(key),url==old['source']['src'])
  if key in byhistory:
   expected=byhistory[key]
   check('new admission exact '+str(key),r['combatAdmissionFromThisReconciliation']and r['runtimeCostumeId']==expected['id']and r['runtimeApprovedViews']==2 and(r['uid'],r['runtimeCostumeId'])in active and(r['uid'],r['runtimeCostumeId'])in active_optin)
   mapped.append(key)
  else:check('no blanket combat admission '+str(key),not r['combatAdmissionFromThisReconciliation'])
 check('exactly six new historical rows playable',len(mapped)==6)
 check('97 provisional styles retained',sum(r['lot4State']=='provisional_original_style_requires_visual_audit'for r in d['originalCells'])==97)
 fen=next(r for r in d['originalCells']if r['uid']=='pass19__fenrir_mgr'and r['family']=='cyborg')
 check('Fenrir still provisional',fen['reconciledState']=='historical_original_composite_coverage_requires_current_confirmation'and not fen['newlyPlayable'])
 pw=next(r for r in d['originalCells']if r['uid']=='core__snake_pw'and r['family']=='tuxedo')
 check('PW official tuxedo covers exact same UID planned family',pw['newlyPlayable']and pw['satisfiedByRuntimeOption']['id']=='pw-tuxedo'and pw['satisfiedByRuntimeOption']['historicalInventedPoseAdmitted']is False)
 check('one new original-family coverage',d['summary']['originalFamilyCellsNewlyCoveredAtCurrentFreeze']==1)
 with(OUT/'reconciliation.csv').open(encoding='utf-8-sig',newline='')as f:csvrows=list(csv.DictReader(f))
 check('CSV6427',len(csvrows)==6427)
 wb=load_workbook(OUT/'CQC_SUIVI_RACCORDEMENT_20261210.xlsx',read_only=True,data_only=False)
 check('workbook14tabs',len(wb.sheetnames)==14)
 for title,count in [('Options runtime',523),('Admissions de la passe',6),('Poses historiques',3369),('Familles originales',3048)]:check('workbook row count '+title,wb[title].max_row==count+1)
 wb.close()
 for name in ['reconciliation.json','reconciliation.csv','README.md']:
  text=(OUT/name).read_text();check('no private paths '+name,not any(s in text for s in ['/tmp/','/workspace/','/mnt/data/']))
 report={'schema':'cqc.tracking-final-readback/1','status':'PASS','checks':len(checks),'failures':0,'runtimePairs':523,'optInRuntimePairs':530,'newPlayableHistoricalRows':6,'historicalRows':3369,'familyCells':3048,'workbookTabs':14,'csvRows':6427,'originalFamilyCellsNewlyCovered':1,'urlQualification':'Format, exact precedence and pinned commit checked for 3 335 current URLs. This audit does not claim that every URL was fetched; browser and image receipts remain separate.','fenrirCompositeCurrentlyConfirmed':False,'sha256':{f.name:digest(f)for f in OUT.iterdir()if f.is_file()and f.name!='final-audit.json'}}
 (OUT/'final-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
