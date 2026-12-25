"""Checks that the app's Quran text and font are exactly those of the official King Fahd Complex zip.
Run: python tests/test_text.py   (standard library only)"""
import hashlib, html, json, re, sys, zipfile
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
ZIP = ROOT / "source" / "hafs-3.0.zip"
ZIP_SHA = "db6329e457b912e012160ec1eaa5cf15bd2116f47ea0f466a6c8951ea5f95c29"
sha = lambda b: hashlib.sha256(b).hexdigest()

def official():
    """Pages and lines as the official Word file breaks them, and the font's bytes."""
    import io
    z = zipfile.ZipFile(ZIP)
    docx = next(n for n in z.namelist() if n.endswith(".docx"))
    ttf = next(n for n in z.namelist() if n.endswith(".ttf"))
    d = zipfile.ZipFile(io.BytesIO(z.read(docx))).read("word/document.xml").decode("utf-8")
    pages = [[""]]
    for m in re.finditer(r'<w:br w:type="page"/>|<w:br/>|</w:p>|<w:t(?: [^>]*)?>([^<]*)</w:t>', d[d.index("<w:body>"):]):
        s = m.group(0)
        if s.startswith('<w:br w:type'): pages.append([""])
        elif s in ("<w:br/>", "</w:p>"): pages[-1].append("")
        else: pages[-1][-1] += html.unescape(m.group(1))
    return [[l.strip() for l in p if l.strip()] for p in pages], z.read(ttf)

if __name__ == "__main__":
    assert sha(ZIP.read_bytes()) == ZIP_SHA, "source/hafs-3.0.zip is not the official file"
    pages, font = official()
    app = json.loads((ROOT / "app/data/pages.json").read_text(encoding="utf-8"))
    bad = [(p + 1, i + 1) for p, (x, y) in enumerate(zip(app, pages)) for i, (u, v) in enumerate(zip(x, y)) if u[1].strip() != v]
    assert len(app) == len(pages) == 604 and all(len(x) == len(y) for x, y in zip(app, pages)), "page or line count differs"
    assert not bad, f"lines differ: {bad[:10]}"
    assert sum(l.count("\u06dd") for p in pages for l in p) == 6236, "ayah count"
    assert sha((ROOT / "app/data/kfgqpc-hafs-v30.ttf").read_bytes()) == sha(font), "font differs"
    print(f"OK: 604 pages, {sum(map(len, app))} lines, 6236 ayahs and the font are identical to the official file")
