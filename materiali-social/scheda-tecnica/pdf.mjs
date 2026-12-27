// Crea myquicktag-scheda-tecnica.pdf (A4, 2 pagine) con le righe di scheda.html. Uso: node pdf.mjs <cartella con node_modules>
import { createRequire } from 'module'; import { fileURLToPath } from 'url'; import path from 'path'; import fs from 'fs';
const qui = path.dirname(fileURLToPath(import.meta.url)), nm = process.argv[2], { chromium } = createRequire(nm + '/')('playwright');
const gruppi = fs.readFileSync(qui + '/scheda.html', 'utf8').match(/<h2>[\s\S]*?<\/table>/g), marchio = '<div class="m">my<b>quick</b>tag</div>';
const html = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>myquicktag, scheda tecnica</title><link rel="stylesheet" href="/fonts/inter.css"><style>
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0}body{font-family:Inter,sans-serif;color:#111;background:#fff}
.p{width:210mm;height:296.8mm;padding:16mm 18mm 14mm;display:flex;flex-direction:column;break-after:page;overflow:hidden}.p:last-child{break-after:auto}
.m{font-size:13pt;font-weight:600}.m b{color:#12834a;font-weight:600}h1{font-size:31pt;line-height:1.1;font-weight:600;letter-spacing:-1pt;margin:13mm 0 4mm}
.i{font-size:12pt;line-height:1.5;color:#33333a;max-width:150mm}h2{font-size:12.5pt;font-weight:600;color:#12834a;padding-bottom:2.4mm;border-bottom:.5mm solid #12834a;margin-top:10mm}
table{width:100%;border-collapse:collapse}td{border-bottom:.2mm solid #d8d8dc;font-size:10.8pt;line-height:1.35;padding:var(--r) 0;vertical-align:middle}td:first-child{width:52mm;padding-right:5mm;font-weight:600}td:last-child{color:#33333a}
#p1{--r:3.6mm}#p2{--r:2.5mm}#p2 h2{margin-top:8mm}.f{margin-top:auto;display:flex;align-items:center;justify-content:space-between}.f p{font-size:17pt;font-weight:600;line-height:1.3}.f a{color:#12834a;text-decoration:none}#qr,#qr img{width:27mm;height:27mm}.n{margin-top:auto;font-size:9.5pt;color:#6b6b72;text-align:right}
</style></head><body><div class="p" id="p1">${marchio}<h1>Un solo link per<br>tutto quello che fai.</h1><p class="i">myquicktag è una pagina tutta tua, con un nome che è solo tuo. I clienti la aprono da un link o da un QR, senza scaricare nulla. Qui trovi tutte le funzioni e a cosa ti servono.</p>${gruppi[0]}<div class="n">1 di 2</div></div>
<div class="p" id="p2">${marchio}${gruppi[1]}${gruppi[2]}<div class="f"><p>Crea la tua tag dal telefono.<br><a href="https://www.myquicktag.it/">myquicktag.it</a></p><div id="qr"></div></div></div></body></html>`;
const b = await chromium.launch(), p = await b.newPage();
await p.route('http://scheda/**', r => { const u = new URL(r.request().url()).pathname; return u === '/' ? r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }) : r.fulfill({ path: path.join(qui, '../..', u) }); });
await p.goto('http://scheda/'); await p.addScriptTag({ path: nm + '/node_modules/qrcodejs/qrcode.min.js' });
await p.evaluate(async () => { new QRCode(document.getElementById('qr'), { text: 'https://www.myquicktag.it/', width: 600, height: 600, correctLevel: QRCode.CorrectLevel.M }); await document.fonts.ready; });
await p.waitForTimeout(400); await p.emulateMedia({ media: 'print' });
console.log('fuori pagina:', await p.evaluate(() => [...document.querySelectorAll('.p')].map(e => e.scrollHeight - e.clientHeight)));
await p.pdf({ path: qui + '/myquicktag-scheda-tecnica.pdf', preferCSSPageSize: true, printBackground: true }); await b.close();
