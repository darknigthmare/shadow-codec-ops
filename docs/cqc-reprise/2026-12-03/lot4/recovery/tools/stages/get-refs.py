import urllib.request,hashlib,json
from pathlib import Path
from PIL import Image
repo=Path('/workspace/shadow-codec-ops');dest=repo/'docs/cqc-reprise/2026-12-03/lot4/references/stages';dest.mkdir(parents=True,exist_ok=True)
rows=[('blast-furnace','blast-capture.jpg','https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-1-MGS1.jpg','Original1998PS1 models capture reproduced by SamuraiGamers2023; exact playback hardware not certified.'),('cargo-elevator','elevator-capture.jpg','https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Blast-Furnace-Underground-Warehouse-Walkthrough-2-MGS1.jpg','Original1998PS1 models capture reproduced by SamuraiGamers2023; exact playback hardware not certified.'),('jeep-escape','escape-capture.jpg','https://samurai-gamers.com/wp-content/uploads/2023/08/Metal-Gear-Solid-MGS-Underground-Base-Walkthrough-8-MGS1.jpg','Original1998PS1 models capture reproduced by SamuraiGamers2023; exact playback hardware not certified.'),('blast-furnace','furnace-warehouse-geometry.png','https://vgmaps.com/Atlas/PSX/MetalGearSolid-Furnace&Warehouse.png','VGCartography secondary reconstruction of originalPS1 geometry; not official art.'),('wolf-cave','cave-passage-geometry.png','https://vgmaps.com/Atlas/PSX/MetalGearSolid-Cave&UndergroundPassage.png','VGCartography secondary reconstruction of originalPS1 geometry; not official art.')]
records=[]
for slug,name,url,scope in rows:
 p=dest/slug/name;p.parent.mkdir(parents=True,exist_ok=True)
 try:
  data=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read();p.write_bytes(data)
  with Image.open(p) as im:wh=list(im.size)
  rec={'url':url,'file':p.relative_to(repo).as_posix(),'sha256':hashlib.sha256(data).hexdigest(),'dimensions':wh,'scope':scope,'viewed':False};records.append(rec);print(slug,name,wh,len(data))
 except Exception as e:print('FAILED',slug,url,e)
Path('/tmp/cqc-lot4-20261203/stages/references.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
