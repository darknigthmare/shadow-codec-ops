import json,collections
from pathlib import Path
repo=Path('/workspace/shadow-codec-ops');w=Path('/tmp/cqc-lot4-20261203/inventory');world=json.loads((w/'runtime-world-data.json').read_text());manifest=json.loads((w/'base-runtime-manifest.json').read_text());pins={r['path']:r for r in manifest['files']};runtime=repo/'public/cqc'
rigs={r['id']:r for r in world['machineParts']['machines']};native_stages={s['id']:s for s in world['stageLayers']['stages']}
issues=[];source_check=[]
for kind,objects in [('rig',rigs),('stage',native_stages)]:
 for identity,data in objects.items():
  for source in data.get('sources',[]) if kind=='rig'else data.get('layers',[]):
   path=source.get('file');expected=source.get('sha256');pin=pins.get(path,{})
   check={'kind':kind,'id':identity,'file':path,'exists':bool(path and(runtime/path).is_file()),'manifestPinned':bool(expected and pin.get('sha256')==expected),'sha256':expected}
   source_check.append(check)
   if not check['exists'] or not check['manifestPinned']:issues.append(check)
base=repo/'docs/audit-cqc-2026-10-23';historical_stages=json.loads((base/'03_stages_a_completer.json').read_text());historical_machines=json.loads((base/'03_machines_a_completer.json').read_text())
stages=[]
for row in historical_stages:
 identity=row['id'];exact=native_stages.get(identity);is_edition=row['categorie']=='LOT_EDITION_A_DETAILLER'
 state='existing_dedicated_stage_runtime_QA_in_prior_lot'if exact else 'edition_review_scope_not_a_single_missing_stage'if is_edition else 'no_dedicated_stage_definition_identified'
 out={**row,'historicalStatus':row['statut'],'currentState':state,'currentMatchingNativeIDs':[identity]if exact else [],'nativeCatalogueCountAtCapture':128,'currentExistsInSourceCatalogue':bool(exact),'freshLOT4RouteQA':False,'absolute1to1Certified':False,'nativeUHDCertified':False}
 if exact:out['priorRuntimeReviewValidated']=exact.get('review',{}).get('runtimeIntegrationValidated',False)
 if identity in ['mgs1_blast_furnace','mgs1_cargo_elevator','mgs1_wolf_cave','mgs1_jeep_escape','mgs2_engine_room','mgs2_strut_b','mgs2_strut_c','mgs2_strut_f']:out['lot4ProductionOwner']='lot4_stages';out['lot4Status']='production_in_progress_not_counted_as_integrated'
 stages.append(out)
variant_bases={
 'pw_pupa_type_ii':'pupa_pw_psp2010','pw_pupa_custom':'pupa_pw_psp2010',
 'pw_chrysalis_type_ii':'chrysalis_pw_psp2010','pw_chrysalis_custom':'chrysalis_pw_psp2010',
 'pw_cocoon_type_ii':'cocoon_pw_psp2010','pw_cocoon_custom':'cocoon_pw_psp2010',
 'pw_peace_walker_type_ii':'peacewalker_pw_psp2010','pw_peace_walker_custom':'peacewalker_pw_psp2010',
 'zeke_configurations':'zeke_pw_psp2010'}
profiles={'big_mouth':['pass19__big_mouth_survive'],'frostbite':['pass19__frostbite_survive'],'mgr_enemy_suite':['pass19__raptor_mgr','pass19__mastiff_mgr','pass19__slider_mgr','pass19__hammerhead_mgr','pass19__fenrir_mgr']}
active={r['uid']for r in json.loads((w/'baseline-runtime.json').read_text())['rows']};machines=[]
for row in historical_machines:
 identity=row['id'];related=[variant_bases[identity]]if identity in variant_bases else ['pass19__hammerhead_mgr','pass19__hammerhead_mgr_right']if identity=='mgr_enemy_suite'else []
 if identity in ['gustav_concept','rising_cancelled']:state='documentary_unreleased_concept_not_a_missing_released_game_boss'
 elif identity=='mgr_enemy_suite':state='all_five_enemy_profiles_admitted_mission_fidelity_QA_open'
 elif identity in ['big_mouth','frostbite']:state='playable_creature_body_exists_dedicated_giant_encounter_open'
 elif identity in variant_bases:state='related_base_rig_exists_variant_or_module_matrix_not_proven_complete'
 else:state='dedicated_requested_incarnation_rig_not_identified_in_catalogue'
 out={**row,'historicalStatus':row['statut'],'currentState':state,'relatedRigIDs':related,'exactRequestedIncarnationRigIdentified':False,'currentPlayableUIDs':[u for u in profiles.get(identity,[])if u in active],'currentSourceCatalogueRigCount':64,'freshLOT4CombatQA':False,'absolute1to1Certified':False,'nativeUHDCertified':False}
 if identity in ['ray_mgs2_prototype','rex_tts']:out['lot4ProductionOwner']='lot4_machines';out['lot4Status']='production_in_progress_not_counted_as_integrated'
 machines.append(out)
summary={'schema':'cqc.lot4-current-world-reconciliation/1','baseCommit':'af9c87ebe5e3f83af48df00c4331a4f1560cff80','method':'Actual source-browser data captured before LOT4 integration; native image source metadata compared to base runtime manifest and source paths checked. No new decode, rendered-motion, original-universe or UHD certification is inferred.','sourcePins':{'checks':len(source_check),'passed':len(source_check)-len(issues),'issues':issues,'imageSHAComparedToBaseManifest':True,'freshPixelsRehashed':False},'baseNativeStageDefinitions':128,'historicalStageRequests':len(stages),'stageRequestStates':dict(collections.Counter(r['currentState']for r in stages)),'historicalRequestsWithoutDedicatedMatch':sum(not r['currentExistsInSourceCatalogue']for r in stages),'scopeWarning':'The109unmatched stage requests include5edition-or-submode review scopes, not109proved absent individual arenas.','baseTechnicalRigDefinitions':64,'historicalMachineRequests':len(machines),'machineRequestStates':dict(collections.Counter(r['currentState']for r in machines)),'stages':stages,'machines':machines,'nativeSourceChecks':source_check,'limitations':['A base rig is not substituted for another edition or variant.','The54historical machine requests do not mean54missing machine assets.','Technical left/right rigs and authored VR representations are not unique official bosses.','Browser status missing means not decoded in this clean page, not absent from disk.']}
(w/'world-reconciliation.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in summary.items()if k not in ['stages','machines','nativeSourceChecks','limitations']},ensure_ascii=False,indent=2))
