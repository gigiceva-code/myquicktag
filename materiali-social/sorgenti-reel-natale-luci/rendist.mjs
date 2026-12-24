import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('/tmp/claude-0/e2e/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args:['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///tmp/claude-0/natale/overst.html'); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => prepara());
const FPS = 30, N = Math.round(44 * FPS), solo = process.argv[2];
const part = process.argv[3] ? process.argv[3].split('/').map(Number) : [0,1];
fs.mkdirSync('/tmp/claude-0/natale/ost',{recursive:true});
const tempi = solo && solo!=='-' ? solo.split(',').map(Number) : [...Array(N).keys()].map(i => i / FPS);
for (let i = 0; i < tempi.length; i++) {
  if (!(solo && solo!=='-') && i % part[1] !== part[0]) continue;
  await p.evaluate(t => disegna(t), tempi[i]);
  await p.screenshot({ type:'jpeg', quality:95, path: solo && solo!=='-' ? `/tmp/claude-0/natale/pst-${tempi[i].toFixed(1)}.jpg` : `/tmp/claude-0/natale/ost/${String(i).padStart(4, '0')}.jpg` });
}
await b.close();
