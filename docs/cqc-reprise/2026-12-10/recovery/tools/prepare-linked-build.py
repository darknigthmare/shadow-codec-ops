from pathlib import Path
import shutil, os, json
root=Path('/workspace/shadow-codec-ops');source=root/'public';dest=root/'dist'
if dest.exists():
 assert (dest/'index.html').exists() or (dest/'cqc').exists()
 shutil.rmtree(dest)
dest.mkdir()
linked=0;copied=0;bytesLinked=0
for folder,dirs,files in os.walk(source):
 relative=Path(folder).relative_to(source);target=dest/relative;target.mkdir(parents=True,exist_ok=True)
 for name in files:
  src=Path(folder)/name;dst=target/name
  assert not src.is_symlink()
  if src.is_relative_to(source/'cqc/assets'):
   os.link(src,dst);linked+=1;bytesLinked+=src.stat().st_size
  else:
   shutil.copy2(src,dst);copied+=1
receipt={'method':'Vite default project configuration with copyPublicDir:false/emptyOutDir:false after preparing identical public files; immutable CQC assets are hardlinked to avoid a second4GiB copy in this bounded workspace. No build configuration change is committed.','linkedStaticFiles':linked,'linkedStaticBytes':bytesLinked,'copiedPublicFiles':copied}
Path('/tmp/cqc-raccord-20261210/linked-build-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt))
