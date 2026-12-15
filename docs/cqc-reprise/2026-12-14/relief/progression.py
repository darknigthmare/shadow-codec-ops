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
commands = records('Phases')
catalogue = records('Catalogue P50')
asked,versus,arsenal,unresolved,moving = records('Demandes P50')[0][1:6]
arrivals = [r for r in catalogue if r[3]=='Non résolu']
assert len(arrivals)==3 and all(r[4]=='Adaptation' for r in arrivals)
assert Counter((r[-2],r[7],r[8]) for r in arrivals)=={
    ('archive__paz','Poses multiples','Oui'):2,('archive__raiden_vr','Repos seul','Non'):1}
assert len(catalogue)==asked==versus+arsenal==2987 and unresolved==0 and arsenal==1
assert Counter(r[8] for r in catalogue)=={'Oui':moving,'Non':versus-moving,'—':arsenal}
assert {r[-2:] for r in arrivals if r[8]=='Non'}<={r[-2:] for r in pending}
uids = {p[-1] for p in profiles}
assert len(cpu) == len(set(cpu)) and set(cpu) <= uids
assert len(profiles) == len(uids)
assert len(new) == stats[0][3] and len(pending) == stats[0][7]
assert all(r[12] == 10 and len(r[25].splitlines())*6 == r[5] for r in new)
assert Counter((r[27],r[5]) for r in new) == {('P50',6):20}
assert Counter(r[-2] for r in new) == Counter({p[-1]:p[3] for p in profiles if p[3]})
gained = {r[-2:] for r in new}
assert gained == {r[-2:] for r in complete if r[4]=='Nouveaux gestes'}
linked_new = [r for r in catalogue if r[-2:] in gained]
assert len(new)==len(linked_new)==20 and all(r[8]=='Oui' for r in linked_new)
assert moving-len(linked_new)==795
assert Counter(r[-2:] for r in commands)==Counter({key:10 for key in gained})
specials = [r for r in commands if r[10].startswith('special') or r[10]=='super']
assert Counter(r[-2:] for r in specials)==Counter({key:5 for key in gained})
assert all(r[7:9]==(3,'Non') for r in specials)
phase_details = {key:[r[3:7] for r in specials if r[-2:]==key] for key in gained}
full = {p[-1]:p[5] for p in profiles if not p[7]}
assert Counter(r[-2] for r in complete) == Counter(full)
rigs={r[-2:]:r for r in complete if r[8]=='Pièces'}
parts={r[-2:]:r for r in records('Pièces')}
assert len(complete)==849 and len(full)==85 and len(rigs)==4
assert all(r[6:8] == (6,10) and min(r[9:19]) >= 2 for r in complete if r[-2:] not in rigs)
for key,row in rigs.items():
    assert row[5:8]==('—',)*3 and parts[key][3:6]==('Non','Oui',10)
    assert row[9:19]==parts[key][6:16] and key not in gained
cue_names = next(book['Profils complets'].iter_rows(min_row=3,max_row=3,values_only=True))[9:19]
assert len(cue_names)==len(set(cue_names))==10
counts = {r[-2:]:r[9:19] for r in complete}
families_new={r[-2:]:r[3] for r in complete if r[-2:] in gained}
assert Counter(families_new.values())=={'Dité':4,'Furry':4,'Zombie':4,'Metal Gear':4,'Tenue de soirée':3,'Rétro':1}
# The wardrobe includes creations and adaptations not listed among the P50 requests.
origin={key:('OF' if family=='Officielle ou adaptée' else 'OC') for key,family in families_new.items()}
extras={r[-2:] for r in new if r[27]=='Hors P50'}
assert not extras and gained-extras=={r[-2:] for r in linked_new}
assert Counter(origin.values())=={'OC':20}
assert all(origin[r[-2:]]==r[2] for r in linked_new)
assert Counter(r[2] for r in linked_new)=={'OC':20}
for r in new:
    minimum = tuple(min(map(int,str(v).split(' / '))) for v in r[13:23])
    assert minimum == counts[r[-2:]]
assert sum(p[4] for p in profiles) == stats[0][4]
assert sum(p[5] for p in profiles) == stats[0][5]
assert Counter(r[13] for r in pending) == Counter({p[-1]:p[7] for p in profiles if p[7]})
incomplete=[p for p in profiles if p[7]]
best=incomplete[0]
priorities=[p for p in incomplete if p[4]*best[5]==best[4]*p[5]]
assert len(priorities)==47 and all(p[4:6]==(2,8) for p in priorities)
priority_uids={p[-1] for p in priorities}
priority_rows=[r for r in pending if r[-2] in priority_uids]
assert len(priority_rows)==282 and Counter(r[3] for r in priority_rows)=={'OC':281,'OF':1}
families=Counter(r[4] for r in priority_rows)
assert families=={'Dité':46,'Furry':47,'Zombie':47,'Metal Gear':47,'Tenue de soirée':27,'Rétro':22,
                  'Châssis cybernétique':45,'Officielle ou adaptée':1}
assert story['fullyPainted'] * 6 == story['art']
assert story['composedStories'] * 6 == story['compositions']
assert 'oc__parallaxe' in cpu
# Baselines from 5f578e69, checked by ia.mjs and story/audit.mjs in that revision.
for name, before, now, total in [
        ('IA de duel dédiée', 85, len(cpu), len(profiles)),
        ('Chroniques illustrées intégralement', 96, story['fullyPainted'], story['authoredStories']),
        ('Tableaux de récit dédiés', 576, story['art'], story['art'] + story['compositions'])]:
    stats.append(['Jeu',name,before,now-before,now,total,now/total,total-now])
techniques=records('Éclat')
revised=records('Phases Éclat')
assert Counter(row[-2] for row in techniques)=={'core__fox':7,'archive__raiden_rising_proto':5}
assert Counter(row[-2:] for row in revised)=={r[-2:]:6 for r in techniques}
assert all(r[7:11]==(7,10,5,7) for r in techniques)
assert all(r[11]==3 for r in revised)
assert sum(r[12] for r in revised)==sum(r[12] for r in techniques)==3408
assert len(techniques)==12 and sum(r[6] for r in techniques)==len(revised)==72
summary=list(book['Synthèse'].iter_rows(min_row=7,max_row=7,values_only=True))[0]
assert summary[0]=='Ensemble' and summary[7]==30215
current_groups={r[-2:]:r[8] for r in complete}
data = {'reference':'5f578e69','date':'2026-12-15','axes':stats,
        'dessinsDistincts':summary[7],
        'eclat':{'reference':'d68d9c11','tenues':len(techniques),'planches':len({r[13] for r in techniques}),
                 'dessins':sum(r[6] for r in techniques),'commandesDediees':len(revised),
                 'commandesTroisPosesAvant':sum(r[9] for r in techniques),
                 'commandesTroisPosesApres':sum(r[10] for r in techniques),
                 'imagesParSens':sum(r[11] for r in techniques),
                 'imagesCommandesDedieesParSens':sum(r[12] for r in techniques),
                 'nouvellesTenuesAvecGestes':0},
        'corps':overall[8], 'pieces':overall[11], 'commandes':overall[14],
        'p50':{'reference':'5f578e69','demandes':asked,'versus':versus,'arsenal':arsenal,
               'sansPose':unresolved,'gestesVersus':moving,'adaptations2c1d2022':len(arrivals),
               'gainsGestes':len(linked_new),'gainsParOrigine':dict(Counter(r[2] for r in linked_new))},
        'dessins':sum(r[5] for r in new), 'profilsComplets':full,
        'tenuesProfilsComplets':{'corps':len(complete)-len(rigs),'piecesSeules':len(rigs)},
        'prochainsProfils':{'couverture':best[6],'profils':len(priorities),'tenues':len(priority_rows),
                            'parOrigine':dict(Counter(r[3] for r in priority_rows)),
                            'parFamille':dict(families.most_common()),
                            'identifiants':[p[-1] for p in priorities]},
        'lot':{'nom':'Flux','tenues':len(new),'profils':len({r[-2] for r in new}),
               'horsP50':len(extras),'demandesP50':len(linked_new),
               'parOrigine':dict(Counter(origin.values())),
               'parFamille':dict(Counter(families_new.values())),
               'commandes':len(commands),'specialesTroisPoses':len(specials),
               'specialesActivesUneImage':sum(r[5].endswith(' · 1') for r in specials),
               'imagesParSens':sum(r[9] for r in commands),'imagesSpecialesParSens':sum(r[9] for r in specials),
               'posesParTenue':6,'gestesParTenue':10,
               'mesure':'Les six poses d’état se partagent les commandes et les gestes. La couverture ne mesure pas une animation complète.'}}
(here.parent/'eclat/progression.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
data.update(
    gestes=cue_names,
    duels=[[*row[:3],row[4],row[5],row[9],row[10],*row[-2:],
            [[r[3],r[4:7],r[7:10],r[12]] for r in revised if r[-2:]==row[-2:]]] for row in techniques],
    catalogue=[[*r,int(r[-2:] in gained)] for r in catalogue],
    profils=[[p[0],p[1],p[4],p[5],p[3],p[-1],int(p[-1] in cpu)] for p in profiles],
    restes=[[r[0],r[1],r[2],r[4],r[6],r[8],r[13],r[14],r[3]] for r in pending],
    ajouts=[[r[0],r[1],r[2],r[5],r[-2],r[27],origin[r[-2:]],current_groups[r[-2:]],counts[r[-2:]],r[-1],phase_details[r[-2:]],families_new[r[-2:]]] for r in new],
    complets=[[r[0],r[1],r[2],r[3],r[4],r[5],r[8],r[-2],r[9:19],r[-1]] for r in complete]
)
book.close()
html = (here/'modele.html').read_text(encoding='utf-8')
payload = json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
Path(sys.argv[1]).write_text(html.replace('/*INSERT*/null',payload),encoding='utf-8')
print('Profils',len(profiles),'• en attente',len(pending),'• IA dédiées',len(cpu),'• récits peints',story['fullyPainted'])
