import json,collections
from pathlib import Path
w=Path('/tmp/cqc-lot4-20261203/inventory')
b=json.loads((w/'baseline-runtime.json').read_text());q=json.loads((w/'runtime-requests.json').read_text());c=json.loads((w/'runtime-costume-catalog.json').read_text())
optin=json.loads((w/'baseline-optin-parallaxe.json').read_text())
standard_uids={r['uid']for r in b['rows']}
b['rows'] += [dict(r,rosterScope='opt-in-original')for r in optin['rows']if r['uid']not in standard_uids]
native_by_uid={r['uid']:r for r in json.loads((w/'runtime-native-bodies.json').read_text())}
families=['retro','nextgen','cyborg','survive','metalgear','tuxedo','zombie','furry']
rows=[];cells=[]
for actor in b['rows']:
 uid=actor['uid'];record=q['entries'][uid];requests={r['id']:r for r in record['requests']};present=collections.defaultdict(list)
 for o in c['entries'].get(uid,{}).get('options',[]):
  if o['id']!='original':
   family=o.get('family') or ('nextgen' if o['id']=='nextgen' else None)
   if family:present[family].append({'id':o['id'],'source':'loaded-registry','label':o.get('label',''),'familyBasis':'explicit' if o.get('family') else 'legacy-id'})
   if uid=='core__snake' and o['id']=='mgs3-tuxedo':present['tuxedo'].append({'id':o['id'],'source':'loaded-registry','label':o.get('label',''),'familyBasis':'canonical-same-incarnation-tuxedo-semantically-covers-formal-request'})
 for o in actor['available']:
  if not any(x['id']==o['id'] for x in present[o['family']]):present[o['family']].append({'id':o['id'],'source':'lazy-descriptor','label':o.get('label','')})
 out={'uid':uid,'name':actor['name'],'rosterScope':actor.get('rosterScope','standard'),'game':record['game'],'basePresentation':record['basePresentation'],'baseDisplayHeight':actor.get('baseDisplayHeight'),'cyborgIncarnation':record.get('cyborgIncarnation',False),'alreadyMechanical':record.get('alreadyMechanical',False),'surviveIncarnation':record.get('surviveIncarnation',False),'presentFamilies':dict(present),'missingFamilies':[],'coveredOriginalFamilies':[],'notApplicable':[],'researchCanonical':requests.get('canonical',{}),'cellStates':{},'nativeOriginalStyleEvidence':{'renderStyle':native_by_uid.get(uid,{}).get('renderStyle'),'pixelArt':native_by_uid.get(uid,{}).get('pixelArt'),'policyBasePresentation':record['basePresentation'],'freshPhysicalReview':False}}
 for family in families:
  req=requests.get(family,{})
  if req.get('status')=='not-applicable':state='not_applicable';out['notApplicable'].append({'family':family,'reason':req.get('reason')})
  elif present.get(family):state='catalogued_art_not_recertified'
  elif req.get('status')=='covered-original-style' or (family in ['retro','nextgen'] and record['basePresentation']==family and (req.get('sourceCover')=='approved-native-original' or not req)):state=('covered_existing_original_incarnation' if family not in ['retro','nextgen'] else 'covered_original_style_metadata_only' if family=='nextgen' and native_by_uid.get(uid,{}).get('renderStyle')=='painted' else 'provisional_original_style_requires_visual_audit');out['coveredOriginalFamilies'].append(family)
  else:state='missing_native_art';out['missingFamilies'].append(family)
  out['cellStates'][family]=state;cells.append({'uid':uid,'name':actor['name'],'family':family,'state':state,'historicalRequestStatus':req.get('status'),'catalogueOptions':present.get(family,[])})
 rows.append(out)
byuid={r['uid']:r for r in rows};cores=[r for r in rows if r['uid'].startswith('core__') and r['missingFamilies']]
bpriority=['core__venom','core__fortune','core__fox','core__raiden_mgs4','core__boss','core__snake','core__solid','core__raiden','core__sam','core__liquid','core__mantis','core__wolf','core__raven','core__snake_pw','core__kaz_pw','core__amanda_pw','core__snake_gz','core__raikov_mgs3','core__jonathan_mpo','core__snake_acid2']
bgroup=[u for u in bpriority if u in byuid and byuid[u]['missingFamilies']]
for row in reversed(cores):
 if len(bgroup)>=20:break
 if row['uid'] not in bgroup:bgroup.append(row['uid'])
agroup=[r['uid'] for r in cores if r['uid'] not in bgroup][:20]
assigned=set(agroup+bgroup);rest=[r['uid'] for r in rows if r['missingFamilies'] and r['uid'] not in assigned]
batches=[{'id':'original-a','owner':'/root/lot4_original_a','uids':agroup},{'id':'original-b','owner':'/root/lot4_original_b','uids':bgroup}]+[{'id':'queue-'+str(i//20+3).zfill(2),'owner':None,'uids':rest[i:i+20]} for i in range(0,len(rest),20)]
counts=collections.Counter(cell['state'] for cell in cells);missing_counts=collections.Counter(cell['family'] for cell in cells if cell['state']=='missing_native_art')
result={'schema':'cqc.lot4-global-original-workqueue/1','baseCommit':'af9c87ebe5e3f83af48df00c4331a4f1560cff80','scope':'All active Versus profiles and all eight original appearance families. Descriptor or registry presence is not a fresh decode/fidelity/UHD certification. Canonical enumeration is separate research, not a closed list.','activeProfiles':b['fighters'],'accessibleProfilesIncludingOptIn':len(rows),'optInAdditionalProfiles':[{'uid':r['uid'],'route':'/cqc/modules/unified-versus-v055.html?original=parallaxe','cataloguedCostumeIDs':[o['id']for o in c['entries'][r['uid']]['options']if o['id']!='original']}for r in rows if r['rosterScope']=='opt-in-original'],'requestProfiles':len(q['entries']),'policyOnlyUIDs':sorted(set(q['entries'])-set(byuid)),'cataloguedNonOriginalCostumePairs':b['costumePairs'],'cataloguedPairsIncludingOptIn':optin['costumePairs'],'countsByCatalogueSource':b['countsBySource'],'originalFamilyCells':len(cells),'originalFamilyCellStates':dict(counts),'missingOriginalFamilyRequests':sum(missing_counts.values()),'missingByFamily':dict(missing_counts),'profilesWithMissingOriginalArt':sum(bool(r['missingFamilies']) for r in rows),'canonicalResearchProfiles':sum(r['rosterScope']=='standard' and 'canonical'in [x['id']for x in q['entries'][r['uid']]['requests']] for r in rows),'rows':rows,'cells':cells,'batchesOf20Profiles':batches,'limits':['Source art presence does not certify fresh image loading, faithful anatomy, 1:1, UHD or animation.','No invented cross-age alternative or merged incarnation.','All applicable original transformations keep each source UID.','Original fighter oc__parallaxe is intentionally opt-in and separate from the380standard roster profiles; its seven options and route are verified.']}
(w/'missing-original-families.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
for batch in batches[:2]:
 data={'schema':'cqc.lot4-assigned-original-batch/1','id':batch['id'],'owner':batch['owner'],'baseCommit':result['baseCommit'],'rows':[byuid[u] for u in batch['uids']],'familiesAlreadyExistAsCatalogueOnly':True,'nativeUHDGloballyCertified':False}
 (w/(batch['id']+'-reserved.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k not in ['rows','cells','batchesOf20Profiles','limits']},ensure_ascii=False,indent=2))
print('A',agroup);print('B',bgroup)
