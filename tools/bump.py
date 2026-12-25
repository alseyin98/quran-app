"""Raises the app's version and records the change in CHANGELOG.md. Run once for every edit, before committing.
Run: python tools/bump.py "what changed"            (0.4.5 -> 0.4.6)
     python tools/bump.py --minor "new feature"     (0.4.5 -> 0.5.0)"""
import argparse, datetime, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
# the version is written in these two places; each must match exactly once
PLACES = {"app/index.html": r"(الإصدار التجريبي للتطبيق )(\d+\.\d+\.\d+)", "CLAUDE.md": r"(Current version: \*\*)(\d+\.\d+\.\d+)"}

a = argparse.ArgumentParser(); a.add_argument("--minor", action="store_true"); a.add_argument("change")
a = a.parse_args()
read = lambda f: (ROOT / f).read_bytes().decode("utf-8")
texts = {f: read(f) for f in (*PLACES, "CHANGELOG.md")}
found = {f: [m.group(2) for m in re.finditer(rx, texts[f])] for f, rx in PLACES.items()}
if any(len(v) != 1 for v in found.values()) or len({v[0] for v in found.values()}) != 1:
    sys.exit(f"Version numbers missing or different, nothing changed: {found}")
old = found["CLAUDE.md"][0]
x, y, z = map(int, old.split("."))
new = f"{x}.{y + 1}.0" if a.minor else f"{x}.{y}.{z + 1}"
for f, rx in PLACES.items(): texts[f] = re.sub(rx, lambda m: m.group(1) + new, texts[f])
entry = f"## {new} ({datetime.date.today()})\n- {a.change}\n\n"
if "## " not in texts["CHANGELOG.md"]: sys.exit("CHANGELOG.md has no entries, nothing changed")
texts["CHANGELOG.md"] = texts["CHANGELOG.md"].replace("## ", entry + "## ", 1)
for f, t in texts.items(): (ROOT / f).write_bytes(t.encode("utf-8"))
print(f"{old} -> {new}")
