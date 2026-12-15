import { createRequire } from 'module';
const { chromium } = createRequire('/tmp/claude-0/e2e/node_modules/')('playwright');
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1080,height:1350}});
for(let i=0;i<5;i++){await p.goto('file:///tmp/claude-0/car2/slide.html#'+i);await p.reload();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
 await p.screenshot({path:`/home/user/myquicktag/materiali-social/threads-carosello-${i+1}.png`});}
await p.goto('file:///tmp/claude-0/car2/altro.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
await p.screenshot({path:'/home/user/myquicktag/materiali-social/threads-carosello-6.png'});
await b.close();
