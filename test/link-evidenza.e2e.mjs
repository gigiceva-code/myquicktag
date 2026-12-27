// ============================================================
// PROVA NEL BROWSER: LINK IN EVIDENZA, LINK PROPRI, NOME DEL LISTINO, ELENCHI LUNGHI, «CHIAMA» (26/12/2026)
// ============================================================
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/link-evidenza.e2e.mjs [cartella-foto]
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788', FOTO = process.argv[2];
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };
const link = (nome, url, altro = {}) => ({ nome, url, iconClass: 'fas fa-link', official: false, vip: false, ...altro });
const base = { stato: 'attivo', plan: 'GOLD', data_scadenza: '2099-01-01', username_display: 'Prova', bio: 'Testo.', digital_style: 'emerald' };
const seme = b => fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ ...base, ...b }) });
await seme({ username_system: 'evidenza', review_url: 'https://g.page/r/x', lead_capture_attivo: 'true', pagamenti_data: '{"paypal":"https://paypal.me/x"}',
  listino_data: JSON.stringify({ titolo: '<img src=x onerror="window.violato=1">', voci: [{ nome: 'Voce', prezzo: '1' }] }),
  config_canali: JSON.stringify([link('I miei lavori', 'www.example.com/lavori', { evidenza: true }), link('Cattivo', 'javascript:window.violato=1', { evidenza: true }),
    link('Riservato', 'https://example.com/r', { evidenza: true, vip: true, pin: '1234' }), link('<b onclick=x>Due</b>', 'https://example.com/2', { evidenza: true }), link('Normale', 'https://example.com/n'),
    ...['instagram', 'facebook-f', 'tiktok', 'youtube', 'linkedin-in', 'pinterest-p'].map(n => link(n, 'https://example.com/' + n, { iconClass: 'fab fa-' + n, evidenza: true })), link('telegram', 'https://example.com/t', { iconClass: 'fab fa-telegram-plane' })]),
  live_status_color: 'yellow', live_status_text: 'In cantiere, <b>lasciami</b> un vocale' });
await seme({ username_system: 'comeprima', listino_data: '[{"nome":"Voce","prezzo":"1"}]', config_canali: JSON.stringify([link('Uno', 'https://example.com/1')]) });

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true, locale: 'it-IT' });
await ctx.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr|example\.com/, r => r.abort());

// 1. Tag pubblica
let p = await ctx.newPage();
await p.goto(B + '/tag.html?u=evidenza'); await p.waitForTimeout(2200);
ok((await p.textContent('#copertina-stato')).trim() === 'In cantiere, ‹b›lasciami‹/b› un vocale' && !(await p.$('#copertina-stato b')) && await p.isVisible('#copertina-stato'), 'copertina: il Live Status si legge con le parole del titolare');
await p.click('#copertina-stato'); await p.waitForTimeout(500);
ok(await p.evaluate(() => document.getElementById('feature-bottom-sheet').classList.contains('active') && document.getElementById('profile-content').classList.contains('locked')), 'copertina: un clic sullo stato apre il dettaglio, non gli ambienti');
await p.reload(); await p.waitForTimeout(2200);
await p.click('#entrance-prompt'); await p.waitForTimeout(1800);
const soc = await p.$$eval('#action-bar-features .mqt-social', x => x.map(a => a.getAttribute('aria-label')));
ok(await p.$$eval('#mainGrid .room-link', x => x.filter(e => e.offsetHeight).map(e => e.textContent.trim()).join()) === 'PROFILO,SERVIZI,CONTATTI,HOME', 'ambienti: nomi in italiano, senza righe sotto');
ok(await p.evaluate(() => { const y = i => document.getElementById(i).getBoundingClientRect().top; return y('in-evidenza') < y('room-identity') && y('room-network') < y('action-bar-features') && y('action-bar-features') < y('exit-prompt'); }), 'tag: prima i link scelti, poi gli ambienti, i social in fondo');
ok(soc.join() === 'instagram,facebook-f,tiktok,youtube,linkedin-in', 'tag: al massimo 5 social come icone, solo quelli con la stella');
const v = await p.$$eval('#in-evidenza .mqt-evidenza', x => x.map(a => ({ t: a.textContent, h: a.href, rel: a.rel })));
ok(v.length === 2 && v[0].t === 'I miei lavori' && v[0].h === 'https://www.example.com/lavori' && /noopener/.test(v[0].rel), 'tag: i link con la stella si vedono subito dopo «Esplora tag»');
ok(!(await p.evaluate(() => window.violato)) && !v.some(x => /^javascript/i.test(x.h) || x.t === 'Riservato'), 'tag: mai link pericolosi né riservati (PIN)');
ok(await p.evaluate(() => document.getElementById('in-evidenza').compareDocumentPosition(document.getElementById('room-identity')) === 4 && getComputedStyle(document.getElementById('in-evidenza')).opacity === '1'), 'tag: stanno prima degli ambienti e sono visibili');
const [richiesta] = await Promise.all([p.waitForRequest(/track-click/), p.click('#in-evidenza .mqt-evidenza')]);
ok(JSON.parse(richiesta.postData()).sezione === 'LINK I MIEI LAVORI', 'tag: il clic sul link si conta nelle statistiche');
for (const h of [560, 700, 892]) {
  await p.setViewportSize({ width: 390, height: h });
  await p.evaluate(() => apriMacroArea('business')); await p.waitForTimeout(700);
  ok(await p.evaluate(() => { const e = document.getElementById('corpoSezione'); e.scrollTop = 0; return e.firstElementChild.getBoundingClientRect().top >= e.getBoundingClientRect().top - 1; }), `tag: la prima voce di BUSINESS si raggiunge sempre (alto ${h})`);
}
ok(!(await p.evaluate(() => window.violato || document.querySelector('#corpoSezione img'))), 'tag: il nome del listino è solo testo');
await p.close();

// 2. Chi non sceglie nulla vede la tag di sempre
p = await ctx.newPage();
await p.goto(B + '/tag.html?u=comeprima'); await p.waitForTimeout(2200);
await p.click('#entrance-prompt'); await p.waitForTimeout(1000);
ok(!(await p.isVisible('#in-evidenza')), 'tag senza stelle: nessun link in evidenza');
await p.click('#room-business'); await p.waitForTimeout(900);
ok(await p.isVisible('#corpoSezione >> text=LISTINO PREZZI'), 'tag senza nome del listino: resta «Listino prezzi»');
await p.close();

// UN SOLO COLORE (27/12/2026): in una tag smeraldo non resta niente di dorato, in nessun ambiente
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ username_system: 'provacolori', username_display: 'Colori', stato: 'attivo', data_scadenza: '2099-01-01', digital_style: 'emerald', bio: 'Testo.', cv: 'https://example.com/cv.pdf', email: 'a@example.com', sito_web: 'https://example.com',
  review_url: 'https://example.com', lead_capture_attivo: 'true', listino_data: JSON.stringify([{ nome: 'Uno', prezzo: '€ 5' }]), pagamenti_data: JSON.stringify({ intestatario: 'A', iban: 'IT60X0542811101000000123456', paypal: 'https://paypal.me/a' }),
  pdf_url: 'https://example.com/a.pdf', video_url: 'https://www.youtube.com/watch?v=abc123', gallery_data: '["/icons/home/a1.jpg"]', partners_data: JSON.stringify([{ nome: 'P', url: 'https://example.com', ruolo: 'Amico' }]),
  quick_action_tipo: 'calling', quick_action_url: '+390000000000', quickpass_premio_a: 'A', quickpass_premio_b: 'B', flash_text: 'Promo', modulo_vcf: JSON.stringify({ telefono1: '+390000000000' }) }) });
p = await ctx.newPage(); await p.goto(B + '/tag.html?u=provacolori'); await p.waitForTimeout(2200); await p.click('#entrance-prompt'); await p.waitForTimeout(1500);
const oro = [];
const cercaOro = dove => p.evaluate(() => { const t = []; for (const e of document.querySelectorAll('#corpoSezione *, #feature-bottom-sheet *, #mainGrid *, #vip-vault-modal *')) { const c = getComputedStyle(e); for (const k of ['color', 'backgroundColor', 'borderTopColor']) if (/229, 193, 88|212, 175, 55/.test(c[k])) { t.push(e.tagName + ' ' + k + ' ' + e.textContent.trim().slice(0, 20)); break; } } return t; }).then(t => t.forEach(x => oro.push(dove + ': ' + x)));
let guardati = 0;
for (const [a, sez] of Object.entries({ identity: ['bio'], business: ['listino', 'pagamenti'], media: ['pdf'], network: ['contatti'], action_center: ['quickpass', 'flash'] })) {
  await p.evaluate(a => apriMacroArea(a), a); await p.waitForTimeout(350); await cercaOro(a); guardati += await p.$$eval('#corpoSezione *', x => x.length);
  for (const x of sez) { await p.evaluate(x => apriSezione(x), x); await p.waitForTimeout(350); await cercaOro(x); }
}
await p.evaluate(() => apriScudoReputazione()); await p.waitForTimeout(300); await cercaOro('feedback');
ok(!oro.length && guardati > 40, 'colori: in una tag smeraldo nessun dorato' + (oro.length ? ' → ' + oro.slice(0, 6).join(' | ') : ''));
await p.close();
// «Chiama» in copertina: solo se scelto, mai al posto dell'Azione rapida, anche nel piano Base
const tel = (chiama, altro = {}) => ({ modulo_vcf: JSON.stringify({ telefono1: '+39 333 1234567', ...(chiama ? { chiama: 'true' } : {}) }), ...altro });
await seme({ username_system: 'chiamasi', ...tel(true), plan: 'BASE', data_scadenza: '2020-01-01' });
await seme({ username_system: 'chiamano', ...tel(false) });
await seme({ username_system: 'chiamaqa', ...tel(true), quick_action_tipo: 'whatsapp', quick_action_label: 'Prenota', quick_action_url: '+393331234567', quick_action_copertina: 'true' });
const copertina = async u => { p = await ctx.newPage(); await p.goto(B + '/tag.html?u=' + u); await p.waitForTimeout(2200); const t = await p.isVisible('#copertina-cta') ? (await p.textContent('#copertina-cta')).trim() : ''; if (u !== 'chiamasi') await p.close(); return t; };
ok(await copertina('chiamano') === '', 'copertina: chi aveva solo il numero non si trova «Chiama» senza averlo scelto');
ok(await copertina('chiamaqa') === 'Prenota', 'copertina: l\'Azione rapida fissata ha la precedenza');
ok(await copertina('chiamasi') === 'Chiama', 'copertina: «Chiama» c\'è anche nel piano Base');
if (FOTO) await p.screenshot({ path: `${FOTO}/copertina-chiama.png` });
const [clic] = await Promise.all([p.waitForRequest(/track-click/), p.click('#copertina-cta')]);
ok(JSON.parse(clic.postData()).sezione === 'CHIAMA' && await p.evaluate(() => document.getElementById('profile-content').classList.contains('locked')), 'copertina: il clic su «Chiama» si conta e non apre gli ambienti');
await p.close();

// 3. Editor
p = await ctx.newPage(); const avvisi = []; p.on('dialog', d => { avvisi.push(d.message()); d.accept(); });
const errori = []; p.on('pageerror', e => { if (!/Sortable/.test(e.message)) errori.push(e.message); }); // Sortable arriva dal CDN, bloccato qui
await p.goto(B + '/'); await p.fill('#tag-input', 'Evid ' + Array.from({ length: 7 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')); await p.click('#btn-verifica-principale'); await p.waitForTimeout(900);
await p.click('#btn-entra-spazio'); await p.waitForURL(/edit/); await p.waitForTimeout(2200);
await p.evaluate(() => apriDrawer('drawer-social')); await p.waitForTimeout(600);
const aggiungi = async (url, nome) => { await p.fill('#smart-link-url', url); await p.fill('#smart-link-name', nome); await p.click('#btn-add-social'); await p.waitForTimeout(150); };
const quanti = () => p.evaluate(() => document.querySelectorAll('.social-block-live').length);
await aggiungi('javascript:alert(1)', 'Cattivo'); await aggiungi('ciao mondo', 'Niente');
ok(await quanti() === 0 && avvisi.length === 2, 'editor: un link non valido si rifiuta con un avviso');
await aggiungi('www.example.com/lavori', '');
ok(await quanti() === 0 && /nome/.test(avvisi[2] || ''), 'editor: a un link proprio serve un nome');
for (const n of ['I miei lavori', 'Prenota', 'Negozio', 'Guida']) await aggiungi('www.example.com/' + n[0], n);
ok(await quanti() === 4, 'editor: si aggiungono link propri, non solo social');
for (const s of await p.$$('.stella-evidenza')) await s.click();
ok(await p.evaluate(() => document.querySelectorAll('.social-block-live[data-evidenza="true"]').length) === 3 && /3 link/.test(avvisi.at(-1)), 'editor: al massimo 3 in evidenza, il quarto avvisa');
if (FOTO) await p.screenshot({ path: `${FOTO}/editor-link.png` });
const nomi = {};
for (const u of ['https://www.hotelphoenix.com/camere', 'https://esempio.it/?da=instagram.com', 'https://x.com/a', 'www.threads.com/@a', 'https://it-it.facebook.com/a', 'https://www.tripadvisor.it/R1', 'https://music.youtube.com/a', 'https://open.spotify.com/a', 'https://music.amazon.it/a', 'https://wa.me/39']) { await p.fill('#smart-link-name', ''); await p.fill('#smart-link-url', u); nomi[u] = await p.inputValue('#smart-link-name'); }
ok(Object.values(nomi).join() === ',,X,Threads,Facebook,TripAdvisor,YouTube Music,Spotify,Amazon Music,WhatsApp', 'editor: i social si riconoscono dal dominio, non da un pezzo qualsiasi dell\'indirizzo');
ok(await p.evaluate(() => ['x-twitter', 'threads', 'tripadvisor'].every(n => { const i = document.createElement('i'); i.className = 'fab fa-' + n; document.body.appendChild(i); const c = getComputedStyle(i, '::before'); const m = c.maskImage || c.webkitMaskImage; i.remove(); return /svg/.test(m); })), 'editor: X, Threads e TripAdvisor hanno la loro icona');
await p.fill('#smart-link-name', '');
for (const u of ['instagram.com/a', 'facebook.com/a', 'tiktok.com/@a', 'youtube.com/a', 'linkedin.com/a', 'pinterest.com/a', 'x.com/a']) { await p.fill('#smart-link-url', 'https://' + u); await p.click('#btn-add-social'); await p.waitForTimeout(120); }
ok(await p.evaluate(() => quantiInEvidenza(true) === 5 && quantiInEvidenza(false) === 3 && document.querySelectorAll('.social-block-live').length === 11 && document.querySelectorAll('#preview-copertina .mqt-social').length === 5), 'editor: i primi 5 social hanno già la stella, gli altri no');
await p.evaluate(() => [...document.querySelectorAll('.social-block-live')].at(-1).querySelector('.stella-evidenza').click()); await p.waitForTimeout(200);
ok(/5 social/.test(avvisi.at(-1)), 'editor: il sesto social avvisa');
await p.evaluate(() => apriDrawer('drawer-listino')); await p.waitForTimeout(500);
await p.fill('#field-listino-titolo', 'Trattamenti'); await p.fill('#listino-righe .pl-nome', 'Piega');
if (FOTO) await p.screenshot({ path: `${FOTO}/editor-nome-listino.png` });
await p.evaluate(() => { chiudiSenzaSalvare(); chiudiGuidaAttiva && chiudiGuidaAttiva(); }); await p.waitForTimeout(900);
ok((await p.$$eval('#in-evidenza .mqt-evidenza', x => x.map(e => e.textContent))).join() === 'I miei lavori,Prenota,Negozio', 'editor: l\'anteprima mostra i link in evidenza');
await p.evaluate(() => { sbloccaTagPreview(); }); await p.waitForTimeout(1200);
if (FOTO) await p.screenshot({ path: `${FOTO}/editor-anteprima.png` });
await p.evaluate(() => apriMacroAreaAnteprima('business')); await p.waitForTimeout(400);
ok(await p.isVisible('#corpoSezione >> text=TRATTAMENTI'), 'editor: l\'anteprima usa il nome scelto per il listino');
await p.evaluate(() => { chiudiSezioneAnteprima(); apriDrawer('drawer-contatti'); }); await p.waitForTimeout(600);
await p.fill('#field-tel1', '3331234567'); if (FOTO) await p.screenshot({ path: `${FOTO}/editor-chiama.png` });
ok(await p.evaluate(() => { const c = document.getElementById('copertina-cta'); return JSON.parse(raccogliDatiDalForm().modulo_vcf).chiama === 'true' && !c.hidden && c.textContent.trim() === 'Chiama'; }), 'editor: chi scrive il numero trova «Chiama» già acceso, anche nell\'anteprima');
await p.click('#input-chiama');
ok(await p.evaluate(() => !('chiama' in JSON.parse(raccogliDatiDalForm().modulo_vcf)) && document.getElementById('copertina-cta').hidden), 'editor: si può spegnere');
await p.waitForTimeout(500);
await p.reload(); await p.waitForTimeout(2500);
ok(!(await p.isChecked('#input-chiama')), 'editor: ricaricando resta spento');
ok(await p.evaluate(() => { const d = raccogliDatiDalForm(), l = JSON.parse(d.listino_data); return l.titolo === 'Trattamenti' && l.voci.length === 1 && JSON.parse(d.config_canali).filter(c => c.evidenza).length === 8; }), 'editor: ricaricando la pagina stelle e nome restano');
await p.evaluate(() => eliminaAsset('listino')); await p.waitForTimeout(300);
ok(await p.evaluate(() => raccogliDatiDalForm().listino_data === '[]' && !document.getElementById('field-listino-titolo').value), 'editor: «Elimina listino» toglie anche il nome');
ok(await p.evaluate(() => { applicaTemaLive(); const prima = getComputedStyle(document.body).getPropertyValue('--mqt-rgb').trim(); const em = document.querySelector('input[name="digital_style"][value="emerald"]'), old = document.querySelector('input[name="digital_style"]:checked'); em.checked = true; applicaTemaLive(); const verde = getComputedStyle(document.body).getPropertyValue('--mqt-rgb').trim(); apriMacroAreaAnteprima('identity'); const c = getComputedStyle(document.querySelector('#corpoSezione i')).color; chiudiSezioneAnteprima(); old.checked = true; applicaTemaLive(); return !!prima && verde === '0, 200, 112' && c === 'rgb(0, 200, 112)'; }), 'editor: l\'anteprima usa il colore dello stile scelto');
ok(errori.length === 0, 'editor: nessun errore nella pagina' + (errori.length ? ' → ' + errori.join(' | ') : ''));
await browser.close();
