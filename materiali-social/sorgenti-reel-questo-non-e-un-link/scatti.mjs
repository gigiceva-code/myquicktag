import { createRequire } from 'module';import fs from 'fs';
const S='/tmp/claude-0/s/642246738884/scratchpad',D=S+'/link',B='http://localhost:9730',NM=S+'/nm/node_modules',{chromium}=createRequire(NM+'/')('playwright');
let f=JSON.parse(fs.readFileSync(D+'/mqt.json'));f=f.fields||f;const s={...f};for(const k of ['has_password','ha_proprietario','piano_effettivo','views','data_inizio'])delete s[k];
s.username_system='mqtlink';s.avatar_url='/mqt.png';s.partners_data='[]';s.tocco_feste='nessuno';s.plan='GOLD';s.data_scadenza='2099-01-01';s.gallery_data=JSON.stringify(['interior-designer','barbiere','dj','consulente'].map(n=>'/icons/esempi/tag-'+n+'.jpg'));
await fetch(B+'/__seed',{method:'POST',body:JSON.stringify(s)});const b=await chromium.launch();
const L={copertina:null,stanze:'',bio:'identity.bio',galleria:'media.gallery',contatti:'network.contatti',video:'media.video',servizi:'business',vetrina:'media',profilo:'identity'};
await Promise.all(Object.entries(L).map(async([n,z])=>{const c=await b.newContext({viewport:{width:390,height:800},deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'it-IT',reducedMotion:'reduce'});
 await c.route(u=>!u.href.startsWith(B),r=>{const m=r.request().url().match(/font-awesome\/[^/]+\/(css|webfonts)\/([^?]+)/);return m?r.fulfill({path:NM+'/@fortawesome/fontawesome-free/'+m[1]+'/'+m[2]}):r.abort()});
 const p=await c.newPage();p.on('pageerror',e=>console.log(n,e.message));await p.goto(B+'/tag.html?u=mqtlink'+(z?'&sezione='+z:''));await p.waitForTimeout(3000);if(z===''){await p.click('#entrance-prompt');await p.waitForTimeout(2000)}
 const r=await p.evaluate(()=>{const q=document.getElementById('profile-content').getBoundingClientRect();return{x:q.x,y:q.y,width:q.width,height:q.height}});await p.screenshot({path:`${D}/${n}.png`,clip:r});}));await b.close();
