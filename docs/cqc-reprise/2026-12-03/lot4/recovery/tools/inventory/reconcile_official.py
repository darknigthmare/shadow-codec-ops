import json,csv,re,unicodedata,collections
from pathlib import Path
repo=Path('/workspace/shadow-codec-ops');w=Path('/tmp/cqc-lot4-20261203/inventory');b=json.loads((w/'baseline-optin-parallaxe.json').read_text());c=json.loads((w/'runtime-costume-catalog.json').read_text());m=json.loads((w/'missing-original-families.json').read_text());active={r['uid']:r for r in b['rows']}
def norm(x):return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFKD',x.lower()).encode('ascii','ignore').decode()).strip()
options={}
for actor in b['rows']:
 records={}
 for source,values in [('loaded-registry',c['entries'].get(actor['uid'],{}).get('options',[])),('lazy-descriptor',actor['available'])]:
  for option in values:
   if option['id']=='original':continue
   old=records.get(option['id'],{})
   records[option['id']]={**old,'uid':actor['uid'],'id':option['id'],'label':option.get('label',''),'family':option.get('family',old.get('family')),'catalogueSource':source}
 options[actor['uid']]=list(records.values())
rows=[]
for row in csv.DictReader((repo/'docs/audit-cqc-2026-10-23/02_costumes_cibles.csv').open(encoding='utf-8-sig')):
 uid=row['uid_cible'];name=norm(row['nom']);matches=[]
 for option in options.get(uid,[]):
  if option['family']!='canonical':continue
  labels={norm(option['label']),norm(option['label'].split('·')[0]),norm(re.sub(r'^(mgs\d|mgsv|mgr)-','',option['id']).replace('camo-','').replace('-',' '))}
  if row['costume_id_present']==option['id']:basis='historical-exact-option-id-still-present'
  elif name in labels:basis='same-UID-exact-normalized-name-candidate'
  elif uid=='core__snake' and row['nom']=='Tuxedo' and option['id']=='mgs3-tuxedo':basis='explicit-same-incarnation-official-tuxedo'
  else:continue
  matches.append({**option,'matchBasis':basis})
 if matches:state='catalogued_candidate_requires_appearance_and_animation_review'
 elif row['statut'].startswith('present_comme_original_declare') and uid in active:state='original_body_declared_historically_requires_incarnation_comparison'
 elif uid not in active:state='target_profile_or_scope_not_in_current_active_roster_requires_review'
 else:state='reference_research_and_option_reconciliation_still_open'
 rows.append({**row,'currentState':state,'currentOptionMatches':matches,'baseCommit':m['baseCommit'],'absolute1to1Certified':False,'nativeUHDCertified':False,'freshImageDecodeVerified':False})
result={'schema':'cqc.lot4-official-candidate-reconciliation/1','baseCommit':m['baseCommit'],'historicalCandidateRows':len(rows),'candidateStates':dict(collections.Counter(r['currentState']for r in rows)),'currentCanonicalOptions':sum(option['family']=='canonical'for options_uid in options.values()for option in options_uid),'currentCanonicalOptionsByUID':[o for values in options.values()for o in values if o['family']=='canonical'],'rows':rows,'limits':['The315historical candidates include existing originals, accessories, edition bonuses, narrative states and modular catalogues; they are not315missing costumes.','A lexical same-UID match is a reconciliation candidate, not a proof of absolute visual fidelity or full official enumeration.','No official outfit is inferred from an original CQC gala design or a different incarnation.']}
(w/'official-reconciliation.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items()if k not in ['rows','currentCanonicalOptionsByUID','limits']},ensure_ascii=False,indent=2))
