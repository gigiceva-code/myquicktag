// ============================================================
// PROVA NEL BROWSER: «CONFIGURA LA TUA TAG» DOPO L'ATTIVAZIONE (guida.html, 27/12/2026)
// ============================================================
// La guida è solo del titolare di una tag attiva; per chi è in attesa non cambia niente; ogni risposta si salva
// subito; «Salta» non cancella mai niente. Cloudinary è finto.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/guida-configura.e2e.mjs [cartella schermate]
import { createRequire } from 'module';
import fs from 'fs';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const LIB = richiedi.resolve('@supabase/supabase-js/dist/umd/supabase.js');
let FA = null; try { FA = richiedi.resolve('@fortawesome/fontawesome-free/css/all.min.css').replace(/css\/all\.min\.css$/, ''); } catch {}
const B = 'http://localhost:8788', FOTO = 'https://res.cloudinary.com/etgsaztr/image/upload/prova.jpg', SCATTI = process.argv[2];
const IMMAGINE = new URL('../icons/icon-512.png', import.meta.url).pathname;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
const errori = [], avvisi = [];
let cloudinaryVa = true, reteVa = true;
async function telefono() {
  const c = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'it-IT',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A165F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' }); // i browser automatici non si contano
  await c.route(/fonts\.googleapis/, r => r.abort());
  await c.route(/cdn\.jsdelivr\.net\/npm\/(?!@supabase)/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.Sortable = window.Sortable || function () {};', headers: { 'Access-Control-Allow-Origin': '*' } }));
  await c.route(/cdnjs\.cloudflare/, r => { const f = FA && FA + r.request().url().split('/6.4.0/')[1]; return f && fs.existsSync(f) ? r.fulfill({ path: f, headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort(); });
  await c.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, r => r.fulfill({ path: LIB, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }));
  await c.route(/api\.cloudinary\.com/, r => r.fulfill({ status: cloudinaryVa ? 200 : 400, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: cloudinaryVa ? JSON.stringify({ secure_url: FOTO }) : '{"error":{}}' }));
  await c.route(/res\.cloudinary\.com/, r => r.fulfill({ path: IMMAGINE }));
  await c.route(/api\/update-profile/, r => reteVa ? r.fallback() : r.abort());
  await c.route(/fake\.supabase\.co/, async r => {
    const q = r.request(), u = new URL(q.url());
    const x = await fetch(B + u.pathname + u.search, { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postData() });
    r.fulfill({ status: x.status, body: await x.text(), headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS' } });
  });
  const p = await c.newPage(); p.on('pageerror', e => errori.push(e.message)); p.on('dialog', d => { avvisi.push(d.message()); d.accept(); });
  return p;
}
const db = async () => (await fetch(B + '/__db')).json();
const riga = async t => (await db()).rows.find(r => r.username_system === t);
const titolo = (p, t) => p.waitForFunction(x => { const h = document.querySelector('h1'); return h && h.textContent === x; }, t, { timeout: 6000 }).then(() => true, () => false);
const scatto = async (p, n) => { if (SCATTI) { await p.waitForTimeout(450); await p.screenshot({ path: `${SCATTI}/${n}.png` }); } };
const T = ['Di cosa ti occupi?', 'Dillo in poche parole.', 'Una foto o il tuo logo.', 'Cosa vuoi che facciano i clienti?', 'Dove ti seguono?', 'Ecco la tua tag.'];
const nessunoSborda = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// 1. IN ATTESA: tutto come prima
const L = await telefono();
await L.goto(B + '/'); await L.fill('#tag-input', 'Bar Prova'); await L.click('#btn-verifica-principale'); await L.waitForTimeout(900);
await L.click('#btn-entra-spazio'); await L.waitForURL(/edit/); await L.waitForTimeout(1500);
await L.goto(B + '/guida.html?u=barprova'); await L.waitForURL(/edit\.html\?u=barprova/, { timeout: 6000 }).catch(() => {});
ok(/edit\.html\?u=barprova/.test(L.url()), 'in attesa: la guida non si apre, si torna all\'editor');
const V0 = await telefono(); await V0.goto(B + '/guida.html?u=barprova'); await V0.waitForTimeout(1500);
ok(!(await V0.textContent('body')).includes(T[0]) && (await riga('barprova')).stato === 'in attesa', 'in attesa: nemmeno un estraneo la vede e la tag resta in attesa');
await L.goto(B + '/checkout.html?u=barprova'); await L.waitForTimeout(900);
ok(!(await L.isVisible('#btn-configura')), 'attivazione: prima di attivare «Configura la tua tag» non si vede');

// 2. ATTIVAZIONE
await L.evaluate(() => eseguiTransazione()); await L.waitForTimeout(900);
await L.click('#link-registrati'); await L.waitForURL(/accesso/); await L.waitForTimeout(700);
await L.fill('#r-email', 'bar@esempio.it'); await L.fill('#r-pwd', 'Password123'); await L.fill('#r-pwd2', 'Password123');
await L.click('#f-registrati button[type=submit]'); await L.waitForTimeout(900);
await fetch(B + '/__conferma?email=bar@esempio.it'); await L.click('#c-confermato');
await L.waitForSelector('#btn-configura', { state: 'visible', timeout: 9000 }).catch(() => {}); await scatto(L, '0-attivazione');
ok(await L.isVisible('#btn-configura') && /La configuro dopo/.test(await L.textContent('#btn-vai-alla-tag')), 'tag attivata: «Configura la tua tag» e «La configuro dopo»');

// 3. LA GUIDA
await L.click('#btn-configura'); ok(await titolo(L, T[0]), 'si apre la guida, prima domanda'); await scatto(L, '1');
ok(await L.isDisabled('#via') && await nessunoSborda(L), 'senza mestiere non si va avanti; niente sborda a 360 px');
await L.click('[data-m="Ristorante o bar"]'); await titolo(L, T[1]);
await L.click('[data-i="Colazioni e aperitivi"]'); await scatto(L, '2');
reteVa = false; await L.click('#via'); await L.waitForTimeout(500);
ok(/Connessione assente/.test(await L.textContent('#nota')) && await L.inputValue('#frase') === 'Colazioni e aperitivi', 'senza rete: lo dice, resta lì e non perde il testo');
reteVa = true; await L.click('#via'); await titolo(L, T[2]);
ok((await riga('barprova')).sottotitolo === 'Colazioni e aperitivi', 'la frase è salvata subito');
cloudinaryVa = false; await L.setInputFiles('#file', IMMAGINE); await L.waitForTimeout(600);
ok(/non caricata/.test(await L.textContent('#nota')) && !(await L.$('.av img')), 'foto non caricata: lo dice e non finge');
cloudinaryVa = true; await L.setInputFiles('#file', IMMAGINE); await L.waitForSelector('.av img[src^="https"]'); await scatto(L, '3');
await L.click('#via'); await titolo(L, T[3]);
ok((await riga('barprova')).avatar_url === FOTO, 'la foto è salvata');
await L.click('[data-a="prenota"]'); await L.fill('#dato', '338 1234567'); await L.click('#via'); await L.waitForTimeout(200);
ok(/Serve un link/.test(await L.textContent('#nota')), 'prenotare: un numero al posto del link viene fermato');
await L.click('[data-a="wa"]'); await L.fill('#dato', '3381234567'); await scatto(L, '4'); await L.click('#via'); await titolo(L, T[4]);
let r = await riga('barprova');
ok(r.quick_action_tipo === 'whatsapp' && r.quick_action_url === '+39 338 1234567' && r.quick_action_label === 'Scrivimi su WhatsApp' && r.quick_action_copertina === 'true', 'WhatsApp in copertina, con il prefisso aggiunto da solo');
ok(JSON.parse(r.modulo_vcf).telefono1 === '+39 338 1234567', 'il numero entra anche nella rubrica');
await L.goBack(); ok(await titolo(L, T[3]) && await L.inputValue('#dato') === '+39 338 1234567', 'tasto Indietro del telefono: domanda prima, con la risposta data');
await L.click('[data-x="1"]'); await titolo(L, T[4]);
await L.fill('#so-Instagram', '@bar.prova'); await L.fill('#so-Facebook', 'Bar Prova'); await L.click('#via'); await L.waitForTimeout(200);
ok(/Per Facebook/.test(await L.textContent('#nota')), 'Facebook con il nome e gli spazi: chiede il link');
await L.fill('#so-Facebook', 'facebook.com/profile.php?id=123'); await scatto(L, '5'); await L.click('#via');
ok(await titolo(L, T[5]) && await nessunoSborda(L), 'ultima schermata'); await scatto(L, '6');
let c = JSON.parse((await riga('barprova')).config_canali);
ok(c.length === 2 && c[0].url === 'https://www.instagram.com/bar.prova' && c[1].url === 'https://facebook.com/profile.php?id=123' && c.every(x => x.evidenza), 'social salvati con i link giusti, in evidenza');
const testo = await L.textContent('.tag');
ok(/@BAR ?PROVA/i.test(testo) && /Colazioni e aperitivi/.test(testo) && /Scrivimi su WhatsApp/.test(testo) && (await L.$$('.so i')).length === 2, 'il riepilogo mostra quello che c\'è davvero sulla tag');
await L.click('#guarda'); await L.waitForURL(/\/u\/barprova/); await L.waitForTimeout(2200); await scatto(L, '7-invito');
await L.evaluate(() => { const o = document.getElementById('tag-welcome-overlay'); if (o) o.style.display = 'none'; }); await scatto(L, '7-tag');
ok(/Scrivimi su WhatsApp/i.test(await L.textContent('#copertina-cta')) && await L.isVisible('#copertina-cta'), 'la tag vera ha il pulsante in copertina');
const ev = (await db()).contatori;
ok(ev && ev.guida_aperta === 1 && ev.guida_finita === 1, 'contatori: una guida iniziata e una finita');

ok(await L.evaluate(() => linkWhatsApp('329 1234567') === 'https://wa.me/393291234567' && linkWhatsApp('+39 338 1234567') === 'https://wa.me/393381234567' && linkWhatsApp('+33 612345678') === 'https://wa.me/33612345678' && linkWhatsApp('0039 338 1234567') === 'https://wa.me/393381234567'), 'WhatsApp sulla tag: il 39 si aggiunge solo ai cellulari italiani senza prefisso');

// 4. SECONDO GIRO: tutto riempito, «Salta» non cancella, le cose dell'editor restano
await L.evaluate(async () => {
  const f = (await (await fetch('/api/get-profile?u=barprova')).json()).fields, l = JSON.parse(f.config_canali);
  l.push({ nome: 'Riservato', url: 'https://instagram.com/segreto', vip: true, pin: '4321', iconClass: 'fab fa-instagram' }, { nome: 'Menù', url: 'https://esempio.it/menu', vip: false, iconClass: 'fas fa-link', evidenza: true });
  await fetch('/api/update-profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username_system: 'barprova', config_canali: JSON.stringify(l), quick_action_label: 'Scrivici', draft_json: JSON.stringify({ sottotitolo: 'Vecchia bozza', bio: 'Bio in bozza' }) }) });
  localStorage.setItem('mqt_draft_full_barprova', JSON.stringify({ sottotitolo: 'Vecchia locale', cv: 'x' }));
});
const prima = await riga('barprova');
await L.goto(B + '/guida.html?u=barprova'); await titolo(L, T[0]); await L.click('#via'); await titolo(L, T[1]);
ok(await L.inputValue('#frase') === 'Colazioni e aperitivi', 'secondo giro: le risposte ci sono già');
await L.fill('#frase', 'Da non salvare');
for (let i = 2; i <= 5; i++) { await L.click('[data-x="1"]'); await titolo(L, T[i]); }
ok(JSON.stringify(await riga('barprova')) === JSON.stringify(prima), '«Salta» ovunque: sulla tag non cambia niente');
await L.goto(B + '/guida.html?u=barprova'); await titolo(L, T[0]); await L.click('#via'); await titolo(L, T[1]);
await L.fill('#frase', 'Pizza e cucina'); await L.click('#via'); await titolo(L, T[2]);
await L.reload(); ok(await titolo(L, T[2]), 'chiusa a metà: si riapre dalla domanda a cui si era arrivati');
await L.click('#via'); await titolo(L, T[3]);
await L.fill('#dato', '0123 456789'); await L.click('#via'); await titolo(L, T[4]);
await L.fill('#so-Instagram', ''); await L.fill('#so-TikTok', 'https://www.tiktok.com/@barprova?lang=it'); await L.click('#via'); await titolo(L, T[5]);
r = await riga('barprova'); c = JSON.parse(r.config_canali);
ok(r.quick_action_label === 'Scrivici' && r.quick_action_url === '+39 0123456789' && JSON.parse(r.modulo_vcf).telefono1 === '+39 0123456789', 'numero cambiato: il testo del pulsante scritto nell\'editor resta');
ok(c.map(x => x.nome).join() === 'Facebook,Riservato,Menù,TikTok' && c[1].pin === '4321' && c[3].url === 'https://www.tiktok.com/@barprova', 'social: tolto solo quello svuotato, canale riservato e altri link intatti');
const boz = JSON.parse(r.draft_json), loc = await L.evaluate(() => JSON.parse(localStorage.getItem('mqt_draft_full_barprova')));
ok(boz.sottotitolo === 'Pizza e cucina' && boz.bio === 'Bio in bozza' && loc.sottotitolo === 'Pizza e cucina' && loc.cv === 'x', 'bozze dell\'editor: aggiornate le risposte, il resto rimane');

// 5. DALLA CONSOLE (28/12/2026): la guida si ritrova; per una tag in attesa la voce non c'è
await L.goto(B + '/dashboard.html'); await L.waitForSelector('#tag-barprova'); await scatto(L, '8-console');
const voce = '#tag-barprova a[href="/guida.html?u=barprova"]';
if (SCATTI) { await L.evaluate(v => document.querySelector(v).scrollIntoView({ block: 'center' }), voce); await scatto(L, '8-voce'); }
ok(/La tua tag è completa/.test(await L.textContent('#tag-barprova')) && await L.isVisible('[data-condividi="barprova"]'), 'finita la guida: tag al 100% e «Condividi la tua tag»');
ok(await L.isVisible(voce) && await nessunoSborda(L), 'Console: «Configurazione guidata» sulla tag attiva');
await L.click(voce); ok(await titolo(L, T[0]), 'Console: si apre la guida');
await L.click('#dopo'); await L.waitForURL(/\/u\/barprova/); await L.waitForTimeout(1500);
ok(!(await L.evaluate(() => { const o = document.getElementById('tag-welcome-overlay'); return o && getComputedStyle(o).display !== 'none' && o.offsetHeight > 0; })), 'dalla Console: niente seconda volta «è attiva, installala»');
await L.route(/\/api\/account/, async r => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replaceAll('"stato":"attivo"', '"stato":"in attesa"') }); });
await L.goto(B + '/dashboard.html'); await L.waitForSelector('#tag-barprova');
const htmlAttesa = await L.innerHTML('#tag-barprova'); await L.unroute(/\/api\/account/);
ok(/Attiva gratis/.test(htmlAttesa) && !/guida\.html/.test(htmlAttesa), 'Console: su una tag in attesa la voce non c\'è');

// 6. ALTRO ACCOUNT: lo si dice, non si finisce sulla tag come un visitatore
const X = await telefono();
await X.goto(B + '/accesso.html?modo=registrati'); await X.waitForTimeout(700);
await X.fill('#r-email', 'altro@esempio.it'); await X.fill('#r-pwd', 'Password123'); await X.fill('#r-pwd2', 'Password123');
await X.click('#f-registrati button[type=submit]'); await X.waitForTimeout(900);
await fetch(B + '/__conferma?email=altro@esempio.it'); await X.click('#c-confermato'); await X.waitForURL(/dashboard/, { timeout: 8000 }).catch(() => {});
await X.goto(B + '/guida.html?u=barprova'); await X.waitForURL(/dashboard\.html\?avviso=non-tua/, { timeout: 8000 }).catch(() => {});
await X.waitForSelector('#avviso-non-tua', { state: 'visible', timeout: 5000 }).catch(() => {}); await scatto(X, '9-altro-account');
ok(await X.isVisible('#avviso-non-tua') && await X.isVisible('#btn-altro-account'), 'altro account: Console con l\'avviso e «Entra con un altro account»');
await X.click('#btn-altro-account'); await X.waitForURL(/accesso/); await X.waitForTimeout(900);
await X.fill('#a-email', 'bar@esempio.it').catch(() => {}); await X.fill('#a-pwd', 'Password123').catch(() => {});
await X.click('#f-accedi button[type=submit]').catch(() => {});
ok(await titolo(X, T[0]) && /guida\.html\?u=barprova/.test(X.url()), 'altro account: entrando con quello giusto si apre la guida');

// 7. CHI NON HA FATTO L'ACCESSO
const V = await telefono(); await V.goto(B + '/guida.html?u=barprova'); await V.waitForURL(/accesso/, { timeout: 5000 }).catch(() => {});
ok(/accesso\.html\?torna=/.test(V.url()), 'senza accesso: si chiede di entrare');
await V.goto(B + '/guida.html?u=nonesiste'); await V.waitForTimeout(1200); ok(new URL(V.url()).pathname === '/', 'tag inesistente: home');

ok(errori.length === 0, 'nessun errore nella pagina' + (errori.length ? ': ' + [...new Set(errori)].join(' | ') : ''));
if (avvisi.length) console.log('avvisi:', [...new Set(avvisi)].join(' | '));
await browser.close();
