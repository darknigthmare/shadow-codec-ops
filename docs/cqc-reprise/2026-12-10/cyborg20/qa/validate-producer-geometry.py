"""Read-only independent native PNG/source and registration verification."""
from pathlib import Path
from PIL import Image
import json,hashlib,math,sys
ROOT=Path(__file__).resolve().parents[5]
SCOPE=ROOT/'docs/cqc-reprise/2026-12-10/cyborg20'
selection=json.loads((SCOPE/'input/selection.json').read_text()); selected={r['uid']:r for r in selection['rows']}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
results=[];failures=[];pins={}
for group in (sys.argv[1:] or ['a','b','c','d']):
 handoff=SCOPE/group/'handoff.json'
 if not handoff.is_file():failures.append({'group':group,'error':'No final handoff yet'});continue
 d=json.loads(handoff.read_text());pins[group]=sha(handoff)
 ledgerPath=ROOT/d['generationLedger'];ledger=[json.loads(line) for line in ledgerPath.read_text().splitlines() if line.strip()]
 for row in d['costumes']:
  uid=row['uid'];orig=selected[uid]
  assert row['right']['nativeSource']!=row['left']['nativeSource'];assert row['right']['requestId']!=row['left']['requestId']
  assert row['displayHeight']==orig['displayHeight'];assert row['id']==row['costumeId']=='cyborg';assert row['family']=='cyborg';assert row['kind']=='original-design';assert row['officialAlternateCostume'] is False
  assert sha(ROOT/orig['baseOriginal']['file'])==orig['baseOriginal']['sha256']
  for side in ['right','left']:
   v=row[side];record={'uid':uid,'direction':side,'candidateFile':v['file']}
   try:
    p=ROOT/v['file'];native=Path(v['nativeSource']);digest=sha(p);
    calls=[(i+1,call) for i,call in enumerate(ledger) if call.get('requestId')==v['requestId'] and call.get('nativeSource')==v['nativeSource']];assert len(calls)==1;lineNumber,call=calls[0]
    assert call.get('mirrored',False) is False;assert call.get('upscaled',False) is False
    assert digest==v['sha256'];assert native.is_file();assert sha(native)==digest
    im=Image.open(p);assert im.mode=='RGBA';w,h=im.size;assert [w,h]==v['nativeDimensions'];a=im.getchannel('A');bbox=a.point(lambda value:255 if value>8 else 0).getbbox()
    edgeMax=max(a.crop((0,0,w,1)).getextrema()[1],a.crop((0,h-1,w,h)).getextrema()[1],a.crop((0,0,1,h)).getextrema()[1],a.crop((w-1,0,w,h)).getextrema()[1]);assert edgeMax<=8
    x,y,rw,rh=v['rect'];assert 0<=x<bbox[0] and 0<=y<bbox[1] and x+rw>bbox[2] and y+rh>bbox[3] and x+rw<=w and y+rh<=h
    assert abs(v['pivot'][0]*rw-v['previewDatumX'])<1e-7
    top,bottom=v['previewStatureBounds']['top'],v['previewStatureBounds']['bottom'];assert abs(bottom-top-v['bodyHeight'])<1e-7
    assert abs(v['pivot'][1]*rh-bottom)<=1.000001
    bx,by,bw,bh=v['bodyBounds'];assert bx<=v['previewDatumX']<=bx+bw;assert 0<=bx and 0<=by and bx+bw<=rw and by+bh<=rh;assert by<=top<=bottom<=by+bh
    contacts=[]
    for c in v['contacts']:
     rx,ry,rx2,ry2=c['nativeROI'];crop=a.crop((rx,ry,rx2,ry2));binary=crop.point(lambda value:255 if value>128 else 0);bounds=binary.getbbox();assert bounds
     low=ry+bounds[3]-1;assert c['lowestSolidRow']==low
     px,py=c['nativePoint'];assert py==low
     ix,iy=math.floor(px+.5),math.floor(py+.5);alpha=a.getpixel((ix,iy));assert alpha>128, f'Contact {c["name"]} alpha{alpha} at{ix},{iy}'
     assert abs(c['pointInRect'][0]-(px-x))<1e-7 and abs(c['pointInRect'][1]-(py-y))<1e-7
     contacts.append({'name':c['name'],'nativePoint':[px,py],'alphaAtJSRoundedPoint':alpha,'independentlyMeasuredLowestSolidRow':low})
    assert max(c['nativePoint'][1] for c in v['contacts'])==y+bottom
    assert v['independentlyGenerated'] is True and v['mirrored'] is False and v['upscaled'] is False and v['sourcePixelsEdited'] is False and v['externalPixelEditing'] is False
    record.update({'status':'PASS','generationLedger':d['generationLedger'],'generationLedgerSHA256':sha(ledgerPath),'generationLedgerLine':lineNumber,'distinctImageGenRequestId':v['requestId'],'directionsIndependentlyAuthored':True,'mirroringUsed':False,'sha256':digest,'nativeToolBytesIdentical':True,'toolOriginalBasename':native.name,'nativeDimensions':[w,h],'alpha8Bounds':list(bbox),'edgeAlphaMax':edgeMax,'sourceRectangleEnclosesAlpha8':True,'displayHeight':row['displayHeight'],'geometryValidated':True,'contacts':contacts,'sourcePixelMutationByReviewer':False})
   except Exception as e:record.update({'status':'FAIL','error':str(e) or type(e).__name__});failures.append(record)
   results.append(record)
report={'schema':'cqc.cyborg20-independent-native-geometry/1','status':'PASS' if not failures else 'INCOMPLETE_OR_FAIL','handoffSHA256':pins,'viewsVerified':len(results),'viewsPassed':sum(r['status']=='PASS' for r in results),'results':results,'failures':failures,'method':'Independent decode of actual candidate PNG and retained image_gen original bytes, alpha8 bounds/edge, rect, floor-contact ROI alpha128 rows, anatomical registration arithmetic and preserved Original SHA. Anatomy and main cranial bounds are reviewed visually separately.'}
(SCOPE/'qa/geometry-verification.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':report['status'],'views':len(results),'passed':report['viewsPassed'],'failures':failures},ensure_ascii=False))
