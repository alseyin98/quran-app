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
    # the top bar slides away while reading down; a reader brings it back by scrolling up a little
    def bar(g): g.wait_for_timeout(250); g.evaluate("document.documentElement.classList.remove('nobar')"); g.wait_for_timeout(300)
    def setting(g, box, v):
        bar(g); g.click("#b-set"); g.click(f"#{box} [data-v='{v}']"); g.click("#d-set .x"); g.wait_for_timeout(300)
    def page(g, n, whole=True):
        bar(g); g.click("#b-nav"); g.click("#tabs [data-t=p]"); g.fill("#f1", str(n)); g.press("#f1", "Enter"); g.wait_for_timeout(300)
        if whole: setting(g, "s-mode", "all")  # choosing in the panel narrows the pages to what was chosen
    def ayah(g, s, n):
        bar(g); g.click("#b-nav"); g.click("#tabs [data-t=a]"); g.fill("#f1", str(s)); g.click("#l1 .it:first-child")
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
    g.click("#d-search .x"); marked = lambda: g.locator("#book .a.mk").count() > 0
    page(g, 2); check("a bookmarked ayah stays coloured on the page", marked())
    g.click("#b-marks"); g.click("#ml .del"); g.click("#d-marks .x"); check("and loses the colour with its bookmark", not marked())

    # the range shown: whole mushaf, surah, juz or page
    text = lambda g: "".join(nz(x) for x in g.evaluate("""async()=>{const b=document.getElementById('book'),o=[];for(const L of [...b.children].filter(e=>e.className.includes('leaf')&&!e.hidden)){b.scrollTop=L.offsetTop;for(let k=0;k<300&&!L.firstChild;k++)await new Promise(r=>setTimeout(r,10));o.push(...[...L.querySelectorAll('.l.t')].map(l=>l.textContent))}return o}"""))
    allt = "".join(nz(l[1]) for q in PAGES for l in q if l[0] == "t"); parts = []
    g = new(viewport={"width": 390, "height": 800})
    for s in (1, 2, 36, 113, 114):
        bar(g); g.click("#b-nav"); g.click("#tabs [data-t=s]"); g.fill("#f1", str(s)); g.press("#f1", "Enter"); g.wait_for_timeout(300); parts.append(text(g))
    check("a chosen surah shows that surah only", allt.startswith(parts[0] + parts[1]) and allt.endswith(parts[3] + parts[4]) and parts[2] in allt and all(parts), [len(x) for x in parts])
    g.locator("#ends button").first.click(); g.wait_for_timeout(300); check("the button leads to the surah before", "١١٣" in g.inner_text("#t-sura"), g.inner_text("#t-sura"))
    page(g, 50, False); one = text(g); check("a chosen page shows that page only", one == "".join(nz(l[1]) for l in PAGES[49] if l[0] == "t"))
    setting(g, "s-mode", "all"); check("whole mushaf again", g.evaluate("[...document.querySelectorAll('#book .leaf')].every(e=>!e.hidden)&&!document.getElementById('ends')"))
    setting(g, "s-move", "flip"); bar(g); g.click("#b-nav"); g.click("#tabs [data-t=j]"); g.fill("#f1", "12"); g.press("#f1", "Enter"); g.wait_for_timeout(400)
    down = lambda: g.evaluate("!document.getElementById('book').classList.contains('h')")
    check("a juz scrolls down even with sideways flip chosen", down() and "٢٢٢" in g.inner_text("#t-page"), g.inner_text("#t-page"))
    g.evaluate("{const b=document.getElementById('book');b.scrollTop=b.scrollHeight}"); g.wait_for_timeout(500)
    check("the scrolling ends with the juz, then the buttons", g.locator("#ends button").all_inner_texts() == ["السابق: الجزء ١١", "التالي: الجزء ١٣"], g.locator("#ends button").all_inner_texts())
    last = g.evaluate("[...document.querySelectorAll('#book .leaf')].filter(e=>!e.hidden).length"); check("and holds the pages of that juz only", 19 <= last <= 22, last)
    setting(g, "s-mode", "all"); check("the whole mushaf flips sideways again", not down()); setting(g, "s-move", "scroll")
    check("no script errors with ranges", not g.errs, g.errs)

    # the bar, the khatma and the way back
    c = b.new_context(viewport={"width": 390, "height": 800}, has_touch=True); c.clock.install(time="2027-01-10T09:00:00"); g = c.new_page(); g.errs = []
    g.on("pageerror", lambda e: g.errs.append(str(e))); g.goto(URL); g.wait_for_selector("#wait", state="hidden")
    y = lambda: g.evaluate("document.getElementById('bar').getBoundingClientRect().bottom"); wait = lambda s=1: g.clock.run_for(int(s * 1000))
    st = lambda k: g.evaluate(f"JSON.parse(localStorage.mushaf)['{k}']?.v")
    def wheel(d):
        g.mouse.move(200, 500); g.mouse.wheel(0, d); g.wait_for_timeout(250); wait(); g.wait_for_timeout(350)
    wheel(600); check("the bar hides while reading down", y() <= 0, y()); wheel(-80); check("and returns on scrolling up", y() > 50, y())
    check("the page starts below the bar", g.evaluate("(document.getElementById('book').scrollTop=0,document.querySelector('#book .l').getBoundingClientRect().top>=document.getElementById('bar').offsetHeight)"))
    chip = lambda: g.inner_text("#b-kh")
    g.click("#b-kh"); g.click("#kb .btn.main"); check("30 days: about 20 pages a day", "١ إلى ٢٠" in g.inner_text("#kb") and chip() == "الورد ١–٢٠", chip())
    g.click("#kb .btn.main"); page(g, 20); check("the last page of the day offers the button", g.locator("#book .pn button").count() == 1)
    g.locator("#book .pn button").click(); check("done for today", chip() == "الورد ✓" and st("kpage") == 20 and not g.locator("#book .pn button").count(), chip())
    g.click("#b-kh"); g.click("#kb >> text=تراجع عن آخر"); check("undo", st("kpage") == 0 and chip() == "الورد ١–٢٠", chip())
    g.click("#kb >> text=أتممت ورد اليوم"); g.click("#d-kh .x"); g.clock.fast_forward("24:00:00"); g.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    check("the next day has the next pages", chip() == "الورد ٢١–٤٠", chip())
    g.clock.fast_forward("48:00:00"); g.click("#b-kh"); check("missed days are added", "٢١ إلى ٨١" in g.inner_text("#kb"), g.inner_text("#kb"))
    g.click("#kb >> text=عُد إلى المقدار"); check("and can be spread out again", chip() == "الورد ٢١–٤٠", chip()); g.click("#d-kh .x")
    tot = g.evaluate("""()=>{const B=t=>[...document.querySelectorAll('#kb button')].find(b=>b.textContent.startsWith(t));document.getElementById('b-kh').click();let n=0;
      for(;n<99;n++){const b=B('أتممت');if(!b)break;b.click()}const s=JSON.parse(localStorage.mushaf);return [n,s.kpage.v,s.kcount.v]}""")
    check("the khatma ends at page 604 and is counted once", tot[1:] == [604, 1] and tot[0] == 29, tot); g.click("#d-kh .x")

    page(g, 100); wait(20); g.evaluate("document.getElementById('book').scrollTop+=60"); g.wait_for_timeout(200); wait(20); here = st("pos")
    page(g, 400, False); check("a jump offers the way back", g.is_visible("#back") and "١٠٠" in g.inner_text("#back"), g.inner_text("#back"))
    wait(5); check("a short look does not replace the place", st("pos") == here == 99, (st("pos"), here))
    g.click("#back"); check("and the range is the whole mushaf again", st("set-scope") == "all", st("set-scope")); check("the way back works", "١٠٠" in g.inner_text("#t-page"), g.inner_text("#t-page"))
    page(g, 400); wait(16); check("after 15 seconds the new place is kept", st("pos") == 399, st("pos"))
    g.click("#view [data-v=verse]"); wheel(700); check("ayah view: the bar hides too", y() <= 0, y()); bar(g); setting(g, "s-hide", "0"); wheel(700); check("a fixed bar stays", y() > 50, y())
    check("no script errors in the new parts", not g.errs, g.errs)
    b.close()
print("\nALL PASSED" if not fails else f"\n{len(fails)} FAILED"); sys.exit(bool(fails))
