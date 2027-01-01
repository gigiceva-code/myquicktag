// ============================================================
// PROVA NEL BROWSER: CIMA DELLA HOME (audit 07/12/2026, home nuova 25/12/2026)
// ============================================================
// Su 35 visite della home solo 9 provavano un nome: testo più chiaro, campo del nome più in alto, urgenza
// «Esiste un solo @tuonome» e contatore anonimo «nome iniziato a scrivere» (una volta per apertura).
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/home.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788';
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
for (const [w, h, nome] of [[390, 844, 'telefono normale'], [375, 640, 'telefono piccolo con la barra del browser']]) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, locale: 'it-IT' });
  await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());
  const p = await c.newPage();
  const digitati = [];
  p.on('request', r => { if (/track-view\?evento=digitato/.test(r.url())) digitati.push(r.method()); });
  await p.goto(B + '/'); await p.waitForTimeout(1200);
  const fondo = await p.evaluate(() => document.getElementById('btn-verifica-principale').getBoundingClientRect().bottom);
  ok(fondo <= h, `${nome}: il pulsante per creare la tag si vede senza scorrere (${Math.round(fondo)} ≤ ${h})`);
  if (w === 390) {
    const testo = await p.textContent('#s1');
    ok(/Un solo link per tutto quello che fai\./.test(testo), 'titolo nuovo');
    ok(/Senza carta\. Per 3 mesi hai tutte le funzioni sbloccate, poi decidi tu\./.test(testo), 'frase dei 3 mesi chiara');
    ok(!/per sempre|€/.test(await p.textContent('main')), 'nessun «per sempre» e nessun prezzo');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'niente scorrimento di lato');
    ok(/Tienila sul telefono, mettila nella bio o mostrala con il QR/.test(testo) && /La copertina/.test(testo), 'si dice che la tag si tiene anche sul telefono');
    await p.evaluate(() => document.getElementById('tel').scrollIntoView({ block: 'center' }));
    await p.waitForFunction(() => /daluigi-2/.test(document.getElementById('tel-b').src) && /Esplora tag/.test(document.getElementById('tel-nota').textContent), null, { timeout: 6000 });
    ok(true, 'il telefono si sfoglia da solo: dalla copertina a ESPLORA TAG');
    await p.click('#tel'); await p.waitForTimeout(900);
    ok(await p.evaluate(() => /daluigi-3/.test(document.getElementById('tel-b').src)), 'un clic sul telefono apre il menu');
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
    await p.click('#btn-verifica-principale');
    ok(await p.evaluate(() => document.activeElement.id) === 'tag-input', 'pulsante a campo vuoto: porta a scrivere il nome');
    ok(digitati.length === 0, 'aprire la home non conta come «nome iniziato a scrivere»');
    await p.type('#tag-input', 'pro'); await p.waitForTimeout(300);
    await p.fill('#tag-input', ''); await p.type('#tag-input', 'va'); await p.waitForTimeout(300);
    ok(digitati.length === 1 && digitati[0] === 'POST', 'scrivere un nome conta una volta sola per apertura');
    await p.fill('#tag-input', 'Mario Rossi'); await p.click('#tel'); await p.waitForTimeout(700);
    ok(await p.isVisible('#tel-tua') && /con il tuo nome/.test(await p.textContent('#tel-nota')), 'mentre si scrive il telefono mostra la tag con quel nome e resta ferma');
    ok(await p.textContent('#btn-verifica-principale') === 'Crea @mariorossi' && await p.textContent('#tel-nome') === '@Mario Rossi', 'il nome scritto compare sul pulsante e sulla tag');
    await p.evaluate(() => { document.activeElement.blur(); document.querySelector('#s2').scrollIntoView(); }); await p.waitForTimeout(900);
    ok(await p.isVisible('#fissa button'), 'scorrendo, la barra con l\'invito resta visibile');
    await p.click('#fissa button'); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => { const r = document.getElementById('tag-input').getBoundingClientRect(); return document.activeElement.id === 'tag-input' && r.top >= 50 && r.bottom < innerHeight; }), 'la barra riporta al campo');
  }
  await c.close();
}
await browser.close();
