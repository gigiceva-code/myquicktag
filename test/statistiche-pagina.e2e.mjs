// ============================================================
// PROVA NEL BROWSER: LA PAGINA DELLE STATISTICHE (27/12/2026)
// ============================================================
// Dati inventati: visite con giorno, ora e provenienza, clic con nomi interni. Poi una tag vera: QR, ingresso, clic su telefono.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/statistiche-pagina.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788', FOTO = process.env.SCHERMATE;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const errori = [];
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const giorno = i => new Date(Date.now() - i * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

// 70 giorni di visite: più il venerdì, più tra le 18 e le 21
const giorni = {}; const clic = [];
const SEZ = ['CONTATTI', 'GALLERY', 'LISTINO', 'CHIAMA', 'BIO', 'CONDIVISIONE TAG', 'SALVA RUBRICA', 'LINK TRIPADVISOR', 'QR', 'LEAD ACQUISITO'];
for (let i = 0; i < 70; i++) {
  const k = giorno(i), ven = new Date(k + 'T12:00:00Z').getUTCDay() === 5;
  giorni[k] = { h: { 9: 1, 13: 1, 18: ven ? 7 : 1, 19: ven ? 9 : 2, 20: ven ? 6 : 1 }, f: { ig: ven ? 14 : 3, qr: ven ? 7 : 1, diretto: ven ? 3 : 2 } };
  const [a, m, g] = k.split('-');
  for (let j = 0; j <= i % 4; j++) clic.push({ sezione: SEZ[(i * j + j) % SEZ.length], data: `${+g}/${+m}/${a}`, ora: '19:20', timestamp: 1 });
  clic.push({ sezione: 'ESPLORA', data: `${+g}/${+m}/${a}`, ora: '19:20', timestamp: 1 });
}
const campi = { username_system: 'sofia', stato: 'attivo', piano_effettivo: 'GOLD', views: 912, analytics_data: JSON.stringify({ giorni,
  os: { iOS: 310, Android: 520, Desktop: 60, Other: 22 }, geo: { 'Turin, IT': 300, 'Cuneo, IT': 220, 'Borgo San Dalmazzo, IT': 90, 'Nice, FR': 40, 'Genoa, IT': 30, 'Altre': 20, 'Hamina, FI': 19 } }), analytics_log: JSON.stringify(clic) };

async function pagina(fields, larghezza = 390) {
  const c = await browser.newContext({ viewport: { width: larghezza, height: 844 }, locale: 'it-IT', deviceScaleFactor: FOTO ? 2 : 1 });
  await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());
  await c.route(/\/api\/get-profile/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, fields }) }));
  const p = await c.newPage(); p.on('pageerror', e => errori.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /Statistiche/.test(m.text())) errori.push(m.text()); });
  await p.goto(B + '/analytics.html?u=sofia'); await p.waitForTimeout(700);
  return p;
}
const testo = (p, id) => p.evaluate(id => document.getElementById(id).innerText, id);

const p = await pagina(campi);
ok(/tra le 18 e le 21/.test(await testo(p, 'frase-orari')) && /venerdì/.test(await testo(p, 'frase-orari')), 'orari: la frase dice la fascia e il giorno più forti');
ok(await p.evaluate(() => { const b = [...document.querySelectorAll('#g-ore button')]; return b.length === 24 && /tra le 0 e le 1/.test(b[0].ariaLabel) && b.findIndex(x => x.className === 'alta') === 19; }), 'orari: 24 colonne in ordine da mezzanotte, la più alta è quella delle 19');
ok(/Sera/.test(await testo(p, 'fasce')) && (await testo(p, 'fasce')).match(/(\d+)%/g).reduce((s, x) => s + parseInt(x), 0) >= 98, 'orari: notte, mattina, pomeriggio e sera in percentuale');
ok(/rispetto ai 30 giorni prima|Come nei 30/.test(await testo(p, 'confronto')), 'confronto con i 30 giorni prima');
ok(/entrano \d+ visitatori su 100/.test(await testo(p, 'frase-azioni')), 'si vede quanti entrano dopo la copertina');
const azioni = await testo(p, 'internal-list-container');
ok(/Contatti/.test(azioni) && /Chiamate|Listino|Galleria foto/.test(azioni) && !/GALLERY|LEAD|ESPLORA|SCUDO/i.test(azioni), 'clic: nomi in italiano, niente sigle interne');
ok(/Instagram/.test(await testo(p, 'fonti')) && /QR/.test(await testo(p, 'fonti')), 'provenienza: Instagram e QR');
const geo = await testo(p, 'geo-list-container');
ok(/Torino/.test(geo) && /Nice, Francia/.test(geo) && !/Hamina/.test(geo) && /esclusi gli accessi automatici/.test(geo), 'città: nomi italiani, controlli automatici fuori dall\'elenco e spiegati');
if (FOTO) await p.screenshot({ path: FOTO + '/stat-nuova.png', fullPage: true });
const prima = await testo(p, 'n-visite');
await p.click('#periodi [data-giorni="7"]');
ok(Number(await testo(p, 'n-visite')) < Number(prima) && await p.locator('#g-andamento button').count() === 7, '7 giorni: numeri e andamento cambiano, una colonna al giorno');
await p.locator('#g-andamento button').nth(6).click();
ok(/visit/.test(await testo(p, 'l-andamento')), 'clic su una colonna: si legge giorno e numero');
await p.click('#periodi [data-giorni="0"]');
ok(await p.locator('#g-andamento button').count() === 10, 'tutto: 70 giorni diventano 10 settimane');

// Prima del 27/12/2026 le visite non avevano data: gli orari parlano dei clic e lo dicono
const v = await pagina({ ...campi, analytics_data: JSON.stringify({ os: { iOS: 0, Android: 9, Other: 3 }, geo: { 'Turin, IT': 12 } }) });
await v.click('#periodi [data-giorni="0"]');
ok(!(await v.isVisible('#n-visite')) && /tra le 18 e le 21/.test(await testo(v, 'frase-orari')) && /calcolati sui clic/.test(await testo(v, 'frase-orari')) && /prossime visite/.test(await testo(v, 'fonti')) && !/errore|27 dicembre/.test(await testo(v, 'dettaglio')), 'dati vecchi: orari dai clic e detto chiaramente');
if (FOTO) await v.screenshot({ path: FOTO + '/stat-vecchi.png', fullPage: true });

// Piano Base: andamento e orari degli ultimi 30 giorni, il resto con l'invito
const b = await pagina({ ...campi, piano_effettivo: 'BASE' });
ok(await b.isVisible('#g-andamento') && await b.isVisible('#g-ore') && await b.locator('#g-andamento button').count() === 30 && await b.isVisible('#invito-piano'), 'piano Base: andamento e orari di 30 giorni, più l\'invito');
ok(!(await b.isVisible('#internal-list-container')) && !(await b.isVisible('#fonti')) && !(await b.isVisible('#geo-list-container')) && !(await b.isVisible('#dispositivi')) && !(await b.isVisible('[data-giorni="90"]')) && !(await b.isVisible('[data-giorni="0"]')) && !(await b.isVisible('#n-contatti')), 'piano Base: azioni, provenienza, città, telefoni e storico lungo restano fuori');
if (FOTO) await b.screenshot({ path: FOTO + '/stat-base.png', fullPage: true });
const n = await pagina({ ...campi, views: 0, analytics_data: '', analytics_log: '' });
ok(await n.isVisible('#primi-passi') && !(await n.isVisible('#dettaglio')), 'nessuna visita: invito a condividere');
for (const w of [320, 1280]) { const q = await pagina(campi, w); ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'niente scorrimento di lato a ' + w); }

// La tag vera: chi arriva dal QR, entra e fa clic sul telefono
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ username_system: 'miotest', stato: 'attivo', plan: 'GOLD', username_display: 'Mio Test', bio: 'Prova', data_scadenza: '2099-01-01', views: 0, modulo_vcf: JSON.stringify({ telefono1: '+390000000000' }) }) });
const c = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1' });
await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());
const t = await c.newPage();
await t.goto(B + '/tag.html?u=miotest&da=qr'); await t.waitForTimeout(2000);
await t.evaluate(() => document.addEventListener('click', e => { if (e.target.closest('a[href^="tel:"]')) e.preventDefault(); }));
await t.click('#entrance-prompt'); await t.waitForTimeout(1500);
await t.evaluate(() => { apriMacroArea('network'); }); await t.waitForTimeout(500);
await t.evaluate(() => { apriSezione('contatti'); }); await t.waitForTimeout(500);
await t.click('#overlaySezione a[href^="tel:"]'); await t.waitForTimeout(700);
const r = (await (await fetch(B + '/__db')).json()).rows.find(x => x.username_system === 'miotest');
const d = JSON.parse(r.analytics_data || '{}'), s = JSON.parse(r.analytics_log || '[]').map(x => x.sezione);
ok(d.os.iOS === 1 && Object.values(d.giorni)[0].f.qr === 1, 'tag: la visita dal QR con iPhone si conta giusta');
ok(s.filter(x => x === 'ESPLORA').length === 1 && s.includes('CONTATTI') && s.filter(x => x === 'CHIAMA').length === 1, 'tag: ingresso, sezione e chiamata contati una volta (' + s.join(', ') + ')');

ok(!errori.length, 'nessun errore JavaScript' + (errori.length ? ': ' + errori.join(' | ') : ''));
await browser.close();
