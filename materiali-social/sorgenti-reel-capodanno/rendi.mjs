import { createRequire } from 'module';import fs from 'fs';import path from 'path';import { fileURLToPath } from 'url';
// node rendi.mjs            → tutti i fotogrammi in o/   |   node rendi.mjs 1,5,12.4 → prove
const D=path.dirname(fileURLToPath(import.meta.url)),{chromium}=createRequire((process.env.NODE_PATH||D+'/node_modules')+'/')('playwright');
const solo=process.argv[2],T=solo?solo.split(',').map(Number):[...Array(22*30).keys()].map(i=>i/30),W=solo?1:4;fs.mkdirSync(D+'/o',{recursive:true});
await Promise.all([...Array(W).keys()].map(async w=>{const b=await chromium.launch({args:['--allow-file-access-from-files']}),p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log(e.message));
 await p.goto('file://'+D+'/video.html');await p.evaluate(()=>prepara());for(let i=w;i<T.length;i+=W){await p.evaluate(t=>disegna(t),T[i]);await p.screenshot(solo?{path:`${D}/p-${i}.png`}:{type:'jpeg',quality:95,path:`${D}/o/${String(i).padStart(4,'0')}.jpg`})}await b.close()}));
