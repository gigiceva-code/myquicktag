// ============================================================
// PROVA NEL BROWSER: CONTROLLI DELL'EDITOR PRIMA DI PUBBLICARE (01/12/2026, raggi X di @mariosap)
// ============================================================
// 1. pulsante dell'azione rapida con il testo ma senza numero/link; 2. canale riservato (VIP Vault) senza PIN, e avviso
// che diventa chiuso per tutti; 3. annuncio che sembra una prova ("Sconto test").
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/controlli-editor.e2e.mjs
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788';
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'it-IT' });
await c.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());
const p = await c.newPage();
const dialoghi = []; let risposta = true;
p.on('dialog', async d => { dialoghi.push(d.message()); if (d.type() === 'confirm' && !risposta) await d.dismiss(); else await d.accept(); });
const ultimo = () => dialoghi[dialoghi.length - 1] || '';
const aperto = id => p.evaluate(i => document.getElementById(i).classList.contains('open'), id);
const salvate = async () => (await (await fetch(B + '/__db')).json()).rows.find(r => r.username_system === 'controlli');

await p.goto(B + '/'); await p.fill('#tag-input', 'Controlli'); await p.click('#btn-verifica-principale'); await p.waitForTimeout(900);
await p.click('#btn-entra-spazio'); await p.waitForURL(/edit/); await p.waitForTimeout(2200);
await p.evaluate(() => { document.getElementById('field-bio').value = 'Prova dei controlli'; });

// 0. Chi non ha mai toccato l'azione rapida non viene disturbato
let prima = dialoghi.length;
const passa = await p.evaluate(() => controlliPrimaDiPubblicare());
ok(passa && dialoghi.length === prima, 'azione rapida mai configurata: nessun avviso');

// 1. Testo del pulsante senza numero
await p.evaluate(() => { document.getElementById('field-qa-tipo').value = 'whatsapp'; document.getElementById('field-qa-label').value = 'Scrivimi su WhatsApp'; });
await p.evaluate(() => salvaEDirigi('pubblica')); await p.waitForTimeout(700);
ok(/Manca il numero/.test(ultimo()) && /Scrivimi su WhatsApp/.test(ultimo()) && await aperto('drawer-quick'), 'pulsante senza numero: avviso chiaro e si apre il pannello del pulsante');
ok(!(await salvate())?.bio, 'pulsante senza numero: niente è stato pubblicato');
await p.evaluate(() => { document.getElementById('field-qa-url').value = '348 0000000'; chiudiSenzaSalvare(); });
ok(await p.evaluate(() => controlliPrimaDiPubblicare()), 'con il numero il controllo passa');

// 2. Canale riservato: senza PIN non si aggiunge; con il PIN chiede conferma spiegando il lucchetto
await p.evaluate(() => apriDrawer('drawer-social')); await p.waitForTimeout(400);
ok(/con un lucchetto/.test(await p.textContent('#vip-pin-container')), 'VIP Vault: sotto l\'interruttore la spiegazione del lucchetto');
await p.fill('#smart-link-url', 'https://www.instagram.com/prova'); await p.waitForTimeout(200);
await p.evaluate(() => { const s = document.getElementById('smart-link-vip'); s.checked = true; gestisciVIPSwitch(s); });
const n0 = await p.evaluate(() => document.querySelectorAll('#social-internal-track .social-block-live').length);
await p.evaluate(() => aggiungiLinkSmart()); await p.waitForTimeout(300);
ok(/senza PIN/.test(ultimo()) && (await p.evaluate(() => document.querySelectorAll('#social-internal-track .social-block-live').length)) === n0, 'VIP senza PIN: non si aggiunge, con la spiegazione');
await p.fill('#smart-link-pin', '1234'); risposta = false;
await p.evaluate(() => aggiungiLinkSmart()); await p.waitForTimeout(300);
ok(/con un lucchetto/.test(ultimo()) && (await p.evaluate(() => document.querySelectorAll('#social-internal-track .social-block-live').length)) === n0, 'VIP con PIN: chiede conferma; con «Annulla» non si aggiunge');
risposta = true;
await p.evaluate(() => aggiungiLinkSmart()); await p.waitForTimeout(300);
ok((await p.evaluate(() => document.querySelectorAll('#social-internal-track .social-block-live').length)) === n0 + 1, 'VIP con PIN confermato: aggiunto');
// un canale riservato senza PIN salvato prima del controllo blocca la pubblicazione
await p.evaluate(() => { const b = document.querySelector('#social-internal-track .social-block-live'); b.setAttribute('data-pin', ''); chiudiSenzaSalvare(); });
await p.evaluate(() => salvaEDirigi('pubblica')); await p.waitForTimeout(600);
ok(/senza PIN/.test(ultimo()) && await aperto('drawer-social'), 'canale riservato vecchio senza PIN: la pubblicazione si ferma e si apre il pannello social');
await p.evaluate(() => { document.querySelector('#social-internal-track .social-block-live').remove(); chiudiSenzaSalvare(); });

// 3. Annuncio di prova
await p.evaluate(() => { document.getElementById('field-flash-text').value = 'Sconto test'; });
risposta = false; await p.evaluate(() => salvaEDirigi('pubblica')); await p.waitForTimeout(600);
ok(/sembra una prova/.test(ultimo()) && /Sconto test/.test(ultimo()) && await aperto('drawer-flash'), 'annuncio «Sconto test»: chiede conferma e, con «Annulla», riapre l\'annuncio');
risposta = true; prima = dialoghi.length;
ok(await p.evaluate(() => controlliPrimaDiPubblicare()) && dialoghi.length === prima + 1, 'annuncio di prova confermato: si può pubblicare lo stesso');
await p.evaluate(() => { document.getElementById('field-flash-text').value = 'Aperti anche domenica'; });
prima = dialoghi.length;
ok(await p.evaluate(() => controlliPrimaDiPubblicare()) && dialoghi.length === prima, 'annuncio normale: nessun avviso');

// 4. Sito con http:// → https:// da solo (sia uscendo dal campo sia al momento di pubblicare)
await p.evaluate(() => { const c = document.getElementById('field-sito'); c.value = 'http://zfprova.it'; c.dispatchEvent(new Event('change', { bubbles: true })); });
ok(await p.inputValue('#field-sito') === 'https://zfprova.it', 'sito con http://: diventa https:// appena lo scrivi');
await p.evaluate(() => { document.getElementById('field-sito').value = 'HTTP://altro.it'; });
prima = dialoghi.length;
ok(await p.evaluate(() => controlliPrimaDiPubblicare()) && await p.inputValue('#field-sito') === 'https://altro.it' && dialoghi.length === prima, 'sito con http:// al momento di pubblicare: corretto senza disturbare');

// 5. Secondo telefono uguale al primo (anche scritto in modo diverso)
await p.evaluate(() => { document.getElementById('field-tel1').value = '+39 329 1234567'; document.getElementById('field-tel2').value = '3291234567'; });
risposta = false; await p.evaluate(() => salvaEDirigi('pubblica')); await p.waitForTimeout(600);
ok(/uguale al primo/.test(ultimo()) && await aperto('drawer-contatti') && await p.inputValue('#field-tel2') === '3291234567', 'telefono doppio, «Annulla»: si apre Contatti e non tocca niente');
risposta = true;
await p.evaluate(() => chiudiSenzaSalvare());
ok(await p.evaluate(() => controlliPrimaDiPubblicare()) && await p.inputValue('#field-tel2') === '', 'telefono doppio, «OK»: il secondo viene tolto e si continua');
await p.evaluate(() => { document.getElementById('field-tel2').value = '0174 123456'; });
prima = dialoghi.length;
ok(await p.evaluate(() => controlliPrimaDiPubblicare()) && dialoghi.length === prima, 'due telefoni diversi: nessun avviso');

await browser.close();
