// ============================================================
// PROVA NEL BROWSER: LISTINO PREZZI E PAGAMENTI (10/12/2026, piano Premium e Gold)
// ============================================================
// Tag: due pulsanti nuovi in BUSINESS, il listino con servizio · durata · prezzo, l'IBAN da copiare,
// i link di pagamento solo https. Niente HTML eseguito. Col piano Base non si vedono.
// Editor: cassetti nuovi, righe da aggiungere e togliere, anteprima uguale alla tag.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/listino-pagamenti.e2e.mjs [cartella-foto]
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788', FOTO = process.argv[2];
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };
const listino = JSON.stringify([
  { nome: 'Taglio uomo', durata: '30 min', prezzo: '€ 20' },
  { nome: 'Taglio e barba', durata: '45 min', prezzo: '€ 28' },
  { nome: '<img src=x onerror="window.violato=1">Colore', prezzo: 'da € 40', nota: 'Su appuntamento' }
]);
const pagamenti = JSON.stringify({ intestatario: 'Mario Rossi', iban: 'IT60X0542811101000000123456', paypal: 'https://paypal.me/mariorossi', satispay: 'javascript:alert(1)', revolut: 'https://revolut.me/mario' });
const base = { username_display: 'Barberia Mario', stato: 'attivo', digital_style: 'obsidian_gold', digital_layout: 'divider', bio: 'Barbiere a Torino.' };
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ ...base, username_system: 'barberiamario', data_scadenza: '2099-01-01', listino_data: listino, pagamenti_data: pagamenti }) });
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ ...base, username_system: 'barberiabase', data_scadenza: '2020-01-01', listino_data: listino, pagamenti_data: pagamenti }) });

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 412, height: 892 }, isMobile: true, hasTouch: true, locale: 'it-IT' });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: B });
await ctx.route(/fonts\.googleapis|cdnjs\.cloudflare|cdn\.jsdelivr/, r => r.abort());

// 1. Tag pubblica
let p = await ctx.newPage();
await p.goto(B + '/tag.html?u=barberiamario'); await p.waitForTimeout(2200);
await p.click('#entrance-prompt'); await p.waitForTimeout(1000);
ok(await p.isVisible('#room-business'), 'tag: la stanza BUSINESS si accende anche solo con listino e pagamenti');
await p.click('#room-business'); await p.waitForTimeout(1000);
if (FOTO) await p.screenshot({ path: `${FOTO}/business.png` });
ok(await p.isVisible('#corpoSezione >> text=LISTINO PREZZI') && await p.isVisible('#corpoSezione >> text=PAGAMENTI'), 'tag: in BUSINESS i pulsanti LISTINO PREZZI e PAGAMENTI');
await p.click('#corpoSezione >> text=LISTINO PREZZI'); await p.waitForTimeout(1200);
const voci = await p.$$eval('#corpoSezione .mqt-voce', r => r.map(x => ({ nome: x.querySelector('.mqt-voce-nome')?.textContent, info: x.querySelector('.mqt-voce-info')?.textContent || '', prezzo: x.querySelector('.mqt-voce-prezzo')?.textContent })));
ok(voci.length === 3 && voci[0].nome === 'Taglio uomo' && voci[0].info === '30 min' && voci[0].prezzo === '€ 20' && voci[2].info === 'Su appuntamento', 'tag: listino con servizio, durata e prezzo');
ok(await p.evaluate(() => !document.querySelector('#corpoSezione img') && !window.violato) && /img src=x.*Colore/.test(voci[2].nome), 'tag: un testo con HTML si mostra come testo, senza eseguirlo');
const prezzoColore = await p.$eval('#corpoSezione .mqt-voce-prezzo', e => getComputedStyle(e).color);
ok(prezzoColore === 'rgb(229, 193, 88)', 'tag: prezzi nel colore dello stile (qui Obsidian Gold)');
const alto = await p.$eval('#corpoSezione .mqt-sez', e => e.getBoundingClientRect().top - document.getElementById('corpoSezione').getBoundingClientRect().top);
ok(alto < 40, `tag: il listino parte dall'alto (${Math.round(alto)}px)`);
if (FOTO) await p.screenshot({ path: `${FOTO}/listino.png` });
await p.click('#btn-chiudi-sezione, text=INDIETRO').catch(() => p.goBack()); await p.waitForTimeout(900);
if (!(await p.isVisible('#corpoSezione >> text=PAGAMENTI'))) { await p.goBack(); await p.waitForTimeout(900); }
await p.click('#corpoSezione >> text=PAGAMENTI'); await p.waitForTimeout(1200);
ok((await p.textContent('#corpoSezione .mqt-iban-codice')) === 'IT60 X054 2811 1010 0000 0123 456' && (await p.textContent('#corpoSezione .mqt-iban-nome')) === 'Mario Rossi', 'tag: IBAN a gruppi di 4 e intestatario');
const link = await p.$$eval('#corpoSezione a.mqt-paga', a => a.map(x => ({ href: x.href, t: x.textContent.trim(), target: x.target, rel: x.rel })));
ok(link.length === 2 && link[0].href === 'https://paypal.me/mariorossi' && link[0].t === 'Paga con PayPal' && link[1].t === 'Paga con Revolut' && link.every(l => l.target === '_blank' && /noopener/.test(l.rel)), 'tag: PayPal e Revolut sì, un link «javascript:» no');
ok(/direttamente a @Barberia Mario\. myquicktag non gestisce denaro/.test(await p.textContent('#corpoSezione .mqt-sez-nota')), 'tag: nota «il pagamento va direttamente a…»');
if (FOTO) await p.screenshot({ path: `${FOTO}/pagamenti.png` });
await p.click('#corpoSezione .mqt-copia'); await p.waitForTimeout(500);
const appunti = await p.evaluate(() => navigator.clipboard.readText());
ok(appunti === 'IT60X0542811101000000123456' && /IBAN copiato/.test(await p.textContent('#toastNotifica')), 'tag: «Copia IBAN» copia il codice senza spazi e avvisa');
await p.close();

// 2. Piano Base (prova finita): niente listino né pagamenti
p = await ctx.newPage();
await p.goto(B + '/tag.html?u=barberiabase'); await p.waitForTimeout(2200);
const f = await p.evaluate(() => ({ l: cacheDatiUtente.listino_data, pg: cacheDatiUtente.pagamenti_data, piano: cacheDatiUtente.piano_effettivo }));
ok(f.piano === 'BASE' && !f.l && !f.pg && !(await p.evaluate(() => document.getElementById('room-business').style.display !== 'none')), 'tag Base: listino e pagamenti non arrivano e BUSINESS resta spenta');
await p.close();

// 3. Editor
p = await ctx.newPage(); p.on('dialog', d => d.accept());
const errori = []; p.on('pageerror', e => { if (!/Sortable/.test(e.message)) errori.push(e.message); }); // Sortable arriva dal CDN, bloccato qui
await p.goto(B + '/'); await p.fill('#tag-input', 'Listino ' + Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')); /* nome nuovo a ogni giro */ await p.click('#btn-verifica-principale'); await p.waitForTimeout(900);
await p.click('#btn-entra-spazio'); await p.waitForURL(/edit/); await p.waitForTimeout(2200);
await p.evaluate(() => apriDrawer('env-business')); await p.waitForTimeout(600);
ok(await p.isVisible('#env-business >> text=LISTINO PREZZI') && await p.isVisible('#env-business >> text=PAGAMENTI'), 'editor: in BUSINESS le voci Listino prezzi e Pagamenti');
await p.click('#env-business >> text=LISTINO PREZZI'); await p.waitForTimeout(700);
ok(await p.isVisible('#drawer-listino') && (await p.$$('#listino-righe .pl-voce')).length === 1, 'editor: il listino parte con una riga vuota');
await p.fill('#listino-righe .pl-voce:nth-of-type(1) .pl-nome', 'Piega');
await p.fill('#listino-righe .pl-voce:nth-of-type(1) .pl-prezzo', '€ 15');
await p.click('#listino-aggiungi');
await p.fill('#listino-righe .pl-voce:nth-of-type(2) .pl-nome', 'Colore');
await p.fill('#listino-righe .pl-voce:nth-of-type(2) .pl-durata', '1 ora');
await p.fill('#listino-righe .pl-voce:nth-of-type(2) .pl-prezzo', '€ 45');
await p.click('#listino-aggiungi');
await p.fill('#listino-righe .pl-voce:nth-of-type(3) .pl-nome', 'Da togliere');
if (FOTO) await p.screenshot({ path: `${FOTO}/editor-listino.png` });
await p.click('#listino-righe .pl-voce:nth-of-type(3) .pl-togli');
let dati = await p.evaluate(() => raccogliDatiDalForm());
ok(dati.listino_data === JSON.stringify([{ nome: 'Piega', prezzo: '€ 15' }, { nome: 'Colore', durata: '1 ora', prezzo: '€ 45' }]), 'editor: righe aggiunte e tolte finiscono nei dati da salvare');
await p.evaluate(() => apriDrawer('drawer-pagamenti')); await p.waitForTimeout(600);
await p.fill('#field-pag-iban', 'IT60 X054');
ok(await p.isVisible('#pag-iban-avviso'), 'editor: IBAN incompleto → avviso');
await p.fill('#field-pag-iban', 'it60 x054 2811 1010 0000 0123 456');
await p.fill('#field-pag-intestatario', 'Anna Bianchi');
await p.fill('#field-pag-paypal', 'paypal.me/anna');
ok(!(await p.isVisible('#pag-iban-avviso')), 'editor: IBAN giusto → niente avviso');
if (FOTO) await p.screenshot({ path: `${FOTO}/editor-pagamenti.png` });
dati = await p.evaluate(() => raccogliDatiDalForm());
ok(JSON.parse(dati.pagamenti_data).paypal === 'paypal.me/anna', 'editor: i pagamenti finiscono nei dati da salvare');
await p.evaluate(() => chiudiSenzaSalvare()); await p.waitForTimeout(900);
await p.evaluate(() => chiudiGuidaAttiva && chiudiGuidaAttiva());
ok(await p.evaluate(() => document.getElementById('room-business').style.display === 'flex'), 'editor: nell\'anteprima si accende BUSINESS');
await p.evaluate(() => apriMacroAreaAnteprima('business')); await p.waitForTimeout(500);
ok(await p.isVisible('#corpoSezione >> text=LISTINO PREZZI') && await p.isVisible('#corpoSezione >> text=PAGAMENTI'), 'editor: anteprima BUSINESS con i due pulsanti');
await p.evaluate(() => apriSezioneAnteprima('pagamenti')); await p.waitForTimeout(500);
ok((await p.textContent('#corpoSezione .mqt-iban-codice')) === 'IT60 X054 2811 1010 0000 0123 456' && (await p.getAttribute('#corpoSezione a.mqt-paga', 'href')) === 'https://paypal.me/anna', 'editor: anteprima pagamenti come sulla tag (IBAN in ordine, link con https)');
if (FOTO) await p.screenshot({ path: `${FOTO}/editor-anteprima-pagamenti.png` });
await p.evaluate(() => apriSezioneAnteprima('listino')); await p.waitForTimeout(500);
ok((await p.$$('#corpoSezione .mqt-voce')).length === 2, 'editor: anteprima listino con le due voci');
await p.reload(); await p.waitForTimeout(2500);
ok(await p.evaluate(() => leggiListinoEditor().length === 2 && document.getElementById('field-pag-iban').value === 'IT60 X054 2811 1010 0000 0123 456'), 'editor: ricaricando la pagina listino e pagamenti restano');
await p.evaluate(() => eliminaAsset('listino')); await p.waitForTimeout(400);
ok(await p.evaluate(() => leggiListinoEditor().length === 0 && document.querySelectorAll('#listino-righe .pl-voce').length === 1), 'editor: «Elimina listino» lo svuota (resta una riga vuota)');
ok(errori.length === 0, 'editor: nessun errore nella pagina' + (errori.length ? ' → ' + errori.join(' | ') : ''));
await browser.close();
