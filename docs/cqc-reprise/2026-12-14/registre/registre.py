"""Audit animation data and build the French Versus register. See README.md."""
from collections import defaultdict
from datetime import datetime
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile
import json
import mmap
import sys
from zipfile import ZipFile
from xml.etree import ElementTree as ET

import xlsxwriter
from xlsxwriter.utility import xl_col_to_name
from openpyxl import load_workbook

from sources import HERE

OUT=HERE/'CQC-Animations-20261214.xlsx'
TERRAIN={('archive__paz','oc-alternate-sauvetage'),('archive__paz','oc-alternate-pilote'),
         ('archive__raiden_vr','oc-alternate-simulation')}
POSES=dict(idle='Repos',walk='Marche',guard='Garde',crouch='Accroupi',attack='Attaque',hit='Impact',ko='K.-O.',
           jump='Saut',roll='Roulade',punch='Poing',heavy='Fort',low='Bas',throw='Saisie',charge='Charge',
           parry='Parade',recover='Reprise',deploy='Déploiement',shoot='Tir',reload='Recharge',
           optic='Optique',blade='Lame',brace='Appui',stomp='Pas lourd')
MOVES=dict(light='Léger',heavy='Fort',low='Bas',throw='Saisie',special='Spécial',specialDown='Spécial bas',
           specialForward='Spécial avant',specialBack='Spécial arrière',super='Super',utility='Utilitaire')
CUES=dict(intro='Intro',victoire='Victoire',defaite='Défaite',ko='K.-O.',nul='Nul',
          provocation='Provocation',resultat='Sortie gagnant',repos='Sortie perdant',auSol='Sortie K.-O.')
SYMBOLS=dict(idle='R',guard='G',crouch='A',hit='I',ko='K')
BASE='Repos seul'
PARTS='Pièces'
MIXED='Corps et pièces'
MANY='Poses multiples'
MIRROR_D='Droite + reflet'
MIRROR_G='Gauche + reflet'
YES='Oui'
NO='Non'
EM='—'
RIG='P'
PLAIN='D et G'
COUNTED=['direct','archives','differe']


def views(record,keys):
    """One observation per real face. Mirrored renders do not provide an extra drawing."""
    output=[]
    for side,d in enumerate(record.get('dirs',[])):
        if not d or record['mirror'] and (1,-1)[side]!=record['source']:
            continue
        def ids(cells):
            assert all(0<=i<len(keys) for i in cells),record['uid']
            return frozenset(min(keys[i]) for i in cells)
        assert set(d['actions'])<=set(POSES)
        assert set(d['moves'])==set(MOVES)
        assert set(d['cues'])==(set(CUES) if d['eligible'] else set())
        base=ids(d['actions']['idle'])
        all_tiles=frozenset().union(*(ids(cells) for cells in d['actions'].values()))
        raw_states={a:ids(cells) for a,cells in d['actions'].items()}
        raw_moves={a:ids(cells) for a,cells in d['moves'].items()}
        states={a:cells-(base if a!='idle' else set()) for a,cells in raw_states.items()}
        moves={a:cells-base for a,cells in raw_moves.items()}
        rest_states={a for a,v in raw_states.items() if a!='idle' and v&base}
        rest_moves={a for a,v in raw_moves.items() if v&base}
        cues={cue:ids(cells) for cue,cells in d['cues'].items()}
        assert all(v<=all_tiles for v in (*moves.values(),*cues.values()))
        output.append(dict(all=all_tiles,base=base,states=states,moves=moves,cues=cues,groups=d['groups'],
                           rest_states=rest_states,rest_moves=rest_moves))
    return output


def pair(values):
    if not values:
        return RIG
    return values[0] if len(set(values))==1 else ' / '.join(map(str,values))


def poses(faces):
    for state in POSES:
        counts=[]
        for face in faces:
            cells=face['states'].get(state)
            counts.append(EM if cells is None else count_cells(cells,state in face['rest_states']))
        yield pair(counts)


def count_cells(cells,uses_idle):
    if not cells:
        return 'R'
    return str(len(cells))+' + R' if uses_idle else len(cells)


def commands(faces):
    if not faces:
        return [RIG]*len(MOVES),None,None,None
    labels=[]
    groups={}
    repeats=0
    for command in MOVES:
        sequence=tuple(face['moves'][command] for face in faces)
        if not any(sequence):
            labels.append('R')
            repeats+=1
            continue
        key=groups.setdefault(sequence,chr(65+len(groups)))
        # A letter is shared only if all non-idle bitmaps coincide on both sides.
        labels.append(key+' · '+str(pair([count_cells(v,command in face['rest_moves'])
                                        for v,face in zip(sequence,faces,strict=True)])))
    return labels,len(groups),len(MOVES)-repeats,repeats


def ritual(faces):
    def show(cue,face):
        if cue not in face['cues']:
            return EM
        route=' '.join(SYMBOLS[a] for a in face['groups'][cue])
        return route+' · '+str(len(face['cues'][cue]))
    return [pair([show(cue,f) for f in faces]) for cue in CUES]


def build(cache):
    resources,controls,all_rgba=set(),None,set()
    options=[]
    for kind in COUNTED:
        # Polygon coordinates have already been checked by pixels.py. Skip the
        # large frame array when reading the summary and match every cell ID.
        with (cache/(kind+'.json')).open('rb') as fp, mmap.mmap(fp.fileno(),0,access=mmap.ACCESS_READ) as raw:
            start,end=raw.find(b',"frames":['),raw.rfind(b',"errors":[')
            assert 0<start<end
            data=json.loads(raw[:start]+raw[end:])
        pixels=json.loads((cache/(kind+'-pixels.json')).read_text())
        assert not data['errors'],data['errors'][:2]
        keys=pixels['keys']
        seen={i for row in data['rows'] for face in row.get('dirs',[]) if face
              for cells in face['actions'].values() for i in cells}
        assert seen==set(range(len(keys)))
        resources.update(pixels['sources'])
        if controls is None:
            controls=set(tuple(v) for v in data['all'])
        assert controls==set(tuple(v) for v in data['all'])
        for record in data['rows']:
            assert record['type']==kind
            key=record['uid'],record['id']
            dirs=record.get('dirs',[])
            distinct=views(record,keys)
            assert len(distinct)==(1 if record.get('mirror') else 2 if dirs else 0)
            if not dirs:
                assert record.get('rig') and record['composite']
            all_images=set().union(*(d['all'] for d in distinct))
            all_rgba.update(all_images)
            neutral=set().union(*(d['base'] for d in distinct))
            other=all_images-neutral
            if not dirs:
                directions=EM
                medium=PARTS
            else:
                if record['mirror']:
                    directions=MIRROR_D if record['source']==1 else MIRROR_G
                elif distinct[0]['all']==distinct[1]['all']:
                    directions='D et G identiques ou reflets'
                elif distinct[0]['all'] & distinct[1]['all']:
                    directions='D et G en partie communes'
                else:
                    directions=PLAIN
                medium=MIXED if record['composite'] or record.get('parts') else MANY if other else BASE
            drawn=bool(other)
            if key in TERRAIN:
                assert directions==MIRROR_D and len(other)==6 and len(neutral)==1,key
                assert set(distinct[0]['states'])=={'idle','walk','guard','crouch','attack','hit','ko'}
            labels,groups,used,reused=commands(distinct)
            valid=[f for f in distinct if f['cues']]
            if valid:
                assert len(valid)==len(distinct),key
                assert all(set(f['cues'])==set(CUES) for f in valid)
            state_list=list(poses(distinct))
            coverage=sum(all(face['states'].get(key) for face in distinct) for key in list(POSES)[1:7])
            options.append(dict(uid=record['uid'],id=record['id'],key=key,kind=kind,
                                name=record['name'],ep=record['ep'],label=record['label'] or record['id'],
                                medium=medium,mirror=record.get('mirror',False),directions=directions,
                                total=len(all_images),rest=len(neutral),drawn=drawn,other=len(other),
                                groups=groups,used=used,reused=reused,labels=labels,states=state_list,
                                coverage=coverage if distinct else None,
                                rituals=ritual(valid) if valid else [],eligible=bool(valid),
                                images=frozenset(all_images)))
    assert len(options)==len(controls)==len({o['key'] for o in options})==3437
    assert controls=={(o['uid'],o['id'],o['kind']) for o in options}
    assert TERRAIN<={o['key'] for o in options}
    options.sort(key=lambda o:(o['name'].casefold(),o['ep'],o['uid'],o['id']!='original',o['label'].casefold(),o['id']))
    by_uid=defaultdict(list)
    for o in options:
        by_uid[o['uid']].append(o)
    assert len(by_uid)==382 and all(rows[0]['id']=='original' for rows in by_uid.values())
    originals=[rows[0] for rows in by_uid.values()]
    outfits=[o for o in options if o['id']!='original']
    cols=['Personnage','Épisode','Tenue']
    widths=[35,28,45]
    tail=['UID','Identifiant de tenue']
    end=[52,55]
    tables={}
    def table(name,note,labels,sizes,records,freeze=2):
        assert all(len(r)==len(sizes)==len(labels) for r in records)
        tables[name]=(note,labels,sizes,records,freeze)
    profiles=[]
    for uid,items in by_uid.items():
        first,*costumes=items
        assert all(i['name']==first['name'] and i['ep']==first['ep'] for i in items)
        profiles.append([first['name'],first['ep'],first['medium'],first['total'],first['other'],first['groups'],
                         YES if first['eligible'] else NO,len(costumes),sum(o['drawn'] for o in costumes),
                         sum(o['medium']==BASE for o in costumes),sum(o['medium']==PARTS for o in costumes),
                         sum(o['mirror'] for o in costumes),sum(o['eligible'] for o in costumes),uid])
    table('Profils','Une ligne par incarnation. Les colonnes C à G décrivent la tenue d’origine. H à M concernent ses variantes équipables.',
          ['Personnage','Épisode','Original','Images','Hors repos','Jeux de poses','Rituels','Tenues','Avec action',
           'Repos seul','Pièces seules','Avec reflet','Avec rituels','UID'],
          [35,28,24,14,16,16,14,14,16,15,14,14,14,52],profiles)
    wardrobe=[]
    states=[]
    actions=[]
    rituals=[]
    for o in options:
        meta=[o['name'],o['ep'],o['label']]
        ids=[o['uid'],o['id']]
        src={'direct':'Local','archives':'Archive','differe':'À la demande'}[o['kind']]
        wardrobe.append(meta+[o['medium'],o['directions'],o['total'],o['rest'],o['other'],o['coverage'],
                        o['used'],o['groups'],YES if o['eligible'] else NO,src]+ids)
        states.append(meta+o['states']+ids)
        actions.append(meta+[o['groups'],o['used'],o['reused']]+o['labels']+ids)
        if o['eligible']:
            rituals.append(meta+[o['directions']]+o['rituals']+[0]+ids)
    table('Tenues','Les dessins de repos sont inclus dans Images. Les cellules et leurs reflets exacts comptent une seule fois par tenue. Les pièces articulées sont hors de ce décompte.',
          cols+['Support','Directions','Images','Repos','Hors repos','États sur 6','Commandes sur 10',
          'Jeux de poses','Rituels','Accès']+tail,widths+[25,30,13,13,15,14,17,16,14,20]+end,wardrobe)
    table('Poses','Cases du catalogue par direction. Le tiret indique une action sans piste, R une piste qui reprend le repos, P un assemblage de pièces. Deux nombres donnent droite puis gauche.',
          cols+list(POSES.values())+tail,widths+[16]*len(POSES)+end,states)
    table('Commandes','Dans une ligne, la même lettre indique les mêmes dessins hors repos. Le nombre donne les images distinctes par côté. R indique uniquement le repos et P un assemblage de pièces.',
          cols+['Jeux de poses','Hors repos','Repos seul']+list(MOVES.values())+tail,
          widths+[16]*3+[19]*10+end,actions)
    table('Rituels','Uniquement les tenues acceptées par le moteur des rituels. Les lettres donnent les poses en ordre de passage. Le nombre indique les images sources distinctes par direction.',
          cols+['Directions']+list(CUES.values())+['Dédiés']+tail,widths+[28]+[24]*9+[13]+end,rituals)
    shared=defaultdict(list)
    for o in options:
        if o['images']:
            shared[o['images']].append(o)
    repeats=[]
    for number,group in enumerate((g for g in shared.values() if len(g)>1),1):
        for o in group:
            repeats.append([number,o['name'],o['ep'],o['label'],o['total'],o['uid'],o['id']])
    table('Réemplois','Un groupe réunit les options dont tous les dessins du corps sont communs, reflets exacts compris. Les incarnations restent distinctes. Les pièces et les effets peuvent varier.',
          ['Groupe']+cols+['Images']+tail,[15]+widths+[14]+end,repeats)
    def summary(rows):
        return [len(rows),sum(o['drawn'] for o in rows),sum(o['medium']==BASE for o in rows),
                sum(o['medium']==PARTS for o in rows),sum(o['mirror'] for o in rows),
                sum(o['eligible'] for o in rows),len(set().union(*(o['images'] for o in rows)))]
    stats=[['Originaux']+summary(originals),['Tenues']+summary(outfits),['Ensemble']+summary(options)]
    assert stats[-1][-1]==len(all_rgba)
    return tables,stats,len(resources)


def make_book(tables,stats,count):
    data=BytesIO()
    book=xlsxwriter.Workbook(data,{'in_memory':True,'strings_to_urls':False,'strings_to_formulas':False})
    book.set_properties({'title':'CQC  •  Registre des animations du Versus','author':'CQC','created':datetime(2026,12,14)})
    navy='#112B36'
    green='#156D60'
    white='#FFFFFF'
    def fmt(**kw):
        return book.add_format(dict({'font_name':'Calibri','font_size':11,'font_color':navy,
                                     'indent':1,'valign':'vcenter','text_wrap':True},**kw))
    title=fmt(font_color=white,bg_color=navy,font_size=16,bold=True)
    sub=fmt(font_color=white,bg_color=green,bold=True)
    note=fmt(font_color='#174F42',bg_color='#DBF0E9')
    link=fmt(font_color=green,bg_color='#DBF0E9',bold=True,underline=1,align='center',indent=0)
    text=[fmt(bg_color=c) for c in (white,'#F0F5F7')]
    figures=[fmt(bg_color=c,align='center',indent=0) for c in (white,'#F0F5F7')]
    accent=fmt(bg_color='#DDF1E7',bold=True,font_color=green)
    warn=fmt(bg_color='#FFF1C6',font_color='#7D5211',bold=True,align='center',indent=0)
    none=fmt(bg_color='#F7F8F8',font_color='#687A80',align='center',indent=0)
    badge=fmt(bg_color='#E3EFF9',bold=True,font_color='#254F70')
    names=['Synthèse',*tables]
    sheets={name:book.add_worksheet(name) for name in names}
    for n,ws in sheets.items():
        ws.hide_gridlines(2)
        ws.set_tab_color({'Synthèse':navy,'Poses':'#517F93','Commandes':'#38638B','Rituels':'#BE8B3B'}.get(n,green))
        ws.set_landscape()
        ws.fit_to_pages(1,0)
        ws.set_paper(9)
        ws.set_footer('&LCQC   /   '+n+'&R&P   /   &N')
        ws.set_margins(.25,.25,.35,.35)
        ws.set_zoom(82)
    def jump(ws,i,j,target):
        ws.write_url(i,j,"internal:'"+target+"'!A1",link,target)
    ws=sheets['Synthèse']
    ws.fit_to_pages(1,1)
    ws.merge_range('A1:H1','CQC     /     Archives des mouvements du Versus     •     14 décembre 2026',title)
    ws.set_row(0,39)
    ws.set_row(1,28)
    ws.merge_range('A2:B2','Consulter les tableaux',note)
    for i,target in enumerate(tables,2):
        jump(ws,1,i,target)
    for j,w in enumerate([24,16,18,16,16,17,17,19]):
        ws.set_column(j,j,w)
    ws.write_row('A4',['Périmètre','Options','Avec action','Repos seul','Pièces seules','Avec reflet','Avec rituels','Dessins distincts'],sub)
    ws.set_row(3,35)
    for i,row in enumerate(stats,4):
        ws.write_row(i,0,row,accent if i==6 else text[i%2])
        ws.set_row(i,25)
    guide=[
        ('Périmètre','Le registre regroupe les commandes du Versus et son vestiaire, avec Parallaxe. Une incarnation compte une tenue d’origine. Les autres choix apparaissent dans Tenues, y compris ceux chargés à la demande.'),
        ('Dessins distincts',f'Les {count} sources PNG distinctes des sprites ont été contrôlées par empreinte. Le total élimine les doublons de pixels visibles et les reflets horizontaux exacts, y compris entre les options. Les pièces seules sont hors décompte.'),
        ('Avec action','Au moins un dessin diffère du repos. Ce critère ne garantit ni animation complète, ni geste inédit. Les colonnes Avec reflet et Avec rituels peuvent recouper les autres colonnes.'),
        ('Directions','D désigne la droite et G la gauche. Un nombre unique donne la quantité par côté, ou le côté source d’un reflet. Deux nombres séparés par une barre donnent la droite puis la gauche.'),
        ('Poses','Les pistes sont comptées hors repos, sauf la colonne Repos. Le tiret indique une piste absente. R seul signale la reprise du repos, + R un partage partiel avec le repos. P désigne des pièces articulées.'),
        ('Six états','Marche, garde, position accroupie, attaque, impact et K.-O. sont comptés lorsque la piste propose au moins un dessin hors repos pour chaque côté source. Les effets et déplacements du corps entier ne créent aucun dessin supplémentaire.'),
        ('Commandes','La simulation des dix commandes échantillonne le sélecteur des images sans interruption. Pour chaque tenue, chaque lettre désigne un ensemble de dessins hors repos. Les changements de durée et d’ordre ne créent pas un nouvel ensemble.'),
        ('Rituels','Aucune nouvelle séquence dédiée. Les rituels de combat assemblent les poses existantes. R désigne le repos, G la garde, A la posture accroupie, I l’impact et K le K.-O. Chaque total mesure les dessins distincts de la séquence.'),
        ('Sélection','La sélection peut réutiliser la garde et le repos si le cadre et le chargement le permettent. La désélection efface le portrait sortant. Ces transitions, les messages de provocation et les effets de finition sont hors des comptes.'),
        ('Portée','Les poses viennent des catalogues actifs. Les variantes à la demande passent par le chargeur du jeu avec des octets vérifiés localement. Le registre ne certifie ni la disponibilité en ligne, ni la fidélité visuelle aux œuvres d’origine.'),
    ]
    for i,(label,body) in enumerate(guide,8):
        ws.set_row(i,42)
        ws.write(i,0,label,sub)
        ws.merge_range(i,1,i,7,body,text[i%2])
    ws.freeze_panes(2,0)
    for name,(desc,headers,widths,rows,freeze) in tables.items():
        ws=sheets[name]
        ws.merge_range(0,0,0,1,'Versus    /    '+name,title)
        jump(ws,0,2,'Synthèse')
        ws.merge_range(1,0,1,5,desc,note)
        ws.set_row(0,35)
        ws.set_row(1,42)
        ws.set_row(2,38)
        ws.write_row(2,0,headers,sub)
        ws.freeze_panes(3,freeze)
        ws.autofilter(2,0,len(rows)+2,len(headers)-1)
        ws.repeat_rows(0,2)
        for j,w in enumerate(widths):
            ws.set_column(j,j,w)
        for i,row in enumerate(rows,3):
            lines=2
            for j,v in enumerate(row):
                style=text[i%2]
                if v is None or v in (EM,RIG):
                    style=none
                elif v=='R' or v==BASE:
                    style=warn
                elif v==YES:
                    style=accent
                elif isinstance(v,int):
                    style=figures[i%2]
                elif (j==(3 if name=='Réemplois' else 2) and name!='Profils' and row[-1]=='original') or v in (PARTS,MIXED):
                    style=badge
                if isinstance(v,str):
                    lines=max(lines,1+len(v)//int(widths[j]*.80))
                ws.write(i,j,v,style)
            ws.set_row(i,lines*15+4)
    book.close()
    return data.getvalue()


def check(binary,tables,stats):
    with ZipFile(BytesIO(binary)) as z:
        assert z.testzip() is None
        for n,(_,labels,_,rows,_) in enumerate(tables.values(),2):
            root=ET.fromstring(z.read(f'xl/worksheets/sheet{n}.xml'))
            assert root.find('.//{*}pane').attrib['state']=='frozen'
            assert root.find('.//{*}autoFilter').attrib['ref']==f'A3:{xl_col_to_name(len(labels)-1)}{len(rows)+3}'
    book=load_workbook(BytesIO(binary),read_only=True,data_only=True)
    assert book.sheetnames==['Synthèse',*tables]
    rows=book['Synthèse'].iter_rows(min_row=5,max_row=7,values_only=True)
    assert list(map(list,rows))==stats
    for name,(_,labels,_,records,_) in tables.items():
        sheet=book[name]
        assert sheet.max_row==len(records)+3 and sheet.max_column==len(labels)
        for i,(got,ref) in enumerate(zip(sheet.iter_rows(min_row=3,values_only=True),[labels,*records],strict=True),3):
            assert tuple(ref)==got,(name,i,got[:3])
    assert stats[-1][1]==sum(row[1] for row in stats[:2])
    for row in stats:
        assert row[1]==sum(row[2:5]),row
    assert stats[0][1:7]==[382,357,1,24,1,354]
    assert stats[1][1]==3055
    assert stats[-1][6]==len(tables['Rituels'][3])
    assert all(row[-3]==0 for row in tables['Rituels'][3])
    expected={tuple(row[-2:]) for row in tables['Tenues'][3] if row[11]==YES}
    assert expected=={tuple(row[-2:]) for row in tables['Rituels'][3]}
    assert TERRAIN<=expected
    for row in tables['Tenues'][3]:
        if tuple(row[-2:]) in TERRAIN:
            assert row[4:11]==[MIRROR_D,7,1,6,6,10,4]
    book.close()


def main():
    tables,stats,count=build(Path(sys.argv[1]))
    data=make_book(tables,stats,count)
    assert len(data)<2_900_000
    check(data,tables,stats)
    print(stats,count,'PNG',len(data),'octets',flush=True)
    if '--check' in sys.argv:
        assert data==OUT.read_bytes()
    else:
        with NamedTemporaryFile(dir=HERE,suffix='.tmp',delete=False) as fp:
            fp.write(data)
        Path(fp.name).replace(OUT)


if __name__=='__main__':
    main()
