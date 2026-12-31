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
// the screen's left edge, inside the phone's top and bottom bars, has the page colour
function bars(what, want) {
  let b; for (let i = 0; i < 5; i++) { b = execSync('adb exec-out screencap', { maxBuffer: 1e8 }); if (b.length > 1e6) break; execSync('sleep 3'); } // now and then the emulator returns an empty picture
  const w = b.readUInt32LE(0), h = b.readUInt32LE(4), o = b.length - w * h * 4;
  const got = [8, h - 8].map(y => b.subarray(o + (y * w + 4) * 4).subarray(0, 3).toString('hex'));
  if (got.some(c => c !== want)) throw Error(`${what}: bars ${got}, page ${want}`); log(`PASS bars match the page: ${what}`);
}
const V = 'window.AppShell&&AppShell.v', MARK = "JSON.parse(localStorage.mushaf).p9?.v", BAR = "document.getElementById('u-bar').hidden";
try {
  sh('adb shell settings put global hide_error_dialogs 1'); sh('adb reverse tcp:8099 tcp:8099'); sh('adb install -r old.apk'); await wait(60000); start();
  await until(READY, true, 120); await until(V, '9.0.0'); await wait(2000); shot('1-start'); log('PASS starts, browser ' + (await ev('navigator.userAgent')).match(/Chrome.(\d+)/)[1]);
  await ev("{const m=JSON.parse(localStorage.mushaf||'{}');m.p9={v:1,at:1};localStorage.mushaf=JSON.stringify(m)};1");
  await click('b-set'); await wait(1500); shot('2-settings');
  await click('b-about'); await wait(700); shot('2b-about'); sh('adb shell input keyevent 4'); await until("document.querySelectorAll('dialog[open]').length", 1); log('PASS about page opens, back closes it');
  sh('adb shell input keyevent 4'); await until("document.querySelectorAll('dialog[open]').length", 0); log('PASS the back button closes a panel');
  await until("document.getElementById('u-msg').textContent.includes('9.0.1')", true); stop(); start(); await until(READY, true); await until(BAR, false); await wait(500); shot('3-notice'); log('PASS new version offered');
  await click('u-now'); await until(V, '9.0.1'); await until(READY, true); await until(MARK, 1); log('PASS updated inside the app, bookmark kept');
  stop(); start(); await until(READY, true); await until(V, '9.0.1'); shot('4-updated'); log('PASS stays after a restart');
  sh('adb shell svc wifi disable'); sh('adb shell svc data disable'); sh('adb reverse --remove-all'); stop(); start(); await until(READY, true); await until(V, '9.0.1'); log('PASS works offline');
  sh('adb shell svc wifi enable'); sh('adb shell svc data enable'); sh('adb reverse tcp:8099 tcp:8099');
  offer = 'broken'; stop(); start(); await until(BAR, false); await click('u-now'); await until(V, '9.0.2'); await wait(3000);
  stop(); start(); await wait(8000); stop(); start(); await until(READY, true); await until(V, '9.0.0'); await until(MARK, 1); log('PASS an update that does not start is dropped');
  offer = 'good'; stop(); start(); await until(BAR, false); await click('u-now'); await until(V, '9.0.1'); await until(READY, true);
  await until("document.getElementById('u-back').hidden", false); await click('b-set'); await ev("document.getElementById('u-back').scrollIntoView();1"); await wait(700); shot('4b-go-back');
  await click('u-back'); await click('u-back'); await until(V, '9.0.0'); await until(READY, true); await until(MARK, 1);
  stop(); start(); await until(READY, true); await until(V, '9.0.0'); await wait(5000); if (!await ev(BAR)) throw Error('the version that was left is offered again'); log('PASS goes back to the version before, bookmark kept, no notice again');
  await until("document.getElementById('u-msg').textContent.includes('9.0.1')", true); await click('u-go'); await until(V, '9.0.1'); await until(READY, true); log('PASS and forward again by hand');
  stop(); sh('adb install -r new.apk'); start(); await until(READY, true, 120); await until(V, '9.1.0'); await until(MARK, 1); await wait(1500); shot('5-new-apk'); log('PASS a new APK installs over the old one, bookmark kept');
  await click('b-set'); await wait(700); shot('6-settings'); sh('adb shell input keyevent 4');
  await ev(`document.querySelector('#s-font [data-v=qcf]').click();document.querySelector('#s-paper [data-v=night]').click();1`); await wait(4000); shot('7-printed-night');
  bars('night colour, light phone', '13181b');
  await ev("document.querySelector('#s-paper [data-v=sepia]').click();1"); await wait(2000); shot('8-sepia'); bars('sepia colour', 'f9f0df');
  sh('adb shell cmd uimode night yes'); await wait(4000); bars('sepia colour, dark phone', 'f9f0df');
  await ev("document.querySelector('#s-paper [data-v=day]').click();1"); await wait(2000); shot('9-white-dark-phone'); bars('white, dark phone', 'ffffff');
  await ev("document.querySelector('#s-paper [data-v=auto]').click();1"); await wait(2000); bars('automatic, dark phone', '13181b');
  sh('adb shell cmd uimode night no'); await wait(4000); bars('automatic, light phone', 'ffffff');
  await ev("document.querySelector('#s-paper [data-v=night]').click();1"); sh('adb shell settings put system accelerometer_rotation 0'); sh('adb shell settings put system user_rotation 1'); await wait(5000); shot('10-turned'); bars('night colour, phone turned', '13181b');
  // the screen: on while reading; the control with the setting off shows that this phone would sleep
  sh('adb shell settings put system user_rotation 0'); sh('adb shell svc power stayon false'); sh('adb shell settings put system screen_off_timeout 15000'); await ev("document.querySelector('#s-wake [data-v=\"1\"]').click();1");
  const awake = () => /mWakefulness=Awake/.test(sh('adb shell dumpsys power'));
  await wait(2000); sh('adb shell input swipe 500 1500 500 900 300'); await wait(45000); const kept = awake(); shot('11-bar-hidden');
  await ev("document.querySelector('#s-wake [data-v=\"0\"]').click();1"); sh('adb shell input swipe 500 1500 500 1300 300'); await wait(45000); const slept = !awake();
  if (slept && !kept) throw Error('the screen went off while reading'); log(slept ? 'PASS the screen stays on while reading, and sleeps with the setting off' : 'NOTE this phone never sleeps, the screen setting could not be tested');
  log('ALL PASSED');
} catch (e) { log('FAIL ' + e.message); try { shot('fail'); } catch {} process.exitCode = 1; }
fs.writeFileSync('shots/result.txt', lines.join('\n') + '\n'); fs.writeFileSync('shots/logcat.txt', sh('adb logcat -d | grep -iE "com.ali.quran|AndroidRuntime|dying proc" | tail -200 || true')); process.exit();
