import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('/tmp/claude-0/e2e/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args:['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///tmp/claude-0/reel2/over.html'); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => prepara());
const FPS = 24, N = Math.round(17.0417 * FPS), solo = process.argv[2];
fs.mkdirSync('/tmp/claude-0/reel2/o',{recursive:true});
const tempi = solo ? solo.split(',').map(Number) : [...Array(N).keys()].map(i => i / FPS);
for (let i = 0; i < tempi.length; i++) {
  await p.evaluate(t => disegna(t), tempi[i]);
  await p.screenshot({ path: solo ? `/tmp/claude-0/reel2/prova-${tempi[i].toFixed(1)}.png` : `/tmp/claude-0/reel2/o/${String(i).padStart(4, '0')}.png`, omitBackground: true });
}
await b.close();
