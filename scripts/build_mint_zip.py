#!/usr/bin/env python3
"""
build_mint_zip.py — Package a minimal mint-ready InkField bundle.

Output: releases/inkfield-mint-vX.X.X.zip

Usage:
  python3 scripts/build_mint_zip.py 1.0.0
  python3 scripts/build_mint_zip.py            # auto-derive from latest git tag

What's inside the zip (everything a creator needs to mint on fxhash / objkt):
  index.html, script.js, shader.js, style.css
  assets/fxhash.min.js, assets/cursor-dot.png, assets/cursor-cross.png
  lib/p5.js, lib/p5.easycam.js, lib/inconsolata.otf
  lib/*.json                (sample recordings — replace with your own)
  apprentice/               (Auto Paint: the apprentice model and its code)
  llms.txt                  (optional AI/agent context)
  README-MINT.md            (mint instructions)
  LICENSE                   (Open Creative License, if present)

Excluded (intentionally): gallery/, tech/, manifest.json, sw.js,
  assets/icon-*.png — none of these are needed to play the piece in the
  fxhash sandbox.
"""

import hashlib
import os
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RELEASES = ROOT / "releases"

# Files relative to repo root that go into the zip
INCLUDE_FILES = [
    "index.html",
    "script.js",
    "shader.js",
    "style.css",
    "assets/fxhash.min.js",
    "assets/cursor-dot.png",
    "assets/cursor-cross.png",
    "llms.txt",
    "README-MINT.md",
    "LICENSE",
]

# Whole directories to include (recursive)
INCLUDE_DIRS = [
    "lib",
    "apprentice",   # Auto Paint 自動繪畫: the apprentice model (about 3.4 MB raw), loaded only when the button is pressed
]

# Inside INCLUDE_DIRS, drop files matching these rules.
# For lib/, we only want the engine deps + demo.json + 0.json (not the test
# recordings). 0.json must ship: the patched index.html (see
# COLLECTOR_REGEX_*) auto-plays lib/0.json when opened with no hash.
def should_skip(rel_path: str) -> bool:
    if rel_path.startswith("lib/") and rel_path.endswith(".json"):
        return Path(rel_path).name not in ("demo.json", "0.json")
    return False


# --- index.html build-time patch -------------------------------------------
# The web version (repo root) must open in artist mode when no hash is given,
# so the source keeps the strict collector regex. The mint zip must instead
# auto-play lib/0.json when a collector opens index.html directly, so we
# relax the check only at packaging time.
COLLECTOR_REGEX_OLD = (
    "!_isFxhash && window.location.search.indexOf('_artist:1') === -1"
    " && /^[1-9]\\d*$/.test(_hashId)"
)
COLLECTOR_REGEX_NEW = (
    "!_isFxhash && window.location.search.indexOf('_artist:1') === -1"
    " && (_hashId === '' || /^\\d+$/.test(_hashId))"
)


def patch_index_html(text: str) -> str:
    """Relax the collector-mode check for the mint bundle.

    Hard-fails if the expected source string is missing or ambiguous —
    a silent no-op here would ship a zip that opens in artist mode.
    """
    count = text.count(COLLECTOR_REGEX_OLD)
    if count != 1:
        sys.exit(
            f"[mint] ERROR: collector-mode patch failed — expected exactly 1 "
            f"occurrence of the strict regex condition in index.html, found {count}.\n"
            f"  looked for: {COLLECTOR_REGEX_OLD}\n"
            f"  index.html has changed; update COLLECTOR_REGEX_OLD in "
            f"scripts/build_mint_zip.py before building."
        )
    return text.replace(COLLECTOR_REGEX_OLD, COLLECTOR_REGEX_NEW)


def get_version() -> str:
    if len(sys.argv) > 1:
        return sys.argv[1].lstrip("v")
    try:
        tag = subprocess.check_output(
            ["git", "describe", "--tags", "--abbrev=0"],
            cwd=ROOT, stderr=subprocess.DEVNULL,
        ).decode().strip()
        return tag.lstrip("v") or "0.0.0"
    except Exception:
        return "0.0.0"


def add_file(zf: zipfile.ZipFile, abs_path: Path, arc_root: str) -> int:
    rel = abs_path.relative_to(ROOT)
    arcname = f"{arc_root}/{rel.as_posix()}"
    zf.write(abs_path, arcname)
    return abs_path.stat().st_size


def main() -> None:
    version = get_version()
    RELEASES.mkdir(exist_ok=True)
    zip_name = f"inkfield-mint-v{version}.zip"
    zip_path = RELEASES / zip_name
    arc_root = f"inkfield-mint-v{version}"

    if zip_path.exists():
        zip_path.unlink()

    total_bytes = 0
    file_count = 0

    print(f"[mint] packaging v{version} → {zip_path.name}")

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for name in INCLUDE_FILES:
            p = ROOT / name
            if not p.exists():
                print(f"  - {name} (missing, skipped)")
                continue
            if name == "index.html":
                patched = patch_index_html(p.read_text(encoding="utf-8"))
                data = patched.encode("utf-8")
                zf.writestr(f"{arc_root}/{name}", data)
                total_bytes += len(data)
                file_count += 1
                print(f"  + {name} (patched: collector mode accepts empty hash → plays lib/0.json)")
            else:
                total_bytes += add_file(zf, p, arc_root)
                file_count += 1
                print(f"  + {name}")

        for d in INCLUDE_DIRS:
            base = ROOT / d
            if not base.exists():
                print(f"  - {d}/ (missing, skipped)")
                continue
            kept = 0
            for fp in sorted(base.rglob("*")):
                if not fp.is_file() or fp.name.startswith("."):
                    continue
                rel = fp.relative_to(ROOT).as_posix()
                if should_skip(rel):
                    print(f"  - {rel} (filtered)")
                    continue
                total_bytes += add_file(zf, fp, arc_root)
                file_count += 1
                kept += 1
            print(f"  + {d}/ ({kept} files kept)")

    # SHA256 checksum
    h = hashlib.sha256()
    with open(zip_path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    sha = h.hexdigest()
    sha_path = zip_path.with_suffix(".zip.sha256")
    sha_path.write_text(f"{sha}  {zip_name}\n")

    size_mb = zip_path.stat().st_size / (1024 * 1024)
    print()
    print(f"[mint] done — {file_count} files, {total_bytes/1024/1024:.2f} MB raw → {size_mb:.2f} MB zipped")
    print(f"[mint] zip:    {zip_path}")
    print(f"[mint] sha256: {sha}")
    print()
    print("Next steps:")
    print(f"  1. git tag v{version} && git push origin v{version}")
    print(f"  2. https://github.com/ileivoivm/inkField/releases/new?tag=v{version}")
    print(f"  3. Drag {zip_path.name} into the release attachments")


if __name__ == "__main__":
    main()
