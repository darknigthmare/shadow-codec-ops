import hashlib,json,shutil,sys
from pathlib import Path
from PIL import Image
OUT=Path('/workspace/shadow-codec-ops/docs/cqc-reprise/2026-12-10/bb-nextgen/wolf')
name,native,hint=sys.argv[1:4];native=Path(native)
assert native.name.startswith('exec-') and native.suffix=='.png' and native.parent==Path('/workspace/generated_images')
args=OUT/'prompts'/f'{name}.args.json';assert args.is_file()
dest=OUT/'candidates'/f'{name}__{native.name}'
if not dest.exists():shutil.copyfile(native,dest)
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert h(native)==h(dest)
with Image.open(dest) as im:
 a=im.getchannel('A');alpha=a.getextrema();w,hh=im.size
 record={'name':name,'nativeOriginal':str(native),'file':str(dest.relative_to(OUT)),'sha256':h(dest),'bytes':dest.stat().st_size,'nativeDimensions':[w,hh],'format':im.format,'mode':im.mode,'alphaExtrema':alpha,'output_hint':hint,'argumentsFile':str(args.relative_to(OUT)),'argumentsSHA256':h(args),'sourcePixelsEdited':False,'mirrored':False,'upscaled':False,'copiedByteIdentically':True,'status':'candidate-awaiting-physical-and-independent-QA','sampleRGBA':{f'{x},{y}':list(im.getpixel((x,y))) for x,y in [(0,0),(w-1,0),(0,hh-1),(w-1,hh-1),(int(w*.05),int(hh*.4)),(int(w*.5),int(hh*.05)),(int(w*.66),int(hh*.8))]}}
(OUT/'calls'/f'{name}.result.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n');print(json.dumps(record))
