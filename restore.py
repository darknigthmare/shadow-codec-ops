#!/usr/bin/env python3
"""Verify or restore the two preserved standalone CQC 0.56 HTML files."""
from pathlib import Path
import argparse, hashlib, json, os, zlib

BASE = Path(__file__).resolve().parent

def checked_path(relative):
    p = (BASE / relative).resolve()
    if not p.is_relative_to(BASE):
        raise ValueError("Manifest path escapes this checkout")
    return p

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-only", action="store_true", help="Read and verify every selected byte without writing HTML files")
    parser.add_argument("--output-dir", default="restored", help="Destination directory (default: restored)")
    parser.add_argument("--file", action="append", dest="selected", help="Restore only this exact original filename; may be repeated")
    args = parser.parse_args()
    root = json.loads((BASE / "MANIFEST.json").read_text(encoding="utf-8"))
    files = root["files"]
    allowed = {f["name"] for f in files}
    if args.selected and not set(args.selected) <= allowed:
        parser.error("Unknown --file name")
    files = [f for f in files if not args.selected or f["name"] in args.selected]
    output = Path(args.output_dir).resolve()
    if not args.verify_only:
        output.mkdir(parents=True, exist_ok=True)
    total = 0
    for entry in files:
        manifest = json.loads(checked_path(entry["manifest"]).read_text(encoding="utf-8"))
        if any(manifest[k] != entry[k] for k in ("name", "bytes", "sha256", "chunk_count")):
            raise ValueError("Root and file manifests disagree")
        target = output / entry["name"]
        if Path(entry["name"]).name != entry["name"]:
            raise ValueError("Unsafe output filename")
        if not args.verify_only and target.exists():
            raise FileExistsError(f"Destination already exists: {target}; choose an empty --output-dir")
        partial = target.with_name(target.name + ".partial")
        if not args.verify_only and partial.exists():
            raise FileExistsError(f"Temporary destination already exists: {partial}")
        stream = None if args.verify_only else partial.open("xb")
        sha256 = hashlib.sha256()
        sha1 = hashlib.sha1()
        git_blob = hashlib.sha1(b"blob " + str(entry["bytes"]).encode() + b"\0")
        crc = 0
        count = 0
        try:
            if len(manifest["chunks"]) != entry["chunk_count"]:
                raise ValueError("Chunk count mismatch")
            for number, chunk in enumerate(manifest["chunks"], 1):
                if chunk["index"] != number or chunk["offset"] != count:
                    raise ValueError("Non-contiguous chunk order")
                raw = checked_path(chunk["path"]).read_bytes()
                if len(raw) != chunk["bytes"] or hashlib.sha256(raw).hexdigest() != chunk["sha256"]:
                    raise ValueError(f"Corrupt chunk: {chunk['path']}")
                blob = hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()
                if blob != chunk["git_blob_sha"]:
                    raise ValueError(f"Wrong Git identity: {chunk['path']}")
                sha256.update(raw); sha1.update(raw); git_blob.update(raw)
                crc = zlib.crc32(raw, crc)
                count += len(raw)
                if stream is not None:
                    stream.write(raw)
            checks = {
                "bytes": count,
                "sha256": sha256.hexdigest(),
                "sha1": sha1.hexdigest(),
                "git_blob_sha": git_blob.hexdigest(),
                "crc32": f"{crc & 0xffffffff:08x}",
            }
            if any(checks[k] != manifest[k] for k in checks):
                raise ValueError(f"Whole-file verification failed: {entry['name']}")
            if stream is not None:
                stream.close()
                stream = None
                os.replace(partial, target)
            total += count
            print(f"Verified {entry['name']}: {count} bytes, SHA256 {checks['sha256']}")
        except BaseException:
            if stream is not None:
                stream.close()
            if not args.verify_only and partial.exists():
                partial.unlink()
            raise
    print(f"Verified {len(files)} original HTML files, {total} bytes in total.")

if __name__ == "__main__":
    main()
