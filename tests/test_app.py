"""Opens the app in a real browser and checks both fonts, both page movements, tapping and navigation.
Setup once: pip install playwright && playwright install chromium
Run: python tests/test_app.py"""
import json, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
class H(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(H, directory=str(ROOT / "app")))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}/index.html"
PAGES = json.loads((ROOT / "app/data/pages.json").read_text(encoding="utf-8"))
QCF = json.loads((ROOT / "app/data/qcf4.json").read_text(encoding="utf-8"))
nz = lambda t: "".join(t.split())
fails = []
def check(name, ok, info=""):
    print(("ok    " if ok else "FAIL  ") + name, "" if ok else info); ok or fails.append(name)

# every line of every page: its text (or label), and the on-screen position of every printed-font word
WALK = """async qcf=>{const b=document.getElementById('book'),out=[],glyphs=[],bad=[];const W=t=>new Promise(r=>setTimeout(r,t));
for(let p=0;p<604;p++){const L=b.children[p],ok=()=>L.firstChild&&(!qcf||L.classList.contains('q4')&&!L.classList.contains('busy'));
 b.scrollTop=L.offsetTop;for(let k=0;k<600&&!ok();k++)await W(10);if(!ok()){bad.push(['not drawn',p+1]);continue}
 const x0=b.getBoundingClientRect().left+b.clientLeft,x1=x0+b.clientWidth,ls=[...L.querySelectorAll('.l')];let s='';
 out.push(ls.map(l=>[...l.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')).join('')||l.textContent));
 for(const l of ls){const q=l.firstChild.getBoundingClientRect();if(q.left<x0||q.right>x1)bad.push(['outside the page',p+1]);
  if(qcf&&l.classList.contains('t')){let last=1e9;for(const w of l.querySelectorAll('b')){const c=w.getBoundingClientRect(),m=(c.left+c.right)/2;if(m>=last)bad.push(['word order',p+1]);last=m;s+=w.textContent}}}
 glyphs.push(s)}return[out,glyphs,bad]}"""
VISIBLE = """()=>{const b=document.querySelector('#book'),r=b.getBoundingClientRect(),m=r.left+r.width/2,L=[...b.children];
const i=L.findIndex(e=>{const q=e.getBoundingClientRect();return q.left<=m&&q.right>m});
const n=+document.querySelector('#t-page').textContent.replace(/[^٠-٩]/g,'').replace(/./g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));return [i+1,n,!!L[i]?.firstChild]}"""

with sync_playwright() as p:
    # scrollbars must show: hidden ones once hid a real bug (blank pages in flip mode)
    b = p.chromium.launch(ignore_default_args=["--hide-scrollbars"])
    def new(**k):
        c = b.new_context(**k); g = c.new_page(); g.errs = []
        g.on("pageerror", lambda e: g.errs.append(str(e)))
        g.goto(URL); g.wait_for_selector("#wait", state="hidden"); return g
    def setting(g, box, v):
        g.click("#b-set"); g.click(f"#{box} [data-v={v}]"); g.click("#d-set .x"); g.wait_for_timeout(300)
    def page(g, n):
        g.click("#b-nav"); g.click("#tabs [data-t=p]"); g.fill("#f1", str(n)); g.press("#f1", "Enter"); g.wait_for_timeout(300)
    def ayah(g, s, n):
        g.click("#b-nav"); g.click("#tabs [data-t=a]"); g.fill("#f1", str(s)); g.click("#l1 .it:first-child")
        g.fill("#f2", str(n)); g.press("#f2", "Enter"); g.wait_for_timeout(500)

    want = [[nz(l[1]) for l in q] for q in PAGES]
    codes = ["".join(x[0] for x, l in zip(q[1], PAGES[i]) if l[0] == "t").replace("|", "") for i, q in enumerate(QCF)]
    g = new(viewport={"width": 390, "height": 800})
    for font in ("hafs", "qcf"):
        setting(g, "s-font", font); out, gl, bad = g.evaluate(WALK, font == "qcf")
        check(f"{font}: all 604 pages show the official text", [[nz(l) for l in q] for q in out] == want)
        check(f"{font}: nothing cut, empty or out of order", not bad, bad[:5])
        if font == "qcf": check("qcf: every word drawn, in mushaf order", gl == codes)

    for font in ("hafs", "qcf"):
        g2 = new(viewport={"width": 1079, "height": 821}); setting(g2, "s-font", font); bad = []
        def see(what):
            v = g2.evaluate(VISIBLE)
            if v[0] != v[1] or not v[2]: bad.append((what, v))
        page(g2, 342); setting(g2, "s-move", "flip"); see("switch to flip")
        for n in (1, 300, 604, 342): page(g2, n); see(f"page {n}")
        for _ in range(5): g2.keyboard.press("ArrowLeft"); g2.wait_for_timeout(150)
        g2.wait_for_timeout(900); see("arrow keys")
        g2.set_viewport_size({"width": 1000, "height": 700}); g2.wait_for_timeout(400); see("resize")
        setting(g2, "s-move", "scroll"); setting(g2, "s-move", "flip"); see("scroll and back")
        check(f"{font}: no blank or wrong page in flip mode", not bad and not g2.errs, (bad, g2.errs)); g2.close()

    g = new(viewport={"width": 390, "height": 800}); ayah(g, 2, 2); q = '#book .a[data-i="8"]'
    on = lambda: g.locator("#book .a.on").count() > 0
    opened = lambda: g.evaluate("document.querySelector('#d-aya').open")
    check("going to 2:2 highlights it", on())
    g.locator(q).first.click(); check("a tap removes the highlight", not on())
    g.locator(q).first.click(); check("a tap highlights, with no menu", on() and not opened())
    r = g.locator(q).first.bounding_box(); g.mouse.move(r["x"] + r["width"] / 2, r["y"] + r["height"] / 2)
    g.mouse.down(); g.wait_for_timeout(650); g.mouse.up(); g.wait_for_timeout(150)
    check("a long press opens the menu", opened()); g.click("#a-mark"); g.click("#b-marks")
    check("the ayah is in the bookmarks", "البقرة" in g.inner_text("#ml")); g.click("#d-marks .x")
    g.click("#b-search"); g.fill("#q", "وسع كرسيه"); g.wait_for_timeout(500)
    check("search finds 2:255", "البقرة ٢٥٥" in g.inner_text("#qr")); check("no script errors", not g.errs, g.errs)
    b.close()
print("\nALL PASSED" if not fails else f"\n{len(fails)} FAILED"); sys.exit(bool(fails))
