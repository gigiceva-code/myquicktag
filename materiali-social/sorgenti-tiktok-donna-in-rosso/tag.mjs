import { createRequire } from 'module';
const { chromium } = createRequire('/tmp/claude-0/e2e/node_modules/')('playwright');
const B='http://localhost:8788';
const canali=[['Instagram','fab fa-instagram'],['LinkedIn','fab fa-linkedin-in'],['WhatsApp','fab fa-whatsapp']].map(([n,i])=>({nome:n,url:'https://example.com/',vip:false,official:true,iconClass:i}));
await fetch(B+'/__seed',{method:'POST',body:JSON.stringify({username_system:'vittoriadelmar',stato:'attivo',data_scadenza:'2099-01-01',plan:'GOLD',
 digital_style:'obsidian_gold',digital_layout:'divider',username_display:'@VITTORIADELMAR',sottotitolo:'Direzione · Strategia',
 quick_action_tipo:'link',quick_action_label:'Fissa un incontro',quick_action_copertina:'true',quick_action_url:'https://example.com/',
 email:'esempio@example.com',bio:'Esempio.',config_canali:JSON.stringify(canali),avatar_url:'/avatar-boss-tmp.png'})});
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 390, height: 693 }, deviceScaleFactor: 1080/390, isMobile: true, hasTouch: true, locale:'it-IT' });
await p.addInitScript(()=>{window.__mqtOggi='2027-01-08';});
const FA='/tmp/claude-0/e2e/node_modules/@fortawesome/fontawesome-free/';
await p.route(u=>!u.href.startsWith(B),r=>{const u=r.request().url();const m=u.match(/font-awesome\/[^/]+\/(css|webfonts)\/([^?]+)/);if(m)return r.fulfill({path:FA+m[1]+'/'+m[2]});return r.abort();});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(B+'/tag.html?u=vittoriadelmar'); await p.waitForTimeout(4000);
await p.screenshot({ path: '/tmp/claude-0/boss/tag.png' });
const r=p.locator('#copertina-rubrica'); console.log(await r.count(), JSON.stringify(await r.first().boundingBox()));
await b.close();
