"""Reconcile P45/P47 status, P50 source paths and the browser proof without fetching files."""
import csv
import hashlib
import json
import os
import subprocess
from collections import Counter
from pathlib import Path

OUT = Path(__file__).resolve().parent
REPO = OUT.parents[4]
DOCS = REPO / 'docs/cqc-reprise'
BEFORE = OUT.parent.parent / 'scale/archive'
COMMIT = 'c7e053d23055b65456700aba4abd68070d2c6077'
REFERENCE = 'ada904ada225842fb9d2ca95569c8e11f7be468a'
UID = 'pass19__fenrir_mgr'
KEY = (UID, 'cyborg')
pins = {}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read(path):
    raw = path.read_bytes()
    pins[path.relative_to(REPO).as_posix()] = sha(raw)
    return json.loads(raw.decode('utf-8-sig'))


def git_tree(commit):
    # Local tree entries only. Never fetch the absent blobs of a partial clone.
    out = subprocess.check_output(['git', 'ls-tree', '-r', commit], cwd=REPO,
                                  env={**os.environ, 'GIT_NO_LAZY_FETCH': '1'}).decode()
    return {path: meta.split()[2] for meta, path in (row.split('\t', 1) for row in out.splitlines())}


def git_id(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()


def save(file, value):
    (OUT / file).write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


baseline = read(BEFORE / 'summary.json')
with (BEFORE / 'queue.csv').open(encoding='utf-8-sig') as source:
    previous = list(csv.DictReader(source))
by_key = {(r['uid'], r['family']): r for r in previous}
assert len(by_key) == len(previous) == baseline['remaining'] == 2155
assert by_key[KEY]['action'] == 'CHECK_ORIGINAL'
p45 = read(DOCS / 'pass45/P45_EXHAUSTIVE_WARDROBE_MATRIX.json')
p45_six = read(DOCS / 'pass45/P45_SIXTY_CURRENT_TRACKING_PUBLIC_FINAL_V2.json')
p47 = read(DOCS / 'pass47/reprise-20261109/suivi-provisoire-v7/P47_CINQ_FAMILLES_ETAT_REEL_NOV9_PUBLIC_V7.json')
p50 = read(REPO / 'public/cqc/data/costume-archives-p50-20261210.json')
p50_by_id = {(r['uid'], r['costumeId']): r for r in p50['entries']}
hist45 = {(r['uid'], r['famille']): r for r in p45['familyRows']}
hist47 = {(r['uid'], r['famille']): r for r in p47['rows']}
assert by_key.keys() <= hist45.keys() | hist47.keys()
assert not any(hist45[k]['optionsNatives'] for k in by_key.keys() & hist45.keys())
assert [k for k in by_key if hist47.get(k, {}).get('sourceArt') == 'SANS_NOUVELLE_SOURCE_REQUISE'] == [KEY]
assert hist47[KEY]['statutInventaire'] == 'ORIGINAL_MECANIQUE_COUVRE_CHASSIS_QUALIFIE'
assert not hist47[KEY]['productionRequise']
original = p50_by_id[UID, 'original']
assert original['source']['kind'] == 'native-composite' and 'cyborg' in original['coversFamilies']
assert original['facing'] == 'right' and original['incarnation'] == 'MGR'

tree = git_tree(COMMIT)
pr36 = git_tree(REFERENCE)
prefix = f'https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/{COMMIT}/'
links = {}
for k, claim in by_key.items():
    if not claim['rightSHA256']:
        continue
    r = p50_by_id[k]
    assert r['family'] == k[1] and r['facing'] == 'right'
    assert r['incarnation'] == claim['incarnation']
    art = r['source']
    path = art['immutableURL'].removeprefix(prefix)
    assert path in tree and art['sha256'] == claim['rightSHA256'] == Path(path).stem
    assert art['immutableURL'] == claim['sourceURL']
    links[k] = tree[path]
assert len(links) == 2150

# Match the archived fixture to its immutable catalogue and the eight native
# files to both trees. A render's hash is never compared to a source atlas.
fixture = (OUT / 'fenrir-p50-original.png').read_bytes()
asset = original['source']
assert sha(fixture) == asset['sha256']
assert git_id(fixture) == tree[asset['immutableURL'].removeprefix(prefix)]
handoff = read(DOCS / 'pass40/recovery-20261022/editing-recovery/v1/files/machines-v2/fenrir/FINAL_LOCAL_HANDOFF_ACTUAL_V6.json')
live = read(OUT / 'fenrir-runtime.json')
assert live['uid'] == handoff['uid'] == UID and live['era'] == original['incarnation']
assert live['ready'] and live['approved'] and not live['errors'] and not live['sourcePixelsChanged']
assert live['match']['phase'] == 'fight' and live['match']['draws'] >= 24 and live['match']['loadingDraws'] == 0
assert live['match']['players'] == [dict(uid=UID, costume='original', face=face) for face in (1, -1)]
assert 'cyborg' not in live['options'] + live['available']
assert live['comparedPixels'] == asset['width'] * asset['height'] == 1048576
right, left = live['views']
assert (right['face'], left['face']) == (1, -1)
assert right['changedAgainstP50Right'] == 0 and left['changedAgainstP50Right'] > 0
assert right['rgbaSHA256'] == live['p50RightRGBA'] != left['rgbaSHA256']
files = {}
for path in sorted(pr36):
    if path.startswith(('public/cqc/src/cqc-pass40-fenrir-', 'public/cqc/assets/machines-pass40-fenrir/')):
        # The zombie route supersedes only the historical drawing adapter.
        binary = ((OUT / 'fenrir-p50-bridge.txt') if path.endswith('/cqc-pass40-fenrir-native-v1.js') else REPO / path).read_bytes()
        assert git_id(binary) == tree[path] == pr36[path]
        files[path] = {'gitBlob': tree[path], 'sha256': sha(binary)}
assert len(files) == 8
for view in live['views']:
    assert view['parts'] == 18 and view['rootReview'] == handoff['rootReview']['sha256']
    assert len(view['sources']) == 3
    for source in view['sources']:
        assert files['public/cqc/' + source['file']]['sha256'] == source['sha256']
evidence = dict(uid=UID, family='cyborg', incarnation='MGR', coveredBy='original', newOption=False,
                previous=by_key[KEY]['action'], originalRule=hist47[KEY]['statutInventaire'],
                p50Covers=original['coversFamilies'], catalogueURL=asset['immutableURL'],
                originalPNG=sha(fixture), originalBlob=git_id(fixture), nativeFiles=files,
                browser='fenrir-runtime.json', sourcePixelsChanged=False)
save('covered.json', evidence)

# A historical correction refusal is attached to its own job only.
# Keep the separate P50 right drawings, even if an earlier job was blocked.
campbell = read(DOCS / 'pass41/batch30-20261023/editing-recovery/v2/files/retro-five/roster50__campbell_mgs1/CORRECTION_REFUSED_ACTUAL_V1.json')
p42 = read(DOCS / 'pass42/batch30-20261023/excel/v6/ROOT_FINAL_INSTALLED_AND_PUBLISHED_PROGRESS_SNAPSHOT_ACTUAL_V3.json')
assert campbell['newPNGProduced'] is False and not campbell['runtimeAdmitted']
blocked = {(campbell['uid'], 'retro'): 'P41'}
for r in p42['held']:
    key = r['uid'], 'retro' if r['id'] == 'retro-msx' else r['id']
    if key in by_key:
        assert 'refusal' in r['reason']
        blocked[key] = 'P42'
priority = []
for k, row in by_key.items():
    if row['action'] != 'CHECK_OPPOSITE':
        continue
    assert row['status'] == 'drawn' and row['sourceKind'] == 'generated-atlas'
    assert not hist45.get(k, {}).get('optionsNatives')
    if k in blocked:
        assert hist45[k]['statutBaseline'] == 'HOLD_HISTORIQUE'
    priority.append(dict(uid=k[0], family=k[1], incarnation=row['incarnation'],
                         rightSHA256=row['rightSHA256'], rightGitBlob=links[k],
                         rect=json.loads(row['rect']), pivot=json.loads(row['pivot']),
                         historicalHold=blocked.get(k), reviewedPairFound=False))
assert len(priority) == 24 and len(blocked) == 3
save('priority.json', priority)

# The six P45 jobs have immutable source records, including full drawings,
# but none has an admission for any of the three combat modes.
archives = {row['sha256']: row for row in p45_six['archivedSources']}
held = {}
for r in p45_six['entries']:
    key = r['uid'], r['famille']
    if key not in by_key:
        continue
    assert all(r[mode].startswith('Non admis') for mode in ('versus', 'core', 'support'))
    assert len(r['sourceSHA256']) == r['currentSourcePNGCount'] == r['currentSourcesArchived']
    held[key] = dict(uid=key[0], family=key[1], incarnation=r['incarnation'], job=r['jobFile'],
                     jobSHA256=r['jobSHA256'], metadataSHA256=r['metadataSHA256'],
                     sourceStatus=r['sourceStatus'], artStatus=r['artStatus'],
                     vs=r['versus'], core=r['core'], support=r['support'],
                     sources=[archives[digest] for digest in r['sourceSHA256']])
assert len(held) == 6 and not (held.keys() & blocked.keys())
save('held-sources.json', list(held.values()))
queue = []
for k, prior in by_key.items():
    if k == KEY:
        continue
    row = {**prior, 'previousAction': prior['action'], 'rightGitBlob': links.get(k, '')}
    if k in blocked:
        row.update(action='HOLD_HISTORY', note=blocked[k] + ' · Ancienne correction refusée. Vue droite P50 conservée séparément.')
    elif k in held:
        row.update(action='HOLD_SOURCE', note='P45 · Sources conservées sans autorisation de combat. Vérifier la révision et les réserves du lot.')
    queue.append(row)
queue.sort(key=lambda r: (r['action'], r['family'], r['uid']))
with (OUT / 'queue.csv').open('w', newline='', encoding='utf-8-sig') as file:
    writer = csv.DictWriter(file, fieldnames=queue[0], lineterminator='\n')
    writer.writeheader()
    writer.writerows(queue)
save('summary.json', dict(pr36=REFERENCE, historicalCommit=COMMIT, before=len(previous),
    reviewedPriority=len(priority), prioritySourcePages=len({r['rightSHA256'] for r in priority}),
    priorCorrectionHolds=len(blocked), priorSourceHolds=len(held), sourcesWithHistoricalPins=sum(len(r['sources']) for r in held.values()),
    coveredByOriginal=1, newPlayableOptions=0, remaining=len(queue), rightRecordedAfter=len(links),
    remainingByFamily=Counter(r['family'] for r in queue), actions=Counter(r['action'] for r in queue),
    inputSHA256=pins))
