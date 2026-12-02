// Registra il video dei professionisti dalla pagina studio (_studio/studio.html) con il finto server sulla 8788.
// Uso: node test/finto-supabase.mjs &  poi  FORMATO=916|45 OUT=<cartella> NODE_PATH=<node_modules con @fortawesome/fontawesome-free e qrcodejs> node _studio/registra.mjs
// Poi ffmpeg: taglia da "inizio" per "durata" (tempi.json), h264 crf 18, traccia audio muta (vedi PASSAGGIO-CONSEGNE.md).
import { createRequire } from 'module';
import fs from 'fs';
const richiedi = createRequire(process.env.NODE_PATH + '/');
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const NM = process.env.NODE_PATH;
const B = 'http://localhost:8788';
const f45 = process.env.FORMATO === '45';
const W = 1080, H = f45 ? 1350 : 1920;

if (process.env.SEED) await fetch(B + '/__seed', { method: 'POST', body: fs.readFileSync(process.env.SEED, 'utf8') }); // tag vera (dati pubblici)
else await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({
  username_system: 'marcorossi', stato: 'attivo', username_display: 'Marco Rossi',
  sottotitolo: 'Consulente del lavoro · Torino',
  bio: 'Aiuto piccole imprese e professionisti a gestire assunzioni, contratti e buste paga.\n\nRisposte chiare, tempi certi. Studio a Torino, consulenze anche online.',
  email: 'studio@esempio.it', sito_web: 'www.esempio.it',
  modulo_vcf: JSON.stringify({ telefono1: '011 123 4567' }),
  config_canali: JSON.stringify([{ nome: 'LinkedIn', url: 'https://www.linkedin.com/' }, { nome: 'Instagram', url: 'https://www.instagram.com/' }, { nome: 'Facebook', url: 'https://www.facebook.com/' }]),
  avatar_url: '/_studio/avatar-esempio.png', digital_style: process.env.STILE || 'titanium', digital_layout: process.env.LAYOUT || 'badge',
  data_inizio: '2026-01-01', data_scadenza: '2026-04-01' // prova finita: la tag mostra solo il piano Base
}) });

const browser = await chromium.launch({ args: ['--force-device-scale-factor=1'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'it-IT', recordVideo: { dir: process.env.OUT, size: { width: W, height: H } } });
await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/qrcodejs/, r => r.fulfill({ path: NM + '/qrcodejs/qrcode.min.js', contentType: 'text/javascript' }));
await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome\/6\.4\.0\/css\/all\.min\.css/, r => r.fulfill({ path: NM + '/@fortawesome/fontawesome-free/css/all.min.css', contentType: 'text/css' }));
await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome\/6\.4\.0\/webfonts\/(.+)/, r => { const f = r.request().url().split('/webfonts/')[1].split('?')[0]; r.fulfill({ path: NM + '/@fortawesome/fontawesome-free/webfonts/' + f }); });
await ctx.route(/fonts\.googleapis|cdn\.jsdelivr/, r => r.abort());
const tPagina = Date.now();
const p = await ctx.newPage();
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(B + '/_studio/' + (process.env.PAGINA || 'studio.html') + (f45 ? '?formato=45' : ''));
await p.waitForFunction(() => window.__pronto && document.getElementById('tag').contentDocument?.querySelector('#profile-content.ready'), null, { timeout: 15000 });
// Solo foto ferme (SCATTI=neve,luci,bokeh): una schermata per variante, niente film
if (process.env.SCATTI) {
  for (const k of process.env.SCATTI.split(',')) { await p.evaluate(k => scatto(k), k); let n = 0; for (const ms of (process.env.ATTESE || '2500').split(',')) { await p.waitForTimeout(+ms); await p.screenshot({ path: process.env.OUT + '/scatto-' + k.replace(':', '-') + '-' + (++n) + '.png' }); } }
  await ctx.close(); await browser.close(); process.exit(0);
}
await p.waitForTimeout(800);
await p.evaluate(() => film());
const { inizio, fine } = await p.evaluate(() => ({ inizio: window.__inizio, fine: window.__fine }));
await p.waitForTimeout(300);
const video = p.video();
await ctx.close();
const percorso = await video.path();
fs.writeFileSync(process.env.OUT + '/tempi.json', JSON.stringify({ file: percorso, inizio: (inizio - tPagina) / 1000, durata: (fine - inizio) / 1000 }));
console.log(JSON.stringify({ file: percorso, inizio: (inizio - tPagina) / 1000, durata: (fine - inizio) / 1000 }));
await browser.close();
