// ============================================================
// PROVA NEL BROWSER: LINK DEL VIDEO DELLA TAG (07/12/2026)
// ============================================================
// YouTube normale, corto e Shorts diventano il lettore incorporabile (youtube-nocookie); Vimeo il suo lettore.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/video.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788';
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ username_system: 'videoprova', username_display: 'Video', stato: 'attivo', digital_style: 'obsidian_gold', data_scadenza: '2099-01-01', bio: 'Prova' }) });
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());
const p = await c.newPage();
await p.goto(B + '/tag.html?u=videoprova'); await p.waitForTimeout(2000);
const r = await p.evaluate(() => [
  convertiUrlInEmbed('https://www.youtube.com/shorts/AbC123xyz_-?feature=share'),
  convertiUrlInEmbed('https://youtube.com/shorts/AbC123xyz_-'),
  convertiUrlInEmbed('https://www.youtube.com/watch?v=AbC123xyz_-&t=3'),
  convertiUrlInEmbed('https://youtu.be/AbC123xyz_-?si=x'),
  convertiUrlInEmbed('https://vimeo.com/12345')]);
ok(r[0] === 'https://www.youtube-nocookie.com/embed/AbC123xyz_-?autoplay=1&rel=0&playsinline=1' && r[1] === r[0], 'YouTube Shorts → lettore incorporabile');
ok(r[2] === r[0] && r[3] === r[0], 'YouTube normale e corto → stesso lettore');
ok(r[4] === 'https://player.vimeo.com/video/12345?autoplay=1', 'Vimeo → lettore Vimeo');
await browser.close();
