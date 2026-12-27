"""Export a standalone before/after viewer from the measured Versus workbook."""
import base64
from hashlib import sha256
import json
from pathlib import Path
import sys
from openpyxl import load_workbook

HERE=Path(__file__).resolve().parent
GAME=HERE.parents[3]/'public/cqc'
PROFILE=('oc__parallaxe','nextgen')
sheet=next(json.loads(line.strip().rstrip(','))['sheet']
           for line in (GAME/'src/cqc-releve-actions.js').read_text().splitlines()
           if line.strip().startswith('{"uid":"oc__parallaxe","id":"nextgen",'))
art=(GAME/sheet['file']).read_bytes()
assert sha256(art).hexdigest()==sheet['sha256']
book=load_workbook(HERE.parent/'registre/CQC-Animations-20261214.xlsx',read_only=True,data_only=True)
try:
    before,= (r[3] for r in book['Rythmes'].iter_rows(min_row=4,values_only=True) if r[-2:]==PROFILE)
    assert before==0
    commands={}
    for row in book['Phases initiales'].iter_rows(min_row=4,values_only=True):
        if row[-2:]!=PROFILE:
            continue
        sequence=[value.rsplit(' · ',1) for value in row[4:7]]
        assert row[7:9]==(3,'Non') and sum(int(n) for _,n in sequence)==row[9]
        commands[row[3]]=[[name,int(n)] for name,n in sequence]
    assert len(commands)==10
finally:
    book.close()
html=(HERE/'apercu.html.in').read_text()
result=html.replace('__SHEET__',json.dumps(sheet['cells'])).replace('__MOVES__',json.dumps(commands))
Path(sys.argv[1]).write_text(result.replace('__PNG__',base64.b64encode(art).decode('ascii')))
