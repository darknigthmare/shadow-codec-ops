"""Produce an offline summary and a per-incarnation index from verified records."""
from pathlib import Path
import json
from subprocess import check_output
import sys
from collections import Counter
from openpyxl import load_workbook

here = Path(__file__).resolve().parent
root = here.parents[3]
book = load_workbook(here.parent / 'registre/CQC-Animations-20261214.xlsx', read_only=True, data_only=True)


def records(sheet):
    return list(book[sheet].iter_rows(min_row=4, values_only=True))


def run_node(*args):
    return json.loads(check_output(['node', *args], cwd=root))


cpu = run_node('-e', """
const scope = {};
require('node:vm').runInNewContext(require('node:fs').readFileSync(
  'public/cqc/src/cqc-pass10-cpu-ai.js','utf8'),scope);
const a=scope.CQC_PASS10_CPU_AI;
console.log(JSON.stringify([...a.machineUIDs,...a.fighterUIDs]));
""")
story = run_node(here.parent.parent / '2026-12-13/story/audit.mjs')
stats = [list(r[:8]) for r in records('Avancement') if r[0] in ('Type','Ensemble','Famille','Accès')]
overall = records('Avancement')[0]
assert overall[8] + overall[11] == overall[4] and overall[9] == 0
complete = records('Profils complets')
pending = records('À animer')
profiles = records('Par profil')
new = records('Dernier lot')
catalogue = records('Catalogue P50')
asked,versus,arsenal,unresolved,moving = records('Demandes P50')[0][1:6]
arrivals = [r for r in catalogue if r[3]=='Non résolu']
assert len(arrivals)==3 and all(r[4]=='Adaptation' and r[7]=='Repos seul' for r in arrivals)
assert len(catalogue)==asked==versus+arsenal==2987 and unresolved==0 and arsenal==1
assert Counter(r[8] for r in catalogue)=={'Oui':moving,'Non':versus-moving,'—':arsenal}
assert {r[-2:] for r in arrivals}<={r[-2:] for r in pending}
uids = {p[-1] for p in profiles}
assert len(cpu) == len(set(cpu)) and set(cpu) <= uids
assert len(profiles) == len(uids)
assert len(new) == stats[0][3] and len(pending) == stats[0][7]
assert all(r[5] == 6 and r[12] == 10 for r in new)
assert Counter(r[-2] for r in new) == Counter({p[-1]:p[3] for p in profiles if p[3]})
gained = {r[-2:] for r in new}
assert gained == {r[-2:] for r in complete if r[4]=='Nouveaux gestes'}
linked_new = [r for r in catalogue if r[-2:] in gained]
assert len(linked_new) == 48 and all(r[8]=='Oui' for r in linked_new)
assert moving-len(linked_new)==424
full = {p[-1]:p[5] for p in profiles if not p[7]}
assert Counter(r[-2] for r in complete) == Counter(full)
assert all(r[6:8] == (6,10) and min(r[9:19]) >= 2 for r in complete)
assert sum(p[4] for p in profiles) == stats[0][4]
assert sum(p[5] for p in profiles) == stats[0][5]
assert Counter(r[13] for r in pending) == Counter({p[-1]:p[7] for p in profiles if p[7]})
assert story['fullyPainted'] * 6 == story['art']
assert story['composedStories'] * 6 == story['compositions']
assert 'oc__parallaxe' in cpu
# Baselines from 2c1d2022, checked by ia.mjs and story/audit.mjs in that revision.
for name, before, now, total in [
        ('IA de duel dédiée', 85, len(cpu), len(profiles)),
        ('Chroniques illustrées intégralement', 96, story['fullyPainted'], story['authoredStories']),
        ('Tableaux de récit dédiés', 576, story['art'], story['art'] + story['compositions'])]:
    stats.append(['Jeu',name,before,now-before,now,total,now/total,total-now])
data = {'reference':'2c1d2022','date':'2026-12-14','axes':stats,
        'corps':overall[8], 'pieces':overall[11], 'commandes':overall[14],
        'p50':{'reference':'2c1d2022','demandes':asked,'versus':versus,'arsenal':arsenal,
               'sansPose':unresolved,'gestesVersus':moving,'adaptationsLotPrecedent':len(arrivals),
               'gainsGestes':len(linked_new)},
        'dessins':sum(r[5] for r in new), 'profilsComplets':full}
(here.parent/'front/progression.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
data.update(
    catalogue=[[*r,int(r[-2:] in gained)] for r in catalogue],
    profils=[[p[0],p[1],p[4],p[5],p[3],p[-1],int(p[-1] in cpu)] for p in profiles],
    restes=[[r[0],r[1],r[2],r[4],r[6],r[8],r[13],r[14],r[3]] for r in pending],
    ajouts=[[r[0],r[1],r[2],r[5],r[-2],r[27]] for r in new],
    complets=[[r[0],r[1],r[2],r[3],r[4],r[5],r[8],r[-2]] for r in complete]
)
html = (here/'modele.html').read_text(encoding='utf-8')
payload = json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
Path(sys.argv[1]).write_text(html.replace('/*INSERT*/null',payload),encoding='utf-8')
print('Profils',len(profiles),'• en attente',len(pending),'• IA dédiées',len(cpu),'• récits peints',story['fullyPainted'])
