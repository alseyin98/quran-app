// Runs on the emulator in .github/workflows/test-android.yml: updates inside the app, then a new APK over the old one.
import { execSync } from 'node:child_process'; import fs from 'node:fs'; import http from 'node:http';
const ID = 'com.ali.quran', sh = c => execSync(c, { encoding: 'utf8', maxBuffer: 1e8, timeout: 180000 }).trim(), wait = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync('shots', { recursive: true }); const lines = [];
const log = m => { console.log(m); lines.push(m); };
let offer = 'good';
http.createServer((q, r) => {
  const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  if (q.method === 'OPTIONS') { r.writeHead(204, h); return r.end(); }
  r.writeHead(200, h); r.end(fs.readFileSync(`updates/${offer}/${q.url.includes('latest.json') ? 'latest.json' : 'app.html'}`));
}).listen(8099);
// a fresh emulator updates Google services, which takes open apps down with them: only that cause is forgiven
let gms = 0;
async function ev(x) {
  const pid = sh(`adb shell pidof ${ID} || true`);
  if (!pid) {
    const n = +sh(`adb logcat -d | grep -c 'Killing.*${ID}.*in dying proc com.google.android.gms' || true`);
    if (n > gms) { gms = n; log('NOTE Google services restarted and closed the app, opening it again'); start(); await wait(5000); }
    throw Error('not running');
  }
  sh(`adb forward tcp:9333 localabstract:webview_devtools_remote_${pid}`);
  const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(p => p.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  try {
    return await new Promise((r, j) => {
      const k = setTimeout(() => j(Error('timeout')), 8000);
      ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id === 1) { clearTimeout(k); d.result?.exceptionDetails ? j(Error(JSON.stringify(d.result.exceptionDetails).slice(0, 300))) : r(d.result?.result?.value); } };
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: x, awaitPromise: true, returnByValue: true } }));
    });
  } finally { ws.close(); }
}
async function until(x, want, s = 60) { let v; for (let i = 0; i < s; i++) { try { v = await ev(x); if (v === want) return; } catch (e) { v = e.message; } await wait(1000); } throw Error(`waited for ${x} = ${want}, got ${v}`); }
const shot = n => execSync(`adb exec-out screencap -p > shots/${n}.png`), stop = () => sh(`sleep 8; adb shell am force-stop ${ID}`) /* the browser part saves to disk a few seconds late */, start = () => sh(`adb shell am start -n ${ID}/.MainActivity`);
const click = i => ev(`document.getElementById('${i}').click();1`), READY = "!!window.AppShell&&!!document.getElementById('wait')?.hidden&&document.querySelectorAll('#book .l').length>5";
const go = x => ev(`document.querySelector('#side [data-go=${x}]').click();1`), read = () => click('h-go'), back = () => sh('adb shell input keyevent 4');
const seen = "[...document.querySelectorAll('.scr')].filter(e=>!e.hidden).map(e=>e.id).join()";
// press what the phone's own screens show, found by its words
async function tap(words, s = 30) {
  let x = ''; for (let i = 0; i < s; i++) {
    try { sh('adb shell uiautomator dump /sdcard/u.xml'); x = sh('adb shell cat /sdcard/u.xml'); } catch {}
    const n = (x.match(/<node [^>]*>/g) || []).find(q => words.test(/ text="([^"]*)"/.exec(q)?.[1] || '') && !/com.ali.quran/.test(q)), b = n && /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(n);
    if (b) { sh(`adb shell input tap ${(+b[1] + +b[3]) / 2 | 0} ${(+b[2] + +b[4]) / 2 | 0}`); return; } await wait(1000);
  } throw Error('not on the screen: ' + words + ' ' + (x.match(/ text="[^"]+"/g) || []).join().slice(0, 300));
}
// the screen's left edge, inside the phone's top and bottom bars, has the colours of the app's bars
function bars(what, top, bottom = top) {
  let b; for (let i = 0; i < 5; i++) { b = execSync('adb exec-out screencap', { maxBuffer: 1e8 }); if (b.length > 1e6) break; execSync('sleep 3'); } // now and then the emulator returns an empty picture
  const w = b.readUInt32LE(0), h = b.readUInt32LE(4), o = b.length - w * h * 4;
  const got = [8, h - 8].map(y => b.subarray(o + (y * w + 4) * 4).subarray(0, 3).toString('hex'));
  if (got[0] !== top || got[1] !== bottom) throw Error(`${what}: bars ${got}, wanted ${top},${bottom}`); log(`PASS the phone's bars: ${what}`);
}
// the page may not lie under the phone's clock: either it starts below it, or it keeps room for it itself
async function room(what) {
  const [h, st] = JSON.parse(await ev("JSON.stringify([innerHeight*devicePixelRatio,document.querySelector('#v-home .hd,#bar').offsetHeight||document.getElementById('bar').offsetHeight])"));
  const full = Math.max(.../(\d+)x(\d+)/.exec(sh('adb shell wm size')).slice(1).map(Number));
  if (h > full - 60 && st < 70) throw Error(`${what}: the page lies under the phone's top bar (${h} of ${full}, bar ${st})`); log(`PASS the page keeps clear of the phone's clock: ${what}`);
}
const V = 'window.AppShell&&AppShell.v', MARK = "JSON.parse(localStorage.mushaf).p9?.v", BAR = "document.getElementById('u-bar').hidden";
try {
  sh('adb shell settings put global hide_error_dialogs 1'); sh('adb reverse tcp:8099 tcp:8099'); sh('adb install -r old.apk'); await wait(60000); start();
  await until(READY, true, 120); await until(V, '9.0.0'); await wait(2000); shot('1-start'); await room('first start'); log('PASS starts, browser ' + (await ev('navigator.userAgent')).match(/Chrome.(\d+)/)[1]);
  await ev("{const m=JSON.parse(localStorage.mushaf||'{}');m.p9={v:1,at:1};localStorage.mushaf=JSON.stringify(m);setTimeout(()=>location.reload(),100)};1"); await wait(3000); await until(READY, true); await until(MARK, 1);
  await go('set'); await wait(1500); shot('2-settings'); await room('after a reload');
  await go('about'); await wait(700); shot('2b-about'); back(); await until(seen, 'v-set'); back(); await until(seen, 'v-home'); await read(); await until(seen, ''); await click('bb-menu'); await wait(700); shot('2c-menu');
  back(); await until("document.documentElement.classList.contains('menu')", false); await until(seen, ''); back(); await until(seen, 'v-home'); log('PASS back closes the menu and screens, then goes home');
  const front = () => sh("adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' || true").includes(ID);
  await wait(3000); back(); await wait(1200); if (!front()) throw Error('left with one press'); shot('2d-leave'); await wait(2500); sh('adb shell "input keyevent 4; sleep 0.5; input keyevent 4"'); await wait(2500); if (front()) throw Error('two presses did not leave'); start(); await until(READY, true); log('PASS leaves with two presses, not one');
  await until("document.getElementById('u-msg').textContent.includes('9.0.1')", true); stop(); start(); await until(READY, true); await until(BAR, false); await wait(500); shot('3-notice'); log('PASS new version offered');
  await click('u-now'); await until(V, '9.0.1'); await until(READY, true); await until(MARK, 1); log('PASS updated inside the app, bookmark kept');
  stop(); start(); await until(READY, true); await until(V, '9.0.1'); shot('4-updated'); log('PASS stays after a restart');
  sh('adb shell svc wifi disable'); sh('adb shell svc data disable'); sh('adb reverse --remove-all'); stop(); start(); await until(READY, true); await until(V, '9.0.1'); log('PASS works offline');
  sh('adb shell svc wifi enable'); sh('adb shell svc data enable'); sh('adb reverse tcp:8099 tcp:8099');
  offer = 'broken'; stop(); start(); await until(BAR, false); await click('u-now'); await until(V, '9.0.2'); await wait(3000);
  stop(); start(); await wait(8000); stop(); start(); await until(READY, true); await until(V, '9.0.0'); await until(MARK, 1); log('PASS an update that does not start is dropped');
  offer = 'good'; stop(); start(); await until(BAR, false); await click('u-now'); await until(V, '9.0.1'); await until(READY, true);
  await until("document.getElementById('u-back').hidden", false); await go('set'); await ev("document.getElementById('u-back').scrollIntoView();1"); await wait(700); shot('4b-go-back');
  await click('u-back'); await click('u-back'); await until(V, '9.0.0'); await until(READY, true); await until(MARK, 1);
  stop(); start(); await until(READY, true); await until(V, '9.0.0'); await wait(5000); if (!await ev(BAR)) throw Error('the version that was left is offered again'); log('PASS goes back to the version before, bookmark kept, no notice again');
  await until("document.getElementById('u-msg').textContent.includes('9.0.1')", true); await click('u-go'); await until(V, '9.0.1'); await until(READY, true); log('PASS and forward again by hand');
  stop(); sh('adb install -r new.apk'); start(); await until(READY, true, 120); await until(V, '9.1.0'); await until(MARK, 1); await wait(1500); shot('5-new-apk'); log('PASS a new APK installs over the old one, bookmark kept');
  // backup: saved and read again through the phone's own file screens
  await go('set'); await wait(700); shot('6-settings'); await room('new APK'); await click('b-save'); await wait(4000); shot('6b-save'); await tap(/^save$/i); await until("!!JSON.parse(localStorage.mushaf)['set-bak']?.v", true, 20);
  await ev("{const m=JSON.parse(localStorage.mushaf);m.p9={v:0,at:2};localStorage.mushaf=JSON.stringify(m);setTimeout(()=>location.reload(),100)};1"); await wait(3000); await until(READY, true); await until(MARK, 0); await go('set'); await wait(500);
  await ev("document.getElementById('b-load').scrollIntoView({block:'center'});1"); await wait(500);
  const at = JSON.parse(await ev("{const r=document.getElementById('b-load').getBoundingClientRect();JSON.stringify([(r.left+r.width/2)*devicePixelRatio,(r.top+r.height/2)*devicePixelRatio,innerHeight*devicePixelRatio])}")), full = +/x(\d+)/.exec(sh('adb shell wm size'))[1];
  const off = at[2] < full - 60 ? 128 : 0; // an older browser part starts under the phone's top bar
  sh(`adb shell input tap ${at[0] | 0} ${at[1] + off | 0}`); await wait(4000); shot('6c-choose'); await tap(/^quran-backup/); await until("document.getElementById('d-res').open", true, 20); await wait(500); shot('6d-restore');
  await click('r-ok'); await until(MARK, 1, 10); log('PASS backup saved to a file and brought back'); await go('home'); await read();
  await ev(`document.querySelector('#s-font [data-v=qcf]').click();document.querySelector('#s-paper [data-v=night]').click();1`); await wait(4000); shot('7-printed-night');
  bars('night, light phone', '1a2c4e', '1b2226');
  await ev("document.querySelector('#s-paper [data-v=sepia]').click();1"); await wait(2000); shot('8-sepia'); bars('sepia', '1e3560', 'f9f0df');
  sh('adb shell cmd uimode night yes'); await wait(4000); bars('sepia, dark phone', '1e3560', 'f9f0df');
  await ev("document.querySelector('#s-paper [data-v=day]').click();1"); await wait(2000); shot('9-white-dark-phone'); bars('white, dark phone', '1e3560', 'ffffff');
  await ev("document.querySelector('#s-paper [data-v=auto]').click();1"); await wait(2000); bars('automatic, dark phone', '1a2c4e', '1b2226');
  sh('adb shell cmd uimode night no'); await wait(4000); bars('automatic, light phone', '1e3560', 'ffffff'); await room('after the theme changed');
  await ev("document.querySelector('#s-paper [data-v=night]').click();1"); sh('adb shell settings put system accelerometer_rotation 0'); sh('adb shell settings put system user_rotation 1'); await wait(5000); shot('10-turned'); bars('night, phone turned', '1a2c4e', '1b2226');
  // the screen: on while reading; the control with the setting off shows that this phone would sleep
  sh('adb shell settings put system user_rotation 0'); sh('adb shell svc power stayon false'); sh('adb shell settings put system screen_off_timeout 15000'); await wait(3000);
  const awake = () => /mWakefulness=Awake/.test(sh('adb shell dumpsys power'));
  await wait(2000); sh('adb shell input swipe 500 1500 500 900 300'); await wait(2500); shot('11-bar-hidden'); await room('after turning the phone back'); bars('hidden while reading: page colour', '13181b'); await wait(42000); const kept = awake();
  await click('s-wake'); sh('adb shell input swipe 500 1500 500 1300 300'); await wait(45000); const slept = !awake();
  if (slept && !kept) throw Error('the screen went off while reading'); log(slept ? 'PASS the screen stays on while reading, and sleeps with the setting off' : 'NOTE this phone never sleeps, the screen setting could not be tested');
  log('ALL PASSED');
} catch (e) { log('FAIL ' + e.message); try { shot('fail'); } catch {} process.exitCode = 1; }
fs.writeFileSync('shots/result.txt', lines.join('\n') + '\n'); fs.writeFileSync('shots/logcat.txt', sh('adb logcat -d | grep -iE "com.ali.quran|AndroidRuntime|dying proc" | tail -200 || true')); process.exit();
