// Fotografa la vera tag.html sul server di prova (test/finto-supabase.mjs, porta 8788) con la tag di ESEMPIO «Giulia Ferri»
import { createRequire } from 'module';
const { chromium } = createRequire('/tmp/claude-0/e2e/node_modules/')('playwright');
const B='http://localhost:8788';
await fetch(B+'/__seed',{method:'POST',body:JSON.stringify({username_system:'giuliaferri',stato:'attivo',data_scadenza:'2099-01-01',digital_style:'obsidian_gold',digital_layout:'divider',plan:'GOLD',
 username_display:'@GIULIAFERRI',sottotitolo:'Fotografa · Ritratti',quick_action_tipo:'link',quick_action_label:'Guarda i miei lavori',quick_action_copertina:'true',quick_action_url:'https://www.myquicktag.it/',
 email:'ciao@giuliaferri.it',bio:'Ritratti, famiglie ed eventi privati.',
 config_canali:JSON.stringify([{nome:'Instagram',url:'https://instagram.com/'},{nome:'WhatsApp',url:'https://wa.me/'},{nome:'Sito web',url:'https://example.com/'}]),
 avatar_url:'/materiali-social/sorgenti-video-natale/foto-giulia.png'})});
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale:'it-IT' });
const FA='/tmp/claude-0/e2e/node_modules/@fortawesome/fontawesome-free/';
await p.route(u=>!u.href.startsWith(B),r=>{const u=r.request().url();const m=u.match(/font-awesome\/[^/]+\/(css|webfonts)\/([^?]+)/);if(m)return r.fulfill({path:FA+m[1]+'/'+m[2]});return r.abort();});
await p.goto(B+'/tag.html?u=giuliaferri'); await p.waitForTimeout(3500);
await p.screenshot({ path: '/tmp/claude-0/natale/tagfoto.png' });
await b.close();
