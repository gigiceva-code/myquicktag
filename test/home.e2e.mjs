// ============================================================
// PROVA NEL BROWSER: CIMA DELLA HOME (audit 07/12/2026)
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
  ok(fondo <= h, `${nome}: il pulsante VERIFICA si vede senza scorrere (${Math.round(fondo)} ≤ ${h})`);
  if (w === 390) {
    const testo = await p.textContent('#hero-testo');
    ok(/biglietto da visita digitale/.test(testo) && !/porta la tua firma/.test(testo), 'il testo sotto il titolo dice subito cos\'è');
    ok(/Esiste un solo @tuonome\. È ancora libero\?/.test(await p.textContent('#solo-uno')), 'sopra il campo: «Esiste un solo @tuonome. È ancora libero?»');
    ok(/3 mesi tutto sbloccato, senza carta\. Poi gratis\./.test(testo) && !/Pronta in un minuto/.test(testo), 'frase dei 3 mesi nuova, niente spunte doppie');
    ok(await p.getAttribute('#link-esempio', 'href') === '/@myquicktag', '«Guarda una tag dal vivo» porta ancora alla tag @myquicktag');
    ok(digitati.length === 0, 'aprire la home non conta come «nome iniziato a scrivere»');
    await p.type('#tag-input', 'pro'); await p.waitForTimeout(300);
    await p.fill('#tag-input', ''); await p.type('#tag-input', 'va'); await p.waitForTimeout(300);
    ok(digitati.length === 1 && digitati[0] === 'POST', 'scrivere un nome conta una volta sola per apertura');
  }
  await c.close();
}
await browser.close();
