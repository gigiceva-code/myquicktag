// ============================================================
// POCKET CON PIÙ ACCOUNT SULLO STESSO TELEFONO (28/11/2026)
// ============================================================
// Il caso del titolare: un account personale e quello di @myquicktag. Collega il secondo nel Pocket, poi quando salva
// una tag sceglie in quale Pocket metterla (uno, l'altro o tutti). Uscendo dal principale si scollegano anche gli altri.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/pocket-account.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const LIB_SUPABASE = richiedi.resolve('@supabase/supabase-js/dist/umd/supabase.js');
const B = 'http://localhost:8788';
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };
const db = async () => (await fetch(B + '/__db')).json();
const pocketDi = async email => { const d = await db(); const u = d.utenti.find(x => x.email === email); return d.pocket.filter(p => p.utente === (u && u.id)).map(p => p.username).sort(); };

for (const t of [['lucam', '@LUCA M'], ['bardue', '@BAR DUE'], ['caffetre', '@CAFFE TRE']])
  await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ username_system: t[0], stato: 'attivo', username_display: t[1], digital_style: 'emerald', data_scadenza: '2027-02-20' }) });
for (const e of ['gigi@esempio.it', 'info@esempio.it']) {
  await fetch(B + '/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: e, password: 'Password123' }) });
  await fetch(B + '/__conferma?email=' + e);
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'it-IT' });
await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr\.net\/npm\/(?!@supabase)/, r => r.abort());
await c.route(/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/, r => r.fulfill({ path: LIB_SUPABASE, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }));
await c.route(/fake\.supabase\.co/, async r => {
  const req = r.request(); const u = new URL(req.url());
  const resp = await fetch(B + u.pathname + u.search, { method: req.method(), headers: req.headers(), body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postData() });
  r.fulfill({ status: resp.status, body: await resp.text(), headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,PATCH,OPTIONS' } });
});
const P = await c.newPage();
P.on('pageerror', e => console.log('ERR', e.message));
const shot = async n => { await P.waitForTimeout(500); if (process.env.SCHERMATE) await P.screenshot({ path: `${process.env.SCHERMATE}/pa-${n}.png` }); };

// 1. Accesso con l'account personale, salva una tag: un solo account → nessuna scelta, invito "Salva anche in un altro account"
await P.goto(B + '/accesso.html'); await P.waitForTimeout(900);
await P.fill('#a-email', 'gigi@esempio.it'); await P.fill('#a-pwd', 'Password123'); await P.click('#f-accedi button[type=submit]');
await P.waitForURL(/dashboard/, { timeout: 8000 }).catch(() => {}); await P.waitForTimeout(1200);
await P.goto(B + '/u/lucam'); await P.waitForTimeout(2200);
await P.evaluate(() => salvaNelPocketCorrente()); await P.waitForURL(/pocket/, { timeout: 8000 }).catch(() => {}); await P.waitForTimeout(2200); await shot('01-salvata');
ok(JSON.stringify(await pocketDi('gigi@esempio.it')) === '["lucam"]', 'un account: salvata nel Pocket dell\'account personale, senza domande');
ok(await P.isVisible('#salva-altro-account'), 'un account: dopo il salvataggio c\'è «Salva anche in un altro account»');

// 2. "Salva anche in un altro account": collega info@ e la stessa tag finisce anche lì
await P.click('#salva-altro-account'); await P.waitForTimeout(400);
await P.fill('#aa-email', 'info@esempio.it'); await P.fill('#aa-pwd', 'sbagliata'); await P.click('#f-altro-account button'); await P.waitForTimeout(1200);
ok(/non corretti/.test(await P.textContent('#aa-msg')), 'collega account: password sbagliata rifiutata');
await P.fill('#aa-email', 'gigi@esempio.it'); await P.fill('#aa-pwd', 'Password123'); await P.click('#f-altro-account button'); await P.waitForTimeout(800);
ok(/già l'account con cui sei entrato/.test(await P.textContent('#aa-msg')), 'collega account: non si può collegare lo stesso account principale');
await P.fill('#aa-email', 'info@esempio.it'); await P.fill('#aa-pwd', 'Password123'); await P.click('#f-altro-account button'); await P.waitForTimeout(2000); await shot('02-collegato');
ok(/anche nel suo Pocket/.test(await P.textContent('#aa-msg')) && JSON.stringify(await pocketDi('info@esempio.it')) === '["lucam"]', 'collega account: @lucam salvata anche nel Pocket di info@');

// 3. Con due account, "Salva questa tag" chiede dove: "Tutti gli account"
await P.goto(B + '/u/bardue'); await P.waitForTimeout(2200);
P.evaluate(() => salvaNelPocketCorrente()); await P.waitForSelector('#scelta-pocket', { timeout: 6000 }).catch(() => {}); await shot('03-scelta');
const testoScelta = await P.textContent('#scelta-pocket').catch(() => '');
ok(/Dove vuoi salvare/.test(testoScelta) && /g•••@esempio\.it/.test(testoScelta) && /i•••@esempio\.it/.test(testoScelta), 'due account: compare la scelta del Pocket con le due email (in parte nascoste)');
await P.check('#scelta-pocket input[value=tutti]'); await P.click('#scelta-pocket button:has-text("Salva")');
await P.waitForURL(/pocket/, { timeout: 8000 }).catch(() => {}); await P.waitForTimeout(2200);
ok((await pocketDi('gigi@esempio.it')).includes('bardue') && (await pocketDi('info@esempio.it')).includes('bardue') && /negli account/.test(await P.textContent('#salvata-testo')), '«Tutti gli account»: salvata in entrambi i Pocket');

// 4. Solo nell'altro account
await P.goto(B + '/u/caffetre'); await P.waitForTimeout(2200);
P.evaluate(() => salvaNelPocketCorrente()); await P.waitForSelector('#scelta-pocket', { timeout: 6000 }).catch(() => {});
await P.uncheck('#scelta-pocket input[value=p]'); await P.check('#scelta-pocket label:has-text("i•••") input');
await P.click('#scelta-pocket button:has-text("Salva")'); await P.waitForURL(/pocket/, { timeout: 8000 }).catch(() => {}); await P.waitForTimeout(2200);
ok(!(await pocketDi('gigi@esempio.it')).includes('caffetre') && (await pocketDi('info@esempio.it')).includes('caffetre'), 'solo l\'altro account: salvata solo nel Pocket di info@');

// 5. Annulla non salva niente
await P.goto(B + '/u/caffetre'); await P.waitForTimeout(2200);
P.evaluate(() => salvaNelPocketCorrente()); await P.waitForSelector('#scelta-pocket', { timeout: 6000 }).catch(() => {});
await P.click('#scelta-pocket button:has-text("Annulla")'); await P.waitForTimeout(600);
ok(/\/u\/caffetre/.test(P.url()) && !(await pocketDi('gigi@esempio.it')).includes('caffetre'), 'Annulla: resta sulla tag, non salva');

// 6. Nel Pocket si sceglie quale guardare
await P.goto(B + '/pocket.html'); await P.waitForTimeout(2500); await shot('04-linguette');
ok(await P.isVisible('#scegli-pocket') && !/CAFFE TRE/i.test(await P.textContent('#lista-pocket')), 'Pocket: linguette degli account, il principale non ha @caffetre');
await P.click('#scegli-pocket button:has-text("i•••")'); await P.waitForTimeout(1500); await shot('05-pocket-info');
ok(/CAFFE TRE/i.test(await P.textContent('#lista-pocket')) && /i•••@esempio\.it/.test(await P.textContent('#pocket-account')), 'Pocket: scegliendo info@ si vedono le sue tag');
// togliere una tag dal Pocket di info@ la toglie solo lì
await P.click('.contact-row:has-text("CAFFE TRE") .delete-single-btn'); await P.waitForTimeout(1500);
ok(!(await pocketDi('info@esempio.it')).includes('caffetre') && (await pocketDi('gigi@esempio.it')).includes('bardue'), 'Pocket di info@: tolta solo da quel Pocket');

// 7. Scollega e uscita
await P.evaluate(() => { document.getElementById('gestione-account').open = true; }); await P.click('.riga-account button:has-text("Scollega")'); await P.waitForTimeout(1200);
ok(!(await P.isVisible('#scegli-pocket')) && (await P.evaluate(() => mqtSessione.altriAccount.elenco().length)) === 0, 'Scollega: l\'altro account non è più su questo telefono (il suo Pocket resta nell\'account)');
ok((await pocketDi('info@esempio.it')).includes('lucam'), 'Scollega: il Pocket di info@ non viene cancellato');
await P.fill('#aa-email', 'info@esempio.it'); await P.fill('#aa-pwd', 'Password123'); await P.click('#f-altro-account button'); await P.waitForTimeout(1500);
await P.evaluate(() => mqtSessione.esci(false)); await P.waitForTimeout(500);
ok(await P.evaluate(() => mqtSessione.altriAccount.elenco().length === 0 && !Object.keys(localStorage).some(k => /^mqt-altro-/.test(k))), 'uscita dal principale: scollegati anche gli altri account, nessun accesso resta sul telefono');

await browser.close();
