// ============================================================
// PROVA NEL BROWSER: BIOGRAFIA DA LEGGERE (07/12/2026, audit della sezione)
// ============================================================
// Il testo non ha più lo stile dei pulsanti (lettere spaziate, 13,6px, effetto tocco), la prima frase è
// in evidenza, il filo sotto il titolo prende il colore dello stile e l'editor mostra la stessa cosa.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/biografia.e2e.mjs [cartella-foto]
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788', FOTO = process.argv[2];
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };
const bio = 'Il tuo biglietto da visita digitale in un solo @nome: contatti, lavori, social e recensioni con un clic. Lo crei in un minuto, dal telefono. 3 mesi con tutto sbloccato, senza carta.';
const stili = { obsidian_gold: 'rgba(229, 193, 88, 0.8)', emerald: 'rgba(0, 230, 128, 0.8)', satin_rose: 'rgba(200, 150, 142, 0.8)', titanium: 'rgba(176, 176, 181, 0.6)' };
for (const st of Object.keys(stili))
  await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ username_system: 'bio' + st.replace('_', ''), username_display: 'Bio', stato: 'attivo', digital_style: st, digital_layout: 'divider', data_scadenza: '2099-01-01', bio }) });

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 412, height: 892 }, isMobile: true, hasTouch: true, locale: 'it-IT' });
await ctx.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());
const misura = p => p.evaluate(() => {
  const t = document.querySelector('#corpoSezione .testo-lettura'), a = t?.querySelector('.testo-attacco'), s = getComputedStyle(t);
  return { ls: parseFloat(s.letterSpacing) || 0, fs: parseFloat(s.fontSize), ta: s.textAlign, attacco: a?.textContent || '', afw: a ? getComputedStyle(a).fontWeight : '',
    afs: a ? parseFloat(getComputedStyle(a).fontSize) : 0, filo: getComputedStyle(document.getElementById('titoloSezione'), '::after').backgroundColor };
});

// 1. Tag pubblica, uno stile per volta
for (const [st, colore] of Object.entries(stili)) {
  const p = await ctx.newPage();
  await p.goto(B + '/tag.html?u=bio' + st.replace('_', '')); await p.waitForTimeout(2200);
  await p.click('#entrance-prompt'); await p.waitForTimeout(1000);
  await p.click('#room-identity'); await p.waitForTimeout(1000);
  await p.click('#corpoSezione >> text=BIOGRAFIA'); await p.waitForTimeout(1400);
  const m = await misura(p);
  if (st === 'obsidian_gold') {
    ok(m.ls < 0.5 && m.fs >= 16 && m.ta === 'left', `tag: testo leggibile (spaziatura ${m.ls}px, ${m.fs}px, a sinistra)`);
    ok(m.attacco === 'Il tuo biglietto da visita digitale in un solo @nome: contatti, lavori, social e recensioni con un clic.' && Number(m.afw) >= 400 && m.afs > m.fs, 'tag: prima frase in evidenza');
    const t = p.locator('#corpoSezione .testo-lettura');
    const box = await t.boundingBox(); await p.mouse.move(box.x + 30, box.y + 10); await p.mouse.down();
    const premuto = await p.evaluate(() => getComputedStyle(document.querySelector('#corpoSezione .testo-lettura')).transform);
    await p.mouse.up();
    ok(premuto === 'none', 'tag: toccando il testo non si rimpicciolisce');
  }
  ok(m.filo === colore, `tag ${st}: filo sotto il titolo nel colore dello stile (${m.filo})`);
  if (FOTO) await p.screenshot({ path: `${FOTO}/bio-${st}.png` });
  await p.close();
}

// 2. Editor: stessa impaginazione e stessa prima frase
const p = await ctx.newPage(); p.on('dialog', d => d.accept());
await p.goto(B + '/'); await p.fill('#tag-input', 'Bio Editor'); await p.click('#btn-verifica-principale'); await p.waitForTimeout(900);
await p.click('#btn-entra-spazio'); await p.waitForURL(/edit/); await p.waitForTimeout(2200);
await p.evaluate(b => { document.getElementById('field-bio').value = b; }, 'Dott. Rossi, notaio a Cuneo dal 1990.\nAtti, successioni e consulenze <b>su appuntamento</b>.');
await p.evaluate(() => apriSezioneAnteprima('bio')); await p.waitForTimeout(800);
const e = await misura(p);
ok(e.attacco === 'Dott. Rossi, notaio a Cuneo dal 1990.' && e.ta === 'left' && e.ls < 0.5, 'editor: prima frase (non si spezza dopo «Dott.») e testo a sinistra come sulla tag');
ok(/prima frase è in evidenza/.test(await p.textContent('#consiglio-bio')), 'editor: sotto il campo Biografia il consiglio sulla prima frase');
ok(await p.evaluate(() => !document.querySelector('#corpoSezione b') && document.querySelector('#corpoSezione .testo-lettura').textContent.includes('<b>')), 'editor: il testo è mostrato com\'è, senza eseguire HTML');

// 3. Casi della prima frase
const casi = await p.evaluate(() => [mqtTesto.primaFrase('Una sola frase.'), mqtTesto.primaFrase('Ciao! Sono Mario.'), mqtTesto.primaFrase('S.r.l. con sede a Torino. Dal 1980.'), mqtTesto.primaFrase('Aperti dalle 8.30 alle 19. Chiusi il lunedì.')]);
ok(casi[0] === null, 'una sola frase: niente evidenza');
ok(casi[1] && casi[1][0] === 'Ciao!', 'punto esclamativo: «Ciao!»');
ok(casi[2] && casi[2][0] === 'S.r.l. con sede a Torino.', 'sigle con i punti: non spezza dopo «S.r.l.»');
const altri = await p.evaluate(() => [mqtTesto.primaFrase('Sono qui. Vieni a trovarmi.'), mqtTesto.primaFrase('Ing. M. Bianchi, progetti. Preventivi gratis.')]);
ok(altri[0] && altri[0][0] === 'Sono qui.', 'frase che finisce con una parola corta: «Sono qui.»');
ok(altri[1] && altri[1][0] === 'Ing. M. Bianchi, progetti.', 'titolo e iniziale: «Ing. M. Bianchi, progetti.»');
ok(casi[3] && casi[3][0] === 'Aperti dalle 8.30 alle 19.', 'orari con il punto: non spezza dentro «8.30»');
await browser.close();
