"""Produce an offline summary and a per-incarnation index from verified records."""
from pathlib import Path
import csv
import json
from subprocess import check_output
import sys
from tempfile import NamedTemporaryFile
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
    ('archive__paz','Poses multiples','Oui'):2,('archive__raiden_vr','Poses multiples','Oui'):1}
assert len(catalogue)==asked==versus+arsenal==2987 and unresolved==0 and arsenal==1
assert Counter(r[8] for r in catalogue)=={'Oui':moving,'Non':versus-moving,'—':arsenal}
assert not {r[-2:] for r in arrivals}&{r[-2:] for r in pending}
uids = {p[-1] for p in profiles}
assert len(cpu) == len(set(cpu)) and set(cpu) <= uids
assert len(profiles) == len(uids)
assert len(new) == stats[0][3] and len(pending) == stats[0][7]
assert all(r[12] == 10 and len(r[25].splitlines())*6 == r[5] for r in new)
assert Counter((r[27],r[5]) for r in new) == {('P50',6):126}
assert Counter(r[-2] for r in new) == Counter({p[-1]:p[3] for p in profiles if p[3]})
gained = {r[-2:] for r in new}
pages={r[-2:]:int(Path(r[25]).stem.rsplit('-',1)[1]) for r in new}
assert set(pages.values())==set(range(1064,1190))
new.sort(key=lambda r:pages[r[-2:]])
directions = {'Droite + reflet':'Repos vers la droite',
              'Deux repos, actions en reflet':'Deux repos distincts, à droite et à gauche'}
assert Counter((r[3],r[4],r[6]) for r in new)=={
    (1,7,'Droite + reflet'):123, (2,8,'Deux repos, actions en reflet'):3}
assert all(len(r[col].splitlines())==r[3] for r in new for col in (23,24,29))
rests = {'vues':sum(r[3] for r in new),'sources':len({f for r in new for f in r[23].splitlines()}),
         'tenuesDeuxVues':sum(r[3]==2 for r in new),'tenuesAvecReflet':sum(r[3]==1 for r in new)}
rests['sourceGauche']=sum(r[6]=='Gauche + reflet' for r in new)
rests['sourceDroite']=sum(r[6]=='Droite + reflet' for r in new)
# R-00 uses two different rectangles of the same sheet behind two paths for Dité.
rests['empreintesDistinctes']=len({sha for r in new for sha in r[24].splitlines()})
assert list(rests.values())==[129,57,3,123,0,123,56]
assert {r[-2:] for r in new if r[3]==2}=={
    ('pass40__raiden_r00',name) for name in ('survive','metalgear','zombie')}
assert gained == {r[-2:] for r in complete if r[4]=='Nouveaux gestes'}
linked_new = [r for r in catalogue if r[-2:] in gained]
assert len(new)==len(linked_new)==126 and all(r[8]=='Oui' for r in linked_new)
assert moving-len(linked_new)==1368
extinguished,=[r for r in catalogue if r[-2:]==('archive__man_on_fire','official--extinguished')]
assert extinguished[1]=='État non enflammé — pose statique de présentation'
assert extinguished[6]=='État non enflammé' and extinguished[8]=='Oui'
assert Counter(r[-2:] for r in commands)==Counter({key:10 for key in gained})
specials = [r for r in commands if r[10].startswith('special') or r[10]=='super']
assert Counter(r[-2:] for r in specials)==Counter({key:5 for key in gained})
basics = [r for r in commands if r[10] in ('light','heavy','low','throw','utility')]
assert len(basics)==len(specials)==630
assert [sum(r[9] for r in group) for group in (basics,specials)]==[28806,37746]
assert [sum(r[5].endswith(' · 1') for r in group) for group in (basics,specials)]==[126,354]
assert Counter(r[-2:] for r in basics)==Counter({key:5 for key in gained})
assert all(r[7:9]==(3,'Non') and len({v.split(' · ')[0] for v in r[4:7]})==3 for r in commands)
# Join by fighter and command slot. Several incarnations share the same name.
techniques_book=load_workbook(here.parent.parent/'2026-12-13/techniques/registres/CQC-Techniques-20261213.xlsx',
                             read_only=True,data_only=True)
bindings={r[-1]:r for r in techniques_book['Techniques'].iter_rows(min_row=4,values_only=True)}
techniques_book.close()


def phase_detail(row):
    binding=bindings[row[-2]+'|'+row[10]]
    # Frame zero is never drawn. All later preparation, contact and recovery ticks must match.
    assert [binding[8]-1,*binding[9:11]]==[int(v.rsplit(' · ',1)[1]) for v in row[4:7]]
    return [f'{row[3]} · {binding[4]} · J1 {binding[3]}',*row[4:7]]


phase_details = {key:[[phase_detail(r) for r in group if r[-2:]==key] for group in (basics,specials)] for key in gained}
durations={name:sum(int(r[i].rsplit(' · ',1)[1]) for r in commands)
           for i,name in enumerate(('preparation','active','reprise'),4)}
assert list(durations.values())==[25032, 4962, 36558] and sum(durations.values())==sum(r[9] for r in commands)
patterns={tuple(tuple(v.rsplit(' · ',1)[0] for v in row[1:]) for group in groups for row in group)
          for groups in phase_details.values()}
assert len(patterns)==21 and all(r[11]==4 for r in new)
full = {p[-1]:p[5] for p in profiles if not p[7]}
assert Counter(r[-2] for r in complete) == Counter(full)
rigs={r[-2:]:r for r in complete if r[8]=='Pièces'}
parts={r[-2:]:r for r in records('Pièces')}
assert len(complete)==1720 and len(full)==192 and len(rigs)==22
assert ('pass19__dwarf_gekko_humanoid_mgr','original') in rigs
assert all(r[6:8] == (6,10) and min(r[9:19]) >= 2 for r in complete if r[-2:] not in rigs)
for key,row in rigs.items():
    assert row[5:8]==('—',)*3 and parts[key][3:6]==('Non','Oui',10)
    assert row[9:19]==parts[key][6:16] and key not in gained
cue_names = next(book['Profils complets'].iter_rows(min_row=3,max_row=3,values_only=True))[9:19]
assert len(cue_names)==len(set(cue_names))==10
counts = {r[-2:]:r[9:19] for r in complete}
families_new={r[-2:]:r[3] for r in complete if r[-2:] in gained}
# Match each action sheet to its source inventory entry, including R-00’s different order.
with (here.parent/'registre/repos-00674e5d.csv').open(encoding='utf-8') as fp:
    expected=[(r['UID'],r['Tenue']) for r in csv.DictReader(fp) if r['Sens']=='D']
assert [r[-2:] for r in new]==expected
batch_uids={uid for uid,_ in expected}
assert len(batch_uids)==21 and all(full[uid]==7 for uid in batch_uids)
families_expected={'Dité','Furry','Metal Gear','Rétro','Tenue de soirée','Zombie'}
assert all({name for (fighter,_),name in families_new.items() if fighter==uid}==families_expected
           for uid in batch_uids)
assert not {r[-2:] for r in arrivals}&gained
origin={r[-2:]:r[2] for r in linked_new}
extras={r[-2:] for r in new if r[27]=='Hors P50'}
assert not extras and gained==set(origin) and set(origin.values())=={'OC'}
for r in new:
    minimum = tuple(min(map(int,str(v).split(' / '))) for v in r[13:23])
    assert minimum == counts[r[-2:]]
assert sum(p[4] for p in profiles) == stats[0][4]
assert sum(p[5] for p in profiles) == stats[0][5]
assert Counter(r[13] for r in pending) == Counter({p[-1]:p[7] for p in profiles if p[7]})
incomplete=[p for p in profiles if p[7]]
best=incomplete[0]
priorities=[p for p in incomplete if p[4]*best[5]==best[4]*p[5]]
assert priorities==[best] and best[-1]=='core__snake_pw' and best[4:6]==(6,43)
priority_uids={p[-1] for p in priorities}
priority_rows=[r for r in pending if r[-2] in priority_uids]
assert len(priority_rows)==37 and Counter(r[3] for r in priority_rows)=={'OF':32,'OC':5}
families=Counter(r[4] for r in priority_rows)
assert families=={'Officielle ou adaptée':32,'Châssis cybernétique':1,'Dité':1,
                  'Furry':1,'Zombie':1,'Metal Gear':1}
assert story['fullyPainted'] * 6 == story['art']
assert story['composedStories'] * 6 == story['compositions']
assert 'oc__parallaxe' in cpu
# Baselines from 00674e5d, checked by ia.mjs and story/audit.mjs in that revision.
for name, before, now, total in [
        ('IA de duel dédiée', 85, len(cpu), len(profiles)),
        ('Chroniques illustrées intégralement', 96, story['fullyPainted'], story['authoredStories']),
        ('Tableaux de récit dédiés', 576, story['art'], story['art'] + story['compositions'])]:
    stats.append(['Jeu',name,before,now-before,now,total,now/total,total-now])
retouched=records('Retouches')
assert {(r[-2],r[-1],r[3]) for r in retouched}=={
    ('roster50__cecile_pw','oc-metalgear-archive','K.-O.'),
    ('roster50__strangelove_pw','oc-metalgear-archive','Marche')}
assert len(retouched)==2 and all(r[4]==0 and r[-2:] not in gained and r[6]!=r[7] for r in retouched)
techniques=records('Éclat')
revised=records('Phases Éclat')
assert Counter(row[-2] for row in techniques)=={'core__fox':7,'archive__raiden_rising_proto':5}
assert Counter(row[-2:] for row in revised)=={r[-2:]:6 for r in techniques}
assert all(r[7:11]==(7,10,5,7) for r in techniques)
assert all(r[11]==3 for r in revised)
assert sum(r[12] for r in revised)==sum(r[12] for r in techniques)==3408
assert len(techniques)==12 and sum(r[6] for r in techniques)==len(revised)==72
summary=list(book['Synthèse'].iter_rows(min_row=7,max_row=7,values_only=True))[0]
assert summary[0]=='Ensemble' and summary[7]==34343
current_groups={r[-2:]:r[8] for r in complete}
data = {'reference':'00674e5d','date':book.properties.created.date().isoformat(),'axes':stats,
        'dessinsDistincts':summary[7],
        'retouchesPrisme':[{'nom':r[0],'tenue':r[2],'pose':r[3],'gain':r[4],'planche':r[5],
                            'uid':r[-2],'costume':r[-1]} for r in retouched],
        'eclat':{'reference':'d68d9c11','tenues':len(techniques),'planches':len({r[13] for r in techniques}),
                 'dessins':sum(r[6] for r in techniques),'commandesDediees':len(revised),
                 'commandesTroisPosesAvant':sum(r[9] for r in techniques),
                 'commandesTroisPosesApres':sum(r[10] for r in techniques),
                 'imagesParSens':sum(r[11] for r in techniques),
                 'imagesCommandesDedieesParSens':sum(r[12] for r in techniques),
                 'nouvellesTenuesAvecGestes':0},
        'corps':overall[8], 'pieces':overall[11], 'commandes':overall[14],
        'p50':{'reference':'00674e5d','demandes':asked,'versus':versus,'arsenal':arsenal,
               'sansPose':unresolved,'gestesVersus':moving,'adaptations2c1d2022':len(arrivals),
               'gainsGestes':len(linked_new),'gainsParOrigine':dict(Counter(r[2] for r in linked_new))},
        'dessins':sum(r[5] for r in new), 'profilsComplets':full,
        'tenuesProfilsComplets':{'corps':len(complete)-len(rigs),'piecesSeules':len(rigs)},
        'prochainsProfils':{'couverture':best[6],'profils':len(priorities),'tenues':len(priority_rows),
                            'parOrigine':dict(Counter(r[3] for r in priority_rows)),
                            'parFamille':dict(families.most_common()),
                            'identifiants':[p[-1] for p in priorities]},
        'lot':{'nom':'Essaim','tenues':len(new),'profils':len({r[-2] for r in new}),
               'horsP50':len(extras),'demandesP50':len(linked_new),
               'parOrigine':dict(Counter(origin.values())),
               'parFamille':dict(Counter(families_new.values())),
               'commandes':len(commands),'commandesTroisPoses':sum(r[7]==3 for r in commands),
               'profilsAvecEnchainementDistinct':len(patterns),'jeuxDePosesParTenue':4,
               'baseTroisPoses':len(basics),'specialesTroisPoses':len(specials),
               'baseActivesUneImage':sum(r[5].endswith(' · 1') for r in basics),
               'imagesParPhaseEtParSens':durations,'imagesBaseParSens':sum(r[9] for r in basics),
               'specialesActivesUneImage':sum(r[5].endswith(' · 1') for r in specials),
               'imagesParSens':sum(r[9] for r in commands),'imagesSpecialesParSens':sum(r[9] for r in specials),
               'posesParTenue':6,'gestesParTenue':10,'repos':rests,
               'mesure':'Les six poses d’état se partagent les commandes et les gestes. La couverture ne mesure pas une animation complète.'}}
def write_report(path,content):
    # Older exports may still be shared by hard links, so replace the file atomically.
    with NamedTemporaryFile('w',dir=path.parent,encoding='utf-8',delete=False,suffix='.tmp') as fp:
        fp.write(content)
    Path(fp.name).replace(path)


write_report(here.parent/'essaim/progression.json',json.dumps(data,ensure_ascii=False,indent=2)+'\n')
data.update(
    gestes=cue_names,
    duels=[[*row[:3],row[4],row[5],row[9],row[10],*row[-2:],
            [[r[3],r[4:7],r[7:10],r[12]] for r in revised if r[-2:]==row[-2:]]] for row in techniques],
    catalogue=[[*r,int(r[-2:] in gained)] for r in catalogue],
    profils=[[p[0],p[1],p[4],p[5],p[3],p[-1],int(p[-1] in cpu)] for p in profiles],
    restes=[[r[0],r[1],r[2],r[4],r[6],r[8],r[13],r[14],r[3]] for r in pending],
    ajouts=[[r[0],r[1],r[2],r[5],r[-2],r[27],origin[r[-2:]],current_groups[r[-2:]],counts[r[-2:]],r[-1],phase_details[r[-2:]],families_new[r[-2:]],
             f'Planche {pages[r[-2:]]}',directions[r[6]],r[6]] for r in new],
    complets=[[r[0],r[1],r[2],r[3],r[4],r[5],r[8],r[-2],r[9:19],r[-1]] for r in complete]
)
release = book.properties.created.date()
book.close()
months = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
date_label = f'{release.day} {months[release.month - 1]} {release.year}'
html = (here/'modele.html').read_text(encoding='utf-8').replace('{{DATE}}',date_label)
payload = json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
write_report(Path(sys.argv[1]),html.replace('/*INSERT*/null',payload))
print('Profils',len(profiles),'• en attente',len(pending),'• IA dédiées',len(cpu),'• récits peints',story['fullyPainted'])
