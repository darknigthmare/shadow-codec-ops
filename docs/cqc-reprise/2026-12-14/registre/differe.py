"""Capture deferred outfits in isolated Chromium sessions and join the verified pages."""
import argparse
import json
import mmap
from pathlib import Path
from subprocess import run
from tempfile import NamedTemporaryFile

from sources import HERE

STEP=54
TOTAL=322
OFFSETS=range(0,TOTAL,STEP)


def chunk(path):
    with path.open('rb') as inp,mmap.mmap(inp.fileno(),0,access=mmap.ACCESS_READ) as raw:
        begin,end=raw.find(b',"frames":['),raw.rfind(b',"errors":[')
        assert 0<begin<end and raw[end-1]==93,path
        data=json.loads(raw[:begin]+raw[end:])
        assert not data['errors'],data['errors'][:2]
        return data,raw[begin+len(b',"frames":['):end-1]


def join(cache):
    target=cache/'differe.json'
    common=None
    rows=[]
    size=0
    blocks=[]
    for offset in OFFSETS:
        data,body=chunk(cache/f'differe.{offset}.json')
        batch=data.pop('rows')
        if common is None:
            common=data
            order=[(u,i) for u,i,k in common['all'] if k=='differe']
            assert len(order)==len(set(order))==TOTAL
        assert data==common,'Les catalogues ou les partitions ont changé depuis le premier lot.'
        assert [(r['uid'],r['id']) for r in batch]==order[offset:offset+STEP]
        assert all(r['type']=='differe' for r in batch)
        n=len(json.loads(b'['+body+b']'))
        seen=set()
        for row in batch:
            for face in row.get('dirs',[]):
                if not face:
                    continue
                for field in ('actions','moves','cues'):
                    for track,cells in face[field].items():
                        assert all(0<=i<n for i in cells),(offset,row['uid'],track)
                        if field=='actions':
                            seen.update(cells)
                        face[field][track]=[i+size for i in cells]
                for command in face['phases'].values():
                    for runs in command.values():
                        for pair in runs:
                            assert 0<=pair[0]<n and pair[1]>0
                            pair[0]+=size
        assert seen==set(range(n)),offset
        size+=n
        if n:
            blocks.append(body)
        rows.extend(batch)
    assert len(rows)==TOTAL
    header={k:common[k] for k in ('all','scores','durations')}
    header['rows']=rows
    with NamedTemporaryFile(dir=cache,delete=False) as fp:
        fp.write(json.dumps(header,ensure_ascii=False,separators=(',',':')).encode()[:-1])
        fp.write(b',"frames":[')
        for i,block in enumerate(blocks):
            if i:
                fp.write(b',')
            fp.write(block)
        fp.write(b'],"errors":[]}')
    Path(fp.name).replace(target)
    print(len(rows),'choix à la demande,',len(OFFSETS),'lots,',size,'cellules avant comparaison',flush=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('cache',type=Path)
    parser.add_argument('--lots',nargs='*',type=int,choices=range(1,len(OFFSETS)+1),
                        help='Rejouer seulement ces lots et conserver les autres dans le cache courant.')
    args=parser.parse_args()
    for number,offset in enumerate(OFFSETS,1):
        if args.lots is not None and number not in args.lots:
            continue
        print('Lot',number,'sur',len(OFFSETS),flush=True)
        run(['node',HERE/'capture.mjs',args.cache.resolve(),'differe',str(offset),str(STEP)],check=True)
    join(args.cache)


if __name__=='__main__':
    main()
