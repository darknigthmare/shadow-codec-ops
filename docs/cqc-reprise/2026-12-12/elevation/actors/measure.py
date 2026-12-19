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
art = base/'assets'
cast = json.loads((cqc/'data/veilbreak-content.json').read_text())['fighters']
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def measure(sheet, group):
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
            # Track the mass of the trunk instead of the trailing boot. A
            # planted stance also uses the contact points in the lowest band.
            pixels = label[y:bottom, x:right] == k
            mid = np.where(pixels[int(.24*h):int(.73*h)])[1]
            axis = float(np.median(mid))
            grounded = (group == 'elevation' and row == 2) or (group == 'impulse' and row == 1)
            if grounded:
                feet = np.nonzero(pixels[-max(3,round(.09*h)):])[1]
                axis = .5*axis+.25*(float(feet.min())+float(feet.max()))
            pivot = int(round(np.clip(axis, w*.39, w*.61)))
            assert abs((x+w/2)/width*4-col-.5)<.44 and abs((y+h/2)/height*3-row-.5)<.47, (sheet, row, col)
            assert x>0 and y>0 and right<width and bottom<height, (sheet, row, col, x, y, right, bottom)
            stray = np.count_nonzero((label[y:bottom, x:right]!=k) & (alpha[y:bottom, x:right]>80))
            assert stray < mass[k]*.01, (sheet, row, col, int(stray), int(mass[k]))
            ratio = 1
            output[col].append([x,y,w,h,pivot,ratio])
    # Drawn heights are not standing heights. Preserve the native aspect
    # ratio, using one common stature per phase with small per-cell corrections.
    targets = (.918, .672, .592) if group == 'elevation' else (.882, .817, .744)
    for row, target in enumerate(targets):
        median = float(np.median([cells[row][3] for cells in output]))
        for cells in output:
            _, _, w, h, axis, _ = cells[row]
            ratio = target*float(np.clip(h/median,.951,1.049))
            # Limit lateral reach at the edge, including the mirrored side.
            ratio = min(ratio, .595*h/max(axis,w-axis))
            cells[row][-1]=round(ratio,4)
    return width, height, output


def inspect(group):
    report, problems, atlas = [], [], {}
    for agent in cast:
        for i in [1,2]:
            sheet = art/group/f"{agent['id']}_{i}.png"
            if not sheet.exists():
                problems.append(sheet.name)
                continue
            try:
                width, height, cells = measure(sheet, group)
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
    if '--partial' not in sys.argv:
        assert not problems and len(atlas)==80
    return report, atlas


def main():
    library = base/'battle-elevation.js'
    js = library.read_text().split('globalThis.VeilbreakElevation=')[0]
    outputs = {}
    for group, name in [('elevation','atlas'), ('impulse','impulse')]:
        report, atlas = inspect(group)
        outputs[folder/(name+'.json')]=json.dumps(report,indent=2)+'\n'
        js+='globalThis.Veilbreak'+group.title()+'=Object.freeze({\n'
        js+=',\n'.join('  '+json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in atlas.items())+'\n});\n'
    outputs[library]=js
    for dest,data in outputs.items():
        if '--write' in sys.argv:
            dest.write_text(data)
        elif '--partial' not in sys.argv:
            assert data==dest.read_text(),dest

if __name__ == '__main__':
    main()
