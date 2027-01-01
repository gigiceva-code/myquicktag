import { createRequire } from 'module';import fs from 'fs';const {chromium}=createRequire(process.env.NODE_PATH+'/')('playwright');const b=await chromium.launch();
const cost=(f,da,a)=>{const t=fs.readFileSync(f,'utf8'),i=t.indexOf(da);return t.slice(i,t.indexOf(a,i))};
const g=n=>fs.readFileSync(`out/svg/${n}.svg`,'utf8').replace(/ width="[^"]+" height="[^"]+"/,'');
const pos=(n,x,y,w,h)=>g(n).replace('<svg ',`<svg x="${x}" y="${y}" width="${w}" height="${h||w*1.2}" preserveAspectRatio="xMidYM${h?'id':'in'} meet" `);
const M=new Function('pos',cost('esporta.mjs','const maglia=','const cap=')+';return T(0,0,1)')(pos);
const B=new Function('pos',cost('berretto.mjs','const cor=','p=await')+";return ber(0,toppa,'','')")(pos).replace(/<text[\s\S]*?<\/text>/g,'');
const L=g('completo_per-tessuto-scuro'),vb=L.match(/viewBox="(\S+) (\S+) (\S+) ([^"]+)"/).map(Number),k=80/(vb[3]-24); // 80 mm da bordo a bordo del disegno
const E=g('etichetta-cappellino-55x55mm');
const css=`@font-face{font-family:I;src:url(/i.woff2);font-weight:100 900}@page{size:210mm 297mm;margin:0}*{margin:0;box-sizing:border-box}body{font-family:I;color:#17171a}
.p{width:210mm;height:296.8mm;padding:16mm 18mm;position:relative;break-after:page;overflow:hidden}.p:last-child{break-after:auto}h1{font-size:25pt;letter-spacing:-.8pt;font-weight:650}h1 b{color:#3aa862;font-weight:inherit}.s{color:#66666d;font-size:11pt;margin-top:1.5mm}
.r{display:flex;gap:8mm;margin-top:9mm}.c{flex:1;background:#e4e4e7;border-radius:4mm;height:96mm;display:flex;align-items:center;justify-content:center}.c svg{width:100%;height:88mm}
.d{flex:1;font-size:10.5pt;line-height:1.5}.d h2{font-size:14pt;font-weight:650;margin-bottom:2mm}.d p{padding:1.6mm 0;border-top:.25mm solid #d7d7db}.d p b{display:inline-block;width:23mm;font-weight:600}
.col{display:flex;gap:6mm;margin-top:9mm}.q{flex:1;font-size:10pt;line-height:1.45}.q i{display:block;height:15mm;border-radius:2mm;margin-bottom:2mm;border:.25mm solid #cfcfd4}
.n{margin-top:8mm;font-size:10.5pt;line-height:1.5;color:#3c3c42}.v{background:#0a0a0a;border-radius:4mm;display:flex;align-items:center;justify-content:center;margin-top:7mm}.v svg{display:block}.l{font-size:11pt;margin-top:2.5mm;color:#3c3c42}`;
const h=`<style>${css}</style><div class="p"><h1>my<b>quick</b>tag</h1><div class="s">Maglietta e cappellino invernale: scheda per la produzione</div>
<div class="r"><div class="c"><svg viewBox="20 40 460 550"><defs><linearGradient id="t" x1="0" x2="1"><stop offset="0" stop-color="#0d0d0f"/><stop offset=".5" stop-color="#1c1c20"/><stop offset="1" stop-color="#0d0d0f"/></linearGradient></defs>${M}</svg></div><div class="c"><svg viewBox="30 80 440 450">${B}</svg></div></div>
<div class="r" style="margin-top:6mm"><div class="d"><h2>Maglietta</h2><p><b>Colore</b>nera</p><p><b>Posizione</b>davanti, lato cuore</p><p><b>Misura</b>8 cm di larghezza</p><p><b>Retro</b>niente</p><p><b>File</b>logo-maglietta</p></div>
<div class="d"><h2>Cappellino invernale</h2><p><b>Colore</b>nero, con risvolto</p><p><b>Posizione</b>centro del risvolto</p><p><b>Misura</b>5,5 × 5,5 cm</p><p><b>Tecnica</b>a scelta del laboratorio</p><p><b>File</b>logo-cappellino</p></div></div>
<div class="col"><div class="q"><i style="background:#50C878"></i><b>Verde</b><br>#50C878 · RGB 80, 200, 120</div><div class="q"><i style="background:#fff"></i><b>Bianco</b><br>#FFFFFF</div><div class="q"><i style="background:#0A0A0A"></i><b>Nero</b><br>#0A0A0A</div></div>
<div class="n">Il logo è uno solo: lente, nome e lineetta verde sotto il nome. Non togliere nessuna parte e non cambiare proporzioni.<br>Prima di produrre tutti i pezzi, mostrare una prova.</div></div>
<div class="p"><h1>Grandezza reale</h1><div class="s">Stampare questa pagina al 100% per controllare le misure</div>
<div class="v" style="height:98mm">${L.replace('<svg ',`<svg style="width:${(vb[3]*k).toFixed(3)}mm;height:${(vb[4]*k).toFixed(3)}mm" `)}</div><div class="l"><b>Maglietta</b>, 8 cm di larghezza</div>
<div class="v" style="height:80mm;background:#c9c9ce">${E.replace('<svg ','<svg style="width:55mm;height:55mm" ')}</div><div class="l"><b>Cappellino</b>, 5,5 × 5,5 cm</div></div>`;
const p=await b.newPage();await p.route('http://x/*',r=>r.request().url().endsWith('woff2')?r.fulfill({path:'/home/user/myquicktag/fonts/inter-latin.woff2'}):r.fulfill({contentType:'text/html; charset=utf-8',body:'<meta charset="utf-8">'+h}));
await p.goto('http://x/');await p.evaluate(()=>document.fonts.ready);await p.pdf({path:'scheda.pdf',preferCSSPageSize:true,printBackground:true});await b.close();
