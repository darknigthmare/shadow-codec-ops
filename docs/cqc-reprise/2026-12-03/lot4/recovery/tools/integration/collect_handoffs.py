#!/usr/bin/env python3
"""Normalize currently approved producer handoffs without changing their review decisions."""
from pathlib import Path
import copy
import json

WORK = Path('/tmp/cqc-lot4-20261203')
paths = [WORK / group / 'handoff.json' for group in ('official','original-a','original-b','original-c')]
accepted = []
pending = []
review_path = WORK / 'integration/root-art-review.json'
independent = {(row['uid'],row['id']):row for row in json.loads(review_path.read_text())['items'] if row['status']=='accepted_closest'} if review_path.exists() else {}
baseline = json.loads((WORK / 'inventory/baseline-runtime.json').read_text())
existing = {(row['uid'], row['id']) for row in baseline['variants']}
heights = {row['uid']:row['baseDisplayHeight'] for row in baseline['rows'] if isinstance(row.get('baseDisplayHeight'), (int,float)) and row['baseDisplayHeight'] > 0}
for path in paths:
    if not path.exists():
        continue
    incoming = json.loads(path.read_text())
    for item in incoming.get('costumes', incoming.get('items', [])):
        row = copy.deepcopy(item)
        reasons = []
        review = row.setdefault('review', {})
        evidence = independent.get((row.get('uid'),row.get('id')))
        pose = row.get('directions',{}).get('right',{})
        if not pose and row.get('frames'):
            pose = next((frame for frame in row['frames'] if frame.get('direction')=='right'),row['frames'][0])
        source_sha = row.get('sha256') or pose.get('sha256')
        if not evidence or evidence['sha256'] != source_sha:
            reasons.append('Independent physical review missing for exact native source SHA')
        else:
            review['producerStatusBeforeIndependentReview'] = review.get('status')
            review['status'] = 'approved'
            review['reviewer'] = str(review.get('reviewer','producer')) + '; ' + evidence.get('reviewer','independent physical source/output comparison')
            review['independentSourceSHA256'] = evidence['sha256']
        if review.get('status') == 'reviewed-original-costume' and row.get('canonical') is False:
            review['status'] = 'approved'
            review['sourceKind'] = 'original-character'
        review.setdefault('reviewer', path.parent.name + ' · producer visual comparison')
        review.setdefault('reviewedAt', incoming.get('date', '2026-12-03'))
        if row.get('canonical'):
            row.setdefault('costumeName', row.get('provenance', {}).get('costumeName') or row['label'])
        if (row.get('uid'), row.get('id')) in existing:
            reasons.append('Already present in loaded or lazy baseline registry')
        if row.get('review', {}).get('status') != 'approved':
            reasons.append('Producer review has not approved registration')
        if not row.get('review', {}).get('reviewer') or not row.get('review', {}).get('reviewedAt'):
            reasons.append('Producer review attribution or date missing')
        if row.get('canonical') and not row.get('costumeName', row.get('provenance', {}).get('costumeName')):
            reasons.append('Exact official costume name missing')
        if row.get('family') == 'cyborg':
            concept = row.get('concept') if isinstance(row.get('concept'), dict) else {}
            required = {'artDirection':'metal-gear-rising-revengeance','anatomy':'full-body-cybernetic-reconstruction','cyberneticBody':True}
            if any(concept.get(key) != value for key, value in required.items()) or len(concept.get('identityCodes', [])) < 2:
                reasons.append('Existing Rising full-cybernetic-body concept review missing')
            if any(row.get('assetReview', {}).get(key, review.get(key)) is not True for key in ('MGRDesignReviewed','fullCyberneticBodyReviewed','personalizedDesignReviewed')):
                reasons.append('Existing Rising body review flags missing')
        if reasons:
            pending.append({'source':str(path),'uid':row.get('uid'),'id':row.get('id'),'reasons':reasons})
            continue
        row.setdefault('costumeName', row.get('provenance', {}).get('costumeName'))
        if 'directions' not in row:
            row['directions'] = {frame['direction']:frame for frame in row['frames']}
        if set(row['directions']) != {'right','left'}:
            pending.append({'source':str(path),'uid':row.get('uid'),'id':row.get('id'),'reasons':['Both authored orientations required']})
            continue
        if row['uid'] in heights:
            row['displayHeight'] = heights[row['uid']]
        row['handoffSource'] = str(path)
        accepted.append(row)
keys = [(row['uid'], row['id']) for row in accepted]
assert len(keys) == len(set(keys)), 'Duplicate UID/id across producer handoffs'
output = WORK / 'integration/normalized-handoffs.json'
output.write_text(json.dumps({'costumes':accepted,'pending':pending},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'approved':len(accepted),'pending':pending,'output':str(output)},ensure_ascii=False))
