import { createRequire } from 'module';import fs from 'fs';
const S='/tmp/claude-0/s/642246738884/scratchpad',D=S+'/reel27',B='http://localhost:9720',NM=S+'/nm/node_modules',{chromium}=createRequire(NM+'/')('playwright');
let f=JSON.parse(fs.readFileSync(D+'/mqt.json'));f=f.fields||f;
const s={};for(const k of ['username_display','sottotitolo','bio','digital_style','digital_layout','quick_action_tipo','quick_action_label','quick_action_url','quick_action_copertina','live_status_color','live_status_text','config_canali'])if(f[k]!=null)s[k]=f[k];
await fetch(B+'/__seed',{method:'POST',body:JSON.stringify({...s,username_system:'myquicktagreel',avatar_url:'/mqt.png',stato:'attivo',plan:'GOLD',data_scadenza:'2099-01-01',tocco_feste:'mezzanotte'})});
fs.rmSync(D+'/tag',{recursive:true,force:true});fs.mkdirSync(D+'/tag');const b=await chromium.launch();
await Promise.all([0,1,2].map(async w=>{const c=await b.newContext({viewport:{width:390,height:800},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'it-IT'});
 await c.addInitScript(()=>{window.__mqtOggi='2026-12-31';const q=[];let fermo=false,n=0;const vero=window.requestAnimationFrame.bind(window),vc=window.cancelAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>{if(!fermo)return vero(f);q.push([++n,f]);return -n};window.cancelAnimationFrame=i=>vc(i);
  window.__ferma=()=>{fermo=true};window.__passo=ms=>{const l=q.splice(0);l.forEach(x=>x[1](ms));document.getAnimations().forEach(a=>{a.pause();a.currentTime=ms})}});
 await c.route(u=>!u.href.startsWith(B),r=>{const m=r.request().url().match(/font-awesome\/[^/]+\/(css|webfonts)\/([^?]+)/);return m?r.fulfill({path:NM+'/@fortawesome/fontawesome-free/'+m[1]+'/'+m[2]}):r.abort()});
 const p=await c.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto(B+'/tag.html?u=myquicktagreel');await p.waitForTimeout(3000);
 await p.evaluate(()=>__ferma());await p.waitForTimeout(100);await p.evaluate(()=>{mqtFeste.avvia(document.getElementById('profile-content'),'mezzanotte');__passo(1000)});
 for(let i=w;i<180;i+=3){await p.evaluate(ms=>__passo(ms),1000+8300+i*1000/30);await p.screenshot({path:`${D}/tag/${i}.jpg`,type:'jpeg',quality:94})}
 if(!w)console.log(JSON.stringify(await p.evaluate(()=>{const r=document.querySelector('.orbital-sphere').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.width*.86]})));
}));await b.close();
