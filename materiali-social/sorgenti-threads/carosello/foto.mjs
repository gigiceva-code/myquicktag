import { createRequire } from 'module';
const { chromium } = createRequire('/tmp/claude-0/e2e/node_modules/')('playwright');
const B='http://localhost:8788';
await fetch(B+'/__seed',{method:'POST',body:JSON.stringify({stato:'attivo',digital_style:'obsidian_gold',digital_layout:'divider',data_scadenza:'2099-01-01',plan:'GOLD',
 username_system:'tuonome',username_display:'@TUONOME',sottotitolo:'Scrivi qualcosa su di te',quick_action_tipo:'link',quick_action_label:'Azione rapida',quick_action_copertina:'true',quick_action_url:'https://www.myquicktag.it/',
 email:'ciao@tuonome.it',sito_web:'https://www.myquicktag.it/',bio:'Qui racconti chi sei, cosa fai e perché scegliere te.',
 config_canali:JSON.stringify([{nome:'Instagram',url:'https://instagram.com/'},{nome:'TikTok',url:'https://tiktok.com/'},{nome:'WhatsApp',url:'https://wa.me/'}]),
 review_url:'https://www.myquicktag.it/',lead_capture_attivo:'true',pdf_url:'https://www.myquicktag.it/x.pdf',pdf_label:'Il mio portfolio',
 avatar_url:'/materiali-social/sorgenti-video-link-in-bio/foto-segnaposto.png'})});
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'it-IT'});
const FA='/tmp/claude-0/e2e/node_modules/@fortawesome/fontawesome-free/';
await p.route(u=>!u.href.startsWith(B),r=>{const u=r.request().url();const m=u.match(/font-awesome\/[^/]+\/(css|webfonts)\/([^?]+)/);if(m)return r.fulfill({path:FA+m[1]+'/'+m[2]});return r.abort();});
p.on('pageerror',e=>console.log('ERR',e.message));
const shot=async n=>{await p.waitForTimeout(1600);await p.screenshot({path:n+'.png'});};
await p.goto(B+'/tag.html?u=tuonome');await p.waitForTimeout(2500);await shot('1-copertina');
await p.click('#entrance-prompt');await shot('2-esplora');
await p.click('[aria-label="Altre opzioni"]');await shot('3-menu');
await p.keyboard.press('Escape');await p.evaluate(()=>{const m=document.getElementById('menu-tag');if(m)m.style.display='none';});
await p.evaluate(()=>apriMacroArea('network'));await shot('4-network');
await p.evaluate(()=>apriMacroArea('business'));await shot('5-business');
await p.evaluate(()=>apriMacroArea('media'));await shot('6-vetrina');
await b.close();
