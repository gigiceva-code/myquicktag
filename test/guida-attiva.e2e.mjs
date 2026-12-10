// ============================================================
// PROVA NEL BROWSER: «ATTIVA GRATIS» SEMPRE A PORTATA (10/12/2026, caso @edoardobenzi)
// ============================================================
// Chi prenota un nome non trovava il pulsante verde e faceva avanti e indietro tra «Modifica la tag» e l'anteprima.
// 1. Dentro «Modifica la tag» c'è il pulsante «Attiva gratis» in fondo; 2. tornando all'anteprima un fumetto indica
// il pulsante della barra; «Ho capito» lo chiude per la visita; 3. niente «premi Pubblica» a chi non ha ancora attivato.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/guida-attiva.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788';
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, locale: 'it-IT' });
await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());
const p = await c.newPage();
await p.goto(B + '/'); await p.fill('#tag-input', 'Guidattiva'); await p.click('#btn-verifica-principale'); await p.waitForTimeout(900);
await p.click('#btn-entra-spazio'); await p.waitForURL(/edit/); await p.waitForTimeout(2300);

const visibile = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; }, sel);
const inVista = sel => p.evaluate(s => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const t = document.elementFromPoint(x, y); return y < innerHeight && !!t && e.contains(t); }, sel);

ok(!(await visibile('#guida-attiva')), 'appena entrati: nessun fumetto (non disturba subito)');
await p.click('#btn-modifica'); await p.waitForTimeout(700);
ok(await inVista('#master-action-btn') && /ATTIVA GRATIS/.test(await p.textContent('#master-action-btn')) && /senza carta/.test(await p.textContent('#master-action-btn')),
  'dentro «Modifica la tag»: «Attiva gratis» in fondo, visibile e premibile');
await p.evaluate(() => chiudiSenzaSalvare()); await p.waitForTimeout(800);
ok(await visibile('#guida-attiva') && /Attiva gratis/.test(await p.textContent('#guida-attiva')), 'tornando all\'anteprima: il fumetto indica «Attiva gratis»');
ok(await p.evaluate(() => document.getElementById('btn-pubblica-barra').classList.contains('indicato')), 'il pulsante della barra pulsa mentre c\'è il fumetto');
ok(await inVista('#btn-pubblica-barra'), 'il fumetto non copre il pulsante verde');
await p.click('#guida-attiva button'); await p.waitForTimeout(200);
ok(!(await visibile('#guida-attiva')) && !(await p.evaluate(() => document.getElementById('btn-pubblica-barra').classList.contains('indicato'))), '«Ho capito»: il fumetto sparisce');
await p.click('#btn-modifica'); await p.waitForTimeout(600); await p.evaluate(() => chiudiSenzaSalvare()); await p.waitForTimeout(800);
ok(!(await visibile('#guida-attiva')), 'dopo «Ho capito» non ricompare a ogni giro');
await p.evaluate(() => { formModificato = true; mostraPromemoriaPubblica(); }); await p.waitForTimeout(300);
ok(await p.evaluate(() => document.getElementById('toast-applica').style.opacity !== '1'), 'tag non ancora attivata: niente avviso «premi Pubblica»');
// Tag già attiva: niente pulsante nel cassetto né fumetto (si pubblica dalla barra come prima)
await p.evaluate(() => { statoUtente = 'attivo'; try { sessionStorage.removeItem('mqt_guida_attiva_vista'); } catch (e) {} mostraGuidaAttiva(); });
ok(!(await visibile('#guida-attiva')), 'tag attiva: nessun fumetto');
await p.evaluate(() => { statoUtente = 'prenotato'; });
// Il pulsante nel cassetto porta all'attivazione
await p.click('#btn-modifica'); await p.waitForTimeout(600);
await p.click('#master-action-btn'); await p.waitForTimeout(1500);
ok(/checkout/.test(p.url()), '«Attiva gratis» nel cassetto porta all\'attivazione (' + p.url().replace(B, '') + ')');
await browser.close();
