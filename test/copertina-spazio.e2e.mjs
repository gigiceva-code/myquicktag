// ============================================================
// PROVA NEL BROWSER: COPERTINA CON IL TESTO INGRANDITO DAL TELEFONO (14/12/2026, segnalazione del titolare)
// ============================================================
// Nel browser interno di Threads, con il «carattere grande» di Android, «Salva in rubrica» finiva sotto il logo di
// ESPLORA TAG. tag-logic.js → controllaSpazioCopertina: nome e bottoni salgono, poi (se non basta) foto più piccola
// e «Salva in rubrica» solo nei contatti. Sui telefoni normali non cambia nulla.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/copertina-spazio.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788';
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };
const nome = 'copertina' + Math.random().toString(36).slice(2, 8);
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ stato: 'attivo', digital_style: 'obsidian_gold', digital_layout: 'divider', data_scadenza: '2099-01-01', plan: 'GOLD',
  username_system: nome, username_display: '@MYQUICKTAG', sottotitolo: 'Esiste un solo @tuonome. Prenotalo.', quick_action_tipo: 'link', quick_action_label: 'Prenota il tuo @nome',
  quick_action_copertina: 'true', quick_action_url: 'https://www.myquicktag.it/', email: 'info@esempio.it', avatar_url: '/icons/apple-touch-icon.png' }) });

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
async function misura(w, h, zoom) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, locale: 'it-IT' });
  await ctx.route(u => !u.href.startsWith(B), r => r.abort());
  const p = await ctx.newPage();
  await p.goto(B + '/tag.html?u=' + nome); await p.waitForTimeout(1500);
  if (zoom !== 1) await p.evaluate(z => { const els = [...document.querySelectorAll('body *')]; const fs = els.map(e => parseFloat(getComputedStyle(e).fontSize)); els.forEach((e, i) => e.style.setProperty('font-size', (fs[i] * z) + 'px', 'important')); window.dispatchEvent(new Event('resize')); }, zoom);
  await p.waitForTimeout(2200);
  const r = await p.evaluate(() => {
    const vis = id => { const e = document.getElementById(id); return e && !e.hidden && e.getClientRects().length ? e.getBoundingClientRect() : null; };
    const fondo = Math.max(...['copertina-cta', 'copertina-rubrica'].map(vis).filter(Boolean).map(x => x.bottom));
    const c = document.getElementById('profile-content');
    const anello = document.querySelector('.orbital-ring').getBoundingClientRect(), quadro = document.querySelector('.orbital-sphere').getBoundingClientRect();
    return { cornice: Math.abs((anello.width - quadro.width) - (anello.height - quadro.height)) <= 3, fondo, logo: document.querySelector('#entrance-prompt .mini-logo-wrapper').getBoundingClientRect().top, rubrica: !!vis('copertina-rubrica'),
      stretta: c.classList.contains('copertina-stretta'), solleva: c.style.getPropertyValue('--mqt-solleva') || '0px' };
  });
  await ctx.close();
  return r;
}
for (const [w, h] of [[390, 844], [412, 892], [384, 645], [360, 600]]) {
  const r = await misura(w, h, 1);
  ok(r.cornice, `${w}×${h}, testo normale: la cornice della foto segue il quadrato`);
  ok(r.fondo < r.logo && r.rubrica && !r.stretta && r.solleva === '0px', `${w}×${h}, testo normale: copertina com'era (Salva in rubrica visibile, nulla spostato)`);
}
for (const [w, h, z] of [[384, 645, 1.3], [384, 645, 1.4], [360, 560, 1.3], [412, 892, 1.3], [384, 700, 1.2]]) {
  const r = await misura(w, h, z);
  ok(r.cornice, `${w}×${h}, testo al ${Math.round(z * 100)}%: la cornice della foto segue il quadrato`);
  ok(r.fondo + 14 <= r.logo, `${w}×${h}, testo al ${Math.round(z * 100)}%: tra i bottoni ed ESPLORA TAG resta spazio (il logo «respira» salendo di 5 px) (${Math.round(r.fondo)} < ${Math.round(r.logo)})`);
}
await browser.close();
