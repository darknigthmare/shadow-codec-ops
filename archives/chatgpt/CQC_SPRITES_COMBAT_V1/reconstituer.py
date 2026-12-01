from pathlib import Path
from tempfile import NamedTemporaryFile
import hashlib
import json
import os
import sys

folder = Path(__file__).resolve().parent
manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
destination = Path(sys.argv[1]) if len(sys.argv) > 1 else folder / manifest["name"]
digest = hashlib.sha256()
size = 0
if destination.exists():
    raise SystemExit(f"Le fichier existe déjà : {destination}")
with NamedTemporaryFile(dir=destination.parent, delete=False) as temporary:
    temporary_path = Path(temporary.name)
    try:
        for part in manifest["parts"]:
            data = (folder / part["name"]).read_bytes()
            if len(data) != part["bytes"]:
                raise ValueError(f"Taille incorrecte : {part['name']}")
            size += len(data)
            digest.update(data)
            temporary.write(data)
        if size != manifest["bytes"] or digest.hexdigest() != manifest["sha256"]:
            raise ValueError("Échec de la vérification SHA-256")
        temporary.close()
        os.link(temporary_path, destination)
    finally:
        temporary.close()
        temporary_path.unlink(missing_ok=True)
print(f"Archive reconstituée et vérifiée : {destination}")
