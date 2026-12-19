"""One-file sampler using the same viewer and the unmodified native PNGs."""
from base64 import b64encode
from pathlib import Path
import json
import runpy
import sys

source = Path(__file__).resolve().parents[2] / 'breakwater/menu/export.py'
low = '--low' in sys.argv
room = runpy.run_path(str(source), init_globals={'LOW_ONLY': low, 'DEFENSE_ONLY': not low})
fighters = room['agents']
stages = [room['stages'][i] for i in [0, 9, 13]]
paths = [s['backgroundAsset'] for s in stages]
for i, actor in enumerate(fighters):
    costume = actor['costumes'][i % 8]
    actor['costumes'] = [costume]
    if low:
        for slot in ('low', 'specialDown') if actor['id']=='vb_switchback' else ('low',):
            paths.append(f"originals/veilbreak/assets/low/{costume['id']}_{slot}.png")
    else:
        paths.append('originals/veilbreak/assets/defense/' + costume['id'] + '.png')
images = {}
for path in paths:
    native = (room['game'] / path).read_bytes()
    assert native.startswith(b'\x89PNG')
    images[path] = 'data:image/png;base64,' + b64encode(native).decode('ascii')

html = room['html'].replace(room['payload'], json.dumps(
    dict(agents=fighters, stages=stages), ensure_ascii=False).replace('<', '\\u003c'))
html = html.replace('asset:p=>p,', 'asset:p=>embedded[p],')
html = html.replace("+stage.backgroundAsset+", "+embedded[stage.backgroundAsset]+")
html = html.replace('const {agents,stages}=',
                    'const embedded=' + json.dumps(images) + ';\nconst {agents,stages}=')
before, end = html.rsplit("get('motionOpen').click();", 1)
html = before + """
const changeAgent=delta=>{
  actors.selectedIndex=(actors.selectedIndex+delta+agents.length)%agents.length;
  actors.onchange();
};
get('motionNext').onclick=()=>changeAgent(1);
get('motionBack').onclick=()=>changeAgent(-1);
get('motionNext').ariaLabel='Agent suivant';
get('motionBack').ariaLabel='Agent précédent';
get('motionLook').disabled=true;
get('motionLook').ariaLabel='Tenue présentée';
get('motionLook').style.opacity=1;
get('motionOpen').click();
""" + end
out = Path(next(arg for arg in sys.argv[1:] if arg.endswith('.html')))
assert out.suffix == '.html'
out.write_text(html, encoding='utf-8')
print(len(fighters), len(stages), out.stat().st_size)
