// ============================================================
// PROVA NEL BROWSER: STATISTICHE, "CARICAMENTO…" AL POSTO DEGLI ZERI (19/12/2026, audit)
// ============================================================
// Mentre i dati arrivano la pagina non deve mostrare 0 visite / 0%; a dati arrivati i numeri veri;
// se il server non risponde, un messaggio chiaro con "Riprova". Le risposte di /api/get-profile sono simulate.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/statistiche-caricamento.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788';
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const esiti = [], errori = [];
const ok = (c, m) => esiti.push((c ? 'OK  ' : 'FAIL') + ' ' + m);
const campi = { success: true, fields: { username_system: 'sofia', stato: 'attivo', piano_effettivo: 'GOLD', views: 42,
  analytics_data: JSON.stringify({ os: { iOS: 3, Android: 1 }, geo: { Milano: 4 } }),
  analytics_log: JSON.stringify([{ sezione: 'CONTATTI', ora: '21:10', timestamp: Date.now() }, { sezione: 'CONTATTI', ora: '21:40', timestamp: Date.now() }]) } };

async function apri(risposta, ritardo) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' });
  await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());
  let sblocca; const attesa = new Promise(s => { sblocca = s; });
  await c.route(/\/api\/get-profile/, async r => { await attesa; if (risposta === 'rete') return r.abort(); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(risposta) }); });
  const p = await c.newPage(); p.on('pageerror', e => errori.push(e.message));
  await p.goto(B + '/analytics.html?u=sofia');
  await p.waitForTimeout(ritardo);
  return { p, c, sblocca };
}

// 1. Mentre carica: niente zeri
let { p, c, sblocca } = await apri(campi, 600);
const visibili = await p.evaluate(() => ({ stato: document.getElementById('stato-caricamento').innerText, vis: document.getElementById('counter-views').innerText,
  carica: document.querySelectorAll('.carica').length, dettaglio: document.getElementById('dettaglio').offsetHeight }));
ok(/Caricamento/i.test(visibili.stato), 'in caricamento: compare «Caricamento delle tue statistiche…»');
ok(visibili.vis !== '0' && visibili.carica === 1 && visibili.dettaglio === 0, 'in caricamento: nessuno «0» o «0%», solo il segnaposto');
if (process.env.SCHERMATE) await p.screenshot({ path: process.env.SCHERMATE + '/stat-caricamento.png' });

// 2. Dati arrivati: i numeri veri, via il caricamento
sblocca(); await p.waitForTimeout(1600);
const dopo = await p.evaluate(() => ({ stato: document.getElementById('stato-caricamento').offsetHeight, vis: document.getElementById('counter-views').innerText,
  disp: document.getElementById('dispositivi').innerText, geo: document.getElementById('geo-list-container').innerText,
  clic: document.getElementById('internal-list-container').innerText, carica: document.querySelectorAll('.carica').length }));
ok(dopo.stato === 0 && dopo.carica === 0, 'dati arrivati: il «Caricamento…» sparisce davvero dallo schermo');
ok(dopo.vis === '42' && /iPhone e iPad\s*75%/.test(dopo.disp) && /Milano/.test(dopo.geo) && /Contatti\s*2/.test(dopo.clic), 'dati arrivati: visite 42, iPhone 75%, Milano, Contatti 2');
if (process.env.SCHERMATE) await p.screenshot({ path: process.env.SCHERMATE + '/stat-caricate.png' });
await c.close();

// 3. Tag senza dati: nessuno "0%" finto, frasi chiare
({ p, c, sblocca } = await apri({ success: true, fields: { username_system: 'sofia', stato: 'attivo', piano_effettivo: 'GOLD', views: 3 } }, 100));
sblocca(); await p.waitForTimeout(1500);
const vuota = await p.evaluate(() => document.getElementById('dettaglio').innerText);
ok(!/0%/.test(vuota) && /nessun clic/i.test(vuota) && /prime visite/i.test(vuota), 'senza dati: frasi chiare al posto degli zeri');
await c.close();

// 4. Server non raggiungibile: messaggio e "Riprova"
({ p, c, sblocca } = await apri('rete', 100));
sblocca(); await p.waitForTimeout(800);
const err = await p.evaluate(() => ({ t: document.getElementById('stato-caricamento').innerText, btn: !!document.querySelector('#stato-caricamento button') }));
ok(/Non riesco a caricare/.test(err.t) && err.btn, 'senza connessione: «Non riesco a caricare…» con il tasto Riprova');
if (process.env.SCHERMATE) await p.screenshot({ path: process.env.SCHERMATE + '/stat-errore.png' });
await c.close();

ok(!errori.length, 'nessun errore JavaScript' + (errori.length ? ': ' + errori.join(' | ') : ''));
console.log(esiti.join('\n'));
await browser.close();
process.exit(esiti.some(e => e.startsWith('FAIL')) ? 1 : 0);
