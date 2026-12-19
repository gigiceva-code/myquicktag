import { createRequire } from 'module';
const { chromium } = createRequire('/tmp/claude-0/e2e/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto('file:///tmp/claude-0/natale/over.html'); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => prepara());
const FPS = 30, N = Math.round(18 * FPS), solo = process.argv[2];
const tempi = solo ? solo.split(',').map(Number) : [...Array(N).keys()].map(i => i / FPS);
for (let i = 0; i < tempi.length; i++) {
  await p.evaluate(t => disegna(t), tempi[i]);
  await p.screenshot({ path: solo ? `prova-${tempi[i].toFixed(1)}.png` : `o/${String(i).padStart(4, '0')}.png`, type: solo ? 'png' : 'png' });
}
await b.close();
