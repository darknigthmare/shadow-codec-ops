"""Reconcile the archived Dité picks with the previous queue and export a portable viewer."""
from pathlib import Path
import csv, json, hashlib, zipfile, sys, re
from io import BytesIO
from openpyxl import Workbook,load_workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter
d=Path(__file__).resolve().parent
repo=d.parents[3]
base=d.parents[1]/'2026-12-12/undead'
cqc=repo/'public/cqc'
queue=base/'tracking/queue.csv'
data=cqc/'src/cqc-dite-pages.js'
rows=json.loads(data.read_text().split(' = ',1)[1].strip().rstrip(';'))
pins=json.loads((d/'sources.json').read_text())
assert len(rows)==len(pins)==32
source=list(csv.DictReader(queue.open(encoding='utf-8-sig')))
kept=[r for r in source if not (r['uid'] in pins and r['family']=='survive')]
originals={r['uid']:r for r in source if r['family']=='survive' and r['uid'] in pins}
assert len(kept)==1789 and len(originals)==32
files={r['file'] for r in rows}
assert len(files)==3
book=Workbook(); sheet=book.active; sheet.title='Dité'
sheet.append(['Combattant','Incarnation','Tenue','Modes','J1','J2','Planche','X','Y','Largeur','Hauteur','Identifiant'])
for r in rows:
    uid=r['uid']
    assert originals[uid]['rightGitBlob']==pins[uid]
    assert hashlib.sha256((cqc/r['file']).read_bytes()).hexdigest()==r['sha256']
    sheet.append([r['name'],r['incarnation'].replace(' / CONTENU 0.22',''),'Dité','Versus et Core','Pose fixe','Reflet',Path(r['file']).name,r['x'],r['y'],r['w'],r['h'],uid])
    sheet.cell(sheet.max_row,7).hyperlink=r['file']
more=book.create_sheet('Demandes restantes')
more.append(['Combattant','Incarnation','Famille','Identifiant'])
for r in kept:more.append([r[k] for k in ('name','incarnation','family','uid')])
for sh,widths in [(sheet,[40,34,13,22,17,14,16,10,10,12,12,35]),(more,[45,42,19,55])]:
    sh.auto_filter.ref=sh.dimensions;sh.freeze_panes='B2';sh.sheet_view.showGridLines=False
    for i,w in enumerate(widths,1):sh.column_dimensions[get_column_letter(i)].width=w
    for row in sh:
        for c in row:
            c.font=Font(name='Calibri',size=11,color='FFFFFF' if c.row==1 else ('0F6756' if c.hyperlink else '18372F'),bold=c.row==1 or bool(c.hyperlink))
            c.fill=PatternFill('solid',fgColor='18372F' if c.row==1 else ('E6F1EB' if c.row%2==0 else 'FFFFFF'))
            c.alignment=Alignment(vertical='center')
    sh.row_dimensions[1].height=27
out=Path(sys.argv[1]);out.mkdir(exist_ok=True)
xlsx=out/'CQC-Dite.xlsx';book.save(xlsx)
assert [s.max_row for s in load_workbook(xlsx)]==[33,1790]
html=(base/'gallery/index.html').read_text()
html=html.replace('../../../../../public/cqc/','').replace('Tenues <em>zombies','Tenues <em>Dité').replace('Vestiaire zombie','Vestiaire Dité').replace('Quarantaine','Survie')
html=re.sub(r'<select id="scope".*?</select>','<input type="hidden" id="scope" value="all">',html)
html=html[:html.index('<script src=')]+'<script src="tenues.js"></script>\n'+html[html.index("<script>\n'use strict';"):]
html=html[:html.index('const names=')]+"""const names={};
const featured=['core__amanda_pw','core__bigboss_mg2','core__jonathan_mpo','core__jonathan_mgs4','core__venus'];
"""+html[html.index('const pick='):]
html=html[:html.index('const all=')]+'const all=CQC_OC_PAGES'+html[html.index('.map(r=>{\n  const [name,era]'):]
html=html.replace('Tenues zombies','Tenues Dité')
with zipfile.ZipFile(out/'CQC-Dite.zip','w') as z:
    z.writestr('index.html',html)
    z.write(xlsx,xlsx.name)
    z.write(data,'tenues.js')
    for f in files:z.write(cqc/f,f)
with zipfile.ZipFile(out/'CQC-Dite.zip') as z:assert z.testzip() is None
print('Dité',len(rows),'reste',len(kept),'dont Dité',sum(r['family']=='survive' for r in kept))
