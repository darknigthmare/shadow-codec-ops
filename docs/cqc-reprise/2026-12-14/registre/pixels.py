"""Check source files and exact equality of visible cells before and after horizontal reversal."""
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import sys
from PIL import Image, ImageDraw
from sources import HERE

ROOT=(HERE.parents[3]/'public/cqc').resolve()


def inspect(job):
    filename,items=job
    src=Path(filename)
    sha=sha256(src.read_bytes()).hexdigest()
    with Image.open(src) as png:
        assert png.format=='PNG',src
        im=png.convert('RGBA')
    out={}
    for key,digest,rect,clip in items:
        if digest:
            assert digest==sha,(key,src,digest,sha)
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


def check(cache,mode):
    result=json.loads((cache/(mode+'.json')).read_text())
    jobs=defaultdict(list)
    def add(key,file,sha,rect=None,clip=None):
        path=(ROOT/file).resolve()
        assert ROOT in path.parents and path.suffix=='.png'
        if not path.exists() or (sha and (cache/sha).is_file() and mode=='differe'):
            assert mode=='differe' and sha and (cache/sha).is_file(),(key,file)
            path=cache/sha
        jobs[str(path)].append([key,sha,rect,clip])
    for i,frame in enumerate(result['frames']):
        add(i,*frame)
    for row in result['rows']:
        for file,sha in row.get('aux',[]):
            add(None,file,sha)
    keys=[None]*len(result['frames'])
    sources=set()
    with ProcessPoolExecutor(max_workers=2) as pool:
        for sha,group in pool.map(inspect,jobs.items()):
            sources.add(sha)
            for idx,pair in group.items():
                keys[idx]=pair
    assert all(keys)
    target=cache/(mode+'-pixels.json')
    target.with_suffix('.tmp').write_text(json.dumps(dict(keys=keys,sources=sorted(sources))))
    target.with_suffix('.tmp').replace(target)
    print(mode,len(sources),'PNG',len(keys),'cellules',len({min(k) for k in keys}),'images hors reflets')


if __name__=='__main__':
    check(Path(sys.argv[1]),sys.argv[2])
