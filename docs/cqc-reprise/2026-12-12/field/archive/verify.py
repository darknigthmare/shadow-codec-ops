"""Verify native costume evidence without networking or copying artwork."""
from collections import Counter, defaultdict
from pathlib import Path
import argparse
import csv
import gzip
import hashlib
import json
import os
import subprocess
import zipfile

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[4]
QUEUE = HERE / '../../kinetics/archive/queue.csv'
ENV = dict(os.environ, GIT_NO_LAZY_FETCH='1')
LIBRARY = REPO / 'public/cqc/src/cqc-pass19-native-wardrobe-library.js'


def git(*args):
    return subprocess.check_output(['git', *args], cwd=REPO, env=ENV)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read(name):
    return json.loads((HERE / name).read_text())


def store(name, data):
    (HERE / name).write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')


def table(name, header, records):
    with (HERE / name).open('w', encoding='utf-8-sig', newline='') as stream:
        writer = csv.writer(stream, lineterminator='\n')
        writer.writerow(header)
        writer.writerows(records)


def queue():
    with QUEUE.open(encoding='utf-8-sig') as file:
        return list(csv.DictReader(file))


def tracked(lengths):
    # Initially filter by exact length. A path or file name never proves a match.
    found = defaultdict(list)
    tree = defaultdict(list)
    entries = git('ls-files', '-s', '-z', '*.png', '*.json', '*.gz', '*.zip').decode()
    for line in entries.split('\0'):
        if not line:
            continue
        meta, name = line.split('\t', 1)
        file = REPO / name
        if not file.is_file() or file.is_symlink():
            continue
        if file.suffix == '.png':
            tree[meta.split()[1]].append(name)
        if file.stat().st_size in lengths:
            digest = sha(file.read_bytes())
            if digest in lengths[file.stat().st_size]:
                found[digest].append(name)
        if file.suffix == '.gz':
            with file.open('rb') as archive:
                archive.seek(-4, 2)
                size = int.from_bytes(archive.read(4), 'little')
            if size in lengths:
                with gzip.open(file) as archive:
                    digest = sha(archive.read(size+1))
                if digest in lengths[size]:
                    found[digest].append(name)
        if file.suffix == '.zip':
            with zipfile.ZipFile(file) as archive:
                for info in archive.infolist():
                    if info.file_size in lengths:
                        digest = sha(archive.read(info))
                        if digest in lengths[info.file_size]:
                            found[digest].append(name+'#'+info.filename)
    return found, tree


def archived(lengths, right):
    # In a partial clone, inspect only objects physically available. No writes
    # to the object store. The reader retains at most one candidate at a time.
    rows = git('cat-file', '--batch-all-objects', '--unordered',
               '--batch-check=%(objectname) %(objecttype) %(objectsize)').decode()
    sizes = {oid: int(size) for oid, kind, size in (line.split() for line in rows.splitlines())
             if kind == 'blob' and (int(size) in lengths or oid in right)}
    found = {}
    seen = {}
    with subprocess.Popen(['git', 'cat-file', '--batch'], cwd=REPO, env=ENV,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE) as reader:
        for oid in sorted(sizes):
            reader.stdin.write((oid+'\n').encode())
            reader.stdin.flush()
            checked, kind, length = reader.stdout.readline().decode().split()
            assert checked == oid and int(length) == sizes[oid] and kind == 'blob'
            digest = sha(reader.stdout.read(int(length)))
            assert reader.stdout.read(1) == b'\n'
            if oid in right:
                assert right[oid] == digest
                seen[digest] = oid
            if digest in lengths.get(int(length), ()):
                found[digest] = oid
        reader.stdin.close()
        assert reader.wait() == 0
    return found, seen


def scan():
    current = read('catalogue.json')
    assert current['failures'] == []
    keys = current['keys']
    assert len(keys) == len({tuple(row[:3]) for row in keys})
    assert sha(LIBRARY.read_bytes()) == read('after.json')['sourceSHA256']
    bindings = {(row[1], row[3]) for row in keys}
    missing = queue()
    poses = {r['rightGitBlob']: r['rightSHA256'] for r in missing if r['rightGitBlob']}
    source = read('sources.json')
    lengths = defaultdict(set)
    per_option = defaultdict(set)
    files = {}
    for mode, uid, costume, pinned, digest, size in source:
        assert len(pinned.split('/', 1)[0]) == 40
        lengths[size].add(digest)
        per_option[mode, uid, costume].add(digest)
        files[digest] = (size, Path(pinned).suffix)
    matched, tree = tracked(lengths)
    objects, saved = archived(lengths, poses)
    proofs = set(matched) | set(objects)
    public = {d for d, paths in matched.items() if any(p.startswith('public/cqc/') for p in paths)}
    dependencies = []
    for key, digests in sorted(per_option.items()):
        metadata = {s for s in digests if files[s][1] == '.json'}
        png = digests - metadata
        dependencies.append([*key, len(png), len(png & proofs), len(png & public),
                             len(metadata), len(metadata & proofs), int(digests <= proofs)])
    table('batches.csv', ['mode','uid','costume','png','pngInGit','pngInPublic',
                          'externalMetadata','metadataInGit','allExternalBytesFound'], dependencies)
    table('matches.csv', ['sha256','bytes','gitBlob','trackedPaths'],
          ([s, files[s][0], objects.get(s,''), '|'.join(matched.get(s,()))] for s in sorted(proofs)))
    table('poses.csv', ['sha256','gitBlob','requests','cached','trackedPaths'],
          ([digest, oid, sum(r['rightGitBlob'] == oid for r in missing), int(digest in saved),
            '|'.join(tree.get(oid,()))] for oid,digest in sorted(poses.items())))
    summary = {
        'input': {'queueSHA256': sha(QUEUE.read_bytes()), 'catalogueSHA256': sha((HERE/'catalogue.json').read_bytes()),
                  'sourcesSHA256': sha((HERE/'sources.json').read_bytes())},
        'modes': {}, 'checkedLocal': {k:current[k] for k in ('localPNGFiles','localMetadataFiles','checkedBytes')},
        'external': {'distinctHashes': len(files), 'filesByType': Counter(ext for size,ext in files.values()),
                     'trackedExact': len(matched), 'trackedPublic': len(public), 'cachedOrTrackedExact': len(proofs),
                     'metadataFound': sum(files[k][1] == '.json' for k in proofs),
                     'allExternalBytesFound': sum(row[8] for row in dependencies)},
        'missing': {'requests': len(missing), 'rightRecords': sum(bool(r['rightGitBlob']) for r in missing),
                    'pages': len(poses), 'trackedPages': len(set(poses) & tree.keys()), 'cachedPages': len(saved),
                    'cachedRightRequests': sum(r['rightSHA256'] in saved for r in missing),
                    'exactUIDFamilyHits': [r['uid']+':'+r['family'] for r in missing if (r['uid'],r['family']) in bindings]},
    }
    for mode in ('versus','core'):
        records = [r for r in keys if r[0] == mode]
        dormant = [r for r in records if r[6] == 'index' and not r[4]]
        assert all(r[5] and r[9] for r in dormant)
        assert all(r[4] or r[5] for r in records)
        summary['modes'][mode] = {
            'controls': len(records), 'onDemandOnly': len(dormant),
            'onDemandLocal': sum(r[8] == 0 for r in dormant), 'onDemandExternal': sum(r[8] > 0 for r in dormant),
            'allExternalPNGsFound': sum(r[3] == r[4] and r[0] == mode for r in dependencies),
            'onDemandByFamily': Counter(r[3] for r in dormant)}
    store('summary.json', summary)
    print(json.dumps(summary, indent=2))


def lookup(uid):
    def rows(name):
        with (HERE / name).open(encoding='utf-8-sig') as f:
            return list(csv.DictReader(f))
    evidence = {r['sha256']:r for r in rows('matches.csv')}
    pages = {r['sha256']:r for r in rows('poses.csv')}
    selected = {'uid': uid, 'registered': [r for r in read('catalogue.json')['keys'] if r[1] == uid],
                'stillOpen': [{**r,'page':pages.get(r['rightSHA256'])} for r in queue() if r['uid']==uid], 'dependencies': []}
    for mode, who, costume, path, digest, size in read('sources.json'):
        if who == uid:
            selected['dependencies'].append(dict(mode=mode, costume=costume, path=path, sha256=digest,
                                                  evidence=evidence.get(digest)))
    print(json.dumps(selected, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--uid', help='show one fighter from the existing evidence, without scanning Git')
    opt = parser.parse_args()
    lookup(opt.uid) if opt.uid else scan()
