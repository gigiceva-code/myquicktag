import { createRequire } from 'module';
const { chromium } = createRequire('/tmp/claude-0/e2e/node_modules/')('playwright');
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const out='/home/user/myquicktag/materiali-social/';
for(const [nome,W,H,L,T,S] of [['linkedin-copertina-profilo',1584,396,560,98,1],['linkedin-copertina-pagina',1128,191,250,30,.66]]){
 const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:2});
 await p.goto('file:///tmp/claude-0/li/banner.html');await p.evaluate(()=>document.fonts.ready);
 await p.goto(`file:///tmp/claude-0/li/banner.html#${W},${H},${L},${T},${S}`);await p.reload();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
 await p.screenshot({path:out+nome+'.png'});await p.close();}
await b.close();
