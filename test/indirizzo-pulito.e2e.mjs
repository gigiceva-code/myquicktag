// ============================================================
// PROVA NEL BROWSER: IL ?da= SI CONTA E POI SPARISCE DALL'INDIRIZZO (17/12/2026)
// ============================================================
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/indirizzo-pulito.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const LIB_SUPABASE = richiedi.resolve('@supabase/supabase-js/dist/umd/supabase.js');
const B = 'http://localhost:8788';
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };

await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ username_system: 'pulito', stato: 'attivo', username_display: 'Pulito', bio: 'Prova', data_scadenza: '2099-01-01', views: 0 }) });
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr\.net\/npm\/(?!@supabase)/, r => r.abort());
await c.route(/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/, r => r.fulfill({ path: LIB_SUPABASE, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }));
await c.route(/fake\.supabase\.co/, async r => { const q = r.request(); const x = new URL(q.url());
  const resp = await fetch(B + x.pathname + x.search, { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postData() });
  r.fulfill({ status: resp.status, body: await resp.text(), headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } }); });
const p = await c.newPage(); const chiamate = [];
p.on('request', q => { if (q.url().includes('/api/track-view')) chiamate.push(q.url().replace(B, '')); });

await p.goto(B + '/?da=ig'); await p.waitForTimeout(1200);
ok(chiamate.some(u => u.includes('evento=home&da=ig')), 'home: la provenienza ig viene contata');
ok(new URL(p.url()).search === '', 'home: l\'indirizzo resta pulito (' + p.url().replace(B, '') + ')');

chiamate.length = 0;
await p.goto(B + '/tag.html?u=pulito&da=threads'); await p.waitForTimeout(2500);
ok(chiamate.some(u => u.includes('u=pulito&da=threads')), 'tag: la provenienza threads viene contata');
ok(!p.url().includes('da='), 'tag: il ?da= sparisce dall\'indirizzo (' + p.url().replace(B, '') + ')');
ok(await p.locator('body').innerText().then(t => /pulito/i.test(t)), 'tag: la pagina si vede normalmente');
await browser.close();
