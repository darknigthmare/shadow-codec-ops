"""Ajouter les sauts d’Élévation aux 108 feuilles du classeur Cadence."""
import argparse
from hashlib import sha256
from io import BytesIO
from os.path import relpath
import json
from pathlib import Path
import re
import runpy
import subprocess
from urllib.parse import quote
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import openpyxl
from PIL import Image

OUT = Path(__file__).resolve().parent
PASS = OUT.parent
PRIOR = 108
CADENCE = PASS.parent / 'cadence'
ROOT = PASS.parents[3]
CQC = ROOT / 'public/cqc'
GAME = CQC / 'originals/veilbreak'
ART = GAME / 'assets'
INPUT = CQC / 'data/veilbreak-content.json'
ATLAS = PASS / 'actors/atlas.json'
IMPULSE = PASS / 'actors/impulse.json'
PREVIOUS = CADENCE / 'tracking/CQC-Veilbreak-cadence-20261212.xlsx'
BASE_SHA = 'cf232b86d583f24f02c1c2fe6c81ac6840adc5a4d8b51a6df6ef479b82353ca8'
OUTPUT = OUT / 'CQC-Veilbreak-elevation-20261212.xlsx'
REVISION = 'codex/cqc-atmosphere-20261212'
TABS = ['Bilan Élévation','Sauts par agent','Planches de saut','Sauts par tenue',
        'Découpes des sauts','Galerie Élévation']
MAIN, AGENTS, SHEETS, OUTFITS, POSES, MEDIA = TABS
PRIOR_LINKS = ['Bilan Cadence','Bilan Riptide','Tenues à examiner']
PHASES = ['Montée','Sommet','Réception','Descente','Flexion','Sprint']
ORDER = [4,0,1,3,2,5]
FILES = [('elevation','Élévation','library'),('impulse','Impulsion','extra')]
OLD_COUNT = 200
REFERENCE = 230
old=runpy.run_path(str(CADENCE/'tracking/build.py'))
sheet, strip, link, table, data, digest, cell, unique, external, looks = (
    old[k] for k in ('sheet','strip','link','table','data','digest','cell','unique','external','looks'))
GOLD, PAPER, INK, WHITE, TEAL = (old[k] for k in ('GOLD','PAPER','INK','WHITE','TEAL'))


def sources():
    paths=[INPUT,ATLAS,IMPULSE,CADENCE/'tracking/readback.json',GAME/'battle-elevation.js',
           GAME/'battle-mobility.js',GAME/'battle-poses.js']
    for folder,*_ in FILES:
        paths.extend(sorted((ART/folder).glob('*.png')))
    return {f.relative_to(ROOT).as_posix():digest(f) for f in paths if f.is_file()}


# Call the game loader against measured dimensions. The callback records its
# drawImage arguments rather than opening a browser or rewriting any picture.
LOADER = r"""
const assert=require('node:assert/strict');
const fs=require('node:fs');
const sandbox={};
for(const file of ['battle-elevation.js','battle-poses.js','battle-mobility.js'])
  require('node:vm').runInNewContext(fs.readFileSync(file,'utf8'),sandbox,{filename:file});
const {VeilbreakElevation:library,VeilbreakImpulse:extra,VeilbreakJump:loader,
       VeilbreakPoses:renderer,VeilbreakMobility:mobility}=sandbox;
const {sizes,roster,height}=JSON.parse(fs.readFileSync(0,'utf8'));
(async()=>{
  const counts={},geometry={};
  const sprites=Object.keys(roster);
  const load=async path=>{
    counts[path]=(counts[path]||0)+1;
    const [naturalWidth,naturalHeight]=sizes[path];
    return {image:{naturalWidth,naturalHeight,path}};
  };
  const maps=await loader.load([...sprites,...sprites],load);
  assert.equal(maps.size,sprites.length);
  assert.equal(Object.keys(library).length,sprites.length);
  assert.equal(Object.keys(extra).length,sprites.length);
  const baseOnly=await loader.load(sprites,async(path)=>{
    if(path.includes('/impulse/'))return null;
    const [naturalWidth,naturalHeight]=sizes[path];
    return {image:{naturalWidth,naturalHeight,path}};
  });
  assert.equal(baseOnly.size,sprites.length);
  for(const entry of baseOnly.values()){
    assert.equal(entry.impulsePath,null);
    assert.equal(loader.sequence(entry,22),entry.cells[0]);
  }
  const absent=await loader.load(sprites,async()=>{throw Error('offline')});
  assert.equal(absent.size,0);
  const wrong=await loader.load(sprites,async()=>({image:{naturalWidth:1,naturalHeight:1}}));
  assert.equal(wrong.size,0);
  for(const [sprite,pack] of maps) {
    const [uid,path,impulsePath]=roster[sprite];
    assert.equal(pack.id,uid);
    assert.equal(pack.path,path);
    assert.equal(pack.cells.length,3);
    assert.equal(pack.impulsePath,impulsePath);
    assert.equal(pack.impulse.length,3);
    const all=[...pack.cells,...pack.impulse];
    for(const [tick,index] of [[0,4],[3,0],[13,1],[22,3],[34,2],[38,4]]){
      assert.equal(loader.sequence(pack,tick),all[index]);
    }
    // Controlled state samples of the exact selectors the game calls.
    for(const face of [-1,1]){
      const p={slot:0,face,x:400,vx:0,life:100,f:{id:uid,playable:true}};
      const state={a:p,frame:0,phase:'fight',round:1,events:[]};
      const read=reduced=>mobility.pose(p,{path:sprite},{jump:maps},reduced);
      mobility.advance(state,[p]);
      function tick(event,vy,ground,idx){
        state.frame++;p.vy=vy;p.onGround=ground;
        if(event)state.events.push({actor:0,frame:state.frame,type:event});
        p.x+=p.vx;
        mobility.advance(state,[p]);
        const target=all[idx],source=read(false);
        assert.equal(source.phase,target.phase);
        assert.equal(source.image,target.image);
        assert.ok(source.elevation);
        for(const k of ['x','y','w','h','ratio','sole','tuck'])assert.equal(source[k],target[k]);
        assert.equal(read(true),null);
      }
      tick('jump',-12,false,4);tick(null,-11,false,4);tick(null,-10,false,0);
      tick(null,0,false,1);tick(null,5,false,3);tick(null,0,true,2);
      p.vx=face*4;p.cool=10;
      tick('dash',0,true,4);tick(null,0,true,4);tick(null,0,true,4);tick(null,0,true,5);
    }
    const metrics=[];
    for(const [i,p] of all.entries()){
      const phase=['rise','apex','land','fall','spring','sprint'][i];
      assert.equal(p.phase,phase);
      assert.equal(p.image.path,i<3?path:impulsePath);
      const calls=[];
      for(const [width,pivot] of [[95,.3],[198,.67]]){
        const ctx={drawImage(image,x,y,w,h,dx,dy,dw,dh){
          assert.equal(image,p.image);
          assert.deepEqual([x,y,w,h],[p.x,p.y,p.w,p.h]);
          assert.ok(Math.abs(dw/w-dh/h)<1e-8);
          assert.ok(Math.abs(dx+p.sole*dw/w-pivot*width)<1e-7);
          assert.ok(Math.abs(dy+dh-height)<1e-7);
          calls.push([dx-pivot*width,dw,dh]);
        }};
        renderer.draw(ctx,p,width,height,pivot);
      }
      assert.equal(calls.length,2);
      assert.ok(calls[0].every((v,k)=>Math.abs(v-calls[1][k])<1e-7));
      const [left,w,h]=calls[0];
      metrics.push({phase,rect:[p.x,p.y,p.w,p.h,p.sole,p.ratio],
        left,right:left+w,height:h,tuck:p.tuck*height});
    }
    geometry[sprite]=metrics;
  }
  process.stdout.write(JSON.stringify({library,extra,counts,geometry}));
})().catch(err=>{console.error(err);process.exitCode=1});
"""


def load_registry(catalog,atlas):
    roster=looks(catalog)
    entries={uid:[v['path'] for v in atlas if uid in v['outfits']] for uid in roster}
    assert all(len(entry)==2 for entry in entries.values()),"Les deux registres doivent couvrir les 80 tenues."
    sizes={r['path']:r['size'] for r in atlas}
    request=dict(height=REFERENCE,sizes=sizes,roster={
        c['sprite']:[f['id'],*entries[uid]] for uid,(f,c) in roster.items()})
    result=subprocess.run(['node','-e',LOADER],cwd=GAME,stdout=subprocess.PIPE,
                          input=json.dumps(request),text=True)
    if result.returncode:
        raise RuntimeError('Le contrôle des dessins dans les modules du jeu a échoué.')
    parsed=json.loads(result.stdout)
    assert parsed['counts']=={path:1 for path in sizes}
    return parsed


def inventory(catalog):
    atlas=data(ATLAS)+data(IMPULSE)
    registered=load_registry(catalog,atlas)
    sheets=unique(atlas,'path')
    assert len(sheets)==len({p['sha256'] for p in atlas})==40
    assert {CQC/path for path in sheets}=={p for folder,*_ in FILES for p in (ART/folder).glob('*.png')}
    agents,files,outfits,poses=[],[],[],[]
    for agent in catalog['fighters']:
        actor,name=agent['id'],agent['name']
        requirement=unique(agent['assetRequirements'])[actor+'_jump']
        assert requirement['status']=='illustrated',actor
        assert requirement['poses']=='battle-elevation.js' and requirement['motion']=='battle-mobility.js'
        actor_heights=[]
        for half in [1,2]:
            costumes=agent['costumes'][(half-1)*4:half*4]
            assert len(costumes)==4
            paths=[]
            for group,(folder,label,library) in enumerate(FILES):
                path=f'originals/veilbreak/assets/{folder}/{actor}_{half}.png'
                paths.append(path)
                meta=sheets[path]
                native=CQC/path
                assert meta['sha256']==digest(native)
                w,h=meta['size']
                with Image.open(native) as image:
                    assert image.size==(w,h) and image.mode=='RGBA'
                    image.verify()
                assert [c['id'] for c in costumes]==meta['outfits'] and len(meta['cells'])==4
                margins=[]
                drawn=set()
                for look,rects in zip(costumes,meta['cells']):
                    uid,sprite=look['id'],look['sprite']
                    assert registered[library][sprite]==[actor,path,w,h,rects],uid
                    live=registered['geometry'][sprite]
                    assert len(live)==6 and len(rects)==3
                    for i,rect in enumerate(rects,start=3*group):
                        m=live[i]
                        x,y,cw,ch,sole,ratio=rect
                        assert m['rect']==rect,uid
                        assert 0<x<x+cw<w and 0<y<y+ch<h and 0<sole<cw and ratio>0,uid
                        assert abs(m['height']-REFERENCE*ratio)<1e-6 and m['tuck']>=0
                        margin=min(x,y,w-x-cw,h-y-ch)
                        margins.append(margin)
                        drawn.add(tuple(rect[:4]))
                        poses.append([name,look['name'],PHASES[i],cw,ch,sole,round(100*ratio,2),
                                      round(m['height'],2),round(m['tuck'],2),margin,x,y,
                                      round(m['left'],2),round(m['right'],2),uid,path])
                assert len(drawn)==12
                files.append([name,label,half,'1 à 4' if half==1 else '5 à 8',w,h,len(drawn),min(margins),
                              native.stat().st_size,native.name,meta['sha256'],path])
            for col,look in enumerate(costumes,1):
                uid,sprite=look['id'],look['sprite']
                live=registered['geometry'][sprite]
                heights=[round(live[i]['height'],2) for i in ORDER]
                outfits.append([name,look['name'],half,col,*heights,round(live[1]['tuck'],2),
                                round(min(m['left'] for m in live),2),round(max(m['right'] for m in live),2),
                                uid,sprite,*paths,actor])
                actor_heights.append(heights)
        levels=[round(sum(group)/len(group),2) for group in zip(*actor_heights)]
        agents.append([name,4,len(agent['costumes']),6*len(actor_heights),*levels,'Illustré',
                       requirement['poses'],requirement['motion'],requirement['id'],actor])
    assert len(agents)==10 and len(files)==40 and len(outfits)==80 and len(poses)==480
    return agents,files,outfits,poses


def gallery(book,files,revision):
    def address(path):
        return 'https://github.com/darknigthmare/shadow-codec-ops/blob/'+quote(revision,safe='/')+'/'+quote(path)
    rows=[]
    for name,label,half,looks,w,h,_,_,size,filename,sha,src in files:
        path=(CQC/src).relative_to(ROOT).as_posix()
        caption=f'{name} • Tenues {looks}'
        rows.append([label,caption,filename,f'{w} × {h}','Fichier','GitHub',size,sha,path,address(path)])
    # Keep all older worksheet XML unchanged and rebase its relative links here.
    for record in book['Galerie Cadence'].iter_rows(min_row=4,values_only=True):
        group,description,name,dimensions,_,_,size,sha,path,_=record
        p=(ROOT/path).resolve()
        assert p.is_relative_to(PASS.parent) or p.is_relative_to(ART)
        assert p.stat().st_size==size and digest(p)==sha,path
        caption=description if group=='Archives' else group+' • '+description
        rows.append(['Archives',caption,name,dimensions,'Fichier','GitHub',size,sha,path,address(path)])
    assert len({r[8] for r in rows})==len(rows)==len(files)+OLD_COUNT
    return rows


def summary(book,catalog,rows):
    sh=sheet(book,MAIN,'VEILBREAK    /    Élévation    /    Sauts et ruées    /    12 décembre 2026',
             [20,15,12,16,15,19,17,17,15,16],color=GOLD)
    metrics=[
        ('Planches inédites',len(rows[SHEETS]),'Deux séries de vingt planches couvrent les dix agents. Le catalogue passe de 809 à 849 images natives. Chaque fichier PNG réunit quatre tenues sur trois rangées.'),
        ('Dessins ajoutés',len(rows[POSES]),'Les planches Élévation donnent la montée, le sommet et la réception. Les planches Impulsion apportent la descente, la flexion et une foulée de sprint.'),
        ('Tenues équipées',len(rows[OUTFITS]),'Chaque tenue existante conserve le même emplacement dans les deux séries. Les hauteurs se lisent dans l’ordre du saut, de la flexion à la réception, puis pour le sprint.'),
        ('Agents illustrés',len(rows[AGENTS]),'Les dix demandes de dessins de saut encore ouvertes dans Cadence sont illustrées. La table par agent donne les hauteurs moyennes des huit tenues.'),
        ('Projections contrôlées',2*len(rows[POSES]),'Le moteur calcule la projection de chaque découpe à deux largeurs. Les deux vérifications comparent les proportions, le pivot et le bord inférieur pour une même hauteur debout de 230 px.'),
        ('Demandes historiques',2154,'La liste Tenues à examiner conserve les demandes de costumes antérieures. Le travail de mouvement porte sur les agents originaux de VEILBREAK. Aucun nouveau costume n’est compté.'),
        ('Médias du lot',sum(r[0]!='Archives' for r in rows[MEDIA]),'La galerie ouvre les deux séries de planches dans le dépôt. La rubrique et le numéro de planche permettent de distinguer les fichiers de même nom.'),
        ('Médias historiques',sum(r[0]=='Archives' for r in rows[MEDIA]),'Utiliser la galerie Élévation pour les anciens médias. Leurs liens y sont recalculés depuis ce classeur. Les 108 feuilles précédentes gardent leurs données et leurs relations XML.')]
    for i,(label,n,note) in enumerate(metrics,4):
        strip(sh,i,1,2,label,TEAL,WHITE)
        cell(sh,i,3,n,GOLD,INK,True,13,True)
        strip(sh,i,4,10,note,PAPER if i%2==0 else WHITE,INK,False)
        sh.row_dimensions[i].height=40
    strip(sh,13,1,10,'ACCÈS DIRECT    /    Les trois derniers liens ouvrent les relevés historiques.')
    for i,name in enumerate(TABS[1:]+PRIOR_LINKS):
        row=14+i//2
        first=1+5*(i%2)
        link(sh,row,first,first+4,name)
        sh.row_dimensions[row].height=28
    strip(sh,19,1,10,'LECTURE    /    Dessins et portée des contrôles')
    strip(sh,20,1,10,'Le saut utilise cinq dessins. La ruée partage la flexion, puis passe à la foulée de sprint. Sa fin emploie des poses existantes. Un cycle de course complet reste à dessiner.',PAPER,INK,False)
    sh.row_dimensions[20].height=36
    strip(sh,21,1,10,'Les mesures reposent sur les fichiers et les calculs du jeu exécutés avec des états simulés dans les deux sens. Elles ne mesurent ni la fluidité sur appareil ni la qualité visuelle perçue.',WHITE,INK,False)
    sh.row_dimensions[21].height=36
    strip(sh,22,1,10,'SUITE    /    Travaux encore ouverts dans le catalogue au moment du relevé')
    for i,item in enumerate(catalog['production']['openWork'],23):
        strip(sh,i,1,10,item,PAPER if i%2==0 else WHITE,INK,False)
        sh.row_dimensions[i].height=41
    sh.freeze_panes='A4'


def append(book,catalog,revision):
    agents,files,outfits,poses=inventory(catalog)
    rows={AGENTS:agents,SHEETS:files,OUTFITS:outfits,POSES:poses,MEDIA:gallery(book,files,revision)}
    summary(book,catalog,rows)
    phases=[PHASES[i] for i in ORDER]
    table(book,AGENTS,'Hauteur moyenne de la silhouette en pixels pour les huit tenues de chaque agent, avec une hauteur de référence de 230 px. Le statut du saut est lu dans le catalogue.',
          [21,12,11,11,13,13,13,13,13,13,14,30,30,44,24],
          ['Agent','Planches','Tenues','Dessins',*phases,'Saut','Dessins • module','Mouvement • module','Demande du catalogue','ID agent'],
          agents,11)
    table(book,SHEETS,'Une paire de planches porte le même nom dans deux dossiers distincts. Les quatre colonnes suivent l’ordre des tenues dans le catalogue. La marge donne la plus petite distance entre une découpe et un bord du PNG.',
          [21,17,11,12,12,12,12,12,15,36,73,71],
          ['Agent','Série','N°','Tenues','Largeur','Hauteur','Dessins','Marge','Octets','Fichier','SHA-256','PNG'],
          files,10)
    table(book,OUTFITS,'Hauteurs affichées en pixels pour une stature de référence de 230 px. Le numéro de planche et la colonne sont communs aux séries Élévation et Impulsion. Le repli au sommet relève le bord inférieur de la silhouette.',
          [20,27,11,11,12,12,12,12,12,12,13,18,18,41,70,70,70,24],
          ['Agent','Tenue','Planche','Colonne',*phases,'Repli (px)','Limite gauche','Limite droite','ID tenue','Base','Élévation','Impulsion','ID agent'],
          outfits,11,pin='C4')
    table(book,POSES,'Dimensions, pivot et marge en pixels de la planche native. Le pivot est relatif à la découpe. L’échelle donne la hauteur du dessin en pourcentage de la stature debout. La projection et le repli utilisent la référence de 230 px.',
          [20,26,15,11,11,11,13,15,14,11,12,12,13,13,41,70],
          ['Agent','Tenue','Phase','Largeur','Hauteur','Pivot X','Échelle (%)','Projection','Repli','Marge','X','Y','Gauche','Droite','ID tenue','PNG'],
          poses,10,height=32,pin='C4')
    sh=table(book,MEDIA,'Les liens Fichier suivent la structure du dépôt. Les liens GitHub ciblent la révision '+revision+'. La publication du classeur ne garantit pas la disponibilité de ces adresses.',
             [15,45,43,20,13,13,16,73,89,126],
             ['Rubrique','Vue','Nom','Format','Local','En ligne','Octets','SHA-256','Chemin','Adresse'],
             rows[MEDIA],6,height=34)
    for i,r in enumerate(rows[MEDIA],4):
        external(sh.cell(i,5),Path(relpath(ROOT/r[8],OUT)).as_posix())
        external(sh.cell(i,6),r[9])
    return rows


def pack(book):
    assert len(book.sheetnames)==PRIOR+len(TABS)
    book.active=PRIOR
    book.views[0].firstSheet=PRIOR
    raw,output=BytesIO(),BytesIO()
    book.save(raw)
    with ZipFile(PREVIOUS) as old,ZipFile(raw) as new,ZipFile(output,'w') as destination:
        preserve={p for p in old.namelist() if p.startswith('xl/worksheets/')}|{'docProps/core.xml'}
        assert sum(bool(re.fullmatch(r'xl/worksheets/sheet[0-9]+\.xml',p)) for p in preserve)==PRIOR
        assert preserve.issubset(new.namelist())
        for path in new.namelist():
            info=ZipInfo(path,date_time=(2026,12,12,0,0,0))
            info.create_system=3
            destination.writestr(info,(old if path in preserve else new).read(path),ZIP_DEFLATED)
    with ZipFile(PREVIOUS) as old,ZipFile(output) as final:
        assert final.testzip() is None
        assert all(old.read(p)==final.read(p) for p in preserve)
    output.seek(0)
    return output,sum(p.endswith('.rels') for p in preserve)


def verify(stream,names,rows):
    check=openpyxl.load_workbook(stream)
    assert check.sheetnames==names+TABS and check.active.title==MAIN and check.views[0].firstSheet==PRIOR
    links=[c.hyperlink.location for row in check[MAIN] for c in row if c.hyperlink]
    assert set(links)=={f"'{s}'!A1" for s in TABS[1:]+PRIOR_LINKS} and len(links)==8
    assert set(PRIOR_LINKS)<=set(names)
    assert check['Bilan des tenues']['D12'].value==2154 and check['Tenues à examiner'].max_row==2157
    assert check['PNG des archives'].max_row==557 and check['Phases par tenue'].max_row==213
    assert check['Marche par tenue'].max_row==83 and check['Planches de marche'].max_row==93
    assert check['Défense par tenue'].max_row==83 and check['Poses de défense'].max_row==323
    assert check['Gestes bas par tenue'].max_row==91 and check['Poses des gestes bas'].max_row==267
    assert check['Attitudes par tenue'].max_row==83 and check['Découpes des attitudes'].max_row==243
    assert check['Galerie Cadence'].max_row==OLD_COUNT+3
    assert [check[MAIN][f'C{i}'].value for i in range(4,12)]==[40,480,80,10,960,2154,40,OLD_COUNT]
    assert check[MAIN]['C10'].value+check[MAIN]['C11'].value==len(rows[MEDIA])
    for name,expected in rows.items():
        sh=check[name]
        assert sh.auto_filter.ref.endswith(str(len(expected)+3)) and sh.max_row==len(expected)+3
        for i,row in enumerate(expected,4):
            for j,value in enumerate(row,1):
                actual=sh.cell(i,j).value
                if isinstance(value,float):
                    assert isinstance(actual,(float,int)) and abs(actual-value)<1e-8
                else:
                    assert actual==(None if value=='' else value),(name,i,j,actual,value)
            if name==MEDIA:
                target=(OUT/sh.cell(i,5).hyperlink.target).resolve()
                assert target==ROOT/row[8],(target,row[8])
                assert digest(target)==row[7],('Le média a changé pendant la relecture. Relancer le script.',row[8])
                assert sh.cell(i,6).hyperlink.target==row[9]
    return len(links)


def audit(catalog,rows):
    prior=data(CADENCE/'tracking/readback.json')
    production=catalog['production']
    art=production['generatedArtCounts']
    summary=production['reconciliationElevation']
    assert summary['previousNativeImages']==production['reconciliationCadence']['currentNativeImages']==prior['currentNativeImages']==809
    assert summary['outfits']==prior['outfits']==len(rows[OUTFITS])==80
    assert summary['jumpSheets']==art['jumpSheets']==sum(r[1]=='Élévation' for r in rows[SHEETS])==20
    assert summary['impulseSheets']==art['impulseSheets']==sum(r[1]=='Impulsion' for r in rows[SHEETS])==20
    assert summary['jumpPoses']==sum(r[2] in PHASES[:3] for r in rows[POSES])==240
    assert summary['impulsePoses']==sum(r[2] in PHASES[3:] for r in rows[POSES])==240
    assert art['total']==summary['currentNativeImages']==809+len(rows[SHEETS])==849
    assert art['total']==sum(v for k,v in art.items() if k!='total')
    assert len(rows[AGENTS])==prior['pendingJumpDrawings']==10
    assert prior['remainingRequests']==2154
    views=rows[MEDIA]
    return {**summary,'illustratedAgentRequirements':len(rows[AGENTS]),'pendingJumpDrawings':0,
            'poseCounts':{label:sum(r[2]==label for r in rows[POSES]) for label in PHASES},
            'sheetsAdded':len(rows[SHEETS]),'nativeBytes':sum(r[8] for r in rows[SHEETS]),
            'edgeMinPx':min(r[7] for r in rows[SHEETS]),'referenceHeightPx':REFERENCE,
            'projectionChecks':2*len(rows[POSES]),'simulatedDirectionsPerOutfit':2,
            'mediaFiles':sum(r[0]!='Archives' for r in views),'previousMediaFiles':sum(r[0]=='Archives' for r in views),
            'externalLinks':2*len(views),'remainingRequests':prior['remainingRequests'],'historicalClosures':0}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write',action='store_true',help='Écrire le classeur et le reçu après relecture complète.')
    parser.add_argument('--revision',default=REVISION,help='Branche ou révision à utiliser pour les liens GitHub.')
    args=parser.parse_args()
    if not __debug__:
        parser.error('Conserver les contrôles Python actifs.')
    if '..' in args.revision or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9./_-]*',args.revision):
        parser.error('Révision non valide.')
    assert digest(PREVIOUS)==BASE_SHA==data(CADENCE/'tracking/readback.json')['sha256']
    before=sources()
    catalog=data(INPUT)
    book=openpyxl.load_workbook(PREVIOUS)
    names=book.sheetnames[:]
    assert len(names)==PRIOR
    rows=append(book,catalog,args.revision)
    counts=audit(catalog,rows)
    raw,relationships=pack(book)
    count=verify(raw,names,rows)
    assert sources()==before,'Une source a changé pendant la relecture. Relancer le script.'
    print(counts)
    if not args.write:
        print('Relecture en mémoire réussie.',len(book.sheetnames),'feuilles dont',PRIOR,'XML historiques intacts. Aucune écriture.')
        return
    report={'file':OUTPUT.name,'sha256':sha256(raw.getvalue()).hexdigest(),'baseSHA256':BASE_SHA,
            'catalogSHA256':digest(INPUT),'retainedXML':PRIOR,'preservedRelationships':relationships,
            'sheets':len(book.sheetnames),'active':MAIN,'links':count,'githubRevision':args.revision,'newSheets':TABS,
            'rows':{k:len(v) for k,v in rows.items()},**counts,'sources':before}
    OUTPUT.write_bytes(raw.getvalue())
    assert digest(OUTPUT)==report['sha256']
    (OUT/'readback.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('Relecture réussie.',OUTPUT.name,report['sha256'])


if __name__=='__main__':
    main()
