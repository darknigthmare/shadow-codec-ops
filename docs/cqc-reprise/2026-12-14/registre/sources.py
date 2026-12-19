"""Cache only the immutable Versus references from the 12 December source table.
Temporary storage only. The game continues to use its own loader and pins.
"""
import csv
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import re
from subprocess import run
import sys
from tempfile import NamedTemporaryFile

HERE=Path(__file__).resolve().parent
FIELD=HERE/'../../2026-12-12/field/archive'
BASE='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'


def references():
    pins={}
    for mode,uid,skin,path,sha,size in json.loads((FIELD/'sources.json').read_text()):
        if mode!='versus':
            continue
        if path.endswith('.png'):
            assert re.fullmatch('[a-f0-9]{40}/raw/'+sha+r'\.png',path)
        else:
            assert re.fullmatch(r'[a-f0-9]{40}/rootassets/assets/combat-costumes-pass4[0-6]/[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+/metadata-[a-zA-Z0-9_-]+\.json',path)
            assert path.split('/')[-3:-1]==[uid,skin]
        assert re.fullmatch('[a-f0-9]{64}',sha) and 0<size<16_000_000
        assert pins.setdefault(path,(sha,size))==(sha,size)
    return pins


def download(cache):
    with (FIELD/'matches.csv').open(encoding='utf-8-sig') as f:
        local={r['sha256']:r['gitBlob'] for r in csv.DictReader(f)}
    pins=references()
    def fetch(path):
        sha,size=pins[path]
        dest=cache/sha
        if dest.exists() and sha256(dest.read_bytes()).hexdigest()==sha:
            return
        buf=None
        if sha in local:
            blob=local[sha]
            assert re.fullmatch('[a-f0-9]{40}',blob)
            res=run(['git','--no-lazy-fetch','cat-file','blob',blob],cwd=HERE,capture_output=True)
            if not res.returncode:
                buf=res.stdout
        if buf is None:
            res=run(['curl','--silent','--fail','--compressed','--max-time','45','--max-filesize',str(size),BASE+path],capture_output=True)
            if res.returncode:
                raise ValueError(f'HTTP indisponible pour {sha} (curl {res.returncode})')
            buf=res.stdout
        assert len(buf)==size and sha256(buf).hexdigest()==sha,path
        with NamedTemporaryFile(dir=cache,delete=False) as temp:
            temp.write(buf)
        Path(temp.name).replace(dest)
    with ThreadPoolExecutor(max_workers=3) as pool:
        for i,_ in enumerate(pool.map(fetch,pins),1):
            if i%100==0 or i==len(pins):
                print(i,'/',len(pins),flush=True)


if __name__=='__main__':
    download(Path(sys.argv[1]))
