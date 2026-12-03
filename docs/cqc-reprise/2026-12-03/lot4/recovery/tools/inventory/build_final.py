import argparse,collections,copy,csv,hashlib,json,re,unicodedata
from pathlib import Path
from PIL import Image
from openpyxl import Workbook,load_workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter

repo=Path('/workspace/shadow-codec-ops');work=Path('/tmp/cqc-lot4-20261203');inv=work/'inventory';runtime=repo/'public/cqc';public=repo/'docs/cqc-reprise/2026-12-03/lot4';BASE='af9c87ebe5e3f83af48df00c4331a4f1560cff80'
parser=argparse.ArgumentParser(description='Build frozen LOT4 delivery from admitted cohort, preserved baseline and final browser/evidence receipts.')
parser.add_argument('--expected-count',type=int,required=True);parser.add_argument('--evidence',type=Path,required=True);parser.add_argument('--write-public',action='store_true');args=parser.parse_args()
read=lambda p:json.loads(Path(p).read_text());sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
evidence=read(args.evidence);assert evidence.get('cohortFrozen')is True,'Root final cohort gel required';assert evidence.get('finalCount')==args.expected_count,'Root final N mismatch'
cohort=read(work/'integration/normalized-additions.json');assert len(cohort)==args.expected_count
keys=[r['uid']+':'+r['option']['id']for r in cohort];assert len(set(keys))==len(keys)
normal=read(inv/'final-default-runtime.json');optin=read(inv/'final-optin-runtime.json');catalog=read(inv/'final-costume-catalog.json');requests=read(inv/'final-request-data.json');final_world=read(inv/'final-world-data.json');system=read(inv/'final-system-evidence.json');chron=read(inv/'final-chronicles-data.json')
for snap in [normal,optin]:
 assert snap['lot4Registry']['accepted']==args.expected_count
 assert set(snap['lot4Registry']['keys'])==set(keys)
 assert snap['lot4Registry']['pending']==[]
browser_proof=read(public/'qa/costumes/browser-proof.json')
assert browser_proof['status']=='PASS'and browser_proof['reviewedCostumes']==args.expected_count
browser_cases=[case for group in browser_proof['selectionCases']for case in group['costumes']]
assert {r['uid']+':'+r['id']for r in browser_cases}==set(keys),'Per-key source browser coverage mismatch'
for case in browser_cases:
 assert case['state']['selected']==[case['id'],case['id']]and case['state']['art']['ready']is True
compiled_proof=read(public/'qa/compiled/entries.json');assert compiled_proof['status']=='PASS'and len(compiled_proof['cases'])==3
assert compiled_proof['reviewedCostumesInAPI']==args.expected_count
assert normal['fighters']==380 and optin['fighters']==381
for final_snap,baseline_name in [(normal,'baseline-runtime.json'),(optin,'baseline-optin-parallaxe.json')]:
 baseline_snap=read(inv/baseline_name)
 before_pairs={r['uid']+':'+r['id']for r in baseline_snap['variants']}
 after_pairs={r['uid']+':'+r['id']for r in final_snap['variants']}
 assert before_pairs <= after_pairs,'An existing costume option disappeared'
 assert after_pairs-before_pairs==set(keys),'Final exposed option delta differs from frozen cohort'
base_orig=read(inv/'missing-original-families.json');world=read(inv/'world-reconciliation.json');official=read(inv/'official-reconciliation.json');cahier=read(inv/'cahier-reconciliation.json')
reviews=read(work/'integration/root-art-review.json');review_by_key={r['uid']+':'+r['id']:r for r in reviews['items']}
for key in keys:assert key in review_by_key and review_by_key[key]['status']=='accepted_closest',key+' independent art review required'
if args.write_public:
 assert evidence.get('finalVerificationComplete')is True,'Final tests/build/browser receipts required before public gel'
 assert evidence.get('verification',{}).get('build')=='PASS'
 assert evidence.get('verification',{}).get('pwa')=='PASS'
 assert evidence.get('verification',{}).get('lint')=='PASS'
 for check in ['runtimeManifest','costumeBrowser','stageBrowser','machineBrowser','machinePhases','compiledEntries']:
  assert evidence['verification'].get(check)=='PASS',check+' final receipt required'
 manifest_evidence=evidence['verification'].get('manifest',{})
 assert manifest_evidence.get('sha256')==sha(runtime/'runtime-manifest.json'),'Final manifest SHA mismatch'
 assert manifest_evidence.get('previousImagesChanged')==0 and manifest_evidence.get('previousFilesRemoved')==0
dest=public if args.write_public else inv/'final-preview';dest.mkdir(parents=True,exist_ok=True)

def clean(value):
 if isinstance(value,dict):
  out={}
  for k,v in value.items():
   if isinstance(v,str)and v.startswith(('/tmp/','/home/','/workspace/generated_images/')):continue
   if isinstance(v,str)and v.startswith(str(repo)+'/'):v=v[len(str(repo))+1:]
   elif isinstance(v,str)and v.startswith('/workspace/'):continue
   out[k]=clean(v)
  return out
 if isinstance(value,list):return[clean(v)for v in value if not(isinstance(v,str)and v.startswith(('/tmp/','/home/','/workspace/')))]
 return value

image_cache={}
def image_record(file,expected=None):
 p=Path(file)
 if not p.is_absolute():p=repo/file if file.startswith('public/')or file.startswith('docs/')else runtime/file
 assert p.is_file(),file
 key=p.relative_to(repo).as_posix()
 if key not in image_cache:
  digest=sha(p)
  with Image.open(p)as im:dimensions=list(im.size);mode=im.mode
  image_cache[key]={'file':key,'sha256':digest,'bytes':p.stat().st_size,'dimensions':dimensions,'mode':mode,'nativeUHD':False}
 record=image_cache[key]
 if expected:assert record['sha256']==expected,'Image checksum mismatch '+key
 return copy.deepcopy(record)

def unique_images(frames):
 records={}
 for f in frames:
  if f.get('file'):
   r=image_record(f['file'],f.get('sha256'));records[r['file']]=r
 return list(records.values())

def family_for(option):return option.get('family')or (option.get('sprite')or{}).get('costumeConcept',{}).get('family')or('nextgen'if option.get('id')=='nextgen'else None)

producer_rows={};producer_documents={}
for group in ['original-a','original-b','original-c','official']:
 p=work/group/'handoff.json';data=read(p);producer_documents[group]=data
 for row in data.get('costumes',data.get('items',[])):producer_rows[row['uid']+':'+row['id']]=(group,row)

costumes=[]
for item in cohort:
 uid=item['uid'];option=item['option'];key=uid+':'+option['id'];sprite=option['sprite'];review=review_by_key[key]
 group,supplement=producer_rows.get(key,('unknown',{}));assert group!='unknown',key
 right=sprite['actions']['idle']['frames'];left=sprite['oppositeActions']['idle']['frames'];assert len(right)==len(left)==1
 images=unique_images(right+left);assert any(im['sha256']==review['sha256']for im in images),key+' reviewed final image not in admitted native source'
 entry={'uid':uid,'id':option['id'],'family':option['family'],'label':option['label'],'name':sprite['name'],'game':sprite['game'],'incarnation':sprite.get('incarnation'),'producerGroup':group,'canonical':option['provenance']['originalDesign']is False,'coverage':sprite['coverage'],'staticNativeViews':2,'displayHeight':sprite['displayHeight'],'runtimeState':'admitted_in_final_source_registry','freshCostumeRouteQA':bool(evidence.get('verification',{}).get('costumeBrowser')=='PASS'),'nativeUHD':False,'absolute1to1Certified':False,'images':images,'frames':{'right':right,'left':left},'sources':option['provenance'].get('sources',[]),'provenance':option['provenance'],'independentArtReview':review,'concept':sprite.get('costumeConcept',supplement.get('concept')),'producerReview':supplement.get('review'),'retry':supplement.get('retry'),'rejectedAttempts':supplement.get('rejectedAttempts',[]),'coreCompatibleByExistingUID':uid.startswith('core__')}
 costumes.append(clean(entry))

current=copy.deepcopy(base_orig);actor_by_uid={r['uid']:r for r in optin['rows']};current_rows={r['uid']:r for r in current['rows']};new_families={};observed_groups=collections.defaultdict(set)
for item in cohort:observed_groups[item['uid']].add(producer_rows[item['uid']+':'+item['option']['id']][0])
for uid,row in current_rows.items():
 row['baseMissingFamilies']=copy.deepcopy(row['missingFamilies']);row['presentFamilies']={};row['missingFamilies']=[];row['observedLOT4Producers']=sorted(observed_groups[uid])
 for source,options in [('loaded-registry',catalog['entries'].get(uid,{}).get('options',[])),('lazy-descriptor',actor_by_uid[uid]['available'])]:
  for option in options:
   if option['id']=='original':continue
   family=family_for(option)
   if family:
    existing=row['presentFamilies'].setdefault(family,[])
    if not any(o['id']==option['id']for o in existing):existing.append({'id':option['id'],'label':option.get('label',''),'source':source})
   if uid=='core__snake'and option['id']=='mgs3-tuxedo':row['presentFamilies'].setdefault('tuxedo',[]).append({'id':option['id'],'label':option.get('label',''),'source':source,'familyBasis':'same-incarnation-official-tuxedo'})
 for family,before in row['cellStates'].items():
  state='catalogued_art_not_recertified'if row['presentFamilies'].get(family)else before
  row['cellStates'][family]=state
  if state=='missing_native_art':row['missingFamilies'].append(family)
 if uid=='core__snake_pw':row['canonicalResearchNote']='Peace Walker Tuxedo is a same-era official outfit to reproduce if source-supported; do not generate a generic gala duplicate while no native official image has been delivered.'
for cell in current['cells']:
 row=current_rows[cell['uid']];family=cell['family'];cell['beforeLOT4State']=cell['state'];cell['state']=row['cellStates'][family];cell['catalogueOptions']=row['presentFamilies'].get(family,[])
 accepted=[c for c in costumes if c['uid']==cell['uid']and c['family']==family]
 if accepted:cell['lot4AcceptedCostumeIDs']=[c['id']for c in accepted];cell['freshLOT4RouteQA']=all(c['freshCostumeRouteQA']for c in accepted)
current['scope']='Final admitted source registry after LOT4; baseline states and style limits retained separately.';current['cataloguedNonOriginalCostumePairs']=normal['costumePairs'];current['cataloguedPairsIncludingOptIn']=optin['costumePairs'];current['countsByCatalogueSource']=normal['countsBySource'];current['originalFamilyCellStates']=dict(collections.Counter(c['state']for c in current['cells']));current['missingOriginalFamilyRequests']=sum(c['state']=='missing_native_art'for c in current['cells']);current['missingByFamily']=dict(collections.Counter(c['family']for c in current['cells']if c['state']=='missing_native_art'));current['profilesWithMissingOriginalArt']=sum(bool(r['missingFamilies'])for r in current['rows'])

canonical_options={}
for actor in optin['rows']:
 for source,options in [('loaded-registry',catalog['entries'].get(actor['uid'],{}).get('options',[])),('lazy-descriptor',actor['available'])]:
  for option in options:
   if option.get('family')=='canonical':canonical_options[(actor['uid'],option['id'])]={'uid':actor['uid'],'id':option['id'],'label':option.get('label',''),'family':'canonical','catalogueSource':source}
norm=lambda s:re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()).strip()
for row in official['rows']:
 matches=[]
 for option in canonical_options.values():
  if option['uid']!=row['uid_cible']:continue
  labels={norm(option['label']),norm(option['label'].split('·')[0]),norm(option['label'].split('—')[0]),norm(re.sub(r'^(mgs\d|mgsv|mgr)-','',option['id']).replace('camo-','').replace('-',' '))}
  if row.get('costume_id_present')==option['id']or norm(row['nom'])in labels:matches.append({**option,'matchBasis':'same-UID-exact-ID-or-normalized-name-candidate'})
 row['currentOptionMatches']=matches;row['newLOT4CanonicalOptionsForUID']=[c['id']for c in costumes if c['canonical']and c['uid']==row['uid_cible']]
 if matches:row['currentState']='catalogued_candidate_requires_appearance_and_animation_review'
official['currentCanonicalOptions']=len(canonical_options);official['currentCanonicalOptionsByUID']=list(canonical_options.values());official['candidateStates']=dict(collections.Counter(r['currentState']for r in official['rows']))

stage_packets=read(work/'stages/handoff.json')['stages'];assert len(stage_packets)==9
stage_map={s['id']:s for s in final_world['stageLayers']['stages']};stage_deliveries=[]
for packet in stage_packets:
 identity=packet['stageID'];assert identity in stage_map;data=copy.deepcopy(packet);data['runtimeState']='native_stage_registered_and_source_routes_verified';data['images']=unique_images(packet['images']);data['review']=stage_map[identity]['review'];data['absolute1to1Certified']=False;data['nativeUHD']=False;stage_deliveries.append(clean(data))
for row in world['stages']:
 match=stage_map.get(row['id']);row['currentMatchingNativeIDs']=[row['id']]if match else[];row['currentExistsInSourceCatalogue']=bool(match);row['nativeCatalogueCountAtCapture']=len(stage_map)
 if match:row['currentState']='native_stage_definition_present_source_route_reception_qualified';row['freshLOT4RouteQA']=row['id']in[s['stageID']for s in stage_deliveries]
 if row['id']=='tts_edition':row['lot4PartialAddition']='tts_rex_hangar';row['currentState']='edition_review_scope_partial_rex_hangar_added_not_closed'
world['baseNativeStageDefinitions']=128;world['currentNativeStageDefinitions']=len(stage_map);world['stageRequestStates']=dict(collections.Counter(r['currentState']for r in world['stages']));world['historicalRequestsWithoutDedicatedMatch']=sum(not r['currentExistsInSourceCatalogue']for r in world['stages'])
machine_packet=read(work/'machines/handoff.json');machine_deliveries=clean(machine_packet['machineEntries']);assert len(machine_deliveries)==2
rig_map={r['id']:r for r in final_world['machineParts']['machines']}
phase_path=public/'qa/runtime/machine-phases.json';phase_receipt=read(phase_path)if phase_path.exists()else None
for entry in machine_deliveries:
 assert entry['rigID']in rig_map;entry['nativeImages']=unique_images(entry['nativeAtlases']);entry['latestPhaseReceipt']='docs/cqc-reprise/2026-12-03/lot4/qa/runtime/machine-phases.json'if phase_receipt else None
 if phase_receipt:
  entry['latestObservedPhaseSummary']=next(r for r in phase_receipt['summary']if r['id']==entry['queueID'])
  entry['actualCQCKeyboardVictoryVerified']=entry['latestObservedPhaseSummary']['actualVictory']
 entry['metric']['qualificationMaintained']='The whole-machine height ratio is derived from a selected local feature, not a measured total height in metres.'
for row in world['machines']:
 delivery=next((x for x in machine_deliveries if x['queueID']==row['id']),None)
 if delivery:row['currentState']='native_rig_and_CQC_simulation_route_present_fidelity_completion_open';row['currentMatchingNativeIDs']=[delivery['rigID']];row['exactRequestedIncarnationRigIdentified']=True;row['freshLOT4CombatQA']=True;row['canonicalCompletionClaimed']=False
final_manifest=read(runtime/'runtime-manifest.json');final_pins={row['path']:row['sha256']for row in final_manifest['files']}
source_checks=[]
for kind,objects in [('rig',rig_map),('stage',stage_map)]:
 for identity,data in objects.items():
  for source in data.get('sources',[])if kind=='rig'else data.get('layers',[]):
   path=source.get('file');expected=source.get('sha256');ok=bool(path and(runtime/path).is_file()and final_pins.get(path)==expected)
   source_checks.append({'kind':kind,'id':identity,'file':path,'sha256':expected,'matchesFinalManifestAndExists':ok})
assert all(r['matchesFinalManifestAndExists']for r in source_checks),'Final native world source pin mismatch'
world['baselineSourcePins']=world.pop('sourcePins');world['currentSourcePins']={'checks':len(source_checks),'passed':len(source_checks),'comparedToFinalManifest':True,'freshPixelsRehashedByThisTracker':False,'manifestSHA256':sha(runtime/'runtime-manifest.json')};world['currentNativeSourceChecks']=source_checks
world['currentSharedTechnicalRigDefinitions']=len(rig_map);world['machineRequestStates']=dict(collections.Counter(r['currentState']for r in world['machines']));world['scopeWarning']='Remaining historical requests are classified individually; edition/submode scopes, existing variants, and documentary concepts are not converted into counts of absent individual assets.'

finishers=system['finishers'];tone_actual=dict(collections.Counter(p['tone']for p in finishers['profiles'].values()));assert finishers['toneCounts']==tone_actual
story_shapes=collections.Counter((len(s.get('intro',[])),len(s.get('outro',[])))for s in chron['stories'].values());assert len(chron['stories'])==380
for row in cahier['lots']:
 if row['id']=='LOT-02':row['currentEvidence']=f"{normal['costumePairs']} paires standard et {optin['costumePairs']} avec Parallaxe ; {len(canonical_options)} options canoniques. Les registres chargés et descripteurs différés sont dédupliqués, sans assimiler présence et fidélité."
 elif row['id']=='LOT-12':row['currentEvidence']=f"{normal['fighters']+normal['costumePairs']} couples acteur/tenue standard ; {optin['fighters']+optin['costumePairs']} avec Parallaxe. Les réceptions de directions de ce lot ne clôturent pas toutes les animations des anciennes tenues."
 elif row['id']=='LOT-14':row['currentEvidence']=f"{len(rig_map)} définitions dans le catalogue partagé, dont alias de direction ; le sous-système Fenrir est distinct. Deux nouveaux rigs et leurs simulations sont reçus ; la fidélité complète par rencontre reste qualifiée."
 elif row['id']=='LOT-03':row['currentState']='derived_finisher_counts_verified_in_actual_final_browser';row['currentEvidence']=f"{len(finishers['profiles'])} profils et {sum(len(p['finishers'])for p in finishers['profiles'].values())} finishers ; tonalités recomptées depuis les fiches : {tone_actual}.";row['clotureDansCettePasse']=True
 elif row['id']=='LOT-15':row['currentState']='mode_links_repaired_short_simulations_not_complete_source_narratives';row['currentEvidence']=f"{len(chron['stories'])} histoires/parcours : {story_shapes.get((3,3),0)} avec3+3scènes et {story_shapes.get((1,1),0)} simulations courtes1+1. Raptor est lié ; la narration complète reste ouverte."
 elif row['id']=='LOT-20':row['currentEvidence']=f"{len(stage_map)} définitions natives ; neuf arènes livrées en LOT4. Projection latérale et fidélité absolue restent qualifiées par lieu."
 elif row['id']=='LOT-28':row['currentEvidence']=f"Huit demandes dédiées supplémentaires sont rapprochées ; {world['historicalRequestsWithoutDedicatedMatch']} demandes historiques restent sans définition exacte, dont cinq périmètres édition/sous-mode. Le hangar REX TTS ne ferme pas tout tts_edition."
 elif row['id']=='LOT-31':row['currentEvidence']=f"{current['missingOriginalFamilyRequests']} cellules sans art après admissions LOT4 ; les styles d’origine provisoires et contrôles globaux restent distincts."
 elif row['id']=='LOT-32':row['currentEvidence']=f"{current['missingByFamily'].get('retro',0)} cellules Rétro sans art ; présence de catalogue distincte d’une réception1:1."
 elif row['id']=='LOT-33':row['currentEvidence']=f"{current['missingByFamily'].get('tuxedo',0)} cellules Gala sans art ; préserver les équivalences sémantiques des tuxedos officiels de la même incarnation."
 if row['id']=='LOT-35':row['currentEvidence']='Les trois entrées compilées Shadow Ops, CQC autonome sur ordinateur et CQC à390px passent ; Hammerhead Académie est reçu avec380profils et3040épreuves. Manettes physiques et clavier français exhaustif restent àrecetter.'
 row['currentEvidence']=re.sub(r'(?<=\d)(?=[A-Za-zÀ-ÿ])',' ',row['currentEvidence'])
 for before,after in {'OCopt-in':'OC opt-in','stylesd’origine':'styles d’origine','corpsoriginaux':'corps originaux','CampbellMGS1':'Campbell MGS1','PortraitHideoPW':'Portrait Hideo PW','PortraitHideoGZ':'Portrait Hideo GZ','PortraitHideoTPP':'Portrait Hideo TPP','TT77Nosorog':'TT77 Nosorog','UTH66Blackfoot':'UTH-66 Blackfoot','dansl’étatdebase':'dans l’état de base','Huitfamilles':'Huit familles','parUID':'par UID','sansart':'sans art','lesprésences':'les présences','mêmeintention':'même intention','pourNakedSnake':'pour Naked Snake','créerun':'créer un','lePWA':'le PWA','Despacks':'Des packs','anciensrapports':'anciens rapports','lescompteurs':'les compteurs','parlivraison':'par livraison','sourcePNG':'source PNG'}.items():row['currentEvidence']=row['currentEvidence'].replace(before,after)
 row['etat']=row['currentState']
cahier['realCurrentIssuesReproduced'][0]['browserReceiptPending']=False;cahier['realCurrentIssuesReproduced'][1]['browserReceiptPending']=False

previous=read(repo/'docs/cqc-reprise/2026-12-03/lot3/etat-lot3.json');retry_rows=[]
for row in previous['reprisesRefus']:retry_rows.append({'scope':'prior-LOT3-resolution-preserved','uid':row.get('uid',row.get('identite','core__venom')),'id':row.get('id',row.get('costumeID',row.get('costume'))),'currentState':'resolved-native-source-in-prior-LOT3-preserved','data':row})
for row in previous['demandesGenerationEncoreOuvertes']:
 uid=row.get('uid',row.get('identite','core__snake'));ident=row.get('id',row.get('costumeID',row.get('costume')))
 retry_rows.append({'scope':'LOT3-open-refusal-retried-in-LOT4','uid':uid,'id':ident,'prior':row,'currentState':'resolved-native-source-admitted'if uid+':'+str(ident)in keys else'pending-reconciliation'})
additional_histories={}
for group in ['original-a','original-b','original-c','official']:
 for extra_name in ['quality-corrections.json','progress.json']:
  extra_path=work/group/extra_name
  if extra_path.exists():
   extra=read(extra_path);additional_histories[group+'/'+extra_name]=extra
   if isinstance(extra,dict):
    for trace in extra.get('modelGenerationRefusalsInThisGroup',[]):
     trace_key=str(trace.get('uid'))+':'+str(trace.get('id'))
     retry_rows.append({'scope':'LOT4-model-refusal-history','producerGroup':group,'uid':trace.get('uid'),'id':trace.get('id'),'currentState':'resolved-native-source-admitted'if trace_key in keys else'pending-context-reconciliation','trace':trace})
 for name in ['blocked.json','retry-results.json']:
  p=work/group/name
  if p.exists():
   data=read(p);data=data if isinstance(data,list)else[data]
   for row in data:
    uid=row.get('uid');ident=row.get('id');key=str(uid)+':'+str(ident)
    retry_rows.append({'scope':'LOT4-attempt-trace','producerGroup':group,'uid':uid,'id':ident,'currentState':'resolved-native-source-admitted'if key in keys else'archive-record-requires-context','trace':row})

retry_ledger=read(public/'qa/costumes/producers/official/retry-results.json')
retry_raw_archives=retry_rows
retry_rows=[]
for row in retry_ledger['historicalVenomAlreadyResolved']:
 retry_rows.append({'scope':'prior-LOT3-resolution-preserved','uid':row['uid'],'id':row['id'],'currentState':row['currentStatus'],'trace':row})
for row in retry_ledger['retries']:
 resolution=row.get('resolution',{});uid=row.get('uid',resolution.get('uid'));ident=row['id']
 retry_rows.append({'scope':'historical-retry-now-resolved'if ident in ['mgs3-camo-snow','mgs3-camo-ga-ko']else'LOT4-individual-model-refusal','uid':uid,'id':ident,'currentState':row['currentStatus'],'trace':row})
batch=retry_ledger['parallelRaidenBatchEvent']
retry_rows.append({'scope':'LOT4-single-batch-model-refusal-not-three-individual-refusals','uid':'core__raiden','id':'R01-parallel-batch-unattributed','currentState':batch['currentStatus'],'costumeIDs':batch['scope'],'trace':batch})
for row in retry_ledger['crossProducerCurrentPassModelRefusals']:
 retry_rows.append({'scope':'LOT4-individual-model-refusal','uid':row['uid'],'id':row['id'],'currentState':row['currentStatus'],'trace':row})
assert retry_ledger['counts']['currentPassKnownModelRefusalEventsIncludingOneUnattributedBatch']==8
assert retry_ledger['counts']['unresolvedKnownCurrentPassModelRefusals']==0
costume_files={im['file']for c in costumes for im in c['images']};costume_hashes={im['sha256']for c in costumes for im in c['images']};source_dims=sorted({tuple(im['dimensions'])for c in costumes for im in c['images']})
summary={'costumesAccepted':len(costumes),'officialCostumesAccepted':sum(c['canonical']for c in costumes),'originalCostumesAccepted':sum(not c['canonical']for c in costumes),'nativeStaticViews':2*len(costumes),'costumeRuntimePNGPaths':len(costume_files),'distinctCostumeSourceImageHashes':len(costume_hashes),'nativeCostumeSheetDimensions':[list(d)for d in source_dims],'actorUIDsInCohort':len({c['uid']for c in costumes}),'coreCompatibleCostumesByExistingUID':sum(c['coreCompatibleByExistingUID']for c in costumes),'stagesAdded':len(stage_deliveries),'stageImageFiles':len({im['file']for s in stage_deliveries for im in s['images']}),'sharedNativeStageDefinitionsBefore':128,'sharedNativeStageDefinitionsAfter':len(stage_map),'historicalStageRequestsWithoutDedicatedMatchAfter':world['historicalRequestsWithoutDedicatedMatch'],'machinesAdded':2,'machinePNGFiles':sum(len(m['nativeImages'])for m in machine_deliveries),'newMachineArticulationNodes':sum(m['parts']for m in machine_deliveries),'sharedTechnicalRigDefinitionsBefore':64,'sharedTechnicalRigDefinitionsAfter':len(rig_map),'standardProfiles':normal['fighters'],'accessibleProfilesIncludingOptionalOC':optin['fighters'],'standardCostumePairsAfter':normal['costumePairs'],'costumePairsIncludingOptionalOCAfter':optin['costumePairs'],'originalFamilyCells':len(current['cells']),'missingOriginalArtBefore':base_orig['missingOriginalFamilyRequests'],'missingOriginalArtAfter':current['missingOriginalFamilyRequests'],'originalStylesRequiringVisualAudit':current['originalFamilyCellStates'].get('provisional_original_style_requires_visual_audit',0),'canonicalOptionsAfter':len(canonical_options),'absolute1to1Certified':False,'nativeUHDFinished':False,'costumeAnimationsFinished':False,'wholeProjectCompleted':False}
verification=clean(evidence['verification']);verification['finalRegistryReceipt']=normal['lot4Registry'];verification['snapshotEvidence']=['final-default-runtime','final-optin-runtime','final-costume-catalog','final-world-data','final-system-evidence','final-chronicles-data'];verification['qualifiedMachineScalePresentation']=[{'queueID':m['queueID'],'derivedNeutralWholeHeightOverHuman':m['metric'].get('derivedNeutralWholeHeightOverHuman'),'heightM':None,'canonicalScaleCertified':False,'wholeMachineHeightMeasured':False,'source':m['metric'].get('source')}for m in machine_deliveries]
result={'schema':'cqc.suivi-lot4-global.20261203/2','dateLocale':'2026-12-03','fuseau':'Europe/Paris','baseCommit':BASE,'branch':'codex/cqc-lot4-missing-20261203','status':'final_frozen_delivery_global_work_remaining'if args.write_public else'private-final-preview','scope':'Frozen admitted LOT4 cohort and complete current global work ledger. Generated, catalogued, decoded, reviewed and canonical/UHD completion are distinct.','summary':summary,'baselineOriginalInventory':base_orig,'currentOriginalInventory':current,'officialCandidateReconciliation':official,'worldRequestReconciliation':world,'cahierLotsCurrentStates':cahier,'costumes':costumes,'stages':stage_deliveries,'machines':machine_deliveries,'machineProductionHistory':dict(machine_packet,qualification='Producer records are historical at their recorded time; latest keyboard phase/victory observations are attached separately to each delivery.'),'generationAttemptHistoryByProducer':producer_documents,'additionalProducerHistories':additional_histories,'retryReconciliation':retry_rows,'retryLedger':{k:v for k,v in retry_ledger.items()if k!='uhd4KResourceLimitSeparate'},'retryRawProducerArchives':retry_raw_archives,'verification':verification,'artReviewSummary':{'items':len(reviews['items']),'acceptedCohortItems':len(keys),'openObservations':reviews['openObservations'],'history':reviews.get('history',[])},'limits':['The entire project is not finished; global original-family gaps and outstanding research/visual/animation work remain explicit.','All images keep their measured native dimensions; native4K production could not be funded by the available generation allocation in this pass.','Static costume views are not complete action animations.','A base rig or generic arena is not substituted for another incarnation.','RAY prototype is a CQC practice simulation, not an original MGS2 boss encounter.','Machine scale is a qualified presentation derived from selected local image features, not a certified total height in metres.','The315official candidates and54historical machine requests do not mean315or54absent individual assets.','Parallaxe is deliberately optional and not merged into the380standard roster.']}
result=clean(result)
(dest/'etat-lot4.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
columns=['category','id','uid','name','game','family','currentState','beforeLOT4State','evidence','details'];csvrows=[]
for cell in current['cells']:
 r=current_rows[cell['uid']];csvrows.append({'category':'original-family','id':cell['uid']+':'+cell['family'],'uid':cell['uid'],'name':cell['name'],'game':r['game'],'family':cell['family'],'currentState':cell['state'],'beforeLOT4State':cell['beforeLOT4State'],'evidence':json.dumps(cell['catalogueOptions'],ensure_ascii=False),'details':json.dumps(clean(cell),ensure_ascii=False)})
for r in official['rows']:csvrows.append({'category':'official-candidate','id':r['id'],'uid':r['uid_cible'],'name':r['nom'],'game':r['jeu'],'family':'canonical','currentState':r['currentState'],'evidence':json.dumps(r['currentOptionMatches'],ensure_ascii=False),'details':json.dumps(clean(r),ensure_ascii=False)})
for group in ['stages','machines']:
 for r in world[group]:csvrows.append({'category':group[:-1]+'-request','id':r['id'],'name':r['nom'],'game':r['opus'],'currentState':r['currentState'],'evidence':json.dumps(r.get('currentMatchingNativeIDs',r.get('relatedRigIDs',[])),ensure_ascii=False),'details':json.dumps(clean(r),ensure_ascii=False)})
for r in cahier['lots']:csvrows.append({'category':'cahier-lot','id':r['id'],'name':r['sujet'],'game':'CQC','currentState':r['currentState'],'evidence':r['currentEvidence'],'details':json.dumps(clean(r),ensure_ascii=False)})
for r in costumes:csvrows.append({'category':'LOT4-costume-delivery','id':r['uid']+':'+r['id'],'uid':r['uid'],'name':r['name'],'game':r['game'],'family':r['family'],'currentState':r['runtimeState'],'evidence':json.dumps(r['images'],ensure_ascii=False),'details':json.dumps(clean(r),ensure_ascii=False)})
for r in stage_deliveries:csvrows.append({'category':'LOT4-stage-delivery','id':r['stageID'],'name':r['stage']['name'],'game':r['stage'].get('incarnation',''),'currentState':r['runtimeState'],'evidence':json.dumps(r['images'],ensure_ascii=False),'details':json.dumps(clean(r),ensure_ascii=False)})
for r in machine_deliveries:csvrows.append({'category':'LOT4-machine-delivery','id':r['queueID'],'name':r['rigID'],'game':r['edition'],'currentState':r['status'],'evidence':json.dumps(r['nativeImages'],ensure_ascii=False),'details':json.dumps(clean(r),ensure_ascii=False)})
with(dest/'etat-lot4.csv').open('w',newline='',encoding='utf-8')as f:
 writer=csv.DictWriter(f,fieldnames=columns,lineterminator='\n');writer.writeheader();writer.writerows(csvrows)
wb=Workbook();wb.remove(wb.active)
def sheet(name,headers,rows,widths=None):
 ws=wb.create_sheet(name);ws.append(headers)
 for row in rows:ws.append([json.dumps(clean(v),ensure_ascii=False)if isinstance(v,(dict,list))else v for v in row])
 ws.freeze_panes='A2';ws.auto_filter.ref=ws.dimensions
 for c in ws[1]:c.fill=PatternFill('solid',fgColor='183D30');c.font=Font(color='FFFFFF',bold=True);c.alignment=Alignment(wrap_text=True,vertical='top')
 for row in ws.iter_rows(min_row=2):
  for c in row:c.alignment=Alignment(wrap_text=True,vertical='top')
 for i in range(1,len(headers)+1):ws.column_dimensions[get_column_letter(i)].width=(widths or{}).get(i,28)
 return ws
sheet('Bilan',['Mesure','Valeur'],[[k,v]for k,v in summary.items()],{1:60,2:70})
sheet('Costumes LOT4',['UID','Costume','Famille','Personnage','Jeu','Producteur','État','Vues','Images natives','Revue'],[[r['uid'],r['id'],r['family'],r['name'],r['game'],r['producerGroup'],r['runtimeState'],2,r['images'],r['independentArtReview']]for r in costumes],{1:36,2:38,4:36,5:45,7:45,9:90,10:100})
sheet('Originals global',['UID','Personnage','Famille','État courant','Avant LOT4','Options actuelles','Décodage nouveau lot'],[[c['uid'],c['name'],c['family'],c['state'],c['beforeLOT4State'],c['catalogueOptions'],c.get('freshLOT4RouteQA',False)]for c in current['cells']],{1:39,2:36,4:56,5:56,6:90})
sheet('Profils global',['UID','Personnage','Jeu','Portée','Familles sans art','Styles provisoires','Producteurs observés','Présentation originale'],[[r['uid'],r['name'],r['game'],r['rosterScope'],r['missingFamilies'],[family for family,state in r['cellStates'].items()if state=='provisional_original_style_requires_visual_audit'],r['observedLOT4Producers'],r['nativeOriginalStyleEvidence']]for r in current['rows']],{1:39,2:36,3:55,5:70,6:45,8:90})
sheet('Lots 20 UID',['Lot historique','Propriétaire initial','UID','Personnage','Familles restantes','Producteurs LOT4'],[[batch['id'],batch['owner'],uid,current_rows[uid]['name'],current_rows[uid]['missingFamilies'],current_rows[uid]['observedLOT4Producers']]for batch in current['batchesOf20Profiles']for uid in batch['uids']],{1:24,2:30,3:39,4:36,5:70,6:45})
sheet('Officiels candidats',['Candidat','UID','Nom','Jeu','Type','État actuel','Correspondances','Nouvelles options UID','Preuve historique'],[[r['id'],r['uid_cible'],r['nom'],r['jeu'],r['type'],r['currentState'],r['currentOptionMatches'],r['newLOT4CanonicalOptionsForUID'],r['preuve_existence']]for r in official['rows']],{2:39,3:55,6:65,7:90,8:65,9:65})
sheet('Stages demandes',['ID','Nom','Opus','État actuel','Matching exact','Historique','Critère réception'],[[r['id'],r['nom'],r['opus'],r['currentState'],r['currentMatchingNativeIDs'],r['historicalStatus'],r['fermeture']]for r in world['stages']],{1:35,2:55,4:75,5:45,6:70,7:100})
sheet('Stages LOT4',['ID','Nom','Incarnation','État','Images natives','Réception'],[[s['stageID'],s['stage']['name'],s['stage']['incarnation'],s['runtimeState'],s['images'],s['review']]for s in stage_deliveries],{1:35,2:60,3:100,4:55,5:100,6:110})
sheet('Machines demandes',['ID','Nom','Opus','État actuel','Rigs liés','Profils déjà jouables','Limites'],[[r['id'],r['nom'],r['opus'],r['currentState'],r.get('currentMatchingNativeIDs',r['relatedRigIDs']),r['currentPlayableUIDs'],r['ecart_ou_limite']]for r in world['machines']],{1:35,2:55,4:75,5:55,6:55,7:110})
sheet('Machines LOT4',['Demande','Rig','Édition','État','Nœuds','Images natives','Échelle qualifiée','QA route','Phases'],[[m['queueID'],m['rigID'],m['edition'],m['status'],m['parts'],m['nativeImages'],m['metric'],m['realRouteQA'],m['latestPhaseReceipt']]for m in machine_deliveries],{1:35,2:38,3:100,4:70,6:100,7:120,8:90,9:100})
sheet('Cahier 42 lots',['Lot','Sujet','État actuel','Preuve actuelle','Source','Clôture du point'],[[r['id'],r['sujet'],r['currentState'],r['currentEvidence'],r['source'],r['clotureDansCettePasse']]for r in cahier['lots']],{2:40,3:75,4:120,5:75})
sheet('Reprises refus',['Portée','UID','Costume','État','Trace'],[[r['scope'],r.get('uid',''),r.get('id',''),r.get('currentState','résolu dans LOT3'),r]for r in retry_rows],{1:55,2:38,3:40,4:60,5:130})
sheet('Vérifications',['Contrôle','Valeur'],[[k,v]for k,v in verification.items()],{1:55,2:130})
sheet('Sources et limites',['Sujet','Détail'],[['Limites',result['limits']],['Revue art indépendante',result['artReviewSummary']],['Réception scène complète canonique','Jamais déduite d’un combat CQC gagné.'],['UHD natif','Objectif non achevé ; dimensions natives mesurées conservées.'],['Anciens rapports','LOT2/LOT3 et captures de base préservés ; observations dépassées restent historiques.']],{1:50,2:130})
wb.save(dest/'CQC_SUIVI_LOT4_GLOBAL_20261203.xlsx');reopened=load_workbook(dest/'CQC_SUIVI_LOT4_GLOBAL_20261203.xlsx',read_only=True,data_only=True)
assert len(reopened.sheetnames)==14;assert reopened['Costumes LOT4'].max_row==len(costumes)+1;assert reopened['Originals global'].max_row==3049
assert len(list(csv.DictReader((dest/'etat-lot4.csv').open(encoding='utf-8'))))==len(csvrows);assert b'\r\n'not in(dest/'etat-lot4.csv').read_bytes();assert not re.search(r'/(tmp|workspace|home)/',(dest/'etat-lot4.json').read_text())
readme=f'''Le LOT4 livre {summary['costumesAccepted']} costumes statiques, dont {summary['officialCostumesAccepted']} tenues officielles référencées et {summary['originalCostumesAccepted']} créations CQC, avec {summary['nativeStaticViews']} vues natives. Neuf stages et deux rigs distincts, RAY prototype MGS2 et REX The Twin Snakes, rejoignent leurs parcours. Le RAY prototype est une simulation CQC, pas une reconstitution d’un boss de MGS2.

Le [classeur global](CQC_SUIVI_LOT4_GLOBAL_20261203.xlsx), le [rapport JSON](etat-lot4.json) et le [CSV](etat-lot4.csv) couvrent les 380 profils standard, Parallaxe sur sa route optionnelle, les 3 048 cellules de familles originales, les 315 candidats officiels, les 113 demandes de stages, les 54 demandes de machines et les 42 lots du cahier existant. Les suivis précédents restent intacts.

Après les admissions du LOT4, {summary['missingOriginalArtAfter']:,} cellules de familles originales restent sans art au catalogue, contre 2 299 avant cette passe. Les {summary['originalStylesRequiringVisualAudit']} couvertures de style provisoires restent à vérifier séparément. La présence d’une option, son décodage, sa fidélité et son animation sont distingués ; la totalité du projet n’est pas déclarée terminée.

Les anciens refus Snow et GA-KO et les nouvelles tentatives sont conservés avec leur issue. Les compteurs de finishers et les liaisons Raptor/Hammerhead ont leurs reçus propres. Les 354 histoires à trois introductions et trois conclusions sont distinctes des 26 simulations courtes à une introduction et une conclusion.

Les PNG conservent leurs dimensions natives mesurées : {', '.join(str(d[0])+' × '+str(d[1]) for d in source_dims)} pour les planches de costumes, 1672 × 941 pour les plans de stages et 1536 × 1024 pour les atlas des deux machines. Les costumes sont des poses statiques. La 4K native n’a pas pu être produite avec l’allocation de génération disponible ; les animations et la certification absolue 1:1 restent ouvertes.

Les échelles des deux machines dérivent de rapports locaux sur des images de la bonne édition. Elles ne constituent pas une mesure de hauteur totale en mètres. Les observations initiales d’échelle et les anciens compteurs de menus restent archivés comme historiques, avec les preuves correctives plus récentes. Le hangar REX de The Twin Snakes ne ferme pas à lui seul tout le périmètre d’édition.
'''
readme=readme.replace(f"{summary['missingOriginalArtAfter']:,}",f"{summary['missingOriginalArtAfter']:,}".replace(',',' '));(dest/'README.md').write_text(readme)
readback={'status':'PASS'if args.write_public else'PRIVATE_PREVIEW','cohort':len(costumes),'nativeViews':2*len(costumes),'originalCostumes':summary['originalCostumesAccepted'],'officialCostumes':summary['officialCostumesAccepted'],'stageDeliveries':len(stage_deliveries),'machineDeliveries':len(machine_deliveries),'csvRows':len(csvrows),'xlsxSheets':reopened.sheetnames,'baseMissingOriginalArt':base_orig['missingOriginalFamilyRequests'],'currentMissingOriginalArt':current['missingOriginalFamilyRequests'],'nativeDimensions':[list(d)for d in source_dims],'fileSHA256':{p.name:sha(p)for p in [dest/'README.md',dest/'etat-lot4.json',dest/'etat-lot4.csv',dest/'CQC_SUIVI_LOT4_GLOBAL_20261203.xlsx']}}
(inv/'final-delivery-readback.json').write_text(json.dumps(readback,ensure_ascii=False,indent=2)+'\n');print(json.dumps(readback,ensure_ascii=False,indent=2))
