"""Check source files and exact equality of visible cells before and after horizontal reversal."""
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from hashlib import sha256
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw
from sources import HERE

ROOT=(HERE.parents[3]/'public/cqc').resolve()


def inspect(job):
    filename,items=job
    src=Path(filename)
    sha=sha256(src.read_bytes()).hexdigest()
    for key,digest,_,_ in items:
        if digest:
            assert digest==sha,(key,src,digest,sha)
    if all(rect is None for _,_,rect,_ in items):
        return sha,{}
    with Image.open(src) as png:
        assert png.format=='PNG',src
        im=png.convert('RGBA')
    out={}
    for key,digest,rect,clip in items:
        if rect is None:
            continue
        x,y,w,h=rect
        assert min(x,y)>=0 and min(w,h)>0 and x+w<=im.width and y+h<=im.height,(key,rect,src)
        crop=im.crop((x,y,x+w,y+h))
        if clip:
            mask=Image.new('L',crop.size,255)
            ImageDraw.Draw(mask).polygon([(a*w,b*h) for a,b in clip],fill=0)
            crop.paste((0,0,0,0),mask=mask)
        alpha=crop.getchannel('A')
        bounds=alpha.getbbox()
        assert bounds,(key,src,'invisible')
        # Transparent margins, hidden colours, pivots and exact horizontal reflections do not make new tiles.
        tile=crop.crop(bounds)
        tile.paste((0,0,0,0),mask=tile.getchannel('A').point([255]+[0]*255))
        def hash_tile(pic):
            return sha256(str(pic.size).encode()+pic.tobytes()).hexdigest()
        out[key]=[hash_tile(tile),hash_tile(tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT))]
    return sha,out


def descriptor(frame):
    return sha256(json.dumps(frame,separators=(',',':')).encode()).digest()


def previous(cache,mode):
    raw=(cache/(mode+'.json')).read_bytes()
    pixels=json.loads((cache/(mode+'-pixels.json')).read_bytes())
    assert sha256(raw).hexdigest()==pixels['catalogue']
    result=json.loads(raw)
    assert not result['errors']
    return {descriptor(frame):pair for frame,pair in zip(result['frames'],pixels['keys'],strict=True)
            if frame[1]}


def check(cache,mode,reuse=None):
    prior=previous(reuse,mode) if reuse else {}
    data=(cache/(mode+'.json')).read_bytes()
    catalogue=sha256(data).hexdigest()
    result=json.loads(data)
    del data
    assert not result['errors']
    jobs=defaultdict(list)
    def add(key,file,sha,rect=None,clip=None):
        path=(ROOT/file).resolve()
        assert ROOT in path.parents and path.suffix=='.png'
        if not path.exists() or (sha and (cache/sha).is_file() and mode=='differe'):
            assert mode=='differe' and sha and (cache/sha).is_file(),(key,file)
            path=cache/sha
        jobs[str(path)].append([key,sha,rect,clip])
    keys=[None]*len(result['frames'])
    for i,frame in enumerate(result['frames']):
        if prior and frame[1]:
            keys[i]=prior.get(descriptor(frame))
        if keys[i]:
            # Still verify the PNG bytes. Only reuse identical SHA, rectangle and clipping mask.
            add(i,*frame[:2])
        else:
            add(i,*frame)
    if prior:
        print(sum(map(bool,keys)),'cellules identiques,',keys.count(None),'à décoder de nouveau',flush=True)
    for row in result['rows']:
        for file,sha in row.get('aux',[]):
            add(None,file,sha)
    sources=set()
    with ProcessPoolExecutor(max_workers=2) as pool:
        for sha,group in pool.map(inspect,jobs.items()):
            sources.add(sha)
            for idx,pair in group.items():
                keys[idx]=pair
    assert all(keys)
    target=cache/(mode+'-pixels.json')
    target.with_suffix('.tmp').write_text(json.dumps(dict(catalogue=catalogue,keys=keys,sources=sorted(sources))))
    target.with_suffix('.tmp').replace(target)
    print(mode,len(sources),'PNG',len(keys),'cellules',len({min(k) for k in keys}),'images hors reflets')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('cache',type=Path)
    parser.add_argument('mode',choices=['direct','archives','differe'])
    parser.add_argument('--reprendre',type=Path,help='Dossier de la précédente capture vérifiée')
    args=parser.parse_args()
    check(args.cache,args.mode,args.reprendre)
