// Crea scheda-tecnica.png. Uso: node crea.mjs <cartella con node_modules/playwright>
import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import path from 'path';
const qui = path.dirname(fileURLToPath(import.meta.url)), { chromium } = createRequire(process.argv[2] + '/')('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 2 });
await p.route('http://scheda/**', r => { const u = new URL(r.request().url()).pathname; return r.fulfill({ path: u === '/' ? qui + '/scheda.html' : path.join(qui, '../..', u) }); });
await p.goto('http://scheda/'); await p.evaluate(() => document.fonts.ready);
console.log('fuori pagina:', await p.evaluate(() => document.documentElement.scrollHeight - 1920));
await p.screenshot({ path: qui + '/scheda-tecnica.png' }); await b.close();
