// PROVA NEL BROWSER: «Resta collegato» e password per cambiare email (26/12/2026)
// Uso come test/account.e2e.mjs (finto-supabase sulla porta 8788, riavviato prima di ogni giro).
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const LIB = richiedi.resolve('@supabase/supabase-js/dist/umd/supabase.js');
const B = 'http://localhost:8788', EMAIL = 'demo@esempio.it', PWD = 'Password123';
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const post = (p, b) => fetch(B + p, { method: 'POST', body: JSON.stringify(b) });
const u = await (await post('/auth/v1/signup', { email: EMAIL, password: PWD })).json(); await fetch(B + '/__conferma?email=' + EMAIL);
await post('/__seed', { username_system: 'demotag', stato: 'attivo', username_display: '@Demo', proprietario_id: u.id, data_scadenza: '2099-01-01' });
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'it-IT' });
await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr\.net\/npm\/(?!@supabase)/, r => r.abort());
await c.route(/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/, r => r.fulfill({ path: LIB, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }));
await c.route(/fake\.supabase\.co/, async r => {
  const q = r.request(), x = new URL(q.url());
  const a = await fetch(B + x.pathname + x.search, { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postData() });
  r.fulfill({ status: a.status, body: await a.text(), headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } });
});
const errori = [];
const pagina = async () => { const p = await c.newPage(); p.on('pageerror', e => errori.push(e.message)); p.on('dialog', d => d.accept()); return p; };
const entra = async (p, resta) => {
  await p.goto(B + '/accesso.html'); await p.waitForTimeout(1000);
  await p.fill('#a-email', EMAIL); await p.fill('#a-pwd', PWD); if (!resta) await p.uncheck('#a-resta');
  await p.click('#f-accedi button[type=submit]'); await p.waitForURL(/dashboard/); await p.waitForSelector('[data-elimina]');
};
const memoria = p => p.evaluate(() => JSON.stringify(localStorage));
// Il telefono di un altro: ha già un suo Pocket
const A = await pagina(); await A.goto(B + '/privacy.html');
await A.evaluate(() => localStorage.setItem('mqt_pocket', JSON.stringify([{ username: 'amico', nome: 'Amico' }])));
await entra(A, false);
ok(await A.isVisible('[data-elimina="demotag"]'), 'accesso temporaneo: la Console funziona');
await A.reload(); await A.waitForTimeout(1500); ok(/dashboard/.test(A.url()), 'accesso temporaneo: regge il ricaricamento della pagina');
let m = await memoria(A);
ok(!/auth-token|demotag|demo@/.test(m), 'accesso temporaneo: nel telefono non restano accesso, email né tag');
await A.goto(B + '/pocket.html'); await A.waitForTimeout(1500);
ok(!(await (await fetch(B + '/__db')).json()).pocket.length && /amico/.test(await memoria(A)), 'accesso temporaneo: il Pocket del proprietario del telefono resta suo');
const N = await pagina(); await N.goto(B + '/dashboard.html'); await N.waitForTimeout(1500);
ok(/accesso/.test(N.url()), 'accesso temporaneo: un\'altra scheda chiede la password');
await A.evaluate(() => sessionStorage.setItem('mqt_accesso_temporaneo', String(Date.now() - 31 * 60000)));
await A.goto(B + '/dashboard.html'); await A.waitForTimeout(1500);
ok(/accesso/.test(A.url()), 'accesso temporaneo: dopo 30 minuti senza usarlo si chiede la password');
await entra(A, false); await A.click('#btn-esci'); await A.waitForURL(B + '/'); await A.goto(B + '/dashboard.html'); await A.waitForTimeout(1200);
ok(/accesso/.test(A.url()) && /amico/.test(await memoria(A)), 'accesso temporaneo: «Esci» chiude e lascia intatti i dati del telefono');
// Il proprio telefono
ok(await A.isChecked('#a-resta'), '«Resta collegato» è già spuntato');
await entra(A, true); await N.goto(B + '/dashboard.html'); await N.waitForTimeout(1500);
ok(/dashboard/.test(N.url()) && /auth-token/.test(await memoria(A)), 'con «Resta collegato» si entra anche dalle altre schede, come prima');
// Cambio email
await A.evaluate(() => document.getElementById('f-email').closest('details').open = true);
const cambi = async () => (await (await fetch(B + '/__inbox')).json()).filter(x => x.tipo === 'email_change').length;
const aperti = async () => (await (await fetch(B + '/__db')).json()).sessioni, prima = await aperti();
await A.fill('#e-nuova', 'nuova@esempio.it'); await A.fill('#e-pwd', 'Sbagliata1'); await A.click('#f-email button[type=submit]'); await A.waitForTimeout(1000);
ok(await cambi() === 0 && /password non è corretta/i.test(await A.textContent('#f-email .messaggio')), 'cambio email: con la password sbagliata non parte niente');
await A.fill('#e-pwd', PWD); await A.click('#f-email button[type=submit]'); await A.waitForTimeout(1200);
ok(await cambi() === 1, 'cambio email: con la password giusta parte il link di conferma');
ok(await aperti() === prima, 'la conferma con la password non lascia accessi aperti in più');
ok(!errori.length, 'nessun errore nella pagina ' + errori.join(' | '));
await browser.close();
