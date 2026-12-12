"""Reconcile pending LOT4 costume cells against P50 and the local admissions."""
import csv
import gzip
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path

OUT = Path(__file__).resolve().parent
REPO = OUT.parents[4]
CQC = REPO / 'public/cqc'
DOCS = REPO / 'docs/cqc-reprise'
BEFORE = DOCS / '2026-12-10/cyborg20'
PINS = {}


def read(path):
    raw = path.read_bytes()
    PINS[str(path.relative_to(REPO))] = hashlib.sha256(raw).hexdigest()
    return json.loads(raw.decode('utf-8-sig'))


def verify(path, expected):
    sha = hashlib.sha256(path.read_bytes()).hexdigest()
    assert sha == expected, path
    return sha


def save(name, value):
    (OUT / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def format_key(key):
    return ':'.join(key)


def collect(runtime):
    occurrences = Counter()
    families = set()
    aliases = {'retro-msx': 'retro', 'pw-tuxedo': 'tuxedo', 'mgs3-tuxedo': 'tuxedo',
               'mgs4-nextgen': 'nextgen'}
    for row in runtime['rows']:
        for option in row['options'] + row['available']:
            uid, costume = row['uid'], option['id']
            if costume == 'original':
                continue
            occurrences[(uid, costume)] += 1
            family = option.get('family') or aliases.get(costume, costume)
            families.add((uid, family))
    return occurrences, families


rec = read(BEFORE / 'tracking/reconciliation.json')
web = read(CQC / 'data/costume-archives-p50-20261210.json')
p50 = {(r['uid'], r['costumeId']): r for r in web['entries']}
assert len(p50) == len(web['entries']) == 3369
pending_states = {'archived_right_pose_requires_review_and_authored_opposite_view',
                  'historical_generation_guard_requires_explicit_disposition',
                  'historical_original_composite_coverage_requires_current_confirmation'}
pending = {(r['uid'], r['family']): r for r in rec['originalCells'] if r['reconciledState'] in pending_states}
assert len(pending) == 2159
snapshots = {}
for scope, entries in [('standard', 'existingRuntimeOptions'), ('optin', 'optInRuntimeOptions')]:
    snapshot = read(BEFORE / ('qa-browser/final-' + scope + '-runtime.json'))
    options, families = collect(snapshot)
    assert set(options) == {(row['uid'], row['id']) for row in rec[entries]}
    assert not families.intersection(pending)
    snapshots[scope] = {'profiles': len(snapshot['rows']), 'uniqueOptionsBefore': len(options),
                        'duplicateRegistryKeys': sorted(format_key(k) for k, n in options.items() if n > 1),
                        'pendingCellsAlreadyAvailable': 0}

poses, groups, official = {}, defaultdict(list), defaultdict(list)
for r in rec['archivedPoseEntries']:
    uid, family, costume = r['uid'], r['family'], r['costumeId']
    key = uid, family
    if family == 'canonical' and any(t in costume for t in ('tuxedo', 'smoking')) and (uid, 'tuxedo') in pending:
        official[uid, 'tuxedo'].append(costume)
    if key not in pending:
        continue
    assert key not in poses
    item = p50[uid, costume]
    assert item['family'] == family and item['incarnation'] == r['incarnation']
    assert item['facing'] == r['facing'] == 'right'
    assert (item.get('source') or {}).get('sha256') == r['sourceSHA256']
    for field in ('pivot', 'rect'):
        assert (item.get('frame') or {}).get(field) == r['frame'].get(field)
    if r['hasSource']:
        assert [r['sourceSHA256']] == pending[key]['archiveSourceSHA256']
        groups[(r['sourceSHA256'], tuple(r['frame']['rect']))].append(key)
    poses[key] = r
assert len(poses) == 2158 and len(groups) == 2147
collisions = {format_key(k): [format_key(v) for v in group if v != k]
              for group in groups.values() if len(group) > 1 for k in group}
assert len(collisions) == 14

# Historical raw art is not a selectable costume. A candidate also needs
# metadata, admission for the route, both ready directions and a combat check.
old = read(OUT / 'source-P48_ETAT_REEL_PUBLIC_V9.json')
raw = defaultdict(list)
with gzip.open(OUT / 'source-P48_RAW36_SOURCE_PUBLIC_V9.csv.gz', 'rt', encoding='utf-8-sig') as source:
    for row in csv.DictReader(source):
        raw[row['UID'], row['Variante']].append(row)
p48 = {(row['uid'], row['famille']): row for row in old['rows']}
candidates = {k for k, row in p48.items() if row['candidateRuntime5']}
assert len(candidates) == 5
zombies = read(OUT / 'zombies-runtime.json')
assert zombies['status'] == 'PASS' and not zombies['pageErrors']
admitted = {}
for uid in zombies['pairs']:
    key = uid, 'zombie'
    assert key in candidates and key in pending and p48[key]['runtimeGit']
    archive = poses[key]
    assert archive['sourceKind'] == 'native-frame' and not archive['generationGuard']
    runtime = read(CQC / 'assets/combat-costumes-pass48' / uid / 'zombie/metadata-v1.json')
    assert runtime['uid'] == uid and runtime['id'] == 'zombie'
    sprite = runtime['option']['sprite']
    assert sprite['review']['status'] == 'approved' and sprite['mirror'] is False
    views = {}
    for trial in zombies['rounds']:
        picked = next(s for s in trial['selections'] if s['uid'] == uid)
        slot = picked['slot']
        actor = trial['combat']['players'][slot]
        assert actor['uid'] == uid and actor['costume'] == picked['chosen'] == 'zombie'
        assert actor['owned'] and actor['ready'] and actor['originalProfile']
        assert trial['combat']['phase'] == 'fight'
        face = 'right' if slot == 0 else 'left'
        frame = sprite['actions' if slot == 0 else 'oppositeActions']['idle']['frames'][0]
        assert all(frame[field] == picked[field] for field in ('file', 'sha256', 'rect', 'pivot'))
        digest = verify(CQC / frame['file'], frame['sha256'])
        assert any(row['Sens'] == face.upper() and row['SHA256 PNG brut'] == digest for row in raw[key])
        if slot == 0:
            assert digest == archive['sourceSHA256']
            assert all(frame[field] == archive['frame'][field] for field in ('rect', 'pivot'))
        views[face] = {field: frame[field] for field in ('file', 'sha256', 'rect', 'pivot')}
    assert set(views) == {'left', 'right'}
    admitted[key] = dict(uid=uid, family='zombie', costumeId='zombie', scope=['versus'],
                         evidence='P48 native SHA256, right rect and pivot identical to P50. Both P48 source views loaded in Versus.',
                         views=views, proof='zombies-runtime.json')
assert candidates.intersection(pending) == set(admitted)

initial = read(OUT / 'machines-initial.json')
final = read(OUT / 'machines-final.json')
vs = 'modules/unified-versus-v055.html'
assert set(final) == set(initial) == {vs, 'modules/core-v032.html'}
for route, live in final.items():
    assert initial[route]['phase'] == 'failed' and not initial[route]['publiclySelectable']
    assert live['phase'] == 'ready' and live['publiclySelectable'] and not live['error']
    assert live['pins'] == final[vs]['pins']
contract = final[vs]['pins']['contract']
verify(CQC / contract['path'], contract['sha256'])
v2 = read(CQC / contract['path'])
verify(CQC / initial[vs]['pins']['contract']['path'], v2['legacySourceContractSHA256'])
for pin in final[vs]['pins']['descriptors']:
    uid = pin['uid']
    key = uid, 'retro'
    archive = poses[key]
    assert key in pending and archive['sourceKind'] == 'existing-archived-frame'
    assert archive['incarnation'] == 'MGS4' and not archive['generationGuard']
    assert 'recomposée depuis le graphe' in p50[uid, 'retro']['note']
    verify(CQC / pin['path'], pin['sha256'])
    data = read(CQC / pin['path'])
    legacy = next(p for p in initial[vs]['pins']['descriptors'] if p['uid'] == uid)
    assert legacy['sha256'] == data['previousDescriptorSHA256']
    verify(CQC / legacy['path'], legacy['sha256'])
    before = read(CQC / legacy['path'])
    assert data['uid'] == uid == before['uid'] and data['PNGPixelEdits'] is False
    for option in [before['option'], data['option']]:
        assert option['family'] == 'retro' and option['id'] == 'retro-msx'
        assert option['provenance']['sourceUID'] == option['machineParts']['sourceUID'] == uid
    parts = data['option']['machineParts']
    assert parts['sourceContractSHA256'] == contract['sha256']
    assert next(row for row in v2['rows'] if row['uid'] == uid)['identity']['game'] == 'MGS4'
    views = {}
    for camera in parts['cameras']:
        face = camera['face']
        old_cam = next(c for c in before['option']['machineParts']['cameras'] if c['face'] == face)
        assert camera['sources'] == old_cam['sources']
        for src in camera['sources']:
            verify(CQC / src['file'], src['sha256'])
        for live in final.values():
            check = next(c for c in live['comparisons'] if (c['uid'], c['face']) == (uid, face))
            assert check['changes'] == 0 and check['exposed'] and check['rig'] == camera['sourceRigID']
        views['right' if face == 1 else 'left'] = camera['sources']
    assert set(views) == {'left', 'right'}
    admitted[key] = dict(uid=uid, family='retro', costumeId='retro-msx', scope=['core', 'versus'],
                         evidence='P21 same MGS4 UID, family, both source atlases and reviewed contract lineage. P50 right image is a derived render, not an atlas digest.',
                         views=views, descriptor=pin, contract=contract, proof='machines-final.json')
assert len(admitted) == 4
for key, data in admitted.items():
    data['historicalRightSHA256'] = poses[key]['sourceSHA256']
    data['historicalState'] = pending[key]['reconciledState']
    data['incarnation'] = poses[key]['incarnation']
save('admissions.json', list(admitted.values()))

fatman = next(row for row in read(DOCS / 'pass28/NEXT_NATIVE_ART_LOT.json')['nextPrivateCostumes']
              if row['uid'] == 'core__fatman' and row['id'] == 'tuxedo')
holds = {('core__fatman', 'tuxedo'): fatman['status'],
         ('core__fatman', 'zombie'): p48['core__fatman', 'zombie']['blocage']}
guards = [{'uid': r['uid'], 'costumeId': r['costumeId'], 'family': r['family'],
           'pending': (r['uid'], r['family']) in pending, 'guard': r['generationGuard'],
           'rightRecorded': r['hasSource']} for r in rec['historicalGuards']]
assert len(guards) == 11 and sum(g['pending'] for g in guards) == 5
save('reservations.json', {
    'p50HistoricalGuards': guards,
    'p48RawOnly': [{'uid': k[0], 'family': k[1], 'inPending': k in pending,
                   'preferred': row['versionsPreferees'], 'block': row['blocage'], 'state': row['etat']}
                   for k, row in p48.items() if row['paireDessinee'] and not row['candidateRuntime5']],
    'fatmanTuxedo': holds['core__fatman', 'tuxedo'],
    'sameFrameDifferentUID': collisions,
    'potentialOfficialOverlap': {format_key(k): v for k, v in official.items()},
    'fenrir': {'historicalClaim': pending['pass19__fenrir_mgr', 'cyborg']['sameIncarnationOriginalCoverage'],
               'observedOriginal': final[vs]['fenrir'], 'newCostumeAdmitted': False}
})
queue = []
for k in sorted(set(pending).difference(admitted)):
    uid, family = k
    pose = poses.get(k, {})
    frame = pose.get('frame', {})
    guard = pose.get('generationGuard') or {}
    name = format_key(k)
    reason = ''
    if guard:
        decision, reason = 'HOLD_GUARD', guard['scope']
    elif k in holds:
        decision, reason = 'HOLD_ART', holds[k]
    elif not pose:
        assert k == ('pass19__fenrir_mgr', 'cyborg')
        decision = 'CHECK_ORIGINAL'
        reason = 'Vérifier si le modèle articulé d’origine couvre cette demande historique.'
    elif name in collisions:
        decision = 'CHECK_IDENTITY'
        reason = 'Même région source pour un autre identifiant. Examiner séparément chaque incarnation.'
    elif k in official:
        decision = 'CHECK_OFFICIAL'
        reason = 'Comparer les entrées officielles de la même incarnation avant admission.'
    elif pose['archiveStatus'] == 'drawn':
        decision = 'CHECK_OPPOSITE'
        reason = 'Retrouver une vue gauche native distincte et vérifier les deux vues.'
    else:
        decision = 'CHECK_RIGHT'
        reason = 'Examiner la vue droite et ses ancrages avant la recherche de la vue gauche.'
    queue.append(dict(uid=uid, family=family, name=pending[k]['name'], incarnation=pose.get('incarnation', ''),
                      action=decision, note=reason, status=pose.get('archiveStatus'),
                      sourceKind=pose.get('sourceKind'), rightSHA256=pose.get('sourceSHA256'),
                      rect=frame.get('rect'), pivot=frame.get('pivot'), clipVertices=pose.get('clipPolygonVertices'),
                      sourceURL=pose.get('sourceURL'), sharedWith=','.join(collisions.get(name, [])),
                      sameUIDOfficial=','.join(official.get(k, []))))
queue.sort(key=lambda r: (r['action'], r['family'], r['uid']))
with (OUT / 'queue.csv').open('w', newline='', encoding='utf-8-sig') as file:
    writer = csv.DictWriter(file, fieldnames=queue[0], lineterminator='\n')
    writer.writeheader()
    writer.writerows(queue)
assert len(queue) == 2155 and sum(bool(q['rightSHA256']) for q in queue) == 2150
for scope, snapshot in snapshots.items():
    snapshot['expectedUniqueOptionsAfter'] = snapshot['uniqueOptionsBefore'] + len(admitted)
summary = dict(snapshot='2026-12-10/cyborg20', snapshots=snapshots, before=len(pending),
               rightRecordedBefore=sum(map(len, groups.values())), rightDistinctPages=len({k[0] for k in groups}),
               rightDistinctRegions=len(groups), sharedRegions=sum(len(v) > 1 for v in groups.values()),
               p50GuardCount=len(guards), pendingGuards=sum(g['pending'] for g in guards),
               provisionalOriginalStylesUnchanged=rec['summary']['provisionalOriginalStyleCellsRetained'],
               admitted=len(admitted), admittedByFamily=Counter(k[1] for k in admitted),
               remaining=len(queue), rightRecordedAfter=sum(bool(q['rightSHA256']) for q in queue),
               remainingByFamily=Counter(q['family'] for q in queue),
               actions=Counter(q['action'] for q in queue), inputSHA256=PINS)
save('summary.json', summary)
print(json.dumps({k: v for k, v in summary.items() if k != 'inputSHA256'}, ensure_ascii=False))
