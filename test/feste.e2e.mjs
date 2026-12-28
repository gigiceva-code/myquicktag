// ============================================================
// PROVA NEL BROWSER: TOCCO DELLE FESTE (01/12/2026, feste.js)
// ============================================================
// Lo sfondo scelto dal titolare compare sulla tag solo nel periodo (la data si simula con window.__mqtOggi),
// con la forma "divider" il rombo diventa l'ornamento; "nessuno" lo spegne; nell'editor si sceglie e si salva.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/feste.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788';
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };
const db = async () => (await fetch(B + '/__db')).json();

const base = { stato: 'attivo', digital_style: 'obsidian_gold', digital_layout: 'divider', data_scadenza: '2099-01-01', bio: 'Prova' };
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ ...base, username_system: 'natalina', username_display: 'Natalina', tocco_feste: 'filigrana' }) });
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ ...base, username_system: 'spenta', username_display: 'Spenta', tocco_feste: 'nessuno' }) });

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
async function telefono(giorno) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'it-IT' });
  await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());
  await c.addInitScript(g => { window.__mqtOggi = g; }, giorno);
  return c;
}
const stato = p => p.evaluate(() => ({ tela: !!document.querySelector('#profile-content > canvas#mqt-feste'), orn: !!document.querySelector('.feste-ornamento'), w: document.querySelector('#mqt-feste')?.width || 0 }));

// 1. Nel periodo: la tag mostra la filigrana e l'ornamento del divider
let c = await telefono('2026-12-10'); let p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(B + '/tag.html?u=natalina'); await p.waitForTimeout(2500);
let s = await stato(p);
ok(s.tela && s.w > 0 && s.orn, 'nel periodo: sfondo festivo dentro la cornice (misurato) e ornamento al posto del rombo');
ok(await p.evaluate(() => getComputedStyle(document.getElementById('mqt-feste')).pointerEvents === 'none' && getComputedStyle(document.getElementById('mqt-feste')).zIndex === '-1'), 'lo sfondo sta sotto i contenuti e non blocca i clic');
await p.click('#entrance-prompt'); await p.waitForTimeout(800);
ok(await p.isVisible('#room-identity'), 'con lo sfondo attivo la tag si apre normalmente');
await c.close();

// 2. Fuori periodo: niente
c = await telefono('2027-01-10'); p = await c.newPage();
await p.goto(B + '/tag.html?u=natalina'); await p.waitForTimeout(2500);
s = await stato(p);
ok(!s.tela && !s.orn, 'dopo il periodo (10 gennaio): la tag torna normale da sola');
await c.close();

// 3. "Nessuno"
c = await telefono('2026-12-10'); p = await c.newPage();
await p.goto(B + '/tag.html?u=spenta'); await p.waitForTimeout(2500);
s = await stato(p);
ok(!s.tela && !s.orn, '«Nessuno»: nessuno sfondo');
await c.close();

// 4. Editor: la sezione compare nel periodo, l'anteprima segue la scelta, la scelta si salva
c = await telefono('2026-12-10'); p = await c.newPage(); p.on('dialog', d => d.accept());
await p.goto(B + '/'); await p.fill('#tag-input', 'Festa Prova'); await p.click('#btn-verifica-principale'); await p.waitForTimeout(900);
await p.click('#btn-entra-spazio'); await p.waitForURL(/edit/); await p.waitForTimeout(2200);
await p.evaluate(() => apriDrawer('drawer-style')); await p.waitForTimeout(500);
ok(await p.isVisible('#sezione-feste') && /dicembre/.test(await p.textContent('#nota-feste')), 'editor: «Stile festivo» in Colori e stile, con la data di fine');
await p.click('label:has(input[name=tocco_feste][value=broccato])'); await p.waitForTimeout(600);
ok((await stato(p)).tela, 'editor: scegliendo «Broccato di luce» l\'anteprima lo mostra');
await p.click('label:has(input[name=tocco_feste][value=nessuno])'); await p.waitForTimeout(300);
ok(!(await stato(p)).tela, 'editor: «Nessuno» lo toglie dall\'anteprima');
await p.click('label:has(input[name=tocco_feste][value=notte])'); await p.waitForTimeout(300);
await p.evaluate(() => salvaEDirigi('bozza')); await p.waitForTimeout(2000);
const riga = (await db()).rows.find(r => r.username_system === 'festaprova');
ok(riga && /"tocco_feste":"notte"/.test(riga.draft_json || ''), 'editor: la scelta si salva con la tag («Notte d\'inverno»)');
await c.close();

// 5. Editor fuori periodo: la sezione non c'è
c = await telefono('2027-02-01'); p = await c.newPage();
await p.goto(B + '/'); await p.fill('#tag-input', 'Festa Due'); await p.click('#btn-verifica-principale'); await p.waitForTimeout(900);
await p.click('#btn-entra-spazio'); await p.waitForURL(/edit/); await p.waitForTimeout(2200);
await p.evaluate(() => apriDrawer('drawer-style')); await p.waitForTimeout(500);
ok(!(await p.isVisible('#sezione-feste')), 'editor fuori periodo: la sezione non compare');

await c.close();

// 6. Capodanno (28/12/2026): il periodo passa da un anno all'altro; quelli di Natale non si vedono più, nell'editor solo i nuovi
for (const t of ['fuochi', 'perlage', 'mezzanotte']) await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ ...base, username_system: 'capo' + t, username_display: 'Capo', tocco_feste: t }) });
for (const [giorno, si] of [['2026-12-26', false], ['2026-12-27', true], ['2027-01-06', true], ['2027-01-07', false]]) {
  c = await telefono(giorno); p = await c.newPage(); let errori = 0; p.on('pageerror', e => { errori++; console.log('ERR', e.message); });
  let bene = true;
  for (const t of ['fuochi', 'perlage', 'mezzanotte']) { await p.goto(B + '/tag.html?u=capo' + t); await p.waitForTimeout(1500); s = await stato(p); if (s.tela !== si || s.orn !== si) bene = false; }
  ok(bene && !errori, giorno + ': i tre stili di Capodanno ' + (si ? 'si vedono' : 'sono spenti'));
  if (giorno === '2026-12-27') { await p.goto(B + '/tag.html?u=natalina'); await p.waitForTimeout(1500); ok(!(await stato(p)).tela, '27 dicembre: lo stile di Natale si è spento da solo'); }
  await c.close();
}
c = await telefono('2026-12-31'); p = await c.newPage(); p.on('dialog', d => d.accept());
await p.goto(B + '/'); await p.fill('#tag-input', 'Festa Tre'); await p.click('#btn-verifica-principale'); await p.waitForTimeout(900);
await p.click('#btn-entra-spazio'); await p.waitForURL(/edit/); await p.waitForTimeout(2200);
await p.evaluate(() => apriDrawer('drawer-style')); await p.waitForTimeout(500);
const voci = await p.$$eval('input[name=tocco_feste]', l => l.filter(r => r.closest('label').offsetParent).map(r => r.value).join());
ok(voci === 'nessuno,fuochi,perlage,mezzanotte' && /6 gennaio/.test(await p.textContent('#nota-feste')), 'editor a Capodanno: solo i tre stili nuovi, fino al 6 gennaio');
await p.click('label:has(input[name=tocco_feste][value=mezzanotte])'); await p.waitForTimeout(500);
ok((await stato(p)).tela, 'editor: «Mezzanotte» si vede nell\'anteprima');

await browser.close();
