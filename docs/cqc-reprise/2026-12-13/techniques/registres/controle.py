"""Verify the Excel export against a saved Versus JSON roster or the live game."""
import json
from zipfile import ZipFile
from xml.etree import ElementTree as ET

from openpyxl import load_workbook

from registre import OUT, SLOTS, collect, read_live


def check_guards(wb,fighters):
    """Independently reconstruct each link from its displayed keys and in-game UID."""
    tab=wb['Liaisons']
    assert tab['G3'].value=='Garde reprise ?'
    keys={key:slot for slot,(_,key) in SLOTS.items()}
    profiles={f['uid']:f['combat'] for f in fighters}
    seen,blocked=set(),set()
    signatures=short=0
    for row in tab.iter_rows(min_row=4,values_only=True):
        uid=row[-1]
        a,b=[keys[key] for key in row[3].split(' → ')]
        link=(uid,a,b)
        assert link not in seen and [a,b] in profiles[uid]['links'],link
        seen.add(link)
        m=profiles[uid]['moves'][a]
        active_end=m['startup']+m['active']
        assert row[9]==m['startup'] and row[10]+1==min(active_end+12,active_end+m['recovery'])
        short+=m['recovery']<12
        assert row[6] in ('Oui','Non')
        if row[6]=='Oui':
            blocked.add(link)
            sig=profiles[uid]['signature']
            signatures+=(a,b)==(sig['from'],sig['to'])
    raw=json.loads(OUT.with_name('garde.json').read_text(encoding='utf-8'))
    expected={(r['uid'],r['from'],r['to']) for r in raw}
    assert blocked==expected and len(seen)==795 and len(blocked)==44 and signatures==11
    assert len(seen-blocked)==751 and short==5
    print('Garde reprise',len(blocked),'dont signatures',signatures,'· Suite reçue',len(seen-blocked),
          '· Créneaux écourtés',short)


def main():
    fighters=read_live()
    data=collect(fighters)
    wb=load_workbook(OUT,read_only=True,data_only=True)
    for tab,records in zip(('Profils','Techniques','Liaisons','Effets'),data,strict=True):
        observed=wb[tab].iter_rows(min_row=4,values_only=True)
        for i,(actual,expected) in enumerate(zip(observed,records,strict=True),4):
            assert tuple(expected)==actual,(tab,i,expected[0])
    check_guards(wb,fighters)
    sheet=[list(row) for row in wb['Fiche'].iter_rows(values_only=True)]
    assert sheet[2][1]==data[0][0][0] and sheet[23][1]==fighters[0]['uid']
    assert sheet[4][1]==fighters[0]['combat']['signature']['name']
    assert sheet[5][3]==data[0][0][8]
    for idx,slot in enumerate(SLOTS):
        expected=data[1][idx]
        assert sheet[10+idx][:10]==[expected[j] for j in (2,3,4,8,9,10,12,13,14,11)],slot
        assert sheet[10+idx][11]==idx+1
    with ZipFile(OUT) as z:
        assert z.testzip() is None
        xml=ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
        selector=xml.find('.//{*}dataValidation')
        assert selector.attrib['sqref']=='B3' and selector.attrib['type']=='list'
        assert selector.find('{*}formula1').text=='Incarnations'
        for i,slot in enumerate(SLOTS,11):
            formula=xml.find(f'.//{{*}}c[@r="L{i}"]/{{*}}f').text
            assert f'|{slot}"' in formula and 'MATCH(' in formula
        for n in (2,3,4,5):
            tab=ET.fromstring(z.read('xl/worksheets/sheet'+str(n)+'.xml'))
            assert tab.find('.//{*}autoFilter') is not None
            if n==4:
                assert tab.find('.//{*}autoFilter').attrib['ref']=='A3:N798'
                assert tab.find('.//{*}conditionalFormatting').attrib['sqref']=='G4:G798'
    assert OUT.stat().st_size<2_000_000
    print(OUT.name,'OK',*[len(rows) for rows in data])


if __name__=='__main__':
    main()
