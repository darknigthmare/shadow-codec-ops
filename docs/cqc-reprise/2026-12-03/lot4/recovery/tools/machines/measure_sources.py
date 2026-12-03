from pathlib import Path
from PIL import Image
from collections import deque
import json,hashlib,shutil
root=Path('/workspace/shadow-codec-ops');out=root/'public/cqc/assets/lot4-20261203/machines';out.mkdir(parents=True,exist_ok=True)
specs={'ray-core': 'exec-6153fd78-dc6f-4e2c-b442-504b87ca8f82.png','ray-legs':'exec-92bda9e7-13c0-4dcb-8aab-3171b84f5a60.png','ray-arms':'exec-cd8671e5-8ab4-477c-b2e1-be153a9e9fb5.png','rex-core':'exec-3999f3e0-35d5-4e70-8188-6d1a17be8be5.png','rex-legs':'exec-9ef48157-7362-4968-a523-b63616e581a7.png','rex-equipment':'exec-0ac72846-5331-4883-8169-4f76671beeb8.png'}
def hull(points):
 p=sorted(set(points))
 def cross(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 lower=[]
 for pt in p:
  while len(lower)>1 and cross(lower[-2],lower[-1],pt)<=0:lower.pop()
  lower.append(pt)
 upper=[]
 for pt in reversed(p):
  while len(upper)>1 and cross(upper[-2],upper[-1],pt)<=0:upper.pop()
  upper.append(pt)
 return lower[:-1]+upper[:-1]
records={}
for name,file in specs.items():
 p=Path('/workspace/generated_images')/file;t=out/(name+'.png');shutil.copyfile(p,t);im=Image.open(p);w,h=im.size;a=im.getchannel('A').tobytes();seen=bytearray(w*h);comps=[]
 for i,v in enumerate(a):
  if v<128 or seen[i]:continue
  q=deque([i]);seen[i]=1;cnt=0;left=right=i%w;top=bottom=i//w;edge=[]
  while q:
   j=q.popleft();x=j%w;y=j//w;cnt+=1;left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y);ns=[]
   if x>0:ns.append(j-1)
   if x<w-1:ns.append(j+1)
   if y>0:ns.append(j-w)
   if y<h-1:ns.append(j+w)
   boundary=False
   for n in ns:
    if a[n]<128:boundary=True
    elif not seen[n]:seen[n]=1;q.append(n)
   if boundary:edge.extend([(max(0,x-3),max(0,y-3)),(min(w-1,x+3),min(h-1,y+3))])
  if cnt>3000:
   poly=hull(edge);l=max(0,left-4);r=min(w,right+5);u=max(0,top-4);b=min(h,bottom+5)
   comps.append({'pixels':cnt,'rect':[l,u,r-l,b-u],'nativeClip':poly})
 comps.sort(key=lambda c:(c['rect'][1]//400,c['rect'][0]))
 rec={'file':t.relative_to(root/'public/cqc').as_posix(),'sha256':hashlib.sha256(t.read_bytes()).hexdigest(),'bytes':t.stat().st_size,'width':w,'height':h,'components':comps};records[name]=rec
 print(name,[(c['pixels'],c['rect']) for c in comps])
Path('/tmp/cqc-lot4-20261203/machines/source-measurements.json').write_text(json.dumps(records,indent=2)+'\n')
