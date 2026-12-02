// ============================================================
// PROVA NEL BROWSER: LE VISITE DEL TITOLARE NON SI CONTANO (02/12/2026)
// ============================================================
// Il titolare apre la sua tag (non conta), esce dall'account e la riapre dallo stesso telefono (non conta: il telefono
// se lo ricorda); un visitatore da un altro telefono invece conta.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/statistiche.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const LIB_SUPABASE = richiedi.resolve('@supabase/supabase-js/dist/umd/supabase.js');
const B = 'http://localhost:8788';
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };
const visite = async () => ((await (await fetch(B + '/__db')).json()).rows.find(r => r.username_system === 'miastat') || {}).views || 0;

const u = await (await fetch(B + '/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: 'tito@esempio.it', password: 'Password123' }) })).json();
await fetch(B + '/__conferma?email=tito@esempio.it');
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ username_system: 'miastat', stato: 'attivo', username_display: 'Mia Stat', bio: 'Prova', data_scadenza: '2099-01-01', proprietario_id: u.id, views: 0 }) });

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
async function telefono() {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'it-IT', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' });
  await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr\.net\/npm\/(?!@supabase)/, r => r.abort());
  await c.route(/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/, r => r.fulfill({ path: LIB_SUPABASE, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }));
  await c.route(/fake\.supabase\.co/, async r => { const q = r.request(); const x = new URL(q.url());
    const resp = await fetch(B + x.pathname + x.search, { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postData() });
    r.fulfill({ status: resp.status, body: await resp.text(), headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } }); });
  return c;
}

// 1. Il titolare entra e apre la sua tag
const A = await (await telefono()).newPage(); A.on('dialog', d => d.accept());
await A.goto(B + '/accesso.html'); await A.waitForTimeout(900);
await A.fill('#a-email', 'tito@esempio.it'); await A.fill('#a-pwd', 'Password123'); await A.click('#f-accedi button[type=submit]');
await A.waitForURL(/dashboard/, { timeout: 8000 }).catch(() => {}); await A.waitForTimeout(1500);
await A.goto(B + '/tag.html?u=miastat'); await A.waitForTimeout(2500);
ok(await visite() === 0, 'il titolare apre la sua tag: nessuna visita contata');

// 2. Esce dall'account e la riapre dallo stesso telefono (come dopo un QR inquadrato con un browser senza accesso)
await A.evaluate(() => mqtSessione.esci(false)); await A.waitForTimeout(500);
await A.goto(B + '/tag.html?u=miastat'); await A.waitForTimeout(2500);
ok(await visite() === 0, 'uscito dall\'account, dallo stesso telefono: ancora nessuna visita (il telefono se lo ricorda)');

// 3. Un visitatore da un altro telefono
const V = await (await telefono()).newPage();
await V.goto(B + '/tag.html?u=miastat'); await V.waitForTimeout(2500);
ok(await visite() === 1, 'un visitatore da un altro telefono: la visita si conta');

await browser.close();
