import { createRequire } from 'module';
const { chromium } = createRequire('/tmp/claude-0/e2e/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
for (const [h, out] of [['', 'threads-tag.png'], ['#titolo', 'threads-tag-titolo.png']]) {
  await p.goto('file:///tmp/claude-0/threads/img.html' + h); await p.reload(); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: '/home/user/myquicktag/materiali-social/' + out });
}
await b.close();
