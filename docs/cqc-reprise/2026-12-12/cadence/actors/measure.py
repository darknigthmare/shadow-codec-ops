"""Read-only measurements of native alpha. The PNG files stay byte-identical."""
import hashlib
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

folder = Path(__file__).resolve().parent
cqc = folder.parents[4]/'public/cqc'
base = cqc/'originals/veilbreak'
art = base/'assets/cadence'
cast = json.loads((cqc/'data/veilbreak-content.json').read_text())['fighters']
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def measure(sheet):
    with Image.open(sheet) as im:
        assert im.mode == 'RGBA', sheet
        width, height = im.size
        alpha = np.asarray(im)[:, :, 3]
    assert (alpha == 0).mean() > .33, sheet
    label, n = ndimage.label(alpha >= 42, structure=np.ones((3, 3)))
    mass = np.bincount(label.ravel())
    ids = sorted(range(1, n+1), key=lambda k: -mass[k])[:13]
    bodies = []
    objects = ndimage.find_objects(label)
    for k in ids[:12]:
        sy, sx = objects[k-1]
        bodies.append([sx.start, sy.start, sx.stop, sy.stop, k])
    assert len(bodies) == 12 and mass[ids[11]] > .005*width*height, (sheet, mass[ids])
    bodies.sort(key=lambda r: r[1]+r[3])
    output = [[] for _ in range(4)]
    for row in range(3):
        for col, (x, y, right, bottom, k) in enumerate(sorted(bodies[row*4:row*4+4])):
            w, h = right-x, bottom-y
            # A weight-bearing heel is more reliable than the centre of loose fabric.
            band = max(3, round(.037*h))
            xs = np.nonzero(label[bottom-band:bottom, x:right] == k)[1]
            # Both soles are sometimes separated vertically by the pose.
            xs2 = np.nonzero(label[bottom-2*band:bottom, x:right] == k)[1]
            if np.ptp(xs2) > np.ptp(xs)*1.3:
                xs = xs2
            pivot = int(round((float(xs.min())+float(xs.max()))*.5))
            assert abs((x+w/2)/width*4-col-.5)<.44 and abs((y+h/2)/height*3-row-.5)<.47, (sheet, row, col)
            assert x>0 and y>0 and right<width and bottom<height, (sheet, row, col, x, y, right, bottom)
            stray = np.count_nonzero((label[y:bottom, x:right]!=k) & (alpha[y:bottom, x:right]>80))
            assert stray < mass[k]*.01, (sheet, row, col, int(stray), int(mass[k]))
            ratio = 1
            output[col].append([x,y,w,h,pivot,ratio])
    for cells in output:
        cells[0][-1]=round(float(np.clip(cells[0][3]/cells[1][3],.835,.985)),4)
        cells[2][-1]=round(float(np.clip(cells[2][3]/cells[1][3],.54,.70)),4)
    return width, height, output


def main():
    report, problems, atlas = [], [], {}
    for agent in cast:
        for i in [1,2]:
            sheet = art/f"{agent['id']}_{i}.png"
            if not sheet.exists():
                problems.append(sheet.name)
                continue
            try:
                width, height, cells = measure(sheet)
            except AssertionError as error:
                print('REVIEW', error)
                problems.append(sheet.name)
                continue
            outfits=agent['costumes'][(i-1)*4:i*4]
            path = sheet.relative_to(cqc).as_posix()
            for look, rects in zip(outfits,cells):
                atlas[look['sprite']]=[agent['id'],path,width,height,rects]
            report.append(dict(path=path,sha256=sha(sheet),size=[width,height],outfits=[x['id'] for x in outfits],cells=cells))
    print(len(report),'sheets',len(atlas),'costumes',len(atlas)*3,'drawings',problems)
    if '--partial' in sys.argv:
        return
    assert not problems and len(atlas)==80
    header='/* Source pixels [x,y,width,height,foot centre,height factor] for challenge, victory and defeat. */\n'
    js=header+'globalThis.VeilbreakSigns=Object.freeze({\n'+',\n'.join('  '+json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in atlas.items())+'\n});\n'
    for dest,data in [(base/'battle-signs.js',js),(folder/'atlas.json',json.dumps(report,indent=2)+'\n')]:
        if '--write' in sys.argv:
            dest.write_text(data)
        else:
            assert data==dest.read_text(),dest

if __name__ == '__main__':
    main()
