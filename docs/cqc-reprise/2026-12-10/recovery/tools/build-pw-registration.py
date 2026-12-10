import json,copy,hashlib,shutil
from pathlib import Path
from PIL import Image
repo=Path('/workspace/shadow-codec-ops');runtime=repo/'public/cqc';work=Path('/tmp/cqc-raccord-20261210/archive-costumes')
handoff=json.loads(Path('/tmp/cqc-raccord-20261210/pw-opposites/handoff.json').read_text());reviewFile=repo/'docs/cqc-reprise/2026-12-10/qa/pw-art-review.json';review=json.loads(reviewFile.read_text());assert review['status']=='PASS' and review['reviewedPairs']==6
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
reviews={(r['uid'],r['historicalCostumeId']):r for r in review['items']}
additions=[];proof=[]
for row in handoff['costumes']:
 ident='pw-'+row['id'].removeprefix('official--');e=reviews[(row['uid'],row['id'])];assert e['status']==e['verdict']=='accepted_closest'and e['geometryValidated']and e['nativePixelBytesUnchanged']
 frames={}
 for direction in ['right','left']:
  old=row['directions'][direction];f={k:copy.deepcopy(old[k])for k in ['file','sha256','rect','pivot','previewDatumX','previewStatureBounds']};p=runtime/f['file'];assert sha(p)==f['sha256']==e[direction+'SHA256']
  if direction=='right':
   alias=p.parent/(ident+'-right-native.png');shutil.copyfile(p,alias);assert sha(alias)==f['sha256'];f['file']=str(alias.relative_to(runtime));p=alias
  with Image.open(p)as image:
   assert image.mode=='RGBA'and image.getchannel('A').getextrema()[0]==0
   x,y,w,h=f['rect'];assert x>=0 and y>=0 and x+w<=image.width and y+h<=image.height
  bounds=f['previewStatureBounds'];assert 0<=bounds['top']<bounds['bottom']<=h
  assert abs(bounds['bottom']-f['pivot'][1]*h)<.001 and abs(f['previewDatumX']-f['pivot'][0]*w)<.001
  assert abs(old['bodyHeight']-(bounds['bottom']-bounds['top']))<.001
  frames[direction]=f
 sources=[copy.deepcopy(s)for s in row['sources']if s['url'].startswith('https://')]
 assert sources
 r=copy.deepcopy(row['review']);r.update({'status':'approved','reviewer':'pw_official_opposites; raccord_qa independent native-source comparison','independentReport':'docs/cqc-reprise/2026-12-10/qa/pw-art-review.json','independentReportSHA256':sha(reviewFile),'rightSourceSHA256':e['rightSHA256'],'leftSourceSHA256':e['leftSHA256'],'sources':sources})
 heights={f['file']:f['previewStatureBounds']['bottom']-f['previewStatureBounds']['top']for f in frames.values()}
 r['checks']={key:True for key in ['identity','costume','equipment','anatomicalSides','singleFigure','transparentBackground']}
 r['limits']=[('Original right PNG is byte-identical; its opaque pose bounds receive three native transparent pixels of crop margin and remeasured sole contacts.' if 'Existing right raster' in limit else limit)for limit in r['limits']]
 sprite={'uid':row['uid'],'name':row['name'],'game':row['game'],'incarnation':row['incarnation'],'coverage':'static-pose','displayHeight':230,'baseFrameHeight':heights[frames['right']['file']],'sourceFrameHeights':heights,'facing':1,'mirror':False,'fallbackMissingActions':False,'renderStyle':'painted','review':r,'actions':{'idle':{'fps':0,'loop':True,'frames':[frames['right']]}},'oppositeActions':{'idle':{'fps':0,'loop':True,'frames':[frames['left']]}},'nativeDirectionRegions':{'schema':'cqc.native-direction-regions/1','uid':row['uid'],'regions':[{'face':face,'file':f['file'],'sha256':f['sha256'],'rect':f['rect']}for face,f in [(1,frames['right']),(-1,frames['left'])]]}}
 option={'id':ident,'label':row['label'],'family':'canonical','provenance':{'kind':'canonical-game-costume','sourceUID':row['uid'],'originalDesign':False,'canonicalAppearanceAttested':True,'incarnation':row['incarnation'],'costumeName':row['costumeName'],'sources':sources,'historicalCostumeId':row['id']},'assetReview':{'status':'verified','independentArt':True,'reviewer':r['reviewer'],'reviewedAt':'2026-12-10'},'sprite':sprite}
 additions.append({'uid':row['uid'],'option':option});proof.append({'uid':row['uid'],'id':ident,'historicalCostumeId':row['id'],'rightSHA256':e['rightSHA256'],'leftSHA256':e['leftSHA256'],'rightFile':frames['right']['file'],'leftFile':frames['left']['file'],'independentReview':'accepted_closest'})
assert len(additions)==6 and len({(r['uid'],r['option']['id'])for r in additions})==6
js='''
/* Two independently reviewed views per official costume; historical single views stay read-only. */
(function (root) {
  'use strict';
  if (root.CQC_RECONCILED_COMBAT_COSTUMES_20261210) return;
  const additions = '''+json.dumps(additions,ensure_ascii=False,indent=2)+''';
  const api = root.CQC_PASS19_COSTUMES;
  if (!api?.registerBatch || !root.CQC_COMBAT_SPRITES) return;
  const pending = new Map(additions.map(row => [row.uid + ':' + row.option.id,row]));
  const admitted = [],covered = [];
  const normalize = value => String(value || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  function existingAlias(uid,option) {
    const expected = normalize(option.provenance.costumeName);
    return root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[uid]?.options?.find(current => current.provenance?.kind === 'canonical-game-costume' && current.provenance.sourceUID === uid && (current.id === option.id || normalize(current.provenance.costumeName || current.label) === expected));
  }
  function install() {
    const available = [];
    for (const [key,row] of pending) {
      if (!root.CQC_PASS19_COSTUME_REQUEST_DATA?.entries?.[row.uid] && !root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[row.uid]) continue;
      const existing = existingAlias(row.uid,row.option);
      if (existing) {covered.push({requested:key,existing:row.uid + ':' + existing.id});pending.delete(key);continue;}
      if (root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[row.uid]?.options?.some(option => option.id === row.option.id)) continue;
      const original = root.CQC_COMBAT_SPRITES.getEntry?.(row.uid) || root.CQC_COMBAT_SPRITE_CATALOG?.entries?.[row.uid];
      if (original?.displayHeight > 0) row.option.sprite.displayHeight = original.displayHeight;
      available.push(row);
    }
    if (available.length) {
      api.registerBatch(available);
      for (const row of available) {const key = row.uid + ':' + row.option.id;pending.delete(key);admitted.push(key);}
    }
    return {accepted:admitted.length,covered:covered.length,pending:pending.size};
  }
  root.CQC_RECONCILED_COMBAT_COSTUMES_20261210 = Object.freeze({version:'reconciled-official-static-costumes-20261210/1',coverage:'static-pose',requested:additions.length,get accepted() {return admitted.length;},get keys() {return Object.freeze([...admitted]);},get coveredExisting() {return Object.freeze([...covered]);},get pending() {return Object.freeze([...pending.keys()]);},install});
  install();
})(globalThis);
'''
p=runtime/'src/cqc-reconciled-static-costumes-20261210.js';old=p.read_text();marker='\n/* Two independently reviewed views per official costume; historical single views stay read-only. */';old=old.split(marker)[0];p.write_text(old+js)
dest=repo/'docs/cqc-reprise/2026-12-10/costumes';(dest/'registered-options.json').write_text(json.dumps(additions,ensure_ascii=False,indent=2)+'\n');(dest/'reviewed-pw-bindings.json').write_text(json.dumps({'schema':'cqc.reconciled-official-bindings/1','costumes':proof,'views':12,'independentReportSHA256':sha(reviewFile),'qualification':'Six new left drawings paired with six recovered right drawings. Right aliases copy native bytes to isolate stature cache per costume. Independent source/geometry review precedes registration. Existing same-period canonical aliases are retained instead of duplicated.'},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'options':len(additions),'moduleSHA256':sha(p),'reviewSHA256':sha(reviewFile)}))
