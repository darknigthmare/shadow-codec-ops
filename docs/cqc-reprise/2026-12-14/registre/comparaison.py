"""Independent comparison between two completed workbooks, including all 322 deferred choices."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from subprocess import check_output
import sys

from openpyxl import load_workbook
from PIL import Image

from registre import FENRIR, NEW_ART, OUT, RECONNECTED, SOMMET, YES
from poses import DOG, RAIDEN, RESTORED, UTILITY

REVISION='935082f369b76e7ac04828d1543a58122a1c179c'
BOOK='docs/cqc-reprise/2026-12-14/registre/CQC-Animations-20261214.xlsx'
ROOT=OUT.parents[4]


def read_before(path):
    data=Path(path).read_bytes() if path else git_file(BOOK)
    assert sha256(data).hexdigest()=='083d3525c8cc198f929fcc4cec2faab785d4ac7ec5641594ad858f5593dd72fc'
    return load_workbook(BytesIO(data),read_only=True,data_only=True)


def git_file(path):
    return check_output(['git','--no-lazy-fetch','show',REVISION+':'+path],cwd=ROOT)


def rows(book,name):
    return list(book[name].iter_rows(min_row=4,values_only=True))


def index(book,name):
    records=rows(book,name)
    keyed={row[-2:]:row for row in records}
    assert len(keyed)==len(records),name
    return keyed


def compare(old,new,verify_sources):
    assert set(new.sheetnames)==set(old.sheetnames)|{'Lot Signal','Poses complétées','Utilitaires'}
    assert rows(new,'Lot Signal')==rows(old,'Lot précédent')
    assert rows(new,'Lot précédent')==rows(old,'Dernier lot')
    assert rows(new,'Hors sélection')==rows(old,'Hors sélection')
    batch=index(new,'Dernier lot')
    assert batch.keys()==SOMMET
    old_slots=index(old,'Tenues')
    new_slots=index(new,'Tenues')
    assert old_slots.keys()==new_slots.keys() and len(new_slots)==3437
    deferred={k for k,v in old_slots.items() if v[12]=='À la demande'}
    assert len(deferred)==322 and deferred.isdisjoint(batch)
    utilities=index(new,'Utilitaires')
    assert utilities.keys()==UTILITY and deferred&UTILITY==RAIDEN
    assert {k for k,v in old_slots.items() if v[11]==YES and v[9]==9}==UTILITY
    assert all(v[9]==10 for v in new_slots.values() if v[11]==YES)
    score=next(r[-2].split() for r in rows(new,'Intentions') if r[-1]=='core__raiden')
    for name in ('Tenues','Poses','Commandes','Rituels','Pièces'):
        before=old_slots if name=='Tenues' else index(old,name)
        after=new_slots if name=='Tenues' else index(new,name)
        assert before.keys()<=after.keys()
        assert all(before.get(k)==after.get(k) for k in deferred-RAIDEN),name
        changed={k for k,row in after.items() if before.get(k)!=row}
        expected={'Poses':NEW_ART|RESTORED,'Commandes':NEW_ART|{DOG}|UTILITY,
                  'Tenues':(SOMMET-{FENRIR})|RESTORED|UTILITY,
                  'Rituels':(SOMMET-{FENRIR})|RESTORED|RAIDEN,'Pièces':{FENRIR}}[name]
        assert changed==expected,(name,changed^expected)
        if name=='Commandes':
            for k in UTILITY:
                assert before[k][4:6]==(9,1) and after[k][4:6]==(10,0)
                assert before[k][6:15]==after[k][6:15]
                assert before[k][15]=='R' and after[k][15]==utilities[k][8]
        if name=='Rituels':
            for k in RAIDEN:
                modified={i for i in range(10) if before[k][4+i]!=after[k][4+i]}
                assert modified=={i for i,track in enumerate(score) if 'u' in track.lower()}
                assert all('Recharge' in after[k][4+i] for i in modified)
        print(name,len(changed),'lignes mises à jour')
    for k,r in utilities.items():
        assert r[4:6]==(old_slots[k][9],new_slots[k][9])
        assert old_slots[k][:9]==new_slots[k][:9]
        for col in (10,13):
            file='public/cqc/'+r[col]
            path=(ROOT/file).resolve()
            assert (ROOT/'public/cqc').resolve() in path.parents
            assert sha256(path.read_bytes()).hexdigest()==r[col+1]
            if verify_sources:
                assert sha256(git_file(file)).hexdigest()==r[col+1]
    for k,row in batch.items():
        a,b=old_slots[k],new_slots[k]
        assert a[:3]==row[:3]==b[:3]
        assert row[3:6]==(a[5],b[5],b[7]-a[7])
        assert a[6]==b[6] and a[12]==b[12]
        if k==FENRIR:
            assert row[28]==YES and row[5]==0
            continue
        assert row[12]==10 and b[11]==YES
        for file_col in (23,25):
            pairs=zip(row[file_col].splitlines(),row[file_col+1].splitlines(),strict=True)
            for filename,digest in pairs:
                file='public/cqc/'+filename
                path=(ROOT/file).resolve()
                assert (ROOT/'public/cqc').resolve() in path.parents
                assert sha256(path.read_bytes()).hexdigest()==digest
                if verify_sources and (file_col==23 or k in RECONNECTED):
                    assert sha256(git_file(file)).hexdigest()==digest
    assert index(new,'À animer').keys()==index(old,'À animer').keys()-SOMMET
    completed=index(new,'Poses complétées')
    assert completed.keys()==RESTORED and batch.keys().isdisjoint(completed)
    prior=index(old,'Poses')
    for k,r in completed.items():
        a,b=old_slots[k],new_slots[k]
        assert a[11]==b[11]==YES and a[6]==b[6]
        assert r[4:9]==(a[8],b[8],a[5],b[5],b[5]-a[5])
        if k==DOG:
            assert prior[k][5]=='1 / R'
        else:
            assert prior[k][8:10]==('—','—')
        for file_col in (10,13):
            file='public/cqc/'+r[file_col]
            path=(ROOT/file).resolve()
            assert (ROOT/'public/cqc').resolve() in path.parents
            assert sha256(path.read_bytes()).hexdigest()==r[file_col+1]
            if verify_sources:
                assert sha256(git_file(file)).hexdigest()==r[file_col+1]
            with Image.open(path) as image:
                cells=[]
                for bounds in r[file_col+2].splitlines():
                    x,y,w,h=map(int,bounds.split(' · '))
                    cells.append((1+int(4*(y+h/2)/image.height),1+int(4*(x+w/2)/image.width)))
                expected=[(3,2) if file_col==13 else (1,2)] if k==DOG else [(4,2),(4,3)]
                assert cells==expected,(k,file,cells)
    for name in ('Avancement','Par profil'):
        def by_group(book):
            return {r[:2] if name=='Avancement' else r[-1]:r for r in rows(book,name)}
        earlier,later=by_group(old),by_group(new)
        for key in earlier.keys()&later.keys():
            if name=='Avancement' and key[0] in ('Direction','Support'):
                continue
            assert earlier[key][4:6]==(later[key][2],later[key][5]),(name,key)
    print('Comparaison terminée, 318 choix à la demande inchangés et 4 variantes de Raiden corrigées')


if __name__=='__main__':
    reference=sys.argv[1] if len(sys.argv)>1 else None
    before=read_before(reference)
    after=load_workbook(OUT,read_only=True,data_only=True)
    try:
        compare(before,after,verify_sources=not reference)
    finally:
        before.close()
        after.close()
