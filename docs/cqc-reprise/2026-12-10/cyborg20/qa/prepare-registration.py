from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[5];base=ROOT/'docs/cqc-reprise/2026-12-10/cyborg20';rows=[]
for g in 'abcd':
 h=json.loads((base/g/'handoff.json').read_text())
 for r in h['costumes']:
  for side in ['right','left']:
   v=r[side];rows.append({'uid':r['uid'],'group':g,'side':side,'file':'../'+str((ROOT/v['file']).relative_to(base)),'sha256':v['sha256'],'rect':v['rect'],'pivot':v['pivot'],'displayHeight':r['displayHeight'],'bodyHeight':v['bodyHeight'],'stature':v['previewStatureBounds'],'datum':v['previewDatumX']})
(base/'qa/registration-data.json').write_text(json.dumps({'views':rows},ensure_ascii=False,indent=2)+'\n')
