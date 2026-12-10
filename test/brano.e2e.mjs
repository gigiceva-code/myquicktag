// ============================================================
// PROVA NEL BROWSER: IL BRANO SI ASCOLTA DENTRO LA TAG (10/12/2026, richiesta del titolare)
// ============================================================
// Azione rapida «Ascolta il mio brano»: Spotify, SoundCloud, Apple Music, Deezer e YouTube si aprono nel riquadro
// del video (lettore incorporato), con sotto «Apri su …». Bandcamp e gli altri si aprono a parte, come prima.
// Uso: node test/finto-supabase.mjs &   poi
//   NODE_PATH=$PWD/node_modules CHROMIUM_PATH=/opt/pw-browsers/chromium node test/brano.e2e.mjs [cartella-foto]
import { createRequire } from 'module';
const richiedi = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { chromium } = richiedi('playwright');
const B = 'http://localhost:8788', FOTO = process.argv[2];
const ok = (c, msg) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + msg); if (!c) process.exitCode = 1; };
const base = { stato: 'attivo', digital_style: 'obsidian_gold', digital_layout: 'divider', data_scadenza: '2099-01-01', bio: 'Musicista.', quick_action_tipo: 'demo', quick_action_label: 'Ascolta il mio brano', quick_action_copertina: 'true' };
const casi = {
  branospotify: { url: 'https://open.spotify.com/intl-it/track/4uLU6hMCjMI75M1A2tKUQC?si=abc', src: 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC?theme=0', h: 152, servizio: 'Spotify' },
  branoalbum: { url: 'https://open.spotify.com/album/1DFixLWuPkv3KT3TnV35m3', src: 'https://open.spotify.com/embed/album/1DFixLWuPkv3KT3TnV35m3?theme=0', h: 352, servizio: 'Spotify' },
  branosoundcloud: { url: 'https://soundcloud.com/artista/brano-nuovo', src: 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fartista%2Fbrano-nuovo&color=%23e5c158&auto_play=true&visual=false&show_comments=false', h: 166, servizio: 'SoundCloud' },
  branoapple: { url: 'https://music.apple.com/it/album/canzone/123456?i=789', src: 'https://embed.music.apple.com/it/album/canzone/123456?i=789', h: 175, servizio: 'Apple Music' },
  branodeezer: { url: 'https://www.deezer.com/it/track/3135556', src: 'https://widget.deezer.com/widget/dark/track/3135556', h: 152, servizio: 'Deezer' },
  branoyoutube: { url: 'https://music.youtube.com/watch?v=dQw4w9WgXcQ&feature=share', src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1', h: 0, servizio: 'YouTube' }
};
for (const [nome, c] of Object.entries(casi)) await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ ...base, username_system: nome, username_display: nome, quick_action_url: c.url }) });
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ ...base, username_system: 'branobandcamp', username_display: 'Bandcamp', quick_action_url: 'https://artista.bandcamp.com/track/brano' }) });
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ ...base, username_system: 'branoevideo', username_display: 'Video', quick_action_url: casi.branospotify.url, video_url: 'https://www.youtube.com/watch?v=abc123', video_cta_text: 'Scrivimi', video_cta_url: 'https://example.com' }) });

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 412, height: 892 }, isMobile: true, hasTouch: true, locale: 'it-IT' });
await ctx.route(u => !u.href.startsWith(B), r => r.abort()); // fuori dal sito di prova non si va (lettori compresi)
const stato = p => p.evaluate(() => {
  const r = document.getElementById('video-vault-container'), e = document.getElementById('video-vault-esterno');
  return { src: document.getElementById('video-vault-iframe').getAttribute('src'), h: Math.round(r.getBoundingClientRect().height), aperto: getComputedStyle(document.getElementById('video-vault-overlay')).display === 'flex',
    esterno: e && !e.hidden ? e.textContent : '', href: e ? e.getAttribute('href') : '', cta: getComputedStyle(document.getElementById('video-vault-cta-container')).display };
});

for (const [nome, c] of Object.entries(casi)) {
  const p = await ctx.newPage();
  await p.goto(B + '/tag.html?u=' + nome); await p.waitForTimeout(2000);
  ok(/Ascolta il mio brano/i.test(await p.textContent('#copertina-cta')), `${nome}: pulsante in copertina`);
  await p.click('#copertina-cta'); await p.waitForTimeout(700);
  const s = await stato(p);
  const altezzaGiusta = c.h ? s.h === c.h : s.h > 150 && s.h < 260; // YouTube: riquadro 16:9 come il video
  ok(s.aperto && s.src === c.src && altezzaGiusta, `${nome}: si ascolta dentro la tag (${s.h}px)`);
  ok(s.esterno === `Apri su ${c.servizio} ↗` && s.href === c.url && s.cta === 'none', `${nome}: sotto «Apri su ${c.servizio}», niente pulsante del video`);
  if (FOTO && (nome === 'branospotify' || nome === 'branosoundcloud')) await p.screenshot({ path: `${FOTO}/${nome}.png` });
  await p.evaluate(() => chiudiSmartVideo()); await p.waitForTimeout(400);
  ok((await stato(p)).src === '' , `${nome}: chiudendo, la musica si ferma (lettore svuotato)`);
  await p.close();
}

// Bandcamp: non incorporabile → si apre a parte come prima
let p = await ctx.newPage();
await p.goto(B + '/tag.html?u=branobandcamp'); await p.waitForTimeout(2000);
await p.evaluate(() => { window.aperti = []; window.open = u => { window.aperti.push(u); return null; }; });
await p.click('#copertina-cta'); await p.waitForTimeout(400);
const aperti = await p.evaluate(() => window.aperti);
ok(aperti.length === 1 && aperti[0] === 'https://artista.bandcamp.com/track/brano' && !(await stato(p)).aperto, 'bandcamp: si apre a parte (non incorporabile)');
await p.close();

// Brano e poi video: il riquadro del video torna com'era (16:9, pulsante del video, niente «Apri su»)
p = await ctx.newPage();
await p.goto(B + '/tag.html?u=branoevideo'); await p.waitForTimeout(2000);
await p.click('#copertina-cta'); await p.waitForTimeout(600);
await p.evaluate(() => chiudiSmartVideo()); await p.waitForTimeout(400);
await p.evaluate(() => apriSmartVideo()); await p.waitForTimeout(600);
const v = await stato(p);
ok(/youtube-nocookie\.com\/embed\/abc123/.test(v.src) && v.h > 150 && v.h < 260 && !v.esterno && v.cta === 'block', 'video dopo il brano: riquadro 16:9 e pulsante del video come prima');
await p.close();

// Editor: il suggerimento sulle piattaforme compare solo con «Ascolta un brano»
p = await ctx.newPage(); p.on('dialog', d => d.accept());
await p.goto(B + '/'); await p.fill('#tag-input', 'Brano ' + Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')); await p.click('#btn-verifica-principale'); await p.waitForTimeout(900);
await p.click('#btn-entra-spazio'); await p.waitForURL(/edit/); await p.waitForTimeout(2200);
await p.evaluate(() => apriDrawer('drawer-quick')); await p.waitForTimeout(500);
const prima = await p.isVisible('#qa-aiuto-brano');
await p.selectOption('#field-qa-tipo', 'demo'); await p.waitForTimeout(200);
ok(!prima && await p.isVisible('#qa-aiuto-brano') && /dentro la tag/.test(await p.textContent('#qa-aiuto-brano')), 'editor: con «Ascolta un brano» compare l\'aiuto sulle piattaforme che suonano dentro la tag');
await browser.close();
