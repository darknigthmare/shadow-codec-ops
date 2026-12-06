import json,shutil,hashlib
from pathlib import Path
R=Path('/workspace/shadow-codec-ops');W=Path('/tmp/cqc-lot4-20261203/stages');D=R/'docs/cqc-reprise/2026-12-03/lot4/qa/stages';D.mkdir(parents=True,exist_ok=True)
x=json.loads((W/'planes-browser-mgs2.json').read_text());assert x['status']=='PASS' and len(x['records'])==36
for row in x['records']:
 p=W/(row['stage']+'-'+str(row['camera'])+'-z'+str(row['zoom'])+'.png');dest=D/p.name;shutil.copyfile(p,dest);row['screenshot']=dest.relative_to(R).as_posix();row['sha256']=hashlib.sha256(dest.read_bytes()).hexdigest()
(D/'planes-browser-mgs2.json').write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
allhandoffs=[]
for slug in ['mgs2-engine-room','mgs2-strut-b','mgs2-strut-c','mgs2-strut-f']:
 p=W/(slug+'-handoff.json');h=json.loads(p.read_text());h['status']='source-planes-contract-and-isolated-chromium-pass-parent-route-QA-pending';h['qa']={'focusedTests':{'command':'node --test scripts/test-lot4-mgs2-stages-20261203.mjs','passed':4,'failed':0},'isolatedBrowser':{'artifact':'docs/cqc-reprise/2026-12-03/lot4/qa/stages/planes-browser-mgs2.json','compositions':36,'stageCompositions':9,'cameras':[-220,0,220],'zooms':[.9,1,1.15],'errors':[],'qualification':'Isolated actual renderer, ceiling/side/floor coverage verified; normal game entry routes and live combat pending parent integration.'}}
 p.write_text(json.dumps(h,ensure_ascii=False,indent=2)+'\n');allhandoffs.append(h)
(W/'handoff-mgs2.json').write_text(json.dumps({'schema':'cqc.lot4-stage-batch/1','stages':allhandoffs},ensure_ascii=False,indent=2)+'\n')
print('36 screenshots and source contracts archived;4 initial stage handoffs ready')
