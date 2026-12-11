#!/usr/bin/env python3
"""Independent read-only cyborg tracking audit; --final only after root's signal.

Writes only final-audit.json beside this script. It never imports the builder,
changes workbook cells, fetches data, or recertifies historical Original art.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from openpyxl import load_workbook
from PIL import Image

HERE = Path(__file__).resolve().parent
SCOPE = HERE.parent
REPO = HERE.parents[4]
PRIOR = SCOPE.parent / 'bb-nextgen' / 'tracking'
BOOK = 'CQC_SUIVI_CYBORG20_20261210.xlsx'
PRIOR_BOOK = 'CQC_SUIVI_BB_NEXTGEN_20261210.xlsx'
PRIOR_JSON_SHA = '906adb51a27c3769a2f77dc7a08081b1e427778421d2be0fa4fca9ea58622efd'
PRIOR_BOOK_SHA = 'e2a750c24982c43bca39a14f90164c5887b7019385742442943b7a9973452e6e'
ART_REVIEW_SHA = '848654a2c96a1e1259b14fa510dbe61eae1f9994db96f5b9347bb923bf59c475'
HISTORICAL_CSV_ROWS = 6436  # Frozen PW cumulative6428 plus the eight retained BB rows.
NEW_SHEETS = ['Châssis bilan actuel', 'Châssis décisions', 'Châssis PNG natifs',
              'Châssis preuves', 'Châssis options actuelles']
PROOF_FILES = ['input/selection.json', 'qa/art-review.json', 'qa/cyborg-policy-review.json', 'admission/reviewed-bindings.json',
               'admission/runtime-evidence.json', 'qa-browser/baseline-standard-runtime.json',
               'qa-browser/baseline-optin-runtime.json', 'qa-browser/final-standard-runtime.json',
               'qa-browser/final-optin-runtime.json', 'qa-browser/live-ui-report.json', 'recovery/checks.json']
REQUIRED = [HERE / BOOK, HERE / 'reconciliation.json', HERE / 'readback.json',
            HERE / 'reconciliation.csv', HERE / 'cyborg-review.csv', HERE / 'native-images.csv']
REQUIRED += [SCOPE / f for f in PROOF_FILES]
BAD_PATHS = ('/workspace/', '/tmp/', '/home/', '/Users/', 'file://',
             'http://127.0.0.1:', 'http://localhost:')
# Concrete text signals independently read in the policy supplement and checked
# against the frozen art verdict. These qualify tracking text, not new art claims.
POLICY_SIGNALS = {
    'core__fear': (r'olive|brown|camouflage', r'white temple|crossbow'),
    'core__end': (r'leaf', r'parrot|beard'),
    'core__fury': (r'black.*chassis|piston', r'visor|flamethrower'),
    'core__volgin': (r'green.*officer|gold fastener', r'blond|scarred|red mechanical'),
    'core__raikov_mgs3': (r'olive.*officer|jointed', r'blond|ribbons|holster'),
    'core__vamp': (r'dark segmented|artificial muscle|knife harness', r'long dark|goatee|abdominal'),
    'core__fatman': (r'round|bomb-disposal', r'five.*wheel|bald'),
    'core__amanda_pw': (r'olive ceramic|military shell', r'scarf|armband'),
    'core__snake_gz': (r'stealth chassis|msf|olive', r'eyepatch|beard|ground zeroes'),
    'core__jonathan_mpo': (r'tan.*shell|twin-harness|rolled-sleeve', r'balaclava|ak slung'),
    'core__snake_gb': (r'violet.*shell|synthetic fiber', r'bandana|two-slot|pistol'),
    'core__hawk': (r'crimson|copper.*muscle|violet armor', r'bird|boomerang|headband'),
    'core__owl': (r'violet.*chassis|skeletal actuator', r'spool|shaggy|crimson hip'),
    'core__pyro': (r'stocky|fuelpack|red artificial', r'white hair|scalp|flamethrower'),
    'core__viper': (r'violet/ivory|prosthetic|fin', r'salmon|chevron|diagonal'),
    'core__snake_acid2': (r'cobalt|sand|square-camo', r'bandana|scarf|terminal'),
    'core__venus': (r'red/black|ivory thigh|female chassis', r'blonde|black case|brown case'),
    'core__campbell_mpo': (r'camouflage|ivory diagonal|chest panel', r'blond|dressing|watch'),
    'roster50__zero_mgs3': (r'commander|dark green|camouflage', r'moustache|headset|terminal'),
    'roster50__sigint_mgs3': (r'olive/brown|copper core|camouflaged', r'face/cap|hip case|sigint-specific'),
}


def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def sha(path):
    digest = hashlib.sha256()
    with Path(path).open('rb') as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def rel(path):
    return str(Path(path).resolve().relative_to(REPO))


def same(left, right):
    """JSON equality also preserving bool/int/float distinctions and list order."""
    return json.dumps(left, sort_keys=True, ensure_ascii=False, separators=(',', ':')) == json.dumps(
        right, sort_keys=True, ensure_ascii=False, separators=(',', ':'))


def demand(condition, detail):
    if not condition:
        raise AssertionError(detail)


def text(value):
    if isinstance(value, (dict, list)):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    return '' if value is None else str(value)


def pairs(snapshot):
    values = [(r['uid'], r['id']) for r in snapshot['variants']]
    demand(len(values) == len(set(values)), 'Duplicate runtime (uid,id) option')
    return set(values)


def timestamp(value):
    return datetime.fromisoformat(value.replace('Z', '+00:00'))


def csv_rows(path, check_encoding=True):
    raw = Path(path).read_bytes()
    if check_encoding:
        demand(raw.startswith(b'\xef\xbb\xbf'), f'{Path(path).name}: UTF-8 BOM absent')
        demand(b'\r' not in raw, f'{Path(path).name}: expected LF-only line endings')
        demand(b'\xef\xbb\xbf' not in raw[3:], f'{Path(path).name}: interior BOM')
    raw.decode('utf-8-sig', errors='strict')
    with Path(path).open(encoding='utf-8-sig', newline='') as handle:
        reader = csv.DictReader(handle)
        rows = list(reader)
        demand(None not in reader.fieldnames, f'{Path(path).name}: malformed header')
        demand(all(None not in row for row in rows), f'{Path(path).name}: unparsed extra CSV fields')
        return reader.fieldnames, rows


def local_proof(path, digest, label):
    demand(isinstance(path, str) and not any(p in path for p in BAD_PATHS), f'{label}: private/invalid file path')
    demand(re.fullmatch(r'[0-9a-f]{64}', digest or '') is not None, f'{label}: invalid SHA256')
    file = REPO / ('public/cqc/' + path if path.startswith('assets/') else path)
    demand(file.is_file(), f'{label}: missing {path}')
    demand(sha(file) == digest, f'{label}: SHA mismatch {path}')


def proof_objects(value, label=''):
    """New proof scope only. Historical JSON is compared unchanged, not re-admitted."""
    if isinstance(value, dict):
        if isinstance(value.get('file'), str) and isinstance(value.get('sha256'), str):
            yield label, value['file'], value['sha256']
        for key, child in value.items():
            yield from proof_objects(child, label + '/' + key)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            yield from proof_objects(child, label + '/' + str(index))


class Auditor:
    def __init__(self):
        self.issues = []
        self.completed = []
        self.stats = {}
        self.prior = read(PRIOR / 'reconciliation.json')
        self.data = read(HERE / 'reconciliation.json')
        self.receipt = read(HERE / 'readback.json')
        self.selection = read(SCOPE / 'input/selection.json')
        self.review = read(SCOPE / 'qa/art-review.json')
        self.policy = read(SCOPE / 'qa/cyborg-policy-review.json')
        self.bindings = read(SCOPE / 'admission/reviewed-bindings.json')
        self.planned = {r['uid']: r for r in self.selection['rows']}
        self.approved = {r['uid'] for r in self.review['costumes'] if r['status'] == 'approved'}
        self.expected = {(uid, 'cyborg') for uid in self.approved}
        self.new = self.data['cyborg20']

    def section(self, name, action):
        try:
            action()
            self.completed.append(name)
        except Exception as error:
            detail = str(error).replace(str(REPO) + '/', '')
            self.issues.append({'check': name, 'error': type(error).__name__, 'detail': detail})

    def frozen_inputs(self):
        demand(sha(PRIOR / 'reconciliation.json') == PRIOR_JSON_SHA, 'Frozen BB JSON SHA differs')
        demand(sha(PRIOR / PRIOR_BOOK) == PRIOR_BOOK_SHA, 'Frozen BB XLSX SHA differs')
        demand(self.data['status'] == 'final_frozen', 'Cumulative JSON is not final_frozen')
        demand(self.receipt['status'] == 'PASS', 'Builder readback is not PASS')
        demand(self.receipt['workbookSHA256'] == sha(HERE / BOOK), 'readback workbook SHA stale')
        demand(self.receipt['reconciliationSHA256'] == sha(HERE / 'reconciliation.json'), 'readback JSON SHA stale')
        demand(self.receipt['sourceSHA256'] == PRIOR_BOOK_SHA, 'readback source workbook pin differs')
        demand(same(self.new['baselineSummaryPreserved'], self.prior['summary']), 'Historical summary values/types altered in preserved copy')
        demand(self.new['priorCumulativeJSON']['sha256'] == PRIOR_JSON_SHA, 'Prior cumulative JSON pin differs')
        demand(sha(SCOPE/'qa/art-review.json') == ART_REVIEW_SHA, 'Frozen independent art report848 changed')
        demand(self.review['selectionSHA256']==sha(SCOPE/'input/selection.json'), 'Independent QA selection pin stale')
        demand(self.new['baselineMain']==self.bindings['baselineMain']==self.review['baseMain']==self.selection['baselineMain'], 'Cyborg baseline revision chain differs')
        self.stats['frozenBBJSONAndXLSXHashesVerified'] = True

    def decisions_and_admission(self):
        decisions = self.review['costumes']
        demand(len(self.planned) == len(self.selection['rows']) == 20, 'Input must contain 20 unique UIDs')
        demand(len(decisions) == len({r['uid'] for r in decisions}) == 20, 'QA must decide 20 unique UIDs')
        demand({r['uid'] for r in decisions} == set(self.planned), 'QA UID set differs from input')
        demand(self.review.get('status') in {'PASS','COMPLETE'}, 'Independent QA report is not final PASS/COMPLETE')
        demand(all(r['status'] in {'approved','hold'} for r in decisions), 'Independent QA still has pending/unresolved decisions')
        for key in ('absolute1to1Certified','nativeUHD','originalArtRecertified'):
            demand(self.review.get(key) is False, 'Independent QA makes unsupported global claim: '+key)
        demand(self.bindings['requested'] == 20 and self.bindings['approved'] == len(self.approved), 'Admission counts differ from QA')
        demand(self.bindings['pending'] == 0 and self.bindings['blocked'] == 20-len(self.approved) and self.bindings['views'] == 2*len(self.approved), 'Admission held/pending/native-view inventory differs from final QA')
        demand(self.bindings['reviewSHA256'] == sha(SCOPE / 'qa/art-review.json'), 'Admission review SHA stale')
        disposition = self.planned['core__fear']['historicalGuardDisposition']
        demand(same(self.bindings['historicalGuardDispositions'],[{'uid':'core__fear','disposition':disposition}]), 'Fear continuation disposition differs from explicitly recorded input authorization')
        bound = {(r['uid'], r['id']) for r in self.bindings['costumes']}
        demand(bound == self.expected and len(bound) == len(self.bindings['costumes']), 'Admission options differ from actual approved (uid,cyborg) set')
        options = read(SCOPE/'admission/approved-options.json')
        demand({(r['uid'],r['option']['id']) for r in options} == self.expected and len(options)==len(self.approved), 'Compiled approved options differ from actual QA admissions')
        for row in options:
            uid,option = row['uid'],row['option']
            demand(option['family']=='cyborg' and option['provenance']['originalDesign'] is True, uid+': compiled option is not original cyborg design')
            demand(option['provenance']['authoredKind']=='original-design' and option['sprite']['costumeConcept']['authoredKind']=='original-design',uid+': compiled option changes design classification')
            demand(option['provenance']['canonicalAppearanceAttested'] is False, uid+': compiled option falsely claims canonical costume')
            demand(option['sprite']['costumeConcept']['canonicalAppearanceAttested'] is False,uid+': compiled costume concept falsely claims canonical outfit')
            demand(option['sprite']['coverage']=='static-pose', uid+': compiled option falsely claims action coverage')
            demand(set(option['sprite']['actions'])==set(option['sprite']['oppositeActions'])=={'idle'}, uid+': compiled option invents animation actions')
            for action in (option['sprite']['actions']['idle'],option['sprite']['oppositeActions']['idle']):
                demand(same(action['fps'],0) and len(action['frames'])==1,uid+': static image presented as multiframe animation')
            demand(option['sprite']['mirror'] is False and option['sprite']['fallbackMissingActions'] is False,uid+': mirrored/action fallback incorrectly enabled')
            demand(option['sprite']['review']['nativeUHD'] is False and option['sprite']['review']['absolute1to1Certified'] is False, uid+': compiled option makes UHD/absolute identity claim')
        demand(len(self.new['decisions']) == 20, 'Cumulative decisions count is not 20')
        demand(len({r['uid'] for r in self.new['decisions']}) == 20 and {r['uid'] for r in self.new['decisions']} == set(self.planned), 'Cumulative decision UID inventory differs from input20')
        qa = {r['uid']: r for r in decisions}
        for row in self.new['decisions']:
            uid = row['uid']
            demand(uid in qa, f'{uid}: unknown cumulative decision')
            demand(qa[uid].get('sourceUID',uid) == uid, f'{uid}: source incarnation/identity aliased')
            for flag in ('officialAlternateCostume','absolute1to1Certified','nativeUHD','animationsCertified','mirroringUsed'):
                if uid in self.approved or flag in qa[uid]:
                    demand(qa[uid].get(flag) is False, f'{uid}: unsupported QA claim in {flag}')
            for key in ('status', 'reason'):
                demand(same(row[key], qa[uid][key]), f'{uid}: decision {key} differs from independent QA')
            demand(row['name'] == self.planned[uid]['name'], f'{uid}: character identity/name changed')
            demand(row['family'] == row['costumeId'] == 'cyborg', f'{uid}: wrong family/costume')
            for key in ('officialCostume', 'newCharacter', 'oldOriginalRecertified'):
                demand(row[key] is False, f'{uid}: false official/character/Original certification claim in {key}')
            if uid in self.approved:
                for direction in ('right', 'left'):
                    demand(row[direction + 'SHA256'] == qa[uid][direction + 'SHA256'], f'{uid}: {direction} differs from QA')
            else:
                demand(not row.get('rightSHA256') and not row.get('leftSHA256'), f'{uid}: held item carries admitted pair')
        pins = self.bindings['originalSourcePins']
        demand(len(pins) == 20 and {p['uid'] for p in pins} == set(self.planned), 'Original preservation pins do not cover exactly input20')
        for pin in pins:
            original = self.planned[pin['uid']]['baseOriginal']
            for key, value in original.items():
                demand(same(pin.get(key), value), f"{pin['uid']}: original preservation metadata changed in {key}")
            local_proof(pin['file'], pin['sha256'], 'Original SHA preservation only')
        self.stats.update(requested=20, approved=len(self.approved), held=20-len(self.approved), newCharacters=0, newOfficialCostumes=0)

    def independent_cyborg_policy(self):
        policy = self.policy
        policy_file = rel(SCOPE/'qa/cyborg-policy-review.json')
        policy_sha = sha(SCOPE/'qa/cyborg-policy-review.json')
        demand(policy['schema']=='cqc.cyborg20-independent-policy-review/1', 'Wrong independent policy schema')
        demand(policy['status']=='PASS' and isinstance(policy['reviewer'],str) and policy['reviewer'].strip(), 'Independent policy reviewer/final verdict absent')
        demand(policy['artReviewFile']==rel(SCOPE/'qa/art-review.json') and policy['artReviewSHA256']==ART_REVIEW_SHA, 'Policy does not pin frozen art848 report')
        demand(self.bindings['policyReviewFile']==policy_file and self.bindings['policyReviewSHA256']==policy_sha, 'Binding policy supplement pin stale')
        rows = policy['rows']
        demand(len(rows)==20 and len({(r['uid'],r['id']) for r in rows})==20, 'Policy rows must be20 distinct UID/ID decisions')
        demand({(r['uid'],r['id']) for r in rows}=={(u,'cyborg') for u in self.planned}, 'Policy rows not bijective with input20 (uid,cyborg)')
        qa = {r['uid']:r for r in self.review['costumes']}
        bound = {r['uid']:r for r in self.bindings['costumes']}
        options = {r['uid']:r['option'] for r in read(SCOPE/'admission/approved-options.json')}
        assertions = {'artDirection':'metal-gear-rising-revengeance','anatomy':'full-body-cybernetic-reconstruction',
                      'cyberneticBody':True,'MGRDesignReviewed':True,'fullCyberneticBodyReviewed':True,'personalizedDesignReviewed':True}
        for row in rows:
            uid = row['uid']
            for direction in ('right','left'):
                demand(row[direction+'SHA256']==qa[uid][direction+'SHA256'], uid+': policy pair SHA differs from frozen independent art')
                if uid in bound:
                    demand(row[direction+'SHA256']==bound[uid]['directions'][direction]['sha256'], uid+': policy pair SHA differs from installed admission')
            for key,value in assertions.items():
                demand(same(row.get(key),value),uid+': missing or mistyped independent policy assertion '+key)
            codes = row['identityCodes']
            demand(isinstance(codes,list) and len(codes)>=2 and all(isinstance(c,str) and c.strip() for c in codes), uid+': at least two nonempty identity codes required')
            normalized = [re.sub(r'\W+',' ',c.casefold()).strip() for c in codes]
            demand(len(set(normalized))>=2 and all(len(re.findall(r'\w+',c))>=5 for c in codes), uid+': identity codes are duplicate or generic fragments')
            first,second=POLICY_SIGNALS[uid]
            demand(any(i!=j and re.search(first,a,re.I) and re.search(second,b,re.I)
                       for i,a in enumerate(codes) for j,b in enumerate(codes)), uid+': codes do not describe distinct concrete mechanical/identity signals')
            if uid in bound:
                binding = bound[uid]
                demand(binding['independentPolicyReport']==policy_file and binding['independentPolicyReportSHA256']==policy_sha, uid+': per-pair policy proof pin stale')
                demand(same(binding['policyIdentityCodes'],codes),uid+': binding personalized codes differ from independent supplement')
                option = options[uid]
                for key in ('artDirection','anatomy','cyberneticBody'):
                    demand(same(option['sprite']['costumeConcept'].get(key),row[key]),uid+': compiled costumeConcept policy assertion differs in '+key)
                demand(same(option['sprite']['costumeConcept']['identityCodes'],codes),uid+': compiled costumeConcept identity codes differ')
                for flag in ('MGRDesignReviewed','fullCyberneticBodyReviewed','personalizedDesignReviewed'):
                    demand(option['assetReview'][flag] is True,uid+': compiled independent review flag missing '+flag)
                for record in (option['assetReview'],option['sprite']['review']):
                    demand(record['independentPolicyReport']==policy_file and record['independentPolicyReportSHA256']==policy_sha,uid+': compiled policy report pin stale')
        self.stats.update(independentPolicyRows=20,policyPairPinsMatchFrozenArtAndAdmissions=True,
                          MGRAnatomyCyberneticBodyAssertionsVerified=True,threeIndependentPolicyFlagsVerified=True,
                          distinctConcreteIdentityCodesVerified=True,policyReviewSHA256=policy_sha,frozenArtReviewSHA256=ART_REVIEW_SHA)

    def native_images(self):
        images = self.new['nativeImages']
        demand(len(images) == 2 * len(self.approved), 'Native image count is not 2 per approved option')
        demand(len({r['file'] for r in images}) == len({r['sha256'] for r in images}) == len(images), 'Native files/SHA not unique')
        actual = {(r['uid'], r['direction']) for r in images}
        demand(actual == {(u, d) for u in self.approved for d in ('right', 'left')}, 'Native image UID/direction inventory differs')
        bindings = {r['uid']: r for r in self.bindings['costumes']}
        qa = {r['uid']: r for r in self.review['costumes']}
        for row in images:
            uid, direction = row['uid'], row['direction']
            bind = bindings[uid]
            view = bind['directions'][direction]
            demand(row['file'].startswith('public/cqc/'), f'{uid}: image path is not public/cqc')
            demand(row['file']=='public/cqc/'+view['file'], f'{uid}: tracked native path differs from installed binding')
            demand(row['sha256'] == view['sha256'] == qa[uid][direction+'SHA256'], f'{uid}: native SHA chain broken')
            demand(bind['signedPairProjectionSHA256']==qa[uid]['signedPairProjectionSHA256'], f'{uid}: signed pair projection binding differs from independent QA')
            local_proof(row['file'], row['sha256'], uid + '/' + direction)
            with Image.open(REPO / row['file']) as image:
                image.load()
                demand(image.format == 'PNG' and image.mode == 'RGBA', f'{uid}: real RGBA PNG required')
                demand(list(image.size) == row['nativeDimensions'] == view['nativeDimensions'], f'{uid}: actual PNG dimensions differ')
                demand(image.getchannel('A').histogram()[0] > 0, f'{uid}: PNG has no transparency')
            demand(row['displayHeight'] == bind['displayHeight'] == qa[uid]['displayHeight'] == self.planned[uid]['displayHeight'], f'{uid}: stature changed')
            demand(same(row['rect'], view['rect']) and same(row['bodyHeight'], view['bodyHeight']), f'{uid}: imported geometry differs')
            demand(qa[uid].get('kind') == self.planned[uid]['kind'] == 'original-design', f'{uid}: design classification wrong')
            demand(qa[uid].get('family') == self.planned[uid]['family'] == 'cyborg', f'{uid}: family classification wrong')
            demand(qa[uid].get('staticOnly') is True and qa[uid].get('animationsCertified') is False, f'{uid}: static coverage incorrectly certified')
            candidate = qa[uid].get(direction+'File')
            if candidate:
                local_proof(candidate, row['sha256'], 'QA candidate preservation')
        self.stats['nativePNGViews'] = len(images)
        self.stats['nativeSHAAndDimensionsPASS'] = True
        self.stats['nativePNGReadback'] = [{k:r[k] for k in ('uid','direction','file','sha256','nativeDimensions')} for r in images]

    def runtime_inventories(self):
        before = read(SCOPE / 'qa-browser/baseline-standard-runtime.json')
        before_opt = read(SCOPE / 'qa-browser/baseline-optin-runtime.json')
        after = read(SCOPE / 'qa-browser/final-standard-runtime.json')
        after_opt = read(SCOPE / 'qa-browser/final-optin-runtime.json')
        demand(len(pairs(before)) == 542 and len(pairs(before_opt)) == 549, 'Baseline runtime counts differ from 542/549')
        demand(pairs(before) == {(r['uid'], r['id']) for r in self.prior['existingRuntimeOptions']}, 'Baseline standard options differ from frozen BB inventory')
        demand(pairs(before_opt) == {(r['uid'], r['id']) for r in self.prior['optInRuntimeOptions']}, 'Baseline optin options differ from frozen BB inventory')
        for label, old, new, profiles in [('standard', before, after, 380), ('optin', before_opt, after_opt, 381)]:
            demand(old['fighters'] == new['fighters'] == profiles, f'{label}: profile count changed')
            demand(pairs(old) <= pairs(new) and pairs(new)-pairs(old) == self.expected, f'{label}: additions/removals differ from approved cyborg set')
            oldmap = {(r['uid'], r['id']): r for r in old['variants']}
            newmap = {(r['uid'], r['id']): r for r in new['variants']}
            demand(all(same(row, newmap[key]) for key, row in oldmap.items()), f'{label}: historical option record changed')
            demand(timestamp(new['observedAtUTC']) > timestamp(old['observedAtUTC']), f'{label}: final inventory is not newer than baseline')
            demand(new['cyborg20Registry']['accepted'] == len(self.approved), f'{label}: registry accepted count differs')
            demand(new['cyborg20Registry']['independentPolicyReportSHA256']==sha(SCOPE/'qa/cyborg-policy-review.json'), f'{label}: registry policy proof SHA stale')
            demand(new['bbRegistry']['accepted'] == 8, f'{label}: prior eight BB styles not retained')
            if 'costumePairs' in new:
                demand(new['costumePairs'] == len(pairs(new)), f'{label}: stated runtime pair count differs from actual inventory')
        demand(same(self.data['existingRuntimeOptions'], after['variants']), 'Cumulative standard inventory not actual final readback')
        demand(same(self.data['optInRuntimeOptions'], after_opt['variants']), 'Cumulative optin inventory not actual final readback')
        demand(self.data['runtimeSnapshotSHA256'] == sha(SCOPE/'qa-browser/final-standard-runtime.json'), 'Cumulative standard snapshot SHA stale')
        demand(self.data['optInRuntimeSnapshotSHA256'] == sha(SCOPE/'qa-browser/final-optin-runtime.json'), 'Cumulative optin snapshot SHA stale')
        summary = self.data['summary']
        demand((summary['runtimePairsObserved'], summary['optInRuntimePairsObserved']) == (542+len(self.approved), 549+len(self.approved)), 'Summary runtime option counts wrong')
        demand((summary['runtimeProfilesObserved'], summary['optInRuntimeProfilesObserved']) == (380,381), 'Summary profile count changed')
        self.after = after
        self.stats.update(standardPairs=542+len(self.approved), optInPairs=549+len(self.approved), standardProfiles=380, optInProfiles=381,
                          oldStandardPairsRetained=542, oldOptInPairsRetained=549)

    def historical_preservation(self):
        old = self.prior
        new = self.data
        demand(len(old['originalCells']) == len(new['originalCells']) == 3048, 'Original family inventory count differs from 3048')
        oldmap = {(r['uid'], r['family']): r for r in old['originalCells']}
        newmap = {(r['uid'], r['family']): r for r in new['originalCells']}
        demand(len(oldmap) == len(newmap) == 3048 and set(oldmap) == set(newmap), 'Original family keys changed/duplicated')
        expected_changed = {(u,'cyborg') for u in self.approved}
        changed = {key for key in oldmap if not same(oldmap[key],newmap[key])}
        demand(changed == expected_changed, 'Modified family cells differ from approved (uid,cyborg) set')
        image_map = {(r['uid'],r['direction']):r for r in self.new['nativeImages']}
        for uid, family in changed:
            expected = dict(oldmap[uid,family])
            expected.update(reconciledStateBeforeCyborg20=expected['reconciledState'],
                            reconciledState='new_current_native_cyborg_pair_approved',newlyPlayable=True,
                            runtimeCostumeId='cyborg',newPairReview=rel(SCOPE/'qa/art-review.json'),
                            oldArchiveSourceRecertified=False,originalEvidenceRecertified=False,
                            nativePairSHA256=[image_map[uid,'right']['sha256'],image_map[uid,'left']['sha256']])
            demand(same(expected,newmap[uid,family]), f'{uid}: extra family mutation or historical type/value changed')
        baseline = self.new['baselineCellsPreserved']
        demand(len(baseline) == 20 and len({r['uid'] for r in baseline}) == 20, 'baselineCellsPreserved must contain exactly input20')
        for row in baseline:
            demand(row['uid'] in self.planned and row['family'] == 'cyborg', 'Unplanned baseline family copy')
            demand(same(row,oldmap[row['uid'],'cyborg']), f"{row['uid']}: baseline copy not exact")
        for key,count in [('archivedPoseEntries',3369),('newAdmissions',17)]:
            demand(len(new[key]) == count and same(old[key],new[key]), f'{key}: historical records changed')
        demand(same(new['bbNextgen'],old['bbNextgen']), 'Eight BB decisions/evidence modified')
        demand(len(new['bbNextgen']['decisions']) == 8, 'Eight BB decisions missing')
        demand(same(new['historicalGuards'],old['historicalGuards']), 'Historical generation guards altered')
        fear = oldmap['core__fear','cyborg']
        demand(fear['historicalGuardCount'] > 0, 'Historical Fear guard missing from baseline')
        archives = [r for r in new['archivedPoseEntries'] if r['uid']=='core__fear' and r['family']=='cyborg']
        demand(archives and any(r.get('generationGuard') for r in archives), 'Fear historical archive guard no longer preserved')
        demand(self.new['historicalFearGuardRetained'] is True and self.new['newOriginalCertification'] is False, 'New proof conflated with historical Fear/Original certification')
        if 'core__fear' in self.approved:
            fear_row = next(r for r in self.new['decisions'] if r['uid']=='core__fear')
            demand(fear_row['historicalGuardPreserved'] is True, 'New Fear proof fails to disclose old guard')
            demand(all(fear_row[d+'SHA256'] not in fear['archiveSourceSHA256'] for d in ('right','left')), 'New Fear proof reused old historical source')
        allowed_top = {'status','summary','originalCells','existingRuntimeOptions','optInRuntimeOptions','runtimeSnapshotSHA256','optInRuntimeSnapshotSHA256'}
        for key,value in old.items():
            if key not in allowed_top:
                demand(same(value,new.get(key)), f'Historical top-level {key} changed')
        unconfirmed_states = {'archived_right_pose_requires_review_and_authored_opposite_view',
                              'historical_generation_guard_requires_explicit_disposition',
                              'historical_original_composite_coverage_requires_current_confirmation'}
        remaining = [r for r in new['originalCells'] if r['reconciledState'] in unconfirmed_states]
        demand(len(remaining) == 2179-len(self.approved), 'Missing requests did not decrease exactly by approved count')
        summary = new['summary']
        updated = {'originalFamilyCellsNewlyCoveredAtCurrentFreeze','originalRuntimeRequestsWithoutCurrentCoverageConfirmation',
                   'rightPoseSourceRecordedWithinThoseCells','historicalGuardsWithinThoseCells','runtimePairsObserved',
                   'optInRuntimePairsObserved','runtimeSnapshotObservedAtUTC','globalWorkComplete','nativeUHDDelivered','absolute1to1Certified'}
        for key,value in old['summary'].items():
            if key not in updated:
                demand(same(value,summary.get(key)), f'Historical summary metric/type changed: {key}')
            elif key in summary:
                demand(type(value) is type(summary[key]), f'Historical summary metric type changed: {key}')
        formulas = {'originalFamilyCellsNewlyCoveredAtCurrentFreeze':old['summary']['originalFamilyCellsNewlyCoveredAtCurrentFreeze']+len(self.approved),
                    'originalRuntimeRequestsWithoutCurrentCoverageConfirmation':len(remaining),
                    'rightPoseSourceRecordedWithinThoseCells':sum(bool(r['archiveSourceSHA256']) for r in remaining),
                    'historicalGuardsWithinThoseCells':sum(r['historicalGuardCount'] for r in remaining),
                    'cyborg20Requested':20,'cyborg20Approved':len(self.approved),'cyborg20Held':20-len(self.approved),
                    'cyborg20NativeViews':2*len(self.approved),'cyborg20NewCharacters':0,'cyborg20NewOfficialCostumes':0,
                    'missingNativeArtRequestsBeforeCyborg20':2179,'missingNativeArtRequestsAfterCyborg20':len(remaining)}
        for key,value in formulas.items():
            demand(same(summary.get(key),value), f'Summary formula wrong: {key}')
        demand(summary['originalStyleEvidenceProvisional'] == summary['provisionalOriginalStyleCellsRetained'] == 97, '97 provisional Original proofs changed')
        demand(summary['oldOriginalEvidenceRecertified'] == 0, 'Old Original evidence was recertified')
        for key in ('globalWorkComplete','nativeUHDDelivered','absolute1to1Certified'):
            demand(summary[key] is False, f'Unsupported global/UHD/absolute claim: {key}')
        self.stats.update(originalFamilyCells=3048, modifiedFamilyCells=len(changed), preservedHistoricalArchives=3369,
                          preservedPWAdmissions=17,preservedBBStyles=8,provisionalOriginalEvidence=97,
                          missingNativeRequestsBefore=2179,missingNativeRequestsAfter=len(remaining),historicalFearGuardPreserved=True,
                          baselineFamilyCellCopiesExact=20,historicalSummaryMetricTypesPreserved=True,oldOriginalEvidenceRecertified=0)

    def workbook(self):
        old_book = PRIOR/PRIOR_BOOK
        current_book = HERE/BOOK
        altered = {'xl/workbook.xml','xl/_rels/workbook.xml.rels','[Content_Types].xml'}
        with zipfile.ZipFile(old_book) as old, zipfile.ZipFile(current_book) as current:
            sheets = [name for name in old.namelist() if re.fullmatch(r'xl/worksheets/sheet\d+\.xml',name)]
            demand(len(sheets) == 20, 'Frozen BB source does not contain20 worksheet XMLs')
            for name in old.namelist():
                if name not in altered:
                    demand(old.read(name) == current.read(name), 'Prior XLSX member changed: '+name)
            for name in sheets:
                demand(self.receipt['preservedSheetSHA256'][name] == hashlib.sha256(current.read(name)).hexdigest(), 'Readback historical XML pin wrong: '+name)
        old = load_workbook(old_book,read_only=True,data_only=False)
        book = load_workbook(current_book,read_only=True,data_only=False)
        try:
            demand(len(book.sheetnames)==25 and book.sheetnames==old.sheetnames+NEW_SHEETS, '25 sheet names/order do not preserve original20 plus expected5')
            demand(book.active.title=='Châssis bilan actuel' and book.index(book.active)==20, 'Active opening tab is not index20 Châssis bilan actuel')
            demand(book.views[0].activeTab==20 and book.views[0].firstSheet==20, 'Workbook view tab/firstSheet not20')
            def rows(title):
                values=list(book[title].values)
                header=list(values[0]);demand(len(header)==len(set(header)),title+': duplicate headers')
                return header,[dict(zip(header,row)) for row in values[1:]]
            def compare(title,records):
                header,actual=rows(title)
                expected_keys=list(dict.fromkeys(k for r in records for k in r))
                demand(header==expected_keys,title+': header fields/order differ')
                demand(len(actual)==len(records),title+': row count differs')
                for index,(a,e) in enumerate(zip(actual,records),2):
                    for key in header:
                        demand((a.get(key) if a.get(key) is not None else '')==text(e.get(key)),f'{title} row{index} {key}: cell differs')
            compare('Châssis décisions',self.new['decisions'])
            compare('Châssis PNG natifs',self.new['nativeImages'])
            compare('Châssis preuves',self.new['proofs'])
            compare('Châssis options actuelles',self.data['existingRuntimeOptions'])
            _,metrics=rows('Châssis bilan actuel')
            expected={k:v for k,v in self.data['summary'].items() if k.startswith('cyborg20') or k in {
                'runtimePairsObserved','optInRuntimePairsObserved','missingNativeArtRequestsBeforeCyborg20',
                'missingNativeArtRequestsAfterCyborg20','provisionalOriginalStyleCellsRetained','globalWorkComplete','nativeUHDDelivered'}}
            demand(len(metrics)==len(expected) and {r['metric'] for r in metrics}==set(expected), 'Bilan metrics set differs')
            demand(all(r['value']==text(expected[r['metric']]) for r in metrics), 'Bilan values differ from actual cumulative metrics')
            for title,count in [('Familles originales',3049),('Poses historiques',3370),('Admissions de la passe',18),('BB huit décisions',9)]:
                demand(book[title].max_row==count, title+': old row inventory changed')
            self.stats.update(sheets=book.sheetnames,activeTab=20,openingSheet=book.active.title,oldWorksheetXMLPreservedExactly=20,
                              everyNewExcelCellReopenedAndCompared=True)
        finally:
            old.close();book.close()
        demand(self.receipt['sheets']==25 and self.receipt['activeTab']==20 and self.receipt['oldSheetXMLPreservedExactly']==20, 'Readback XLSX counts wrong')

    def csv_delivery(self):
        old_header,old=csv_rows(PRIOR/'reconciliation.csv',False)
        header,new=csv_rows(HERE/'reconciliation.csv')
        demand(len(old)==HISTORICAL_CSV_ROWS and len(new)==HISTORICAL_CSV_ROWS+20, 'Cumulative CSV must preserve6436 rows (6428PW+8BB) and append20')
        demand(Counter(r['rowType'] for r in old)['bb-nextgen-style']==8, 'Frozen source CSV must retain the eight BB additions')
        demand(header[:len(old_header)]==old_header, 'Historical CSV column order changed')
        for index,(before,after) in enumerate(zip(old,new),2):
            demand(all(after[k]==v for k,v in before.items()),f'Historical CSV row{index} string changed')
            demand(all(after[k]=='' for k in header if k not in old_header), f'Historical CSV row{index} received new claims')
        expected=[{'rowType':'cyborg20-original-family',**r} for r in self.new['decisions']]
        for a,e in zip(new[HISTORICAL_CSV_ROWS:],expected):
            demand(all(a[k]==text(e.get(k)) for k in header),'New cumulative CSV decision differs')
        for name,records in [('cyborg-review.csv',self.new['decisions']),('native-images.csv',self.new['nativeImages'])]:
            fields,rows=csv_rows(HERE/name)
            demand(len(rows)==len(records),name+': count differs')
            demand(all(all(a[k]==text(e.get(k)) for k in fields) for a,e in zip(rows,records)),name+': cell string differs')
        demand(Counter(r['rowType'] for r in new)['cyborg20-original-family']==20, 'CSV invented rows count differs')
        demand(Counter(r['rowType'] for r in new)['bb-nextgen-style']==8, 'New cumulative CSV lost or duplicated old BB rows')
        self.stats.update(historicalCSVRowsPreserved=HISTORICAL_CSV_ROWS,historicalPWCumulativeCSVRows=6428,
                          historicalBBCSVRowsPreserved=8,newCSVRows=20,cumulativeCSVRows=HISTORICAL_CSV_ROWS+20,utf8BOMAndLF=True)

    def proofs_and_limits(self):
        required={rel(SCOPE/f) for f in PROOF_FILES}
        demand(len(self.new['proofs'])==len(required) and {r['file'] for r in self.new['proofs']}==required, 'New proof inventory not exact expected11files including independent policy supplement')
        checked=set()
        for label,file,digest in proof_objects(self.new):
            local_proof(file,digest,'New cumulative proof '+label);checked.add((file,digest))
        for label,file,digest in proof_objects(self.review):
            local_proof(file,digest,'Independent QA proof '+label);checked.add((file,digest))
        for label,file,digest in proof_objects(self.policy):
            local_proof(file,digest,'Independent policy proof '+label);checked.add((file,digest))
        evidence=read(SCOPE/'admission/runtime-evidence.json')
        demand(evidence.get('status')=='PASS','Runtime evidence not PASS')
        demand(evidence['baselineMain']==self.selection['baselineMain'],'Runtime evidence baseline revision differs')
        tests=evidence.get('nodeTests',{})
        if tests.get('report') and tests.get('reportSHA256'):
            local_proof(tests['report'],tests['reportSHA256'],'Runtime test report')
            checked.add((tests['report'],tests['reportSHA256']))
        for label,file,digest in proof_objects(evidence):
            local_proof(file,digest,'Runtime proof '+label);checked.add((file,digest))
        for file,digest in evidence.get('sourceHashes',{}).items():
            local_proof(file,digest,'Runtime source pin');checked.add((file,digest))
        checks=read(SCOPE/'recovery/checks.json')
        demand(checks['status']=='PASS','Recovery checks not PASS')
        live=read(SCOPE/'qa-browser/live-ui-report.json')
        live_art=live['artReviewFile']
        if Path(live_art).is_absolute():
            live_art=rel(live_art)
        demand(live_art==rel(SCOPE/'qa/art-review.json') and live['artReviewSHA256']==ART_REVIEW_SHA,'Fresh UI proof does not pin frozen art848')
        for mode in ('standard','optin'):
            demand(live['baselineSHA256'][mode]==sha(SCOPE/f'qa-browser/baseline-{mode}-runtime.json'),'Fresh UI baseline pin stale: '+mode)
        # Browser evidence may internally use absolute workspace paths. Normalize
        # them for reading; these paths never enter the delivered tracking JSON.
        for label,file,digest in proof_objects(live):
            normalized=rel(file) if Path(file).is_absolute() else file
            local_proof(normalized,digest,'Fresh UI source proof '+label);checked.add((normalized,digest))
        demand(live['approvedCostumes']==len(self.approved) and live['allPass'] is True,'Fresh UI approval cohort/status differs')
        demand(live['expectedSelections']==live['observedSelections'] and live['observedSelections']>0,'Fresh UI observed selections incomplete')
        if 'status' in live:
            demand(live['status']=='PASS','Fresh live UI report not PASS')
        if 'cases' in live:
            demand(live['cases'] and all(r.get('status')=='PASS' for r in live['cases']), 'Fresh UI cases incomplete/non-PASS')
        for path in [HERE/'reconciliation.json',HERE/'readback.json']:
            encoded=path.read_text(encoding='utf-8')
            demand(not any(token in encoded for token in BAD_PATHS),path.name+': private/local path leaked')
        demand(self.new['newOriginalCertification'] is False, 'New Original certification claimed')
        for row in self.bindings['costumes']:
            for key in ('officialAlternateCostume','absolute1to1Certified','nativeUHD','nativeUHDDelivered','sourcePixelsEdited','mirrored','upscaled'):
                if key in row:
                    demand(row[key] is False,f"{row['uid']}: unsupported {key} claim")
            if 'coverage' in row:
                demand(row['coverage']=='static-pose',f"{row['uid']}: animation coverage incorrectly claimed")
        demand(self.receipt['approved']==len(self.approved) and self.receipt['nativePNGs']==2*len(self.approved),'Readback admission/native count wrong')
        demand(self.receipt['before']==542 and self.receipt['optinBefore']==549,'Readback baseline options wrong')
        demand(self.receipt['after']==542+len(self.approved) and self.receipt['optinAfter']==549+len(self.approved),'Readback final options wrong')
        for key,value in [('historicalArchiveEntriesPreserved',3369),('historicalCSVRowsPreserved',HISTORICAL_CSV_ROWS),('priorCanonicalPWAdmissionsPreserved',17),('originalStyleStillProvisional',97),('missingNativeRequestsBefore',2179),('missingNativeRequestsAfter',2179-len(self.approved))]:
            demand(self.receipt[key]==value,'Readback count wrong: '+key)
        self.stats.update(newProofFilesVerified=len(checked),publicPathsOnly=True,historicalOriginalArtRecertified=False,nativeUHDClaim=False,animationClaim=False,
                          freshUISelections=live['observedSelections'],freshUISourceMetadataPinsVerified=len(live.get('sourceMetadataPins',[])))

    def run(self):
        for name,action in [('frozen-inputs',self.frozen_inputs),('decisions-and-admission',self.decisions_and_admission),
                            ('independent-cyborg-policy-supplement',self.independent_cyborg_policy),
                            ('native-pngs',self.native_images),('fresh-runtime-inventories',self.runtime_inventories),
                            ('historical-preservation-and-metric-types',self.historical_preservation),('actual-openpyxl-readback',self.workbook),
                            ('cumulative-csv-strings-and-encoding',self.csv_delivery),('new-proof-hashes-and-honest-limits',self.proofs_and_limits)]:
            self.section(name,action)
        return self


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--final',action='store_true',help='Only after root confirms final XLSX/reconciliation/readback exist.')
    args=parser.parse_args()
    missing=[rel(p) for p in REQUIRED if not p.is_file()]
    report={'schema':'cqc.cyborg20-tracking-independent-audit/1','auditedAtUTC':datetime.now(timezone.utc).isoformat(),
            'status':'WAITING_FINAL_FILES','rootFinalSignalRequired':True,'missingFiles':missing,
            'method':'Independent JSON/CSV comparisons, ZIP byte comparison and real openpyxl/PIL reads; builder never imported.',
            'historicalOriginalArtRecertified':False,'issues':[]}
    if args.final:
        if missing:
            report.update(status='FAIL',issues=[{'check':'final-artifact-presence','detail':'Root final signal was supplied but required final artifacts are missing.'}])
        else:
            opening_hashes={rel(p):sha(p) for p in REQUIRED}
            try:
                audited=Auditor().run()
                report.update(status='PASS' if not audited.issues else 'FAIL',rootFinalSignalRequired=False,
                              completedChecks=audited.completed,issues=audited.issues,**audited.stats)
            except Exception as error:
                report.update(status='FAIL',issues=[{'check':'load-final-artifacts','error':type(error).__name__,
                                                     'detail':str(error).replace(str(REPO)+'/','')}])
            closing_hashes={rel(p):sha(p) for p in REQUIRED if p.is_file()}
            report['finalFileSHA256']=closing_hashes
            report['finalFilesStableDuringAudit']=opening_hashes==closing_hashes
            if opening_hashes!=closing_hashes:
                report['status']='FAIL'
                report['issues'].append({'check':'final-freeze-stability','detail':'One or more pinned final files changed during independent reading.'})
            report['auditorSHA256']=sha(Path(__file__))
            report['builderSHA256']=sha(HERE/'build_tracking.py')
            report['frozenPriorSHA256']={rel(PRIOR/'reconciliation.json'):sha(PRIOR/'reconciliation.json'),rel(PRIOR/PRIOR_BOOK):sha(PRIOR/PRIOR_BOOK)}
    else:
        report['note']='Auditor prepared. No final PASS is issued before root explicitly signals final artifacts.'
    (HERE/'final-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'missing':len(missing),'issues':report['issues']},ensure_ascii=False))
    return 0 if report['status'] in {'PASS','WAITING_FINAL_FILES'} else 1


if __name__=='__main__':
    raise SystemExit(main())
