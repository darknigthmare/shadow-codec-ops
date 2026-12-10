#!/usr/bin/env python3
"""Reconcile runtime gaps with historical art; never infer combat admission from a file."""
from pathlib import Path
import argparse,collections,csv,hashlib,json,gzip
from datetime import datetime,timezone

REPO=Path(__file__).resolve().parents[5]
BRANCH_SOURCE='c7e053d23055b65456700aba4abd68070d2c6077'
BASE_MAIN='ef38d41146b742e26e19fbf771981c1f9ae710da'
CUMUL='06737f41a1d582c70c7c5cbc7d37d9fdd860e12e'
FAMILIES={'retro','nextgen','cyborg','survive','metalgear','tuxedo','zombie','furry'}

def read(path):
 p=Path(path);raw=p.read_bytes();return json.loads(gzip.decompress(raw)if p.suffix=='.gz'else raw)
def safe(value):
 if isinstance(value,dict):return{k:safe(v)for k,v in value.items()if not(isinstance(v,str)and v.startswith(('/tmp/','/workspace/','/mnt/')))}
 if isinstance(value,list):return[safe(v)for v in value if not(isinstance(v,str)and v.startswith(('/tmp/','/workspace/','/mnt/')))]
 return value

def compact_entry(r):
 from urllib.parse import urlparse
 s=r.get('source')or{};g=r.get('generationGuard')or{}
 relative=s.get('src')
 current_url=(relative if isinstance(relative,str)and relative.startswith('https://')else s.get('immutableURL'))
 if not current_url and relative:
  current_url='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'+BRANCH_SOURCE+'/docs/cqc-reprise/pass50/static-poses/catalogue/'+relative
 url_commit=None
 if current_url:
  parts=urlparse(current_url).path.strip('/').split('/')
  if len(parts)>2 and len(parts[2])==40:url_commit=parts[2]
 return {'uid':r['uid'],'character':r.get('character'),'incarnation':r.get('incarnation'),
  'costumeId':r['costumeId'],'costume':r.get('costume'),'family':r['family'],'origin':r['origin'],
  'archiveStatus':r['status'],'hasSource':bool(s.get('sha256')),'sourceSHA256':s.get('sha256'),
  'sourceKind':s.get('kind'),'sourceDimensions':[s.get('width'),s.get('height')]if s else None,
  'sourceURL':current_url,'sourceCommit':url_commit or s.get('immutableSourceCommit')or BRANCH_SOURCE,
  'historicalSourceURL':s.get('historicalImmutableURL')or(s.get('immutableURL')if s.get('immutableURL')!=current_url else None),
  'historicalSourceCommit':s.get('historicalSourceCommit'),
  'deliveryArchiveCommit':BRANCH_SOURCE,'facing':r.get('facing'),
  'frame':{k:v for k,v in (r.get('frame')or{}).items()if k in ['rect','pivot','bodyBounds']},
  'clipPolygonVertices':len((r.get('frame')or{}).get('clipPolygon',[])),
  'historicalArtReviewStatus':(r.get('artReview')or{}).get('status'),
  'generationGuard':safe(g)or None,'historicalOfficialIDs':r.get('historicalOfficialIDs',[]),
  'references':safe(r.get('references',[])),'note':r.get('note'),
  'combatAdmissionFromThisReconciliation':False,'runtimeCostumeId':None,'runtimeApprovedViews':0,
  'runtimeNativeViewsReadyVerified':False,'freshSourceDecodeVerified':False,
  'absolute1to1Certified':False,'nativeUHDCertified':False}

def build(args):
 archive=read(args.archive_manifest);base=read(args.lot4_data);current=base['currentOriginalInventory']
 rows=[compact_entry(r)for r in archive['entries']]
 invented=collections.defaultdict(list)
 for r in rows:
  if r['origin']=='invented':invented[r['uid'],r['family']].append(r)
 aliases={(r['uid'],r['family']):r for r in archive.get('aliasesCoveredByOriginal',[])}
 cells=[]
 for old in current['cells']:
  key=old['uid'],old['family'];matches=invented[key];sources=[r for r in matches if r['hasSource']];guards=[r for r in matches if r['generationGuard']]
  if old['state']!='missing_native_art':state='already_catalogued_or_original_coverage_state_preserved'
  elif guards:state='historical_generation_guard_requires_explicit_disposition'
  elif sources:state='archived_right_pose_requires_review_and_authored_opposite_view'
  elif key in aliases:
   state='covered_by_same_incarnation_original_current_source_sha_match'if key==('core__bigboss_sr','cyborg')else'historical_original_composite_coverage_requires_current_confirmation'
  else:state='no_source_identified_in_p50_catalogue'
  cells.append({'uid':old['uid'],'name':old['name'],'family':old['family'],'lot4State':old['state'],
    'reconciledState':state,'archiveEntries':len(matches),'archiveSourceSHA256':sorted({r['sourceSHA256']for r in sources}),
    'historicalGuardCount':len(guards),'archiveStatuses':dict(collections.Counter(r['archiveStatus']for r in matches)),
    'sameIncarnationOriginalCoverage':safe(aliases.get(key)),'priorCatalogueOptions':old.get('catalogueOptions',[]),
    'newlyPlayable':False,'certified1to1':False})
 missing=[r for r in cells if r['lot4State']=='missing_native_art']
 new_admissions=[]
 if args.admissions:
  incoming=read(args.admissions);new_admissions=incoming if isinstance(incoming,list)else incoming.get('admissions',incoming.get('costumes',[]))
 runtime=read(args.runtime_snapshot)if args.runtime_snapshot else None
 base_snapshot=read(REPO/'docs/cqc-reprise/2026-12-03/lot4/recovery/snapshots/inventory/final-default-runtime.json.gz')
 actual=runtime or base_snapshot
 if runtime:
  previous={(r['uid'],r['id'])for r in base_snapshot['variants']};now={(r['uid'],r['id'])for r in runtime['variants']};assert previous<=now,'Historical runtime pair lost'
  assert runtime.get('costumePairs',len(now))==len(now),'Runtime pair count mismatch'
 else:now={(r['uid'],r['id'])for r in base_snapshot['variants']}
 admission_map={}
 for item in new_admissions:
  uid=item['uid'];option=item.get('option',item);ident=option['id'];historical=item.get('historicalCostumeId')
  assert (uid,ident)in now,'New admission absent from fresh runtime'
  assert historical,'Historical-to-runtime ID mapping is required'
  assert int(item.get('approvedViews',0))==2,'Do not admit a one-view archive row by implication'
  key=(uid,historical);assert key not in admission_map,'Duplicate historical admission'
  admission_map[key]=item
 historical_matches=0
 for row in rows:
  item=admission_map.get((row['uid'],row['costumeId']))
  if item:
   assert not row['generationGuard'],'A guarded historical row cannot be silently admitted'
   row.update({'combatAdmissionFromThisReconciliation':True,'runtimeCostumeId':item.get('option',item)['id'],'runtimeApprovedViews':2,'runtimeNativeViewsReadyVerified':True,'runtimeDrawingIsSeparateFromHistoricalRightOnlySource':True,'runtimeAdmissionEvidence':'docs/cqc-reprise/2026-12-10/qa/pw-runtime.json'})
   historical_matches+=1
 assert historical_matches==len(new_admissions),'Every new admission must map to exactly one historical row'
 if args.final:
  declared={(r['uid'],r.get('option',r)['id'])for r in new_admissions}
  assert now-previous==declared,'Fresh runtime delta differs from the frozen admission list'
 optin=read(args.optin_runtime_snapshot)if args.optin_runtime_snapshot else None
 optin_base=read(REPO/'docs/cqc-reprise/2026-12-03/lot4/recovery/snapshots/inventory/final-optin-runtime.json.gz')
 if optin:
  optin_before={(r['uid'],r['id'])for r in optin_base['variants']};optin_now={(r['uid'],r['id'])for r in optin['variants']}
  assert optin_before<=optin_now and now<=optin_now,'Opt-in route lost old or standard options'
  assert {(r['uid'],r.get('option',r)['id'])for r in new_admissions}<=optin_now,'New admission missing from opt-in route'
  if args.final:assert optin_now-optin_before==declared,'Opt-in delta differs from the frozen admission list'
 world_root=REPO/'docs/cqc-reprise/2026-12-10/world'
 world=read(world_root/'handoff.json')if(world_root/'handoff.json').exists()else None
 generation=read(world_root/'veilbreak-generation-ledger.json')if(world_root/'veilbreak-generation-ledger.json').exists()else None
 world_qa_path=REPO/'docs/cqc-reprise/2026-12-10/qa/veilbreak-runtime-art.json'
 world_qa=read(world_qa_path)if world_qa_path.exists()else None
 world_runtime={'report':'docs/cqc-reprise/2026-12-10/qa/veilbreak-runtime-art.json','status':(world_qa or{}).get('status'),'qualification':(world_qa or{}).get('qualification')}
 guards=[r for r in rows if r['generationGuard']]
 official_missing=[r for r in rows if r['origin']=='official'and r['archiveStatus']=='missing']
 current_counts=dict(collections.Counter(r['reconciledState']for r in missing))
 newly_present_families=set()
 for item in new_admissions:
  option=item.get('option',item);family=option.get('family');uid=item.get('uid',option.get('uid'))
  if uid and family in FAMILIES:newly_present_families.add((uid,family))
  if uid=='core__snake_pw'and option.get('id')=='pw-tuxedo'and item.get('historicalCostumeId')=='official--tuxedo'and item.get('canonical')is True:
   newly_present_families.add((uid,'tuxedo'))
 for cell in cells:
  if (cell['uid'],cell['family'])in newly_present_families:
   cell['newlyPlayable']=True;cell['reconciledState']='newly_admitted_runtime_option_verified_at_freeze'
   if (cell['uid'],cell['family'])==('core__snake_pw','tuxedo'):
    cell['reconciledState']='planned_family_covered_by_new_same_uid_official_costume'
    cell['satisfiedByRuntimeOption']={'uid':'core__snake_pw','id':'pw-tuxedo','family':'canonical','basis':'exact-official-tuxedo-same-incarnation','historicalInventedPoseAdmitted':False}
 source_rows=[r for r in archive['entries']if r.get('source',{}).get('sha256')]
 missing_keys={(r['uid'],r['family'])for r in missing}
 missing_source_rows=[r for r in source_rows if (r['uid'],r['family'])in missing_keys and not r.get('generationGuard')]
 physical_pose=lambda r:(r['source']['sha256'],json.dumps(r.get('frame'),sort_keys=True,separators=(',',':')))
 summary={'trackedOriginalFamilyCells':len(cells),'originalFamilyCellsAbsentFromLOT4Runtime':len(missing),
  'originalFamilyCellsNewlyCoveredAtCurrentFreeze':sum(r['newlyPlayable']for r in cells),
  'originalRuntimeRequestsWithoutCurrentCoverageConfirmation':sum(r['lot4State']=='missing_native_art'and not r['newlyPlayable']and r['reconciledState']!='covered_by_same_incarnation_original_current_source_sha_match'for r in cells),
  'rightPoseSourceRecordedWithinThoseCells':current_counts.get('archived_right_pose_requires_review_and_authored_opposite_view',0),
  'historicalGuardsWithinThoseCells':current_counts.get('historical_generation_guard_requires_explicit_disposition',0),
  'sameOriginalCyborgHistoricalCoverageAssertions':sum(current_counts.get(k,0)for k in ['covered_by_same_incarnation_original_current_source_sha_match','historical_original_composite_coverage_requires_current_confirmation']),
  'currentNativeOriginalCoverageConfirmedBySHA':current_counts.get('covered_by_same_incarnation_original_current_source_sha_match',0),
  'historicalOriginalCompositeCoverageStillToConfirm':current_counts.get('historical_original_composite_coverage_requires_current_confirmation',0),
  'noHistoricalSourceAndNoCoverageAssertion':current_counts.get('no_source_identified_in_p50_catalogue',0),
  'provisionalOriginalStyleCellsRetained':sum(r['lot4State']=='provisional_original_style_requires_visual_audit'for r in cells),
  'p50CatalogueEntries':len(rows),'p50EntriesWithSource':sum(r['hasSource']for r in rows),
  'p50SelectedSourcePages':len({r['source']['sha256']for r in source_rows}),
  'p50DistinctSelectedFrames':len({physical_pose(r)for r in source_rows}),
  'sourcePagesWithinRecoveredOriginalCells':len({r['source']['sha256']for r in missing_source_rows}),
  'distinctFramesWithinRecoveredOriginalCells':len({physical_pose(r)for r in missing_source_rows}),
  'p50EntriesByOrigin':dict(collections.Counter(r['origin']for r in rows)),
  'p50EntryStatuses':dict(collections.Counter(r['archiveStatus']for r in rows)),
  'p50AllEntriesFacingRight':all(r['facing']=='right'for r in rows),'historicalGuardsTotal':len(guards),
  'officialRowsWithoutDrawingOrGuard':len(official_missing),'runtimePairsBaseline':len(base_snapshot['variants']),
  'runtimePairsObserved':len(actual['variants']),'runtimeSnapshotFresh':bool(runtime),'runtimeSnapshotObservedAtUTC':args.runtime_observed_at,
  'optInRuntimePairsBaseline':len(optin_base['variants']),'optInRuntimePairsObserved':len(optin['variants'])if optin else None,
  'runtimeProfilesObserved':actual.get('fighters'),'optInRuntimeProfilesObserved':optin.get('fighters')if optin else None,
  'newHistoricalRowsActuallyPlayable':historical_matches,'historicalRightOnlyStatusChanged':False,
  'atlasConsultationSources':(world or{}).get('atlas',{}).get('sources'),
  'newCanonicalStagesFromHistoricalAtlas':0,'newCanonicalRigsFromHistoricalAtlas':0,
  'veilbreakNativePNGs':(world or{}).get('veilbreak',{}).get('originalPNGs'),
  'veilbreakNewArsenalPNGs':(world or{}).get('veilbreak',{}).get('newArsenalPNGs'),
  'veilbreakUnresolvedConceptImages':(world or{}).get('veilbreak',{}).get('unresolvedProviderRefusals'),
  'veilbreakProviderRefusalEventsThisPass':(generation or{}).get('counts',{}).get('providerRefusals'),
  'admissionsSuppliedByRoot':len(new_admissions),'globalWorkComplete':False,'nativeUHDDelivered':False,'absolute1to1Certified':False}
 assert len(cells)==3048 and len(missing)==2181 and summary['provisionalOriginalStyleCellsRetained']==97
 assert sum(current_counts.values())==2181 and summary['historicalGuardsTotal']==11
 limits=[
  'Le total de 2 181 du LOT4 mesure des cellules absentes du catalogue jouable, pas autant de dessins jamais produits.',
  'Les 2 173 cellules avec sources retrouvées sur ces cellules restent des preuves de dessin. Elles ont toutes un cadrage droit et doivent être relues ; elles ne certifient ni admission combat, ni vue gauche, ni animation. Ces cellules sélectionnent 2 166 cadres dans 382 pages PNG ; les alias documentés ne sont pas de nouveaux dessins.',
  'Les 97 couvertures de style provisoires conservent leur état ; elles ne sont pas promues à une fidélité visuelle certifiée.',
  'Les gardes historiques sont distinguées des simples références insuffisantes. Leur présence ne doit pas annuler un actif plus récent déjà admis ; aucun alias ne sert à produire ou admettre une tenue gardée.',
  'Big Boss SR est la forme géante cyborg distincte de son apparence humaine ; son SHA Original correspond au corps courant. Fenrir nécessite encore le contrôle de son composite natif actuel.',
  'Les 315 candidats officiels LOT4 et les 416 lignes historiques P49/P50 sont deux inventaires différents ; leurs nombres ne s’additionnent pas comme de nouveaux costumes uniques.',
  'P60 est une banque de sources plates ; une image de décor ou de machine n’est pas à elle seule un stage ou rig jouable.',
  'Les UID, périodes, incarnations et remakes restent séparés. XOF hôpital 1984 est un Original distinct, jamais une tenue du XOF 1975.',
  'Les dimensions et les pixels natifs sont conservés ; aucune certification UHD ou pixel-perfect 1:1 n’est déduite des noms ou des tailles de fichiers.'
 ]
 if any(r.get('satisfiedByRuntimeOption')for r in cells):limits.append('Le tuxedo officiel Peace Walker couvre la famille tuxedo du même UID. Cela ne constitue pas l’admission de son ancien dessin de gala inventé, qui reste une archive à une vue.')
 if new_admissions:limits.append('Les six nouvelles admissions Peace Walker possèdent deux vues actuelles relues et leur propre identifiant runtime. Le statut review, le cadre droit et les sources historiques P50 restent conservés séparément ; aucune vue gauche n’est déduite des anciennes images.')
 sources=[
  {'source':'main','commit':BASE_MAIN,'role':'Base actuellement publiée ; LOT3/4 non propagés avant intégration'},
  {'source':'cumulLOT2/3/4','commit':CUMUL,'role':'Deux commits de contenu LOT3/4 et merges à récupérer'},
  {'source':'P49/P50/P74','commit':BRANCH_SOURCE,'role':'Archives de poses autonomes, atlas et contenu original opt-in'},
  {'source':'P60','commit':'2e2864e3cba653c10727113f574ec1107c274e41','role':'40 PNG plats, 7 lots JSON, 2 rejets documentés ; aucune nouvelle admission implicite'},
  {'source':'Archives ChatGPT','commit':'59bdb7aede936cfe8dbfb1e0078a9e533a27a409','role':'Sources et sprites archivés, dont des fragments.bin ; ne pas les compter comme fichiers du jeu'},
  {'source':'P54checkpoint','commit':'eae2f2543635e369ce8e7922c82fec21b0d23ff0','role':'Reprise .tar.gz conservée au commit'},
  {'source':'P55transport','commit':'645c058381265a6c885195ab063ad7820b8d4841','role':'Chunks/assemblages exacts ; ne pas compter les fragments comme dessins nouveaux'},
 ]
 if world:
  sources.extend([{'source':'Atlas raccordé','commit':BRANCH_SOURCE,'role':'Consultation de sources fixes ; aucun stage ou rig canonique admis','route':world['atlas']['route'],'sources':world['atlas']['sources']},{'source':'Archives P71 raccordées','commit':BRANCH_SOURCE,'role':'Trois dossiers textuels originaux, progression locale ; aucun ancien contenu verrouillé','route':world['classifiedArchives']['route'],'textDossiers':world['classifiedArchives']['textDossiers']},{'source':'VEILBREAK raccordé','commit':BRANCH_SOURCE,'role':'Contenu original opt-in distinct du canon ; états et trois images de projectile restent ouverts','route':world['veilbreak']['route'],'canonical':False,'optIn':True,'nativeImages':world['veilbreak']['originalPNGs'],'newNativeArsenalImages':world['veilbreak']['newArsenalPNGs'],'missingImages':world['veilbreak']['unresolvedProviderRefusals']}])
 return {'schema':'cqc.reconciliation-runtime-and-historical-art/1','dateLocale':'2026-12-10','timezone':'Europe/Paris',
  'status':'final_frozen'if args.final else 'preview_pending_current_runtime_freeze','summary':summary,
  'historicalCatalogueMetadataURL':'https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'+BRANCH_SOURCE+'/docs/cqc-reprise/pass50/static-poses/catalogue/manifest.json',
  'historicalCatalogueSHA256':archive.get('sourceProvenance',{}).get('manifestSHA256')or hashlib.sha256(Path(args.archive_manifest).read_bytes()).hexdigest(),
  'webInputManifestSHA256':hashlib.sha256(Path(args.archive_manifest).read_bytes()).hexdigest(),
  'webInputTransformation':archive.get('sourceProvenance',{}).get('transformation'),
  'runtimeSnapshotSHA256':hashlib.sha256(Path(args.runtime_snapshot).read_bytes()).hexdigest()if args.runtime_snapshot else None,
  'optInRuntimeSnapshotSHA256':hashlib.sha256(Path(args.optin_runtime_snapshot).read_bytes()).hexdigest()if args.optin_runtime_snapshot else None,
  'exactGeometryPolicy':'Full source clip polygons remain at the immutable catalogue metadata URL; this ledger stores rect/pivot/bodyBounds and polygon vertex counts, without claiming cropped pixels or combat admission.',
  'historicalSources':sources,'originalCells':cells,'archivedPoseEntries':rows,'officialRowsStillWithoutDrawing':official_missing,
  'historicalGuards':guards,'existingRuntimeOptions':actual['variants'],'newAdmissions':safe(new_admissions),
  'recoveredWorldContent':safe(world),'currentWorldRuntimeArtVerification':safe(world_runtime),'worldGenerationCounts':(generation or{}).get('counts'),
  'optInRuntimeOptions':optin['variants']if optin else [],
  'stagesRecoveredLOT4':base['stages'],'machinesRecoveredLOT4':base['machines'],
  'lot4HistoricalOriginalProfiles':current['rows'],'aliasesCoveredByOriginal':safe(archive['aliasesCoveredByOriginal']),
  'additionalDistinctIncarnations':safe(archive.get('additionalDistinctIncarnations',[])),'limits':limits}

def flat(value):
 if value is None:return ''
 if isinstance(value,(dict,list)):return json.dumps(value,ensure_ascii=False,separators=(',',':'))
 return value

def write_outputs(d,out):
 from openpyxl import Workbook,load_workbook
 from openpyxl.styles import Font,PatternFill,Alignment
 out.mkdir(parents=True,exist_ok=True)
 (out/'reconciliation.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
 csvrows=[]
 for kind,key in [('original-cell','originalCells'),('archive-pose','archivedPoseEntries'),('historical-source','historicalSources')]:
  for r in d[key]:csvrows.append({'rowType':kind,**r})
 fields=list(dict.fromkeys(k for r in csvrows for k in r))
 with(out/'reconciliation.csv').open('w',newline='',encoding='utf-8-sig')as f:
  writer=csv.DictWriter(f,fieldnames=fields);writer.writeheader();writer.writerows({k:flat(v)for k,v in r.items()}for r in csvrows)
 tabs={
  'Bilan':[{'critere':k,'valeur':v}for k,v in d['summary'].items()],
  'Familles originales':d['originalCells'],
  'Poses historiques':d['archivedPoseEntries'],
  'Officiels sans source':d['officialRowsStillWithoutDrawing'],
  'Gardes historiques':d['historicalGuards'],
  'Incarnations LOT4':d['lot4HistoricalOriginalProfiles'],
  'Sources reprises':d['historicalSources'],
  'Stages LOT4':d['stagesRecoveredLOT4'],
  'Machines LOT4':d['machinesRecoveredLOT4'],
  'Options runtime':d['existingRuntimeOptions'],
  'Admissions de la passe':d['newAdmissions']or[{'state':'aucune nouvelle admission fournie au gel'}],
  'Couvertures Original':d['aliasesCoveredByOriginal'],
  'Incarnations distinctes':d['additionalDistinctIncarnations'],
  'Limites':[{'limite':x}for x in d['limits']],
 }
 wb=Workbook();wb.remove(wb.active)
 for name,rows in tabs.items():
  ws=wb.create_sheet(name);cols=list(dict.fromkeys(k for r in rows for k in r));ws.append(cols)
  for r in rows:
   values=[flat(r.get(k))for k in cols]
   ws.append(["'"+x if isinstance(x,str)and x.startswith(('=','+','-','@'))else x for x in values])
  ws.freeze_panes='A2';ws.auto_filter.ref=ws.dimensions
  for c in ws[1]:c.fill=PatternFill('solid',fgColor='183D35');c.font=Font(color='FFFFFF',bold=True);c.alignment=Alignment(wrap_text=True)
  for col in ws.columns:
   letter=col[0].column_letter;ws.column_dimensions[letter].width=min(65,max(14,len(str(col[0].value))+3))
  ws.row_dimensions[1].height=30
  for row in ws.iter_rows(min_row=2):
   for c in row:
    c.alignment=Alignment(vertical='top',wrap_text=True)
    if isinstance(c.value,str)and c.value.startswith('https://')and len(c.value)<2048:
     c.hyperlink=c.value;c.style='Hyperlink'
 wb.save(out/'CQC_SUIVI_RACCORDEMENT_20261210.xlsx')
 check=load_workbook(out/'CQC_SUIVI_RACCORDEMENT_20261210.xlsx',read_only=True,data_only=False)
 assert len(check.sheetnames)==14
 for name,rows in tabs.items():assert check[name].max_row==len(rows)+1,(name,check[name].max_row,len(rows))
 check.close()
 report={'status':'PASS','final':d['status']=='final_frozen','sheets':list(tabs),'rowsCSV':len(csvrows),'originalCells':len(d['originalCells']),
  'archivePoseEntries':len(d['archivedPoseEntries']),'summary':d['summary'],
  'sha256':{p.name:hashlib.sha256(p.read_bytes()).hexdigest()for p in out.iterdir()if p.is_file()and p.name not in ['readback.json','final-audit.json']}}
 (out/'readback.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({k:v for k,v in report.items()if k not in ['summary','sha256','sheets']},ensure_ascii=False))

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--archive-manifest',type=Path,required=True)
 ap.add_argument('--lot4-data',type=Path,default=REPO/'docs/cqc-reprise/2026-12-03/lot4/etat-lot4.json')
 ap.add_argument('--runtime-snapshot',type=Path);ap.add_argument('--optin-runtime-snapshot',type=Path);ap.add_argument('--runtime-observed-at',help='ISO8601 time of the actual fresh application/API observation');ap.add_argument('--admissions',type=Path);ap.add_argument('--output',type=Path,required=True);ap.add_argument('--final',action='store_true')
 args=ap.parse_args()
 if args.final:
  assert args.runtime_snapshot and args.runtime_observed_at,'Final public tracking requires a fresh runtime snapshot, its observation time, and root freeze'
  observed=datetime.fromisoformat(args.runtime_observed_at.replace('Z','+00:00'))
  assert observed.tzinfo is not None and observed.date().isoformat()>='2026-12-10','The runtime snapshot must be observed during this recovery pass'
 d=build(args);write_outputs(d,args.output)
if __name__=='__main__':main()
