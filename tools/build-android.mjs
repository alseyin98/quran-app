// Makes the web part of the Android app from app/, without changing app/ itself.
// www/  -> goes inside the APK: shell, app code in one file, Quran data and fonts
// live/ -> what an installed app downloads as an update: app code only, no Quran text or fonts
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const read = f => fs.readFileSync(f, 'utf8');
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw Error('expected exactly once: ' + a); return t.replace(a, () => b); };

let html = read('app/index.html');
const version = /الإصدار التجريبي للتطبيق (\d+\.\d+\.\d+)/.exec(html)[1];
const min = JSON.parse(read('package.json')).minNative;
html = swap(html, 'content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"');
html = swap(html, '<script src="search.js"></script>', '<script>' + read('app/search.js') + '</script>');

for (const d of ['www', 'live']) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d); }
fs.cpSync('app/data', 'www/data', { recursive: true });
fs.cpSync('app/fonts', 'www/fonts', { recursive: true });
fs.writeFileSync('www/index.html', swap(read('tools/shell.html'), '__VERSION__', version));
for (const d of ['www', 'live']) fs.writeFileSync(d + '/app.html', html);
fs.writeFileSync('live/latest.json', JSON.stringify({ v: version, min, sum: createHash('sha256').update(html).digest('hex') }));
console.log(version);
