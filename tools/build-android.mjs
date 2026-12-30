// Makes the web part of the Android app from app/, without changing app/ itself.
// www/  -> goes inside the APK: shell, app code in one file, Quran data and fonts
// live/ -> what an installed app downloads as an update: app code only, no Quran text or fonts
// EDITION=share: the copy Ali gives to other people. No printed-mushaf font (all rights reserved), and updates
// from the public repository quran-app-download, without a code
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const read = f => fs.readFileSync(f, 'utf8');
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw Error('expected exactly once: ' + a); return t.replace(a, () => b); };

let html = read('app/index.html');
const version = /الإصدار التجريبي للتطبيق (\d+\.\d+\.\d+)/.exec(html)[1];
const min = JSON.parse(read('package.json')).minNative;
const face = (w, s, r) => `@font-face{font-family:"IBM Plex Sans Arabic";font-weight:${w};src:url(fonts/ibm-plex-sans-arabic-${s}-${w}-normal.woff2);unicode-range:${r}}`;
const AR = 'U+0600-06FF,U+0750-077F,U+200C-200E,U+2010-2011,U+204F,U+FB50-FDFF,U+FE70-FEFC', LA = 'U+0000-00FF,U+2000-200B,U+2013-2044,U+2122';
html = swap(html, '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600&display=swap">',
  '<style>' + [400, 600].flatMap(w => [face(w, 'arabic', AR), face(w, 'latin', LA)]).join('') + '</style>');
html = swap(html, 'content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"');
html = swap(html, '<script src="search.js"></script>', '<script>' + read('app/search.js') + '</script>');

const share = process.env.EDITION === 'share';
if (share) {
  const cut = re => { const m = html.match(re) || []; if (m.length !== 1) throw Error('expected exactly once: ' + re); html = html.replace(re, ''); };
  html = swap(html, "SHARE=''", "SHARE='https://raw.githubusercontent.com/alseyin98/quran-app-download/live/'");
  html = swap(html, "qcf=val('set-font','hafs')==='qcf'", 'qcf=false');
  html = swap(html, '<div class="set"><b>خط صفحات المصحف</b>', '<div class="set" hidden><b>خط صفحات المصحف</b>');
  cut(/<div class="set" id="ab-qcf">.*<\/div>\n/g);
}

for (const d of ['www', 'live']) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d); }
fs.cpSync('app/data', 'www/data', { recursive: true, filter: f => !share || !f.includes('qcf4') });
fs.mkdirSync('www/fonts');
const F = 'node_modules/@fontsource/ibm-plex-sans-arabic/';
for (const w of [400, 600]) for (const s of ['arabic', 'latin']) { const n = `ibm-plex-sans-arabic-${s}-${w}-normal.woff2`; fs.copyFileSync(F + 'files/' + n, 'www/fonts/' + n); }
fs.copyFileSync(F + 'LICENSE', 'www/fonts/LICENSE-IBM-Plex.txt');
fs.writeFileSync('www/index.html', swap(read('tools/shell.html'), '__VERSION__', version));
for (const d of ['www', 'live']) fs.writeFileSync(d + '/app.html', html);
fs.writeFileSync('live/latest.json', JSON.stringify({ v: version, min, sum: createHash('sha256').update(html).digest('hex') }));
console.log(version);
