"""Cross-reference existing wardrobe hashes without materialising images.
Optional --headers sends one public HEAD per metadata commit, with no body.
"""
import argparse
import collections
import csv
import json
import os
import re
import subprocess
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[4]
FIELD = HERE / '../../field/archive'
GIT = dict(os.environ, GIT_NO_LAZY_FETCH='1')
BASE = 'https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'
SAMPLE = 'roster50__campbell_mg2'


def git(*args):
    return subprocess.run(['git', *args], cwd=REPO, env=GIT, capture_output=True, text=True)


def headers(path, expected):
    assert re.fullmatch(r'[0-9a-f]{40}/rootassets/assets/[a-zA-Z0-9_./-]+\.json', path)
    assert '..' not in path
    hit = subprocess.run(['curl', '--head', '--max-time', '10', '--silent', BASE + path],
                         capture_output=True, text=True)
    lines = hit.stdout.splitlines()
    codes = [int(s.split()[1]) for s in lines if s.startswith('HTTP/')]
    data = {s.split(':', 1)[0].lower(): s.split(':', 1)[1].strip() for s in lines if ':' in s}
    size = int(data.get('content-length', -1))
    return dict(path=path, status=codes[-1] if codes else None,
                cors=data.get('access-control-allow-origin') == '*',
                expected=expected, bytes=size, sameLength=size == expected)


def inspect(remote=False):
    with (FIELD/'matches.csv').open(encoding='utf-8-sig') as file:
        known = {r['sha256']:r['gitBlob'] for r in csv.DictReader(file)}
    records = json.loads((FIELD/'sources.json').read_text())
    refs = collections.defaultdict(list)
    pins = {}
    owners = collections.defaultdict(set)
    for mode, uid, costume, link, digest, size in records:
        if not link.endswith('.json'):
            continue
        ref,path = link.split('/',1)
        owners[digest].add((mode,uid,costume))
        if digest in pins:
            assert pins[digest]['path'] == link
            continue
        refs[ref].append((uid, costume, path, digest, size))
        pins[digest] = dict(path=link, size=size, sha256=digest, gitBlob=None, registeredBy=[])
    # An authenticated tree object proves the historical location. Only the
    # bytes after SHA-256 verification are admissible to the native loader.
    samples = []
    cached = 0
    for ref, batch in sorted(refs.items()):
        tree = git('ls-tree','-r',ref,'--','rootassets/assets')
        if tree.returncode == 0:
            blobs = {p:m.split()[2] for m,p in (s.split('\t',1) for s in tree.stdout.splitlines())}
            cached += 1
            for _,_,path,digest,_ in batch:
                pins[digest]['gitBlob'] = blobs.get(path)
        if remote:
            _,_,path,_,size=min(batch,key=lambda r:(r[0] != SAMPLE,r[4]))
            hit=headers(ref+'/'+path,size)
            samples.append(hit)
            if hit['status'] in (403,429):
                remote=False
    scripts = sorted((REPO/'public/cqc/src').glob('cqc-pass4*.js'))
    for script in scripts:
        content = script.read_bytes()
        for digest in pins:
            if digest.encode() in content:
                pins[digest]['registeredBy'].append(script.name)
    # Excel labels identify candidates, never directions or admission rights.
    # Do not execute macros/formulas, or follow hyperlinks.
    reports = []
    uid_pattern = re.compile(rb'[a-z0-9]+__[a-z0-9_]+')
    digest_pattern = re.compile(rb'[0-9a-f]{64}')
    files = git('ls-tree','-r','--name-only','42508a6a69d9ac20fadd1c11e4bb70f45eb5caa0',
                '--','docs/cqc-reprise').stdout.splitlines()
    uids = {r[1] for r in records}
    for path in files:
        if not path.endswith('.xlsx') or not (REPO/path).is_file():
            continue
        found = set()
        keys = set()
        with zipfile.ZipFile(REPO/path) as book:
            for name in book.namelist():
                if name.startswith(('xl/worksheets/', 'xl/sharedStrings')) and name.endswith('.xml'):
                    xml=book.read(name)
                    keys.update(k.decode() for k in uid_pattern.findall(xml) if k.decode() in uids)
                    found.update(h.decode() for h in digest_pattern.findall(xml) if h.decode() in pins)
        reports.append(dict(file=path, uidCount=len(keys), campbellMG2=SAMPLE in keys, metadataHashes=len(found)))
    for digest,entry in pins.items():
        entry['modes']=sorted(owners[digest])
    summary=dict(metadata=len(pins), commits=len(refs), trees=cached,
                 gitBlobReferences=sum(bool(r['gitBlob']) for r in pins.values()),
                 referencedInJS=sum(bool(r['registeredBy']) for r in pins.values()),
                 recoveredPNGs=len(known),
                 passes=collections.Counter(re.search(r'pass(\d+)',r['path'])[1] for r in pins.values()),
                 workbooks=reports, pinTable=sorted(pins.values(),key=lambda r:r['path']))
    (HERE/'paths.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
    print({k:v for k,v in summary.items() if k not in ('workbooks','pinTable')})
    if samples:
        (HERE/'headers.json').write_text(json.dumps(samples,indent=2)+'\n')
        print('HEAD',len(samples),'exact size + CORS',sum(h['status']==200 and h['sameLength'] and h['cors'] for h in samples))



def queue():
    with (FIELD/'batches.csv').open(encoding='utf-8-sig') as file:
        batches = {(r['mode'],r['uid'],r['costume']):r for r in csv.DictReader(file)}
    pins = json.loads((HERE/'paths.json').read_text())['pinTable']
    results = {r['pin']:r for r in json.loads((HERE/'metadata.json').read_text())['results']}
    previews = json.loads((HERE/'previews.json').read_text())['results']
    seen = {(r['pin'],r['mode']):r['ok'] for r in previews}
    rows = []
    for p in pins:
        r = results.get(p['sha256'], {})
        groups = [batches[tuple(k)] for k in p['modes']]
        pages = {(int(b['png']),int(b['pngInGit'])) for b in groups}
        assert len(pages)==1 and len({(uid,costume) for _,uid,costume in p['modes']})==1
        total,available = pages.pop()
        _,uid,costume = p['modes'][0]
        if not r.get('ok'):
            status = 'CHECK_METADATA'
        elif all(seen.get((p['sha256'],k[0])) for k in p['modes']):
            status = 'PREVIEW_CONFIRMED'
        elif total==available:
            status = 'TEST_WITH_GIT_PNG'
        else:
            status = 'NEEDS_EXTERNAL_PNG'
        rows.append(dict(status=status,uid=uid,costume=costume,modes='+'.join(k[0] for k in p['modes']),
                         png=total,pngInGit=available,missingFromGit=total-available,
                         metadataBytes=p['size'],sha256=p['sha256'],url=BASE+p['path']))
    rows.sort(key=lambda r:(r['missingFromGit'],r['metadataBytes'],r['uid']))
    with (HERE/'next.csv').open('w',encoding='utf-8-sig',newline='') as out:
        writer=csv.DictWriter(out,fieldnames=rows[0].keys(),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)
    print(collections.Counter(r['status'] for r in rows))


if __name__ == '__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--headers',action='store_true')
    args.add_argument('--queue',action='store_true',help='Only join existing verification receipts')
    opts=args.parse_args()
    if opts.queue:
        queue()
    else:
        inspect(opts.headers)
