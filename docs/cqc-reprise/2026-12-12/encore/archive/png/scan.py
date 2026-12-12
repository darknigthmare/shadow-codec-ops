"""Verify the remaining public PNG references once per immutable URL.
No files containing art are created, no credentials or lazy Git fetches.
"""
import argparse
import collections
import concurrent.futures
import csv
import hashlib
import io
import json
import re
import subprocess
import threading
import time
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
FIELD = HERE/'../../../field/archive'
BASE = 'https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'
SAMPLE = {('core__venom', 'cyborg'), ('core__snake', 'mgs3-camo-swamp')}
STOP = threading.Event()


def csvrows(path):
    with path.open(encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))


def inventory():
    first = {(m,r['uid'],r['costume']) for r in csvrows(HERE/'../next.csv')
             if r['missingFromGit']=='1' for m in r['modes'].split('+')}
    local = {r['sha256'] for r in csvrows(FIELD/'matches.csv')}
    sources = json.loads((FIELD/'sources.json').read_text())
    pins = {}
    for mode,u,c,path,sha,size in sources:
        if not path.endswith('.png') or sha in local:
            continue
        assert re.fullmatch(r'[0-9a-f]{40}/raw/[0-9a-f]{64}\.png',path)
        assert path.endswith('/'+sha+'.png')
        row=pins.setdefault(sha,dict(path=path,expected=size,pin=sha,first=False,owners=[]))
        assert row['path']==path and row['expected']==size
        row['first'] |= (mode,u,c) in first
        if [mode,u,c] not in row['owners']:
            row['owners'].append([mode,u,c])
    assert len(pins)==274
    return sorted(pins.values(),key=lambda r:(not r['first'],r['expected'],r['pin']))


def fetch(row):
    if STOP.is_set():
        return None,None
    sha=row['pin']
    size=row['expected']
    receipt={**row,'ok':False}
    try:
        # Keep header and body separate. The size cap also protects the
        # decoder if an unrelated response is returned at the public URL.
        with subprocess.Popen(['curl','--silent','--max-time','35','--max-filesize',str(size),
                               '--dump-header','/dev/stderr',BASE+row['path']],
                              stdout=subprocess.PIPE,stderr=subprocess.PIPE) as proc:
            h=hashlib.sha256()
            b=io.BytesIO()
            while True:
                chunk=proc.stdout.read(65536)
                if not chunk:
                    break
                if b.tell()+len(chunk)>size:
                    proc.kill()
                    break
                h.update(chunk)
                b.write(chunk)
            lines=proc.stderr.read().decode('iso-8859-1').splitlines()
            code=proc.wait()
        statuses=[int(s.split()[1]) for s in lines if s.startswith('HTTP/')]
        headers={k.lower():v.strip() for k,v in (s.split(':',1) for s in lines if ':' in s)}
        status=statuses[-1] if statuses else 0
        if status in (403,429):
            STOP.set()
        receipt.update(status=status,cors=headers.get('access-control-allow-origin')=='*',
                       bytes=b.tell(),sha256=h.hexdigest(),mime=headers.get('content-type'))
        if code or status!=200:
            raise ValueError(f'curl {code} HTTP {status}')
        if receipt['bytes']!=size or receipt['sha256']!=sha:
            raise ValueError('Wrong size or SHA-256')
        b.seek(0)
        with Image.open(b) as img:
            if img.format!='PNG' or img.width*img.height>25000000:
                raise ValueError('Invalid image')
            img.load()
            receipt.update(width=img.width,height=img.height,mode=img.mode,decoded=True)
        receipt['ok']=receipt['cors'] and receipt['mime'].split(';')[0]=='image/png'
        sample=any((u,c) in SAMPLE for _,u,c in row['owners'])
        return receipt,b.getvalue() if sample else None
    except Exception as exc:
        receipt['error']=str(exc)[:96]
        return receipt,None


def main(args):
    pins=inventory()
    out={'expected':len(pins),'first':sum(int(p['first']) for p in pins),'results':[]}
    print('Distinct priorities:',out['first'],'total:',len(pins),'bytes:',sum(p['expected']for p in pins),flush=True)
    if not args.read:
        return
    kept={}
    def save():
        results=out['results']
        results.sort(key=lambda r:(not r['first'],r['expected'],r['pin']))
        out.update(passed=sum(r['ok'] for r in results),verifiedBytes=sum(r['bytes']for r in results if r['ok']),
                   providerStop=STOP.is_set())
        (HERE/'checks.json').write_text(json.dumps(out,indent=2)+'\n')
        print('Checked',len(results),'passed',out['passed'],'stop',out['providerStop'],flush=True)

    def worker(p):
        try:
            return fetch(p)
        finally:
            if not STOP.is_set():
                time.sleep(0.10)

    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for priority in (True,False):
            group=[p for p in pins if p['first']==priority]
            for r,body in pool.map(worker,group):
                if not r:
                    continue
                out['results'].append(r)
                if not r['ok']:
                    print(r['path'],r.get('error'),flush=True)
                if body is not None:
                    kept[r['pin']]=body
                if len(out['results'])%20==0:
                    save()
            save()
            if STOP.is_set():
                break
    if args.combat and not STOP.is_set():
        # Two wardrobe choices share these bytes across both clients.
        packet=io.BytesIO()
        for sha,buf in sorted(kept.items()):
            packet.write((sha+' '+str(len(buf))+'\n').encode())
            packet.write(buf)
        subprocess.run(['node',str(HERE/'fight.mjs')],input=packet.getvalue(),check=True)


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--read',action='store_true',help='Read the pinned public PNG addresses')
    args.add_argument('--combat',action='store_true',help='Pass two sample choices in memory to browser QA')
    main(args.parse_args())
