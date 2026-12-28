// ============================================================
// TEST DELLE FUNZIONI DEL SERVER (api/) CON UN FINTO DATABASE E UN FINTO SUPABASE AUTH
// ============================================================
// Uso:   node test/api.test.mjs
// Nessuna dipendenza da installare e nessun accesso al database vero: fetch viene sostituito
// da un finto Supabase (tabella tags + funzioni SQL usate dal server + /auth/v1/user).
// Ogni riga stampa OK o FAIL; alla fine il processo esce con codice 1 se qualcosa non va.
import crypto from 'crypto';
import fs from 'fs';
process.env.SUPABASE_URL='https://fake.supabase.co'; process.env.SUPABASE_SECRET_KEY='sb_secret_x'; process.env.SESSION_SECRET='s';
delete process.env.RINNOVO_GRATUITO;
const R=new URL('../api/', import.meta.url).href;
const tabelleQP={quickpass_inviti:[],quickpass_pass:[]}; // Quick Pass (migrazione 20261029000000)
const rows=[]; const limiti=new Map(); const contatori=new Map(); const segnalazioni=[]; const emailInviate=[]; let resendGiu=false;
// Lista protetta di prova (nel database vero: tabella nomi_riservati)
const nomiProtetti=[
  {nome:'admin',tipo:'system',regola:'esatto'}, {nome:'myquicktag',tipo:'black',regola:'contiene'},
  {nome:'fuck',tipo:'black',regola:'contiene'}, {nome:'poliziadistato',tipo:'black',regola:'esatto'},
  {nome:'ferrari',tipo:'gold',regola:'esatto'}, {nome:'cocacola',tipo:'gold',regola:'esatto'}, {nome:'netflix',tipo:'gold',regola:'esatto'},
  {nome:'gianluigibuffon',tipo:'gold',regola:'esatto'}, {nome:'cristianoronaldo',tipo:'gold',regola:'esatto'}
];

// ---- Finto Supabase Auth: sessioni (JWT) → utenti ----
const sessioni=new Map(); // jwt → { id, email, email_confirmed_at }
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
let nSess=0;
function apriSessione(utente,extra={}){ const jwt=`${b64({alg:'ES256',typ:'JWT'})}.${b64({sub:utente.id,email:utente.email,n:++nSess,...extra})}.${crypto.randomBytes(16).toString('base64url')}`; sessioni.set(jwt,utente); return jwt; }
const anna={id:'11111111-1111-1111-1111-111111111111',email:'anna@esempio.it',email_confirmed_at:'2026-10-01T00:00:00Z'};
const bruno={id:'22222222-2222-2222-2222-222222222222',email:'bruno@esempio.it',email_confirmed_at:'2026-10-01T00:00:00Z'};
const nonConfermato={id:'33333333-3333-3333-3333-333333333333',email:'carla@esempio.it',email_confirmed_at:null};
let authGiu=false; const utentiExtra=[]; const accountEliminati=[];

globalThis.fetch=async (url,opt={})=>{
  const u=new URL(url); const m=opt.method||'GET';
  if(u.pathname==='/auth/v1/user'){
    if(authGiu) return new Response('{}',{status:503});
    const jwt=String(opt.headers?.Authorization||'').replace(/^Bearer /,'');
    const ut=sessioni.get(jwt); if(!ut) return new Response('{"message":"invalid JWT"}',{status:401});
    return new Response(JSON.stringify({id:ut.id,email:ut.email,email_confirmed_at:ut.email_confirmed_at}),{status:200});
  }
  if(u.hostname==='api.resend.com'){ // email delle segnalazioni (api/segnala.js)
    if(resendGiu) return new Response('{}',{status:500});
    emailInviate.push({chiave:String(opt.headers?.Authorization||''),...JSON.parse(opt.body)}); return new Response('{"id":"e1"}',{status:200}); }
  if(opt.headers.apikey!=='sb_secret_x') return new Response('{}',{status:401});
  const nomeTab=u.pathname.replace('/rest/v1/','');
  if(tabelleQP[nomeTab]){ // stesse regole della migrazione: codici unici, (invito, ordine) unico
    const T=tabelleQP[nomeTab]; const filtra=r=>[...u.searchParams].every(([k,v])=>!v.startsWith('eq.')||String(r[k])===decodeURIComponent(v.slice(3)));
    if(m==='GET'){ let out=T.filter(filtra); if(u.searchParams.get('order')==='created_at.desc') out=[...out].reverse();
      // Come il vero Supabase: al massimo 1.000 righe per lettura; con "Prefer: count=exact" il totale è in Content-Range
      const totale=out.length; const lim=u.searchParams.get('limit'); out=out.slice(0,Math.min(lim?+lim:1000,1000)); const sel=u.searchParams.get('select');
      if(sel&&sel!=='*') out=out.map(r=>Object.fromEntries(sel.split(',').map(c=>[c,r[c]??null])));
      const intest=String(opt.headers?.Prefer||'').includes('count=exact')?{'Content-Range':out.length?`0-${out.length-1}/${totale}`:`*/${totale}`}:{};
      return new Response(JSON.stringify(out),{status:200,headers:intest}); }
    if(m==='POST'){ const b=JSON.parse(opt.body); if(T.some(r=>r.codice===b.codice) || (b.ordine!=null && T.some(r=>r.invito===b.invito&&r.ordine===b.ordine))) return new Response('{"code":"23505"}',{status:409});
      const r={created_at:new Date().toISOString(),stato:nomeTab==='quickpass_pass'?'attivo':undefined,...b}; T.push(r); return new Response(JSON.stringify([r]),{status:201}); }
    if(m==='PATCH'){ const b=JSON.parse(opt.body); const t=T.filter(filtra); t.forEach(r=>Object.assign(r,b)); return new Response(JSON.stringify(t),{status:200}); }
  }
  if(u.pathname==='/rest/v1/segnalazioni' && m==='POST'){ const b=JSON.parse(opt.body);
    if(!/^[a-z0-9]{1,30}$/.test(b.tag) || !['impersonazione','marchio','offensivo','truffa','altro'].includes(b.motivo)) return new Response('{"code":"23514"}',{status:400});
    segnalazioni.push({id:crypto.randomUUID(),stato:'nuova',...b}); return new Response(null,{status:201}); }
  if(u.pathname.endsWith('/rpc/controlla_nome')){ // stessa logica di public.controlla_nome (migrazione 20261005000000)
    const b=JSON.parse(opt.body); const base=b.p_nome.toLowerCase(); const ss=base.replace(/[-_.]/g,'');
    const forme=[base, ...['i','l'].map(uno=>ss.replace(/[013457]/g,c=>({0:'o',1:uno,3:'e',4:'a',5:'s',7:'t'})[c]))];
    const trovati=nomiProtetti.filter(n=>n.attivo!==false && (n.regola==='esatto' ? forme.includes(n.nome) : forme.some(f=>f.includes(n.nome))));
    trovati.sort((x,y)=>['system','black','gold'].indexOf(x.tipo)-['system','black','gold'].indexOf(y.tipo));
    return new Response(JSON.stringify(trovati[0]?.tipo ?? null),{status:200}); }
  if(u.pathname.endsWith('/rpc/nome_assegnato_a')){ // migrazione 20261011000000
    const b=JSON.parse(opt.body); const n=nomiProtetti.find(x=>x.attivo!==false && x.regola==='esatto' && x.nome===b.p_nome.toLowerCase() && x.assegnato_a);
    return new Response(JSON.stringify(n?n.assegnato_a:null),{status:200}); }
  if(u.pathname.endsWith('/rpc/conta_evento')){ const b=JSON.parse(opt.body); if(!/^[a-z_]{1,40}$/.test(b.p_evento)) return new Response('{"code":"23514"}',{status:400});
    const g=new Date().toISOString().slice(0,10); const k=g+'|'+b.p_evento; contatori.set(k,(contatori.get(k)||0)+1); return new Response(null,{status:204}); }
  if(u.pathname.endsWith('/rpc/numeri_lancio')){ const eventi=[...contatori].map(([k,n])=>({giorno:k.split('|')[0],evento:k.split('|')[1],conteggio:n}));
    return new Response(JSON.stringify({eventi,account:[],prenotazioni:[],attivazioni:[],totali:{account:2,tag_attive:rows.filter(r=>r.stato==='attivo').length}}),{status:200}); }
  if(u.pathname.endsWith('/rpc/consuma_tentativo')){ const b=JSON.parse(opt.body); const n=(limiti.get(b.p_chiave)||0)+1; limiti.set(b.p_chiave,n); return new Response(JSON.stringify(n<=b.p_max),{status:200}); }
  if(u.pathname.endsWith('/rpc/gestisci_lead')){ const b=JSON.parse(opt.body); const r=rows.find(x=>x.username_system===b.p_username); if(!r) return new Response('null',{status:200});
    let l=JSON.parse(r.lead_capture_leads||'[]');
    if(b.p_azione==='visti') l=l.map(e=>({...e,visto:true}));
    else if(b.p_azione==='richiamato') l=l.map(e=>e.id===b.p_id?{...e,richiamato:b.p_valore,visto:true}:e);
    else if(b.p_azione==='elimina') l=l.filter(e=>e.id!==b.p_id);
    r.lead_capture_leads=JSON.stringify(l); return new Response(JSON.stringify(r.lead_capture_leads),{status:200}); }
  if(u.pathname.endsWith('/rpc/email_del_proprietario')){ const b=JSON.parse(opt.body); const ut=[anna,bruno,nonConfermato,...utentiExtra].find(x=>x.id===b.p_id&&x.email_confirmed_at); return new Response(JSON.stringify(ut?ut.email:null),{status:200}); }
  // Cancellazione (migrazione 20261126000000): stessa logica delle funzioni SQL
  if(u.pathname.endsWith('/rpc/elimina_tag_account')){ const b=JSON.parse(opt.body); const i=rows.findIndex(x=>x.username_system===b.p_tag&&x.proprietario_id===b.p_utente); if(i<0) return new Response('false',{status:200});
    for(const t of Object.values(tabelleQP)) for(let k=t.length-1;k>=0;k--) if(t[k].tag===b.p_tag) t.splice(k,1); rows.splice(i,1); return new Response('true',{status:200}); }
  if(u.pathname.endsWith('/rpc/elimina_account')){ const b=JSON.parse(opt.body); const mie=rows.filter(x=>x.proprietario_id===b.p_utente).map(x=>x.username_system);
    for(const t of Object.values(tabelleQP)) for(let k=t.length-1;k>=0;k--) if(mie.includes(t[k].tag)) t.splice(k,1);
    for(let k=rows.length-1;k>=0;k--) if(rows[k].proprietario_id===b.p_utente) rows.splice(k,1);
    for(const [j,ut] of sessioni) if(ut.id===b.p_utente) sessioni.delete(j); accountEliminati.push(b.p_utente); return new Response(String(mie.length),{status:200}); }
  if(u.pathname.includes('/rpc/')){ const b=JSON.parse(opt.body); const r=rows.find(x=>x.username_system===b.p_username); if(!r) return new Response('null',{status:200});
    const campo=u.pathname.endsWith('aggiungi_lead')?'lead_capture_leads':'analytics_log'; const voce=b.p_lead||b.p_click; const lista=JSON.parse(r[campo]||'[]'); lista.unshift(voce); r[campo]=JSON.stringify(lista); return new Response('true',{status:200}); }
  const f=(r)=>{for(const [k,v] of u.searchParams){ if(v.startsWith('eq.')&&String(r[k])!==decodeURIComponent(v.slice(3)))return false; if(v==='is.null'&&r[k]!=null)return false; if(v==='not.is.null'&&r[k]==null)return false;
    if(v.startsWith('lt.')&&!(r[k]!=null&&String(r[k])<decodeURIComponent(v.slice(3))))return false; if(v.startsWith('gt.')&&!(r[k]!=null&&String(r[k])>decodeURIComponent(v.slice(3))))return false;}return true;};
  if(m==='GET'){ let out=rows.filter(f); const sel=u.searchParams.get('select'); if(sel!=='*') out=out.map(r=>Object.fromEntries(sel.split(',').map(c=>[c,r[c]??null]))); return new Response(JSON.stringify(out),{status:200}); }
  if(m==='POST'){ const b=JSON.parse(opt.body); if(!/^[a-z0-9]{1,30}$/.test(b.username_system)) return new Response('{"code":"23514"}',{status:400}); if(rows.some(r=>r.username_system===b.username_system)) return new Response('{"code":"23505"}',{status:409}); const r={id:crypto.randomUUID(),created_at:new Date().toISOString().replace('Z','123+00:00'),views:0,password:null,draft_json:null,proprietario_id:null,...b}; rows.push(r); return new Response(JSON.stringify([r]),{status:201}); }
  if(m==='PATCH'){ const b=JSON.parse(opt.body); const toccate=rows.filter(f); toccate.forEach(r=>Object.assign(r,b)); return String(opt.headers.Prefer||'').includes('representation') ? new Response(JSON.stringify(toccate),{status:200}) : new Response(null,{status:204}); }
  if(m==='DELETE'){ for(let i=rows.length-1;i>=0;i--) if(f(rows[i])) rows.splice(i,1); return new Response(null,{status:204}); }
};
function res(){ const o={code:0,body:null,h:{}}; o.status=c=>{o.code=c;return o}; o.json=b=>{o.body=b;return o}; o.send=b=>{o.body=b;return o}; o.setHeader=(k,v)=>o.h[k]=v; return o;}
let ipN=0;
const call=async(f,req)=>{const m=await import(R+f); const r=res(); await m.default({query:{},...req,headers:{'x-forwarded-for':req.ip||('10.0.0.'+(++ipN%250)),'user-agent':'Mozilla/5.0 (Linux; Android 14) Mobile Safari',...(req.headers||{})}},r); return r;};
const conSessione=jwt=>({authorization:'Bearer '+jwt});
const ok=(c,msg)=>{console.log((c?'OK  ':'FAIL')+' '+msg); if(!c) process.exitCode=1;};
const riga=nome=>rows.find(x=>x.username_system===nome);

const jwtAnna=apriSessione(anna), jwtBruno=apriSessione(bruno), jwtCarla=apriSessione(nonConfermato);

// ============================================================
// 1. PRENOTAZIONE (senza account) E ATTIVAZIONE CON ACCOUNT
// ============================================================
let r=await call('check-and-create.js',{method:'POST',body:{tag:'@Prova'}});
ok(r.code===200 && r.body.sessionToken && r.body.username==='prova' && r.body.proprietario===false,'prenotazione senza account: ricevuta, nessun proprietario');
const ric=r.body.sessionToken;
ok(riga('prova').proprietario_id===null,'tag in attesa senza proprietario');
r=await call('check-and-create.js',{method:'POST',body:{tag:'prova'}});
ok(r.code===400 && /riservato/.test(r.body.message),'seconda prenotazione bloccata 24h');
r=await call('get-profile.js',{query:{u:'prova'}});
ok(r.code===200 && r.body.fields.stato==='in attesa' && r.body.reservation_expires_at && r.body.fields.has_password===false && !('password' in r.body.fields) && !('proprietario_id' in r.body.fields),'get-profile in attesa (niente password né proprietario)');
r=await call('update-profile.js',{method:'POST',body:{username_system:'prova',draft_json:JSON.stringify({bio:'ciao',username_display:'@Prova'}),sessionToken:ric}});
ok(r.code===200 && !riga('prova').bio,'con la ricevuta si salva la bozza (resta privata)');
r=await call('get-profile.js',{query:{u:'prova',token:ric}});
ok(r.body.fields.draft_json && !r.body.fields.sei_proprietario,'con la ricevuta si rilegge la propria bozza');
r=await call('update-profile.js',{method:'POST',body:{username_system:'prova',stato:'attivo',sessionToken:ric}});
ok(r.code===401 && r.body.serve_account && riga('prova').stato==='in attesa','attivazione senza account rifiutata (serve un account)');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtCarla),body:{username_system:'prova',stato:'attivo',sessionToken:ric}});
ok(r.code===401 && riga('prova').stato==='in attesa','attivazione con account NON verificato rifiutata');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',stato:'attivo',password:'a'.repeat(64),proprietario_id:bruno.id,sessionToken:ric}});
const p=riga('prova');
ok(r.code===200 && r.body.action==='activated' && r.body.data_scadenza===p.data_scadenza && p.stato==='attivo' && p.proprietario_id===anna.id,'attivazione: ricevuta + account verificato → attiva e di proprietà dell\'account');
ok(p.bio==='ciao' && p.username_display==='@Prova' && p.draft_json==='','attivazione: la bozza diventa la tag pubblica');
ok(p.email_benvenuto_il && p.promemoria_in_attesa===true && !JSON.stringify(p).includes('anna@esempio.it'),'attivazione: benvenuto registrato, promemoria in attesa, nessuna email dell\'account nella tag');
ok(p.data_inizio && p.data_scadenza && !p.password,'attivazione: date scritte dal server, nessuna password salvata nella tag');
r=await call('update-profile.js',{method:'POST',body:{username_system:'prova',bio:'hack',sessionToken:ric}});
ok(r.code===401 && riga('prova').bio==='ciao','dopo l\'attivazione la ricevuta non vale più');
r=await call('update-profile.js',{method:'POST',body:{username_system:'prova',bio:'hack'}});
ok(r.code===401,'scrittura senza sessione rifiutata');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtBruno),body:{username_system:'prova',bio:'hack'}});
ok(r.code===401 && riga('prova').bio==='ciao','un altro account non può modificare la tag');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',bio:'nuova bio',proprietario_id:bruno.id}});
ok(r.code===200 && riga('prova').bio==='nuova bio' && riga('prova').proprietario_id===anna.id,'il proprietario salva; proprietario_id dal browser ignorato');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',sottotitolo:'  Pizzeria   napoletana · Torino '+'x'.repeat(80)}});
ok(r.code===200 && riga('prova').sottotitolo.startsWith('Pizzeria napoletana · Torino') && riga('prova').sottotitolo.length===60,'riga sotto il nome: spazi ripuliti, massimo 60 caratteri');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',sottotitolo:''}});
ok(r.code===200 && riga('prova').sottotitolo==null,'riga sotto il nome: si può cancellare');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',quickpass_premio_a:'Un caffè',quickpass_premio_b:'Un dolce'}});
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',bio:'',quickpass_premio_a:'',quickpass_premio_b:'',digital_style:'',username_display:''}});
ok(r.code===200 && riga('prova').bio==null && riga('prova').quickpass_premio_a==null && riga('prova').quickpass_premio_b==null && riga('prova').username_display==='@Prova','Elimina: bio e QuickGift svuotati davvero; nome e stile vuoti ignorati');
for (const [inviato, atteso] of [['titanium','titanium'],['TITANIUM','titanium'],['Obsidian Gold','obsidian_gold'],['satin_rose','satin_rose'],['emerald','emerald'],['black','black_dna']]) {
  r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',digital_style:inviato}});
  ok(r.code===200 && riga('prova').digital_style===atteso,`stile "${inviato}" salvato come "${atteso}" (lo stesso nome dell'editor e della tag)`);
}
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',digital_style:'<script>'}});
ok(riga('prova').digital_style==='black_dna','stile sconosciuto ignorato');
r=await call('update-profile.js',{method:'POST',body:{username_system:'prova',bio:'x',sessionToken:jwtAnna}});
ok(r.code===200,'sessione accettata anche nel campo sessionToken (pagine esistenti)');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'nessuno',bio:'x'}});
ok(r.code===404,'tag inesistente');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',stato:'in attesa'}});
ok(riga('prova').stato==='attivo','una tag attiva non può tornare "in attesa" dal browser');

// get-profile: visitatore, proprietario, altro account
rows.find(x=>x.username_system==='prova').pocket_cloud='[{"username":"x"}]';
r=await call('get-profile.js',{query:{u:'prova'}});
ok(r.body.fields.bio==='x' && !('pocket_cloud' in r.body.fields) && !r.body.fields.sei_proprietario && r.body.fields.has_password===true,'visitatore: contenuti pubblici, niente campi privati');
r=await call('get-profile.js',{query:{u:'prova',token:jwtAnna}});
ok(r.body.fields.pocket_cloud && r.body.fields.sei_proprietario===true && !('proprietario_id' in r.body.fields),'proprietario: vede i campi privati (non l\'id dell\'account)');
r=await call('get-profile.js',{query:{u:'prova',token:jwtBruno}});
ok(!('pocket_cloud' in r.body.fields) && !r.body.fields.sei_proprietario,'altro account: come un visitatore');

// Sessione chiusa (uscita / cambio o recupero password su Supabase): non vale più
const jwtAnna2=apriSessione(anna); sessioni.delete(jwtAnna2);
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna2),body:{username_system:'prova',bio:'revocata'}});
ok(r.code===401 && riga('prova').bio!=='revocata','sessione revocata rifiutata su update-profile');
r=await call('get-profile.js',{query:{u:'prova',token:jwtAnna2}});
ok(!r.body.fields.sei_proprietario,'sessione revocata rifiutata su get-profile');
r=await call('account.js',{method:'POST',headers:conSessione(jwtAnna2),body:{azione:'mie-tag'}});
ok(r.code===401,'sessione revocata rifiutata su account');
authGiu=true; const ceG=console.error; console.error=()=>{};
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',bio:'senza verifica'}});
console.error=ceG; authGiu=false;
ok(r.code===500 && riga('prova').bio!=='senza verifica','Supabase Auth non raggiungibile: nessuna scrittura (niente via libera)');

// Riciclo prenotazione scaduta, tag attiva occupata
rows.push({id:'old',username_system:'vecchia',stato:'in attesa',created_at:new Date(Date.now()-25*3600e3).toISOString()});
r=await call('check-and-create.js',{method:'POST',body:{tag:'vecchia'}});
ok(r.code===200 && rows.filter(x=>x.username_system==='vecchia').length===1 && !rows.some(x=>x.id==='old'),'riciclo prenotazione >24h');
r=await call('check-and-create.js',{method:'POST',body:{tag:'prova'}});
ok(r.code===400 && /occupato/.test(r.body.message),'tag attiva occupata');
// Ricevuta scaduta
const exp=Date.now()-1000; const firmaVecchia=crypto.createHmac('sha256','s').update(`vecchia.${exp}`).digest('hex');
r=await call('update-profile.js',{method:'POST',body:{username_system:'vecchia',bio:'x',sessionToken:`vecchia.${exp}.${firmaVecchia}`}});
ok(r.code===401,'ricevuta scaduta rifiutata');

// ============================================================
// 2. MULTI-TAG: un account, più tag
// ============================================================
// Una tag gratuita per account (19/11/2026): Anna ha già @prova attiva
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtAnna),body:{tag:'annabar'}});
ok(r.code===403 && r.body.codice==='limite_tag' && /una tag gratuita/.test(r.body.message) && !riga('annabar'),'limite: con una tag attiva non se ne prenota un\'altra dentro l\'account');
r=await call('account.js',{method:'POST',headers:conSessione(jwtAnna),body:{azione:'mie-tag'}});
ok(r.code===200 && r.body.puo_aggiungere===false,'limite: la dashboard sa che non si può aggiungere una tag');
// Eccezione decisa dal titolare (TAG_ILLIMITATE_EMAIL): Anna può avere più tag
process.env.TAG_ILLIMITATE_EMAIL=anna.email;
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtAnna),body:{tag:'annabar'}});
ok(r.code===200 && r.body.proprietario===true && riga('annabar').proprietario_id===anna.id,'seconda tag prenotata dentro l\'account: è già dell\'account');
r=await call('update-profile.js',{method:'POST',body:{username_system:'annabar',bio:'x',sessionToken:r.body.sessionToken}});
ok(r.code===401,'tag in attesa con proprietario: la sola ricevuta non basta');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'annabar',draft_json:JSON.stringify({bio:'Bar di Anna'})}});
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'annabar',stato:'attivo'}});
ok(r.code===200 && riga('annabar').stato==='attivo' && riga('annabar').bio==='Bar di Anna','seconda tag attivata dal proprietario (bozza pubblicata)');
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtCarla),body:{tag:'carlanome'}});
ok(r.code===401 && !riga('carlanome'),'prenotazione con sessione non valida/non verificata: si chiede di riaccedere');
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtBruno),body:{tag:'brunoshop'}});
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtBruno),body:{username_system:'brunoshop',stato:'attivo'}});
ok(riga('brunoshop').proprietario_id===bruno.id && riga('brunoshop').stato==='attivo','un altro account ha la sua tag');
// Limite anche all'attivazione: prenotazione senza account, poi attivazione con un account che ha già una tag attiva
r=await call('check-and-create.js',{method:'POST',body:{tag:'brunodue'}});
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtBruno),body:{username_system:'brunodue',stato:'attivo',sessionToken:r.body.sessionToken}});
ok(r.code===403 && r.body.codice==='limite_tag' && riga('brunodue').stato==='in attesa' && !riga('brunodue').proprietario_id,'limite: la seconda tag non si attiva con un account che ne ha già una');
process.env.TAG_ILLIMITATE_EMAIL=anna.email+','+bruno.email; // da qui le prove dei nomi assegnati usano account con più tag
r=await call('account.js',{method:'POST',headers:conSessione(jwtAnna),body:{azione:'mie-tag'}});
const nomiAnna=(r.body.tags||[]).map(t=>t.username_system).sort().join();
ok(r.code===200 && nomiAnna==='annabar,prova','dashboard di Anna: le sue due tag e nessun\'altra');
ok(r.body.tags.every(t=>t.stato==='attivo' && t.abbonamento && t.abbonamento.fase==='attiva') && !JSON.stringify(r.body).includes('draft_json') && !JSON.stringify(r.body).includes('proprietario_id'),'dashboard: stato e scadenza, nessun dato interno');
r=await call('account.js',{method:'POST',headers:conSessione(jwtBruno),body:{azione:'mie-tag'}});
ok(r.body.tags.map(t=>t.username_system).join()==='brunoshop','dashboard di Bruno: solo la sua tag');
r=await call('account.js',{method:'POST',body:{azione:'mie-tag'}});
ok(r.code===401,'dashboard senza sessione rifiutata');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'annabar',bio:'solo annabar'}});
ok(riga('annabar').bio==='solo annabar' && riga('prova').bio!=='solo annabar','le modifiche a una tag non toccano l\'altra');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'brunoshop',bio:'hack'}});
ok(r.code===401 && riga('brunoshop').bio!=='hack','un account non modifica la tag di un altro');

// Attivazione concorrente della stessa tag da due account: ne vince uno
r=await call('check-and-create.js',{method:'POST',body:{tag:'contesa'}});
const ricC=r.body.sessionToken;
const [a1,a2]=await Promise.all([
  call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'contesa',stato:'attivo',sessionToken:ricC}}),
  call('update-profile.js',{method:'POST',headers:conSessione(jwtBruno),body:{username_system:'contesa',stato:'attivo',sessionToken:ricC}})]);
ok([a1.code,a2.code].filter(c=>c===200).length===1 && [anna.id,bruno.id].includes(riga('contesa').proprietario_id),'stessa ricevuta usata da due account insieme: un solo proprietario');

// ============================================================
// 4. CONTATTI DEL VASETTO, CLICK, CAMPI PRIVATI
// ============================================================
riga('prova').lead_capture_attivo='true';
r=await call('add-lead.js',{method:'POST',body:{u:'prova',nome:'<img src=x onerror=alert(1)>Mario',contatto:'333 1234567'}});
ok(r.code===200 && JSON.parse(riga('prova').lead_capture_leads)[0].contatto==='333 1234567','add-lead aggiunge il contatto');
r=await call('add-lead.js',{method:'POST',body:{u:'prova',nome:'Lucia',contatto:'lucia@x.it'}});
ok(JSON.parse(riga('prova').lead_capture_leads).length===2 && JSON.parse(riga('prova').lead_capture_leads)[0].nome==='Lucia','secondo contatto in cima, il primo resta');
r=await call('add-lead.js',{method:'POST',body:{u:'prova',nome:'X',contatto:''}});
ok(r.code===400,'contatto vuoto rifiutato');
r=await call('add-lead.js',{method:'POST',body:{u:'nessuno',nome:'X',contatto:'1'}});
ok(r.code===404,'add-lead su tag inesistente');
riga('prova').lead_capture_attivo='false';
r=await call('add-lead.js',{method:'POST',body:{u:'prova',nome:'X',contatto:'1'}});
ok(r.code===404,'add-lead con raccolta spenta rifiutato'); riga('prova').lead_capture_attivo='true';
r=await call('track-click.js',{method:'POST',body:{u:'prova',sezione:'BIO<script>'}});
const log=JSON.parse(riga('prova').analytics_log); ok(r.code===200 && log[0].sezione==='BIOscript' && log[0].timestamp,'track-click registra (sezione ripulita)');
r=await call('track-view.js',{method:'POST',query:{u:'prova'},headers:{'user-agent':'iPhone','x-vercel-ip-city':'Milano','x-vercel-ip-country':'IT'}});
ok(r.code===200 && riga('prova').views===1 && JSON.parse(riga('prova').analytics_data).geo['Milano, IT']===1,'track-view');
for(let i=0;i<12;i++) r=await call('track-view.js',{method:'POST',ip:'6.6.6.6',query:{u:'prova'}});
ok(r.code===200 && r.body.contata===false && riga('prova').views===11,'track-view: oltre 10 visite in un\'ora dallo stesso IP non si contano (senza errori)');
r=await call('track-view.js',{method:'POST',ip:'6.6.6.7',query:{u:'prova'}});
ok(riga('prova').views===12,'track-view: un altro IP si conta ancora');
const logPrima=riga('prova').analytics_log, clickPrima=JSON.parse(logPrima).length;
for(let i=0;i<62;i++) r=await call('track-click.js',{method:'POST',ip:'6.6.6.8',body:{u:'prova',sezione:'BIO'}});
ok(r.code===200 && r.body.contato===false && JSON.parse(riga('prova').analytics_log).length===clickPrima+60,'track-click: oltre 60 click in un\'ora dallo stesso IP non si contano (senza errori)');
riga('prova').analytics_log=logPrima;
r=await call('get-profile.js',{query:{u:'prova'}});
ok(!('lead_capture_leads' in r.body.fields) && !('analytics_log' in r.body.fields) && !('analytics_data' in r.body.fields) && !('pocket_cloud' in r.body.fields),'visitatore: niente contatti, statistiche, Pocket');
r=await call('account.js',{method:'POST',headers:conSessione(jwtAnna),body:{azione:'mie-tag'}});
ok(r.body.tags.find(t=>t.username_system==='prova').contatti_nuovi===2,'dashboard: numero di contatti nuovi per tag');
r=await call('update-profile.js',{method:'POST',body:{username_system:'prova',lead_capture_leads:'[]'}});
ok(r.code===401 && JSON.parse(riga('prova').lead_capture_leads).length===2,'anonimo non può cancellare i contatti');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',lead_capture_leads:'[]',analytics_log:'[]',bio:'nuova'}});
ok(r.code===200 && JSON.parse(riga('prova').lead_capture_leads).length===2 && JSON.parse(riga('prova').analytics_log).length===1 && riga('prova').bio==='nuova','proprietario salva: contatti e statistiche non vengono sovrascritti');
let l0=JSON.parse(riga('prova').lead_capture_leads);
ok(l0[0].id && l0[0].visto===false && l0[0].richiamato===false && l0[0].ts,'nuovo contatto: id, nuovo, non richiamato');
r=await call('leads.js',{method:'POST',body:{u:'prova',azione:'visti'}});
ok(r.code===401,'leads senza sessione rifiutato');
r=await call('leads.js',{method:'POST',headers:conSessione(jwtBruno),body:{u:'prova',azione:'visti'}});
ok(r.code===401,'leads: un altro account non vede né tocca i contatti');
r=await call('leads.js',{method:'POST',body:{u:'prova',sessionToken:jwtAnna,azione:'boh'}});
ok(r.code===400,'azione non valida rifiutata');
r=await call('leads.js',{method:'POST',body:{u:'prova',sessionToken:jwtAnna,azione:'visti'}});
ok(r.code===200 && r.body.leads.every(x=>x.visto===true),'segna tutti visti');
r=await call('leads.js',{method:'POST',headers:conSessione(jwtAnna),body:{u:'prova',azione:'richiamato',id:l0[0].id,valore:true}});
ok(r.body.leads.find(x=>x.id===l0[0].id).richiamato===true,'segna come richiamato');
r=await call('leads.js',{method:'POST',headers:conSessione(jwtAnna),body:{u:'prova',azione:'elimina',id:l0[0].id}});
ok(r.code===200 && r.body.leads.length===l0.length-1 && !r.body.leads.some(x=>x.id===l0[0].id),'elimina contatto');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',bio:'<img src=x onerror=alert(1)> Un\'azienda',sito_web:'javascript:alert(1)',config_canali:JSON.stringify([{nome:'IG',url:'javascript:x'}]),username_display:'@ALTRONOME'}});
ok(riga('prova').bio==="‹img src=x onerror=alert(1)› Un'azienda" && !riga('prova').sito_web && JSON.parse(riga('prova').config_canali)[0].url==='','salvataggio: testi ripuliti, link javascript svuotati, apostrofi tenuti');
ok(riga('prova').username_display!=='@ALTRONOME','nome mostrato diverso dal nome della tag rifiutato');

// ============================================================
// 5. LIMITI AI TENTATIVI
// ============================================================
let ultimo;
for (let i=0;i<4;i++) ultimo=await call('add-lead.js',{method:'POST',ip:'8.8.8.8',body:{u:'prova',nome:'X',contatto:'1'+i}});
ok(ultimo.code===429,'vasetto: il 4° contatto in 10 minuti dallo stesso IP è bloccato');
for (let i=0;i<11;i++) ultimo=await call('check-and-create.js',{method:'POST',ip:'7.7.7.7',body:{tag:'nome'+i}});
ok(ultimo.code===429,'prenotazioni: l\'11° nome in un\'ora dallo stesso IP è bloccato');

// ============================================================
// 6. NOMI PROTETTI: black list, gold list, forma canonica, nomi assegnati
// ============================================================
r=await call('check-and-create.js',{method:'POST',body:{tag:'admin'}});
ok(r.code===400 && r.body.codice==='riservato' && !riga('admin'),'black list: "admin" non prenotabile via API');
r=await call('check-and-create.js',{method:'POST',body:{tag:'ferrari'}});
ok(r.code===400 && r.body.codice==='su_richiesta' && r.body.email==='vip@myquicktag.it' && !riga('ferrari'),'gold list: "ferrari" non prenotabile via API, con l\'indirizzo per la richiesta');
r=await call('check-and-create.js',{method:'POST',body:{tag:'ab'}});
ok(r.code===400 && r.body.codice==='su_richiesta','nomi sotto i 3 caratteri solo su richiesta');
r=await call('check-and-create.js',{method:'POST',body:{tag:'adm1n'}});
ok(r.code===400 && r.body.codice==='riservato','variante "adm1n" riconosciuta come riservata (dal database)');
r=await call('check-and-create.js',{method:'POST',body:{tag:'myquicktag-assistenza'}});
ok(r.code===400 && r.body.codice==='riservato','"myquicktag-assistenza" bloccato (regola contiene)');
for (const v of ['account','accesso','dashboard','recupero']) {
  r=await call('check-and-create.js',{method:'POST',body:{tag:v}});
  ok(r.code===400 && r.body.codice==='riservato','nome di una pagina del sito bloccato dal codice: '+v);
}
const { formaCanonica, nomeTag } = await import(new URL('../lib/nome-canonico.js', import.meta.url).href);
ok(['Cristiano Ronaldo','cristiano-ronaldo','cristiáno_ronaldo','CRISTIANORONALDO','@Cristiano.Ronaldo'].every(v=>formaCanonica(v).nome==='cristianoronaldo'),'forma canonica: maiuscole, spazi, trattini, underscore, punti e accenti → "cristianoronaldo"');
ok(formaCanonica('Cristiáno').nome==='cristiano','accento: "Cristiáno" → "cristiano"');
ok(formaCanonica('mario1').nome==='mario1' && formaCanonica('marioi').nome==='marioi','"mario1" e "marioi" restano nomi diversi (niente leetspeak per l\'unicità)');
ok(formaCanonica('mario!').errore && formaCanonica('mario🔥').errore && formaCanonica('a'.repeat(31)).errore && formaCanonica('ß').errore,'simboli, emoji, oltre 30 caratteri: rifiutati (non cancellati in silenzio)');
ok(nomeTag('@Mario-') === 'mario','ricerca di una tag esistente con la stessa forma canonica');
r=await call('check-and-create.js',{method:'POST',body:{tag:'mario!'}});
ok(r.code===400 && r.body.codice==='non_valido' && !rows.some(x=>x.username_system.startsWith('mario')),'API: nome con simboli rifiutato, nessuna tag creata');
r=await call('check-and-create.js',{method:'POST',body:{tag:'Mario'}});
ok(r.code===200 && r.body.username==='mario','API: "Mario" prenotato come "mario"');
for (const v of ['mario','@MARIO','mario-','mario_','ma.rio']) {
  r=await call('check-and-create.js',{method:'POST',body:{tag:v}});
  ok(r.code===400 && rows.filter(x=>x.username_system==='mario').length===1,`unicità: "${v}" non diventa una seconda tag`);
}
r=await call('check-and-create.js',{method:'POST',body:{tag:'mario1'}});
ok(r.code===200 && r.body.username==='mario1','"mario1" è una tag diversa da "mario" e si prenota');
r=await call('check-and-create.js',{method:'POST',body:{tag:'marioi'}});
ok(r.code===200 && r.body.username==='marioi','"marioi" si prenota anche se esiste "mario1"');
for (const v of ['cocacola','coca-cola','coca_cola','CocaCola','Coca Cola','netflix','netf1ix','NETFL1X','gianluigibuffon','gianluigi-buffon','Gianluigi Buffon','cristianoronaldo','cristiano-ronaldo','cristiáno_ronaldo']) {
  r=await call('check-and-create.js',{method:'POST',body:{tag:v}});
  ok(r.code===400 && r.body.codice==='su_richiesta' && r.body.email==='vip@myquicktag.it','gold via API: "'+v+'" bloccato, si richiede via email');
}
ok(!rows.some(x=>/cocacola|netflix|netfiix|buffon|ronaldo/.test(x.username_system)),'nessuna tag gold creata');
for (const v of ['poliziadistato','Polizia-di-Stato','p0l1z1ad1stat0','fuck','FuckYou','f-u-c-k','super_fuck_99','myquicktag-assistenza','admin','Admin','ADM1N']) {
  r=await call('check-and-create.js',{method:'POST',body:{tag:v}});
  ok(r.code===400 && r.body.codice==='riservato' && !r.body.email,'black/system via API: "'+v+'" riservato');
}
r=await call('check-and-create.js',{method:'POST',body:{tag:'fuchsia'}});
ok(r.code===200,'regola "contiene" non blocca nomi normali ("fuchsia" con "fuck" in lista)');
r=await call('check-and-create.js',{method:'POST',body:{tag:'ferrarista'}});
ok(r.code===200,'regola "esatto" non blocca i nomi più lunghi ("ferrarista" con "ferrari" gold)');
r=await call('check-and-create.js',{method:'POST',body:{tag:'armando'}});
ok(r.code===200,'nome comune non in lista ("armando") libero');
const [p1,p2]=await Promise.all([call('check-and-create.js',{method:'POST',body:{tag:'gara-nome'}}),call('check-and-create.js',{method:'POST',body:{tag:'Gara_Nome'}})]);
ok([p1.code,p2.code].sort().join()==='200,400' && rows.filter(x=>x.username_system==='garanome').length===1,'prenotazioni simultanee di "gara-nome" e "Gara_Nome": una sola riesce');

// Tag Gold regalate: nome assegnato all'email della persona (nomi_riservati.assegnato_a)
nomiProtetti.push({nome:'barsport',tipo:'gold',regola:'esatto',assegnato_a:'bruno@esempio.it'});
r=await call('check-and-create.js',{method:'POST',body:{tag:'Bar Sport'}});
ok(r.code===400 && r.body.codice==='su_richiesta' && !riga('barsport'),'nome assegnato: senza account resta protetto');
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtAnna),body:{tag:'barsport'}});
ok(r.code===400 && r.body.codice==='su_richiesta' && !riga('barsport'),'nome assegnato: un altro account non lo prende');
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtBruno),body:{tag:'barsport'}});
ok(r.code===200 && riga('barsport').proprietario_id===bruno.id,'nome assegnato: l\'account con quell\'email lo prenota e ne è proprietario');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtBruno),body:{username_system:'barsport',stato:'attivo'}});
ok(r.code===200 && riga('barsport').stato==='attivo','nome assegnato: attivazione riuscita (controllo ripetuto all\'attivazione)');
nomiProtetti.push({nome:'zz',tipo:'gold',regola:'esatto',assegnato_a:'anna@esempio.it'});
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtAnna),body:{tag:'zz'}});
ok(r.code===200 && riga('zz').proprietario_id===anna.id,'nome corto assegnato a una persona: prenotabile solo da lei');

// Nome "black" assegnato a una persona (es. @myquicktag al titolare del sito): solo lei, gli altri nomi simili restano bloccati
nomiProtetti.push({nome:'brandx',tipo:'black',regola:'contiene'},{nome:'mybrandx',tipo:'black',regola:'esatto',assegnato_a:'bruno@esempio.it'});
r=await call('check-and-create.js',{method:'POST',body:{tag:'mybrandx'}});
ok(r.code===400 && r.body.codice==='riservato' && !riga('mybrandx'),'nome black assegnato: senza account resta riservato');
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtAnna),body:{tag:'mybrandx'}});
ok(r.code===400 && r.body.codice==='riservato' && !riga('mybrandx'),'nome black assegnato: un altro account non lo prende');
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtBruno),body:{tag:'mybrandxofficial'}});
ok(r.code===400 && r.body.codice==='riservato','nome black assegnato: i nomi simili restano bloccati anche per lui');
r=await call('check-and-create.js',{method:'POST',headers:conSessione(jwtBruno),body:{tag:'mybrandx'}});
ok(r.code===200 && riga('mybrandx').proprietario_id===bruno.id,'nome black assegnato: l\'account con quell\'email lo prenota');

// Nome libero prenotato, poi messo in lista: l'attivazione viene bloccata (la tag non si cancella)
r=await call('check-and-create.js',{method:'POST',body:{tag:'futurobrand'}});
const tokFuturo=r.body.sessionToken;
nomiProtetti.push({nome:'futurobrand',tipo:'gold',regola:'esatto'});
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'futurobrand',stato:'attivo',sessionToken:tokFuturo}});
ok(r.code===403 && r.body.codice==='su_richiesta' && riga('futurobrand').stato==='in attesa' && !riga('futurobrand').proprietario_id,'nome messo in lista dopo la prenotazione: attivazione bloccata, tag non cancellata');
nomiProtetti.find(n=>n.nome==='futurobrand').assegnato_a='anna@esempio.it';
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'futurobrand',stato:'attivo',sessionToken:tokFuturo}});
ok(r.code===200 && riga('futurobrand').stato==='attivo' && riga('futurobrand').proprietario_id===anna.id,'assegnato all\'email del titolare verificato: attivazione consentita');

// username_system e nome mostrato
const tokMario=(await call('check-and-create.js',{method:'POST',body:{tag:'mariobis'}})).body.sessionToken;
r=await call('update-profile.js',{method:'POST',body:{username_system:'mariobis',sessionToken:tokMario,draft_json:'{}',username_system_nuovo:'cocacola'}});
ok(riga('mariobis') && !riga('cocacola'),'username_system non modificabile');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'cocacola',sessionToken:tokMario,stato:'attivo'}});
ok(r.code===404 && !riga('cocacola'),'la ricevuta di un\'altra tag non apre un nome protetto');
r=await call('update-profile.js',{method:'POST',body:{username_system:'mariobis',sessionToken:tokMario,username_display:'@COCA COLA'}});
ok(riga('mariobis').username_display===undefined,'il nome mostrato non può essere un altro nome');
r=await call('update-profile.js',{method:'POST',body:{username_system:'mariobis',sessionToken:tokMario,username_display:'@Mario Bis'}});
ok(riga('mariobis').username_display==='@Mario Bis','il nome mostrato può avere spazi e maiuscole');

// Database non raggiungibile durante il controllo: nessuna tag creata
const fetchVero=globalThis.fetch;
globalThis.fetch=async (url,opt)=>String(url).includes('controlla_nome') ? new Response('boom',{status:500}) : fetchVero(url,opt);
const ceN=console.error; console.error=()=>{};
r=await call('check-and-create.js',{method:'POST',body:{tag:'guastodb'}});
console.error=ceN; globalThis.fetch=fetchVero;
ok(r.code===500 && !riga('guastodb'),'controllo nomi non disponibile: la prenotazione si ferma');

// ============================================================
// 7. BOZZE: pubblicazione all'attivazione e dopo
// ============================================================
r=await call('check-and-create.js',{method:'POST',body:{tag:'bottegaverdi'}});
const ricBV=r.body.sessionToken;
const bozzaBV={username_system:'bottegaverdi',username_display:'@Bottega Verdi',bio:'Frutta <img src=x onerror=alert(1)>a km zero',
  modulo_vcf:'{"telefono1":"+39 333 1234567"}',config_canali:JSON.stringify([{nome:'Insta<b>',url:'javascript:alert(1)'}]),stato:'attivo',password:'x',lead_capture_leads:'[]',proprietario_id:bruno.id};
r=await call('update-profile.js',{method:'POST',body:{username_system:'bottegaverdi',draft_json:JSON.stringify(bozzaBV),sessionToken:ricBV}});
const rigaBV=()=>riga('bottegaverdi');
ok(r.code===200 && rigaBV().stato==='in attesa' && !rigaBV().bio,'prima dell\'attivazione la bozza resta privata');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'bottegaverdi',stato:'attivo',sessionToken:ricBV}});
ok(r.code===200 && rigaBV().stato==='attivo' && rigaBV().draft_json==='','attivazione riuscita e bozza svuotata');
ok(rigaBV().username_display==='@Bottega Verdi' && /^Frutta ‹img.*›a km zero$/.test(rigaBV().bio) && !rigaBV().bio.includes('<') && JSON.parse(rigaBV().modulo_vcf).telefono1==='+39 333 1234567','contenuti della bozza pubblicati (e ripuliti)');
const canaliBV=JSON.parse(rigaBV().config_canali); ok(canaliBV[0].nome==='Insta‹b›' && canaliBV[0].url==='','elenchi dentro la bozza (social) restano leggibili e ripuliti');
ok(!rigaBV().password && rigaBV().lead_capture_leads===undefined && rigaBV().proprietario_id===anna.id,'dalla bozza non passano password, campi del server né il proprietario');
r=await call('get-profile.js',{query:{u:'bottegaverdi'}});
ok(r.body.fields.bio && r.body.fields.username_display==='@Bottega Verdi','il visitatore vede i contenuti subito dopo l\'attivazione');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'bottegaverdi',draft_json:JSON.stringify({bio:'nuova bozza'})}});
ok(r.code===200 && /^Frutta/.test(rigaBV().bio) && JSON.parse(rigaBV().draft_json).bio==='nuova bozza','bozza di una tag attiva: non pubblicata finché non si preme Pubblica');

// ============================================================
// 8. RINNOVO GRATUITO: spento salvo decisione del titolare (RINNOVO_GRATUITO=si)
// ============================================================
riga('annabar').data_scadenza=new Date(Date.now()+5*864e5).toISOString().slice(0,10);
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'annabar',rinnova:true}});
ok(r.code===403 && r.body.rinnovo_non_disponibile,'rinnovo gratuito spento: rifiutato anche negli ultimi giorni');
process.env.RINNOVO_GRATUITO='si';
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtBruno),body:{username_system:'annabar',rinnova:true}});
ok(r.code===401,'rinnovo: un altro account non può rinnovare');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'annabar',rinnova:true}});
ok(r.code===200 && r.body.action==='renewed' && riga('annabar').data_scadenza>new Date(Date.now()+90*864e5).toISOString().slice(0,10),'rinnovo acceso: il proprietario rinnova negli ultimi 14 giorni');
r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'prova',rinnova:true}});
ok(r.code===400,'rinnovo acceso: non prima degli ultimi 14 giorni');
delete process.env.RINNOVO_GRATUITO;

// ============================================================
// 9. CAMPI PER ELENCO ESPLICITO, ERRORI SENZA DETTAGLI, LIMITI "CHIUSI"
// ============================================================
{
  const gp=await import(R+'get-profile.js');
  const dir=new URL('../supabase/migrations/', import.meta.url);
  const sql=fs.readdirSync(dir).sort().map(f=>fs.readFileSync(new URL(f,dir),'utf8')).join('\n');
  const colonne=[...sql.split('create table public.tags (')[1].split(');')[0].matchAll(/^\s+([a-z_0-9]+)\s+/gm)].map(m=>m[1]);
  const aggiunte=[...sql.matchAll(/alter table public\.tags\s+add column\s+(?:if not exists\s+)?([a-z_0-9]+)/g)].map(m=>m[1]);
  const tutte=[...colonne,...aggiunte];
  const classificate=new Set([...gp.CAMPI_PUBBLICI,...gp.CAMPI_PROPRIETARIO,...gp.CAMPI_MAI]);
  const nonClassificate=tutte.filter(c=>!classificate.has(c));
  ok(tutte.length>50 && aggiunte.includes('proprietario_id') && nonClassificate.length===0,'ogni colonna di tags (anche quelle aggiunte dopo) è classificata: '+nonClassificate.join(','));
  ok(gp.CAMPI_MAI.includes('proprietario_id') && gp.CAMPI_MAI.includes('password'),'proprietario e password non escono mai');
  rows.push({id:'colnuova',username_system:'colnuova',stato:'attivo',created_at:new Date().toISOString(),data_scadenza:'2099-01-01',bio:'ok',password:'scrypt$a$b',colonna_segreta:'NON DEVE USCIRE',draft_json:'{"x":1}',proprietario_id:anna.id});
  r=await call('get-profile.js',{query:{u:'colnuova'}});
  ok(r.code===200 && r.body.fields.bio==='ok' && !('colonna_segreta' in r.body.fields) && !('password' in r.body.fields) && !('draft_json' in r.body.fields) && !('proprietario_id' in r.body.fields),'visitatore: solo campi elencati (colonna nuova, password, proprietario non escono)');
  globalThis.fetch=async (url,opt)=>{ if((opt.method||'GET')==='PATCH') return new Response(JSON.stringify({code:'23514',message:'violates check',details:'Failing row contains (scrypt$segreto)'}),{status:400}); return fetchVero(url,opt); };
  const logs=[]; const ce=console.error; console.error=(...a)=>logs.push(JSON.stringify(a));
  r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'colnuova',bio:'x'}});
  console.error=ce; globalThis.fetch=fetchVero;
  ok(r.code===500 && !JSON.stringify(r.body).includes('segreto') && !('dettagli' in r.body) && !('stack' in r.body),'errore del database: nessun dettaglio al browser');
  ok(!logs.join(' ').includes('segreto'),'errore del database: i valori della riga non finiscono nei log');
  globalThis.fetch=async (url,opt)=>String(url).includes('consuma_tentativo') ? new Response('boom',{status:500}) : fetchVero(url,opt);
  const ce2=console.error; console.error=()=>{};
  const rPren=await call('check-and-create.js',{method:'POST',body:{tag:'limitiaperti'}});
  console.error=ce2; globalThis.fetch=fetchVero;
  ok(rPren.code===200,'limiti non verificabili: la prenotazione resta consentita (limite "aperto")');
  ok(!fs.existsSync(new URL('login.js',R)) && !fs.existsSync(new URL('change-password.js',R)),'vecchio accesso "@nome + password" dismesso (login.js e change-password.js rimossi)');
  ok(fs.readdirSync(new URL(R)).filter(f=>f.endsWith('.js')).length<=12,'funzioni Vercel entro il limite del piano gratuito (≤ 12; dal 29/10/2026 sono 12 con api/quickpass.js: per aggiungerne altre, accorparle)');
}

// ============================================================
// 10. CONFIGURAZIONE PUBBLICA PER LA LIBRERIA DI ACCESSO (solo chiave pubblica, mai la segreta)
// ============================================================
{
  const urlPrima=process.env.SUPABASE_URL;
  process.env.SUPABASE_URL='https://lmxxoxrsrwmtunyqlpbh.supabase.co';
  r=await call('account.js',{method:'GET',query:{azione:'config'}});
  ok(r.code===200 && r.body.url===process.env.SUPABASE_URL && /^sb_publishable_/.test(r.body.chiave) && !JSON.stringify(r.body).includes('sb_secret'),'config: progetto del server con la sua chiave pubblica (prova)');
  process.env.SUPABASE_URL='https://atlhrkkfovblkhgzfeuo.supabase.co';
  r=await call('account.js',{method:'GET',query:{azione:'config'}});
  ok(r.code===200 && r.body.chiave==='sb_publishable_HrX_oradnt5sRX6YHqGB-w_gYZe0u4U','config: produzione con la chiave pubblica di produzione');
  process.env.SUPABASE_URL='https://sconosciuto.supabase.co';
  r=await call('account.js',{method:'GET',query:{azione:'config'}});
  ok(r.code===500 && !JSON.stringify(r.body).includes('sb_secret'),'config: progetto sconosciuto senza chiave pubblica → errore, nessun segreto');
  process.env.SUPABASE_URL=urlPrima;
  r=await call('account.js',{method:'GET',query:{azione:'mie-tag'}});
  ok(r.code===405,'account: le altre azioni solo in POST con sessione');
}

// ============================================================
// EMAIL DI BENVENUTO E PROMEMORIA (lib/email.js, api/update-profile.js, api/account.js?cron=promemoria)
{
  process.env.RESEND_API_KEY='re_test'; emailInviate.length=0;
  const { partiMancanti, emailBenvenuto, emailPromemoria } = await import(new URL('../lib/email.js', import.meta.url).href);
  ok(JSON.stringify(partiMancanti({}))==='["foto","bio","contatto"]' && partiMancanti({avatar_url:'x',bio:'y',modulo_vcf:'{"telefono1":"333"}'}).length===0 && partiMancanti({avatar_url:'x',bio:'y',config_canali:'[{"nome":"Instagram"}]'}).length===0,'email: riconosce foto, bio e contatto mancanti');
  ok(partiMancanti({avatar_url:'x',sottotitolo:'Colazioni e aperitivi',modulo_vcf:'{"telefono1":"333"}'}).length===0,'tag completa anche con la sola frase sotto il nome');
  const b=emailBenvenuto({tag:'bar<x>',nome:'@BAR',mancanti:['foto'],scadenza:'2027-02-20'});
  ok(b.subject==='@BAR è online' && b.html.includes('Completa la tua tag') && !b.html.includes('<x>') && b.html.includes('20 febbraio 2027'),'benvenuto: oggetto, bottone giusto, testo protetto, data della prova');
  ok(emailPromemoria({tag:'bar',nome:'@BAR',mancanti:['foto']}).subject==='@BAR: ti manca solo la foto o il logo','promemoria: oggetto con la parte mancante');
  // Cron: senza la chiave giusta non parte
  process.env.CRON_SECRET='segreto-cron';
  let r=await call('account.js',{method:'GET',query:{cron:'promemoria'},headers:{authorization:'Bearer sbagliato'}});
  ok(r.code===401 && emailInviate.length===0,'promemoria: senza la chiave del cron non parte nulla');
  const ieri=new Date(Date.now()-26*3600000).toISOString(), oggi=new Date(Date.now()-2*3600000).toISOString(), vecchio=new Date(Date.now()-6*86400000).toISOString();
  const ua={id:'aaaaaaaa-0000-0000-0000-00000000000a',email:'a@x.it',email_confirmed_at:'2026-10-01T00:00:00Z'}; utentiExtra.push(ua);
  const base={stato:'attivo',views:0,promemoria_in_attesa:true};
  rows.push({id:crypto.randomUUID(),created_at:ieri,username_system:'promoa',username_display:'@PROMOA',...base,proprietario_id:ua.id,email_benvenuto_il:ieri,bio:'ciao'});
  rows.push({id:crypto.randomUUID(),created_at:ieri,username_system:'promob',...base,proprietario_id:anna.id,email_benvenuto_il:ieri,bio:'ciao',avatar_url:'f',email:'b@x.it'});
  rows.push({id:crypto.randomUUID(),created_at:oggi,username_system:'promoc',...base,proprietario_id:anna.id,email_benvenuto_il:oggi});
  rows.push({id:crypto.randomUUID(),created_at:vecchio,username_system:'promod',...base,proprietario_id:anna.id,email_benvenuto_il:vecchio});
  r=await call('account.js',{method:'GET',query:{cron:'promemoria'},headers:{authorization:'Bearer segreto-cron'}});
  const rg=n=>rows.find(x=>x.username_system===n);
  ok(r.code===200 && r.body.inviati===1 && r.body.completi===1 && emailInviate.length===1 && emailInviate[0].to[0]==='a@x.it' && /PROMOA/.test(emailInviate[0].subject),'promemoria: parte solo alla tag incompleta attivata ieri');
  ok(rg('promoa').promemoria_il && rg('promoa').promemoria_in_attesa===false && rg('promob').promemoria_in_attesa===false && rg('promoc').promemoria_in_attesa===true && rg('promod').promemoria_in_attesa===true,'promemoria: segnato come fatto; tag di oggi o troppo vecchie non toccate');
  r=await call('account.js',{method:'GET',query:{cron:'promemoria'},headers:{authorization:'Bearer segreto-cron'}});
  ok(r.body.inviati===0 && emailInviate.length===1,'promemoria: mai due volte alla stessa tag');
  // Prenotazioni in scadenza: solo tag in attesa di un account, prenotate tra 12 e 24 ore fa, una volta sola
  emailInviate.length=0;
  const ore=h=>new Date(Date.now()-h*3600000).toISOString();
  rows.push({id:crypto.randomUUID(),created_at:ore(17.5),username_system:'scadea',stato:'in attesa',proprietario_id:ua.id});
  rows.push({id:crypto.randomUUID(),created_at:ore(3),username_system:'scadeb',stato:'in attesa',proprietario_id:ua.id});
  rows.push({id:crypto.randomUUID(),created_at:ore(18),username_system:'scadec',stato:'in attesa'});
  rows.push({id:crypto.randomUUID(),created_at:ore(30),username_system:'scaded',stato:'in attesa',proprietario_id:ua.id});
  r=await call('account.js',{method:'GET',query:{cron:'promemoria'},headers:{authorization:'Bearer segreto-cron'}});
  ok(r.body.scadenze===1 && emailInviate.length===1 && /@scadea è ancora tuo per circa 6 ore/.test(emailInviate[0].subject) && emailInviate[0].to[0]==='a@x.it' && rg('scadea').avviso_scadenza_il && !rg('scadeb').avviso_scadenza_il,'scadenza: avviso solo alla prenotazione di un account a metà strada (6 ore rimaste)');
  r=await call('account.js',{method:'GET',query:{cron:'promemoria'},headers:{authorization:'Bearer segreto-cron'}});
  ok(r.body.scadenze===0 && emailInviate.length===1,'scadenza: mai due avvisi per la stessa prenotazione');
  delete process.env.CRON_SECRET; delete process.env.RESEND_API_KEY; emailInviate.length=0;
}

// SEGNALA QUESTA TAG (api/segnala.js)
// ============================================================
{
  rows.push({id:'seg1',username_system:'segnalata',stato:'attivo',created_at:new Date().toISOString(),data_scadenza:'2099-01-01'});
  process.env.RESEND_API_KEY='re_test';
  let r=await call('segnala.js',{method:'GET'});
  ok(r.code===405,'segnala: solo POST');
  r=await call('segnala.js',{method:'POST',body:{u:'segnalata',motivo:'boh'}});
  ok(r.code===400 && segnalazioni.length===0,'segnala: motivo non valido rifiutato');
  r=await call('segnala.js',{method:'POST',body:{u:'segnalata',motivo:'truffa',email:'non-una-email'}});
  ok(r.code===400 && segnalazioni.length===0,'segnala: email non valida rifiutata');
  r=await call('segnala.js',{method:'POST',body:{u:'nonesiste',motivo:'truffa'}});
  ok(r.code===404 && segnalazioni.length===0,'segnala: tag inesistente');
  r=await call('segnala.js',{method:'POST',ip:'9.9.9.1',body:{u:'@Segnalata',motivo:'impersonazione',descrizione:'Si spaccia per la mia pizzeria <script>x</script>\nseconda riga',email:'Mario@Esempio.it'}});
  const s=segnalazioni[segnalazioni.length-1];
  ok(r.code===200 && segnalazioni.length===1 && s.tag==='segnalata' && s.motivo==='impersonazione' && s.email==='mario@esempio.it','segnala: salvata con tag in forma canonica ed email in minuscolo');
  ok(!s.descrizione.includes('<') && s.descrizione.includes('\n') && !('ip' in s),'segnala: descrizione ripulita (a capo tenuti), nessun IP salvato');
  const e=emailInviate[emailInviate.length-1];
  ok(e && e.to[0]==='info@myquicktag.it' && e.subject==='Segnalazione tag @segnalata' && e.reply_to==='mario@esempio.it' && e.text.includes('Si spaccia per me') && e.chiave==='Bearer re_test','segnala: email a info@myquicktag.it con oggetto, motivo e risposta al segnalante');
  resendGiu=true;
  r=await call('segnala.js',{method:'POST',ip:'9.9.9.2',body:{u:'segnalata',motivo:'offensivo'}});
  resendGiu=false;
  ok(r.code===200 && segnalazioni.length===2 && !segnalazioni[1].email,'segnala: se l\'email non parte la segnalazione resta salvata');
  let ultimo;
  for(let i=0;i<4;i++) ultimo=await call('segnala.js',{method:'POST',ip:'9.9.9.3',body:{u:'segnalata',motivo:'altro'}});
  ok(ultimo.code===429 && segnalazioni.length===5,'segnala: la 4ª segnalazione in un\'ora dallo stesso telefono sulla stessa tag è bloccata');
  delete process.env.RESEND_API_KEY;
}

// ============================================================
// INDIRIZZO PUBBLICO myquicktag.it/@nome (vercel.json, dal 25/11/2026)
// È nelle bio Instagram e nei biglietti dei clienti: se questa regola si rompe, quei link smettono
// di funzionare. NON togliere né cambiare la regola senza un rinvio equivalente.
// ============================================================
{
  const vj=JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url)));
  // Confronto come fa Vercel: ":nome" = un solo pezzo dell'indirizzo (senza "/")
  const combacia=(source,path)=>{
    const re=new RegExp('^'+source.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/:([a-z]+)/gi,'(?<$1>[^/]+)')+'$');
    const m=path.match(re); return m?(m.groups||{}):null;
  };
  const applica=(dest,par)=>dest.replace(/:([a-z]+)/gi,(_,k)=>par[k]);
  const segui=(path,ua)=>{
    for(const r of vj.redirects||[]){ const p=combacia(r.source,path); if(p) return {rinvio:applica(r.destination,p),permanente:r.permanent}; }
    for(const r of vj.rewrites||[]){
      const p=combacia(r.source,path); if(!p) continue;
      const h=(r.has||[]).every(c=>c.type==='header' && c.key==='user-agent' && new RegExp(c.value).test(ua));
      if(h) return {pagina:applica(r.destination,p)};
    }
    return null;
  };
  const telefono='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
  const regoleAt=(vj.redirects||[]).filter(r=>r.source.startsWith('/@'));
  ok(regoleAt.length===1 && regoleAt[0].source==='/@:username' && regoleAt[0].destination==='/u/:username','indirizzo /@nome: vercel.json ha la regola /@:username → /u/:username');
  for(const nome of ['massimogiachino','myquicktag','bar-sport_2']){
    const passo1=segui('/@'+nome,telefono);
    ok(passo1?.rinvio==='/u/'+nome,`indirizzo /@nome: /@${nome} rinvia a /u/${nome}`);
    ok(segui(passo1?.rinvio||'',telefono)?.pagina==='/tag.html?u='+nome,`indirizzo /@nome: /@${nome} apre la tag (tag.html)`);
    ok(segui(passo1?.rinvio||'','facebookexternalhit/1.1')?.pagina?.startsWith('/api/manifest?u='+nome),`indirizzo /@nome: Instagram/Facebook/WhatsApp ricevono l'anteprima di /@${nome}`);
  }
  // Il rinvio resta temporaneo (307): se un giorno servisse cambiarlo, browser e social non lo hanno memorizzato per sempre
  ok(regoleAt[0]?.permanent===false,'indirizzo /@nome: il rinvio è temporaneo (non memorizzato per sempre dai browser)');
  ok(!(vj.redirects||[]).some(r=>r!==regoleAt[0] && combacia(r.source,'/@prova')) && !(vj.rewrites||[]).some(r=>combacia(r.source,'/@prova')),'indirizzo /@nome: nessun\'altra regola intercetta /@nome');
}

// ============================================================
// ANTEPRIMA DEI LINK SU WHATSAPP (api/manifest.js?anteprima=1, vercel.json)
// ============================================================
{
  const vj=JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url)));
  const regola=vj.rewrites[0], re=new RegExp(regola.has[0].value);
  ok(regola.source==='/u/:username' && regola.destination.includes('anteprima=1') && vj.rewrites[1].destination.startsWith('/tag.html'),'anteprima: vercel.json manda prima i programmi di anteprima, poi tutti gli altri a tag.html');
  ok(re.test('WhatsApp/2.24.1.6 A') && re.test('facebookexternalhit/1.1') && re.test('TelegramBot (like TwitterBot)'),'anteprima: riconosce WhatsApp, Facebook/iMessage e Telegram');
  ok(!re.test('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1') && !re.test('Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile Safari/537.36') && !re.test('Googlebot/2.1'),'anteprima: telefoni veri e motori di ricerca ricevono la tag normale');
  rows.push({id:'ant1',username_system:'barcentrale',username_display:'@BarCentrale',stato:'attivo',bio:'Il bar <b>dello</b> sport "dal 1980"\nAperti tutti i giorni',avatar_url:'https://res.cloudinary.com/etgsaztr/image/upload/v1/foto.jpg',data_scadenza:'2099-01-01',created_at:new Date().toISOString()});
  let r=await call('manifest.js',{query:{u:'BarCentrale',anteprima:'1'}});
  const h=r.body;
  ok(r.code===200 && h.includes('<meta property="og:title" content="@BarCentrale">') && h.includes('og:url" content="https://www.myquicktag.it/u/barcentrale"'),'anteprima: titolo con il nome scelto e indirizzo della tag');
  ok(h.includes('content="Il bar dello sport &quot;dal 1980&quot; Aperti tutti i giorni"') && !h.includes('<b>'),'anteprima: bio su una riga, senza codice, con le virgolette protette');
  ok(h.includes('https://res.cloudinary.com/etgsaztr/image/upload/c_fill,g_face,w_600,h_600,f_jpg,q_auto/v1/foto.jpg') && h.includes('twitter:card" content="summary"'),'anteprima: foto della tag ritagliata quadrata');
  ok(!/http-equiv=["']?refresh/i.test(h) && h.includes("location.replace('/tag.html?u=' + encodeURIComponent(\"barcentrale\"))"),'anteprima: niente meta refresh (Facebook lo seguiva e perdeva foto e titolo); le persone passano alla tag con lo script');
  rows.push({id:'ant2',username_system:'scaduto',username_display:'Scaduto',stato:'attivo',bio:'segreto',avatar_url:'https://res.cloudinary.com/x/image/upload/a.jpg',data_scadenza:'2020-01-01',created_at:new Date().toISOString()});
  r=await call('manifest.js',{query:{u:'scaduto',anteprima:'1'}});
  ok(r.body.includes('content="@Scaduto"') && r.body.includes('segreto'),'anteprima (modello C): finita la prova la tag resta online, con bio e foto');
  rows.push({id:'ant3',username_system:'attesa',stato:'in attesa',bio:'bozza privata',avatar_url:'javascript:alert(1)',created_at:new Date().toISOString()});
  r=await call('manifest.js',{query:{u:'attesa',anteprima:'1'}});
  ok(r.body.includes('og:title" content="myquicktag"') && !r.body.includes('bozza privata') && !r.body.includes('javascript:'),'anteprima: tag non attiva → anteprima generica, nessun contenuto della bozza');
  r=await call('manifest.js',{query:{u:'"><script>x</script>',anteprima:'1'}});
  ok(r.code===200 && !/<script>(?!location\.replace\('\/tag\.html\?u=' \+ encodeURIComponent\("scriptxscript"\))/.test(r.body) && !r.body.includes('<script>x'),'anteprima: nome strano nell\'indirizzo non entra nella pagina');
  r=await call('manifest.js',{query:{u:'barcentrale'}});
  ok(r.body && r.body.start_url==='/u/barcentrale','manifest dell\'app invariato senza ?anteprima');
}

// ============================================================
// PULIZIA NEL BROWSER (session.js → mqtPulisci) E "PUBBLICA" DALLA TAG
// ============================================================
// Bug del 25/10/2026: la bozza ripulita per la visualizzazione rovinava i JSON annidati
// (modulo_vcf, gallery_data diventavano {”telefono1”:…}) e "Pubblica" li salvava così.
{
  const sorgente=fs.readFileSync(new URL('../session.js', import.meta.url),'utf8');
  const inizio=sorgente.lastIndexOf('(function () {', sorgente.indexOf('window.mqtPulisci'));
  const fine=sorgente.indexOf('})();', sorgente.indexOf('window.mqtPulisci'))+5;
  const finestra={}; new Function('window', sorgente.slice(inizio, fine))(finestra);
  const P=finestra.mqtPulisci;
  const bozza={bio:'Ciao <script>x</script>', modulo_vcf:JSON.stringify({telefono1:'3498286274',indirizzo:'Via "Roma" 1'}), gallery_data:JSON.stringify(['https://res.cloudinary.com/a/b.jpg'])};
  const pulito=P.campi({username_system:'martina', draft_json:JSON.stringify(bozza), bio:'<b>vecchia</b>'});
  const b=JSON.parse(pulito.draft_json);
  const vcf=JSON.parse(b.modulo_vcf), gal=JSON.parse(b.gallery_data);
  ok(vcf.telefono1==='3498286274' && gal[0]==='https://res.cloudinary.com/a/b.jpg','mqtPulisci: recapiti e galleria dentro la bozza restano JSON leggibile (Pubblica non li rovina)');
  ok(!b.bio.includes('<') && vcf.indirizzo==='Via ”Roma” 1' && !pulito.bio.includes('<'),'mqtPulisci: i testi restano ripuliti, anche dentro i JSON annidati');
  // Il server riceve la bozza pubblicata dalla tag e la salva leggibile
  rows.push({id:'pub1',username_system:'pubblicami',stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',created_at:new Date().toISOString()});
  const r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'pubblicami',...b,draft_json:''}});
  ok(r.code===200 && JSON.parse(riga('pubblicami').modulo_vcf).telefono1==='3498286274' && JSON.parse(riga('pubblicami').gallery_data).length===1,'Pubblica dalla tag: recapiti e galleria salvati leggibili');
}
{
  // Link condiviso di una sezione: l'anteprima dice quale (api/manifest.js, NOMI_SEZIONI)
  let r=await call('manifest.js',{query:{u:'barcentrale',anteprima:'1',sezione:'network.contatti'}});
  ok(r.body.includes('og:title" content="@BarCentrale · Contatti"') && r.body.includes('og:url" content="https://www.myquicktag.it/u/barcentrale?sezione=network.contatti"'),'anteprima: link di una sezione → "@Nome · Contatti"');
  r=await call('manifest.js',{query:{u:'barcentrale',anteprima:'1',sezione:'<script>'}});
  ok(r.body.includes('og:title" content="@BarCentrale"') && !/<script>(?!location\.replace\('\/tag\.html\?u=' \+ encodeURIComponent\("barcentrale"\))/.test(r.body),'anteprima: sezione sconosciuta → solo il nome');
}
{
  // Strategie delle killer features (edit-logic.js): tutte presenti, senza promesse vietate o non vere (audit 28/10/2026)
  const src=fs.readFileSync(new URL('../edit-logic.js', import.meta.url),'utf8');
  const a=src.indexOf('const _boxStrategia'), b=src.indexOf('\n        };\n', src.indexOf('const databaseStrategie'))+12;
  const db=new Function(src.slice(a,b)+'; return databaseStrategie;')();
  const html=fs.readFileSync(new URL('../edit.html', import.meta.url),'utf8');
  const chiavi=[...html.matchAll(/apriStrategia\('([a-z]+)'/g)].map(m=>m[1]);
  ok(new Set(chiavi).size===9 && chiavi.every(k=>db[k] && db[k].titolo && db[k].testo.includes('Cosa ottieni')),'strategie: ogni pulsante STRATEGIA dell\'editor ha il suo testo (perché, come, cosa ottieni)');
  const tutto=Object.values(db).map(v=>v.testo).join(' ')+html;
  ok(!/matematicamente|Dark Mode|filtrando le recensioni negative|Costringendo|L'80%|crollano del 20%/i.test(tutto),'strategie: niente statistiche senza fonte, funzioni inesistenti o recensioni filtrate');
}
{
  // Consenso alle offerte nel Vasetto (28/10/2026): facoltativo, esplicito, salvato con testo e data
  rows.push({id:'cons1',username_system:'consensi',stato:'attivo',lead_capture_attivo:'true',data_scadenza:'2099-01-01',created_at:new Date().toISOString()});
  let r=await call('add-lead.js',{method:'POST',ip:'5.5.5.1',body:{u:'consensi',nome:'Anna',contatto:'3331112222',consenso:true,consenso_testo:'Accetto di ricevere offerte e novità da @Consensi <b>'}});
  let l=JSON.parse(riga('consensi').lead_capture_leads)[0];
  ok(r.code===200 && l.consenso_offerte===true && l.consenso_testo==='Accetto di ricevere offerte e novità da @Consensi ‹b›' && !isNaN(Date.parse(l.consenso_data)),'vasetto: consenso alle offerte salvato con il testo accettato e la data');
  r=await call('add-lead.js',{method:'POST',ip:'5.5.5.2',body:{u:'consensi',nome:'Bruno',contatto:'3334445555',consenso:'true',consenso_testo:'x'}});
  l=JSON.parse(riga('consensi').lead_capture_leads)[0];
  ok(r.code===200 && l.consenso_offerte===false && !('consenso_testo' in l) && !('consenso_data' in l),'vasetto: senza casella spuntata (o con valori ambigui) nessun consenso');
}

// ============================================================
// QUICK PASS (api/quickpass.js): invito → pass dell'amico → convalida in cassa → premio
// ============================================================
{
  const qp=(azione,body={},extra={})=>call('quickpass.js',{method:'POST',ip:extra.ip,headers:extra.headers,body:{u:'pizzeriaqp',azione,...body}});
  rows.push({id:'qp1',username_system:'pizzeriaqp',username_display:'@PizzeriaQP',stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',
    quickpass_premio_a:'Un caffè offerto',quickpass_premio_b:'Dolce in omaggio',quickpass_amici_per_premio:2,quickpass_limite:3,lead_capture_attivo:'false',created_at:new Date().toISOString()});
  const telA='aaaaaaaaaaaaaaaaaaaa', telB='bbbbbbbbbbbbbbbbbbbb', telC='cccccccccccccccccccc', telD='dddddddddddddddddddd', telE='eeeeeeeeeeeeeeeeeeee';

  let r=await qp('invito',{nome:'Marco Rossi <b>',dispositivo:telA},{ip:'4.4.4.1'});
  const inv=r.body.invito;
  ok(r.code===200 && /^[A-Z0-9]{8}$/.test(inv.codice) && !inv.nome.includes('<'),'quick pass: chi consiglia ottiene un invito personale (nome ripulito)');
  r=await qp('invito',{nome:'Marco',dispositivo:telA},{ip:'4.4.4.1'});
  ok(r.body.invito.codice===inv.codice,'quick pass: stesso telefono → stesso invito, niente doppioni');
  r=await qp('info',{invito:inv.codice});
  ok(r.body.attiva && r.body.da==='Marco' && r.body.premio==='Dolce in omaggio' && r.body.posti_rimasti===3,'quick pass: la pagina dell\'amico sa chi lo invita, cosa riceve e quanti pass restano');

  r=await qp('ritira',{invito:inv.codice,nome:'Marco',dispositivo:telA});
  ok(r.code===403 && tabelleQP.quickpass_pass.length===0,'quick pass: non si può ritirare il pass con il proprio invito');
  r=await qp('ritira',{invito:inv.codice,nome:'Luca',dispositivo:telB,contatto:'3330001111',consenso:true,consenso_testo:'Accetto di ricevere offerte e novità da @PizzeriaQP'},{ip:'4.4.4.2'});
  const passB=r.body.pass;
  ok(r.code===200 && /^[A-Z0-9]{6}$/.test(passB.codice) && passB.premio==='Dolce in omaggio' && passB.stato==='attivo' && !('dispositivo' in passB) && !('contatto' in passB),'quick pass: l\'amico ritira un pass personale (senza dati interni)');
  const lead=JSON.parse(riga('pizzeriaqp').lead_capture_leads)[0];
  ok(lead.nome==='Luca' && lead.fonte==='QuickGift' && lead.consenso_offerte===true,'quick pass: il recapito facoltativo arriva in Contatti ricevuti con il consenso');
  r=await qp('ritira',{invito:inv.codice,nome:'Luca di nuovo',dispositivo:telB},{ip:'4.4.4.2'});
  ok(r.body.esistente && r.body.pass.codice===passB.codice,'quick pass: un solo pass per telefono');

  r=await qp('convalida',{codice:passB.codice});
  ok(r.code===401 && r.body.serve_pin && tabelleQP.quickpass_pass[0].stato==='attivo','quick pass: senza sessione del titolare né PIN la convalida è rifiutata');
  r=await qp('pin',{pin:'1234'});
  ok(r.code===401,'quick pass: solo il titolare imposta il PIN di cassa');
  r=await qp('pin',{pin:'12a'},{headers:conSessione(jwtAnna)});
  ok(r.code===400,'quick pass: PIN di 4-6 cifre');
  r=await qp('pin',{pin:'4321'},{headers:conSessione(jwtAnna)});
  ok(r.code===200 && riga('pizzeriaqp').quickpass_pin_hash.startsWith('scrypt$') && !riga('pizzeriaqp').quickpass_pin_hash.includes('4321'),'quick pass: PIN di cassa salvato solo come impronta');
  r=await call('get-profile.js',{query:{u:'pizzeriaqp'}});
  ok(!('quickpass_pin_hash' in r.body.fields) && r.body.fields.quickpass_amici_per_premio===2,'quick pass: l\'impronta del PIN non esce mai, l\'impostazione "ogni N amici" sì');
  r=await qp('verifica',{codice:passB.codice,pin:'0000'},{ip:'4.4.4.9'});
  ok(r.code===401 && r.body.error==='PIN di cassa errato','quick pass: PIN errato rifiutato');
  r=await qp('verifica',{codice:passB.codice.toLowerCase(),pin:'4321'},{ip:'4.4.4.9'});
  ok(r.code===200 && r.body.pass.nome==='Luca' && tabelleQP.quickpass_pass[0].stato==='attivo','quick pass: verifica con PIN (codice anche minuscolo) senza consumare il pass');
  r=await qp('convalida',{codice:passB.codice,pin:'4321'},{ip:'4.4.4.9'});
  ok(r.code===200 && r.body.pass.stato==='usato' && !r.body.premio_sbloccato,'quick pass: convalida in cassa con PIN; premio di chi consiglia non ancora maturato (ogni 2 amici)');
  r=await qp('convalida',{codice:passB.codice,pin:'4321'},{ip:'4.4.4.9'});
  ok(r.code===409 && r.body.usato,'quick pass: un pass usato non si riusa');

  r=await qp('ritira',{invito:inv.codice,nome:'Giulia',dispositivo:telC},{ip:'4.4.4.3'});
  const passC=r.body.pass;
  r=await qp('convalida',{codice:passC.codice},{headers:conSessione(jwtAnna)});
  ok(r.code===200 && r.body.premio_sbloccato && r.body.premio_sbloccato.premio==='Un caffè offerto','quick pass: al secondo amico portato chi consiglia sblocca il suo premio (convalida del titolare)');
  r=await qp('stato',{invito:inv.codice,codici:[passB.codice]});
  ok(r.body.invito.amici_usati===2 && r.body.invito.premi.length===1 && r.body.invito.premi[0].stato==='attivo' && r.body.pass[0].stato==='usato','quick pass: chi consiglia vede amici portati e premio da usare; l\'amico vede il pass usato');
  const premioA=r.body.invito.premi[0].codice;
  r=await qp('convalida',{codice:premioA},{headers:conSessione(jwtAnna)});
  ok(r.code===200 && r.body.pass.tipo==='premio','quick pass: anche il premio di chi consiglia si convalida in cassa');

  r=await qp('ritira',{nome:'Senza invito',dispositivo:telD},{ip:'4.4.4.4'});
  ok(r.code===200 && r.body.pass && tabelleQP.quickpass_pass.find(p=>p.codice===r.body.pass.codice).invito===null,'quick pass: i vecchi link generici danno comunque il pass all\'amico');
  r=await qp('ritira',{invito:inv.codice,nome:'Quarto',dispositivo:telE},{ip:'4.4.4.5'});
  ok(r.code===410 && r.body.esauriti,'quick pass: oltre il limite di pass impostato, pass esauriti');
  r=await qp('info',{invito:inv.codice});
  ok(r.body.esauriti && !r.body.attiva,'quick pass: la pagina dell\'amico sa che i pass sono finiti');

  r=await qp('riepilogo');
  ok(r.code===401,'quick pass: il riepilogo è solo per il titolare');
  r=await qp('riepilogo',{},{headers:conSessione(jwtAnna)});
  ok(r.body.numeri.inviti===1 && r.body.numeri.pass_ritirati===3 && r.body.numeri.pass_usati===2 && r.body.numeri.premi_maturati===1 && r.body.numeri.premi_usati===1 && r.body.pin_impostato,'quick pass: riepilogo con inviti, pass ritirati e usati, premi');

  riga('pizzeriaqp').quickpass_scadenza='2020-01-01T00:00';
  r=await qp('invito',{nome:'Tardi',dispositivo:'ffffffffffffffffffff'});
  ok(r.code===410,'quick pass: campagna scaduta → niente nuovi inviti');
  riga('pizzeriaqp').quickpass_scadenza='';
  tabelleQP.quickpass_pass.find(p=>p.codice===passC.codice).stato='attivo';
  tabelleQP.quickpass_pass.find(p=>p.codice===passC.codice).scadenza='2020-01-01T00:00:00Z';
  r=await qp('convalida',{codice:passC.codice},{headers:conSessione(jwtAnna)});
  ok(r.code===410 && r.body.scaduto,'quick pass: un pass scaduto non si convalida');
}
{
  // QUICK PASS ANTIFRODE (01/11/2026): la prova del titolare. Invito creato da Chrome, pass ritirato dallo stesso
  // telefono ma dal browser interno di WhatsApp (identificativo del browser diverso), poi convalidato: premio sbloccato.
  const qp2=(azione,body={},extra={})=>call('quickpass.js',{method:'POST',ip:extra.ip,headers:extra.headers,body:{u:'cantiereqp',azione,...body}});
  rows.push({id:'qp2',username_system:'cantiereqp',username_display:'@CantiereQP',stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',
    quickpass_premio_a:'Un monitor',quickpass_premio_b:'Una cartuccia',created_at:new Date().toISOString()});
  const telefonoGigi='a'.repeat(64), telefonoMartina='b'.repeat(64);
  let r=await qp2('invito',{nome:'Gigi',dispositivo:'chrome-gigi-0000000001'},{headers:conSessione(jwtAnna)});
  ok(r.code===403 && r.body.titolare,'antifrode: il titolare non crea inviti sulla propria tag');
  r=await qp2('ritira',{nome:'Gigi',dispositivo:'chrome-gigi-0000000001'},{headers:conSessione(jwtAnna)});
  ok(r.code===403 && r.body.titolare,'antifrode: il titolare non ritira pass sulla propria tag');
  r=await qp2('invito',{nome:'Gigi',dispositivo:'chrome-gigi-0000000001',telefono:telefonoGigi},{ip:'3.3.3.1'});
  const inv=r.body.invito.codice;
  r=await qp2('ritira',{invito:inv,nome:'Gigi',dispositivo:'whatsapp-gigi-000000001',telefono:telefonoGigi},{ip:'3.3.3.1'});
  ok(r.code===403 && !tabelleQP.quickpass_pass.some(p=>p.tag==='cantiereqp'),'antifrode: stesso telefono e stessa rete (Chrome → WhatsApp) → ritiro bloccato');
  r=await qp2('ritira',{invito:inv,nome:'Martina',dispositivo:'iphone-martina-00000001',telefono:telefonoMartina},{ip:'3.3.3.1'});
  const passM=r.body.pass;
  ok(r.code===200 && !tabelleQP.quickpass_pass.find(p=>p.codice===passM.codice).sospetto,'antifrode: un altro telefono sulla stessa rete di casa ritira il pass normalmente');
  r=await qp2('ritira',{invito:inv,nome:'Mario',dispositivo:'chrome-gigi-ufficio-0001',telefono:telefonoGigi},{ip:'9.8.7.6'});
  const passS=r.body.pass;
  ok(r.code===200 && tabelleQP.quickpass_pass.find(p=>p.codice===passS.codice).sospetto,'antifrode: stesso telefono da un\'altra rete → pass ritirato ma segnato come sospetto');
  r=await qp2('ritira',{invito:inv,nome:'gigi',dispositivo:'altro-telefono-00000001',telefono:'c'.repeat(64)},{ip:'5.6.7.8'});
  ok(r.code===200 && tabelleQP.quickpass_pass.find(p=>p.codice===r.body.pass.codice).sospetto,'antifrode: stesso nome di chi ha consigliato → pass segnato come sospetto');
  r=await qp2('verifica',{codice:passS.codice},{headers:conSessione(jwtAnna)});
  ok(r.code===200 && r.body.pass.sospetto===true && r.body.pass.consigliato_da==='Gigi','antifrode: in cassa si vede chi ha consigliato e l\'avviso del pass sospetto');
  r=await qp2('verifica',{codice:passM.codice},{headers:conSessione(jwtAnna)});
  ok(r.body.pass.sospetto===false && r.body.pass.consigliato_da==='Gigi','antifrode: pass normale, senza avviso');
  const im=tabelleQP.quickpass_inviti.find(i=>i.codice===inv);
  ok(im.telefono.length===40 && im.rete.length===40 && !im.telefono.includes('a'.repeat(10)),'antifrode: telefono e rete salvati solo come impronte');
  r=await call('account.js',{method:'POST',headers:conSessione(jwtAnna),body:{azione:'mie-tag'}});
  ok(r.body.tags.find(t=>t.username_system==='cantiereqp').quickpass_attivo===true,'Identity Console: sa quali tag hanno il Quick Pass (pulsante della cassa)');
}
{
  // QUICKGIFT SU LARGA SCALA (05/11/2026): un influencer pubblica il suo link in una storia e migliaia di follower lo usano.
  // Il vero database restituisce al massimo 1.000 righe per lettura: i conti devono essere giusti anche oltre.
  const qp4=(azione,body={},extra={})=>call('quickpass.js',{method:'POST',ip:extra.ip,headers:extra.headers,body:{u:'creatorqp',azione,...body}});
  rows.push({id:'qp4',username_system:'creatorqp',username_display:'@CreatorQP',stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',
    quickpass_premio_a:'Un mese di contenuti riservati',quickpass_premio_b:'Accesso a una masterclass esclusiva',quickpass_amici_per_premio:1,quickpass_limite:1600,created_at:new Date().toISOString()});
  let r=await qp4('invito',{nome:'Giulia Influencer',dispositivo:'telefono-giulia-0000001'},{ip:'7.7.7.1'});
  const inv=r.body.invito.codice;
  // 20 follower diversi dallo stesso indirizzo dell'operatore mobile: nessuno viene respinto
  let respinti=0; const codici=new Set();
  for(let i=0;i<20;i++){ r=await qp4('ritira',{invito:inv,nome:'Follower'+i,dispositivo:'follower-telefono-'+String(i).padStart(6,'0')},{ip:'100.64.0.1'}); if(r.code!==200) respinti++; else codici.add(r.body.pass.codice); }
  ok(respinti===0 && codici.size===20,'scala: 20 follower dallo stesso indirizzo dell\'operatore ricevono 20 codici personali diversi');
  ok(tabelleQP.quickpass_pass.filter(p=>p.invito===inv).length===20,'scala: ogni regalo è attribuito al link dell\'influencer');
  // 1.500 regali già usati (oltre la soglia delle 1.000 righe)
  for(let i=0;i<1500;i++) tabelleQP.quickpass_pass.push({codice:'S'+String(i).padStart(5,'0'),tag:'creatorqp',tipo:'amico',invito:inv,nome:'F'+i,premio:'x',stato:'usato',scadenza:'2099-01-01T00:00:00Z',created_at:new Date().toISOString()});
  for(let i=1;i<=1500;i++) tabelleQP.quickpass_pass.push({codice:'P'+String(i).padStart(5,'0'),tag:'creatorqp',tipo:'premio',invito:inv,nome:'Giulia Influencer',premio:'x',ordine:i,stato:'usato',scadenza:'2099-01-01T00:00:00Z',created_at:new Date().toISOString()});
  r=await qp4('stato',{invito:inv});
  ok(r.body.invito.amici_ritirati===1520 && r.body.invito.amici_usati===1500 && r.body.invito.premi_totali===1500,'scala: chi condivide vede i numeri giusti anche oltre le 1.000 persone');
  r=await qp4('riepilogo',{},{headers:conSessione(jwtAnna)});
  ok(r.body.numeri.pass_ritirati===1520 && r.body.numeri.pass_usati===1500 && r.body.numeri.premi_maturati===1500 && r.body.ultimi.length===30,'scala: il titolare vede i numeri giusti, con gli ultimi 30 movimenti');
  r=await qp4('info',{invito:inv});
  ok(r.body.posti_rimasti===80,'scala: i regali rimasti si contano giusti oltre le 1.000 righe (1.600 − 1.520)');
  // Il 1.501° utilizzo fa scattare il 1.501° premio
  const c0=[...codici][0];
  r=await qp4('convalida',{codice:c0},{headers:conSessione(jwtAnna)});
  ok(r.code===200 && r.body.premio_sbloccato && tabelleQP.quickpass_pass.some(p=>p.invito===inv&&p.tipo==='premio'&&p.ordine===1501),'scala: oltre le 1.000 persone il premio scatta ancora al momento giusto');
  // Il numero massimo di regali vale anche oltre le 1.000 righe
  for(let i=0;i<80;i++) tabelleQP.quickpass_pass.push({codice:'L'+String(i).padStart(5,'0'),tag:'creatorqp',tipo:'amico',invito:null,nome:'X',premio:'x',stato:'attivo',scadenza:'2099-01-01T00:00:00Z',created_at:new Date().toISOString()});
  r=await qp4('ritira',{invito:inv,nome:'Ultimo',dispositivo:'follower-telefono-ultimo1'},{ip:'100.64.0.2'});
  ok(r.code===410 && r.body.esauriti,'scala: raggiunto il numero massimo (1.600) i regali sono esauriti');
}
{
  // QUICKGIFT, CONFERME SIMULTANEE (05/11/2026): due cassieri (o tanti utilizzi online) confermano nello stesso istante
  // regali dello stesso link. Ogni soglia raggiunta deve dare esattamente un premio: niente doppioni, niente premi persi.
  for (const [nome,perPremio,quanti,attesi] of [['simultqp1',1,5,5],['simultqp2',2,5,2],['simultqp3',3,6,2]]) {
    const q=(azione,body={},extra={})=>call('quickpass.js',{method:'POST',ip:extra.ip,headers:extra.headers,body:{u:nome,azione,...body}});
    rows.push({id:nome,username_system:nome,stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',
      quickpass_premio_a:'Premio',quickpass_premio_b:'Regalo',quickpass_amici_per_premio:perPremio,created_at:new Date().toISOString()});
    const inv=(await q('invito',{nome:'Chi condivide',dispositivo:'telefono-condivide-'+nome},{ip:'8.8.1.1'})).body.invito.codice;
    const codici=[];
    for(let i=0;i<quanti;i++) codici.push((await q('ritira',{invito:inv,nome:'Persona'+i,dispositivo:'telefono-riceve-'+nome+'-'+i},{ip:'8.8.2.'+i})).body.pass.codice);
    const esiti=await Promise.all(codici.map(c=>q('convalida',{codice:c},{headers:conSessione(jwtAnna)})));
    const premi=tabelleQP.quickpass_pass.filter(p=>p.invito===inv&&p.tipo==='premio');
    const ordini=premi.map(p=>p.ordine).sort((a,b)=>a-b);
    ok(esiti.every(e=>e.code===200) && premi.length===attesi && ordini.every((o,k)=>o===k+1),
      `conferme simultanee (premio ogni ${perPremio}, ${quanti} conferme insieme): esattamente ${attesi} premi, nessuno perso né doppio`);
    if (perPremio===1) {
      // Una conferma interrotta a metà (premio non creato): lo recupera la pagina di chi condivide
      const i=tabelleQP.quickpass_pass.findIndex(p=>p.invito===inv&&p.tipo==='premio'&&p.ordine===3); tabelleQP.quickpass_pass.splice(i,1);
      const r=await q('stato',{invito:inv});
      ok(r.body.invito.premi_totali===5 && tabelleQP.quickpass_pass.filter(p=>p.invito===inv&&p.tipo==='premio'&&p.ordine===3).length===1,'premio perso per una conferma interrotta: lo ricrea la pagina di chi condivide');
    }
  }
}
{
  // MODELLO C E PIANO EFFETTIVO (17/11/2026): tutto sbloccato per 90 giorni + 14, poi Base gratuito (tag sempre online,
  // contenuti avanzati conservati ma non mostrati); il piano lo decide solo il server. VIP Vault verificato sul server.
  const { pianoEffettivo, filtraPerPiano } = await import(R.replace('/api/','/lib/')+'abbonamento.js');
  const oggi = new Date(), giorni = n => new Date(oggi.getTime() + n*86400000).toISOString().slice(0,10);
  const canali = JSON.stringify([
    {nome:'instagram',url:'https://instagram.com/a'},{nome:'tiktok',url:'https://tiktok.com/@a'},{nome:'listino',url:'https://segreto.it/listino.pdf',vip:true,pin:'4321'},
    {nome:'x',url:'https://x.com/a'},{nome:'facebook',url:'https://facebook.com/a'},{nome:'youtube',url:'https://youtube.com/a'},{nome:'linkedin',url:'https://linkedin.com/in/a'}]);
  const base = {stato:'attivo',proprietario_id:anna.id,created_at:new Date().toISOString(),config_canali:canali,bio:'ciao',
    review_url:'https://g.page/r',quickpass_premio_a:'P',quickpass_premio_b:'R',lead_capture_attivo:'true',gallery_data:'["https://res.cloudinary.com/a.jpg"]',
    quick_action_tipo:'whatsapp',quick_action_url:'393331112222',modulo_vcf:JSON.stringify({telefono1:'111',telefono2:'222',indirizzo:'Via Roma 1'})};
  rows.push({id:'pc1',username_system:'inprova',data_scadenza:giorni(30),...base},{id:'pc2',username_system:'finitaprova',data_scadenza:giorni(-30),...base},
    {id:'pc3',username_system:'omaggiogold',data_scadenza:giorni(-30),plan:'GOLD',...base},{id:'pc4',username_system:'intolleranza',data_scadenza:giorni(-5),...base});
  ok(pianoEffettivo({fields:riga('inprova')})==='GOLD' && pianoEffettivo({fields:riga('intolleranza')})==='GOLD' && pianoEffettivo({fields:riga('finitaprova')})==='BASE' && pianoEffettivo({fields:riga('omaggiogold')})==='GOLD' && pianoEffettivo({fields:{stato:'in attesa'}})==='GOLD',
    'piano effettivo: Gold in prova e nei 14 giorni di tolleranza, Base dopo, Gold per gli omaggi, tutto sbloccato in configurazione');
  let r=await call('get-profile.js',{query:{u:'inprova'}});
  let f=r.body.fields, ch=JSON.parse(f.config_canali);
  ok(f.piano_effettivo==='GOLD' && f.review_url && f.quickpass_premio_a && f.gallery_data && ch.length===7,'in prova il pubblico vede tutto (tre mesi di accesso completo)');
  ok(!JSON.stringify(r.body).includes('segreto.it') && !JSON.stringify(r.body).includes('4321') && ch.find(c=>c.vip).vault===2,'VIP Vault: link e PIN non arrivano mai al browser dei visitatori');
  r=await call('get-profile.js',{query:{u:'finitaprova'}});
  f=r.body.fields; ch=JSON.parse(f.config_canali);
  ok(r.code===200 && f.piano_effettivo==='BASE' && f.bio==='ciao' && !f.review_url && !f.quickpass_premio_a && !f.lead_capture_attivo && !f.gallery_data && !f.quick_action_url,'modello C: finita la prova la tag resta online con le sole sezioni Base');
  ok(ch.length===5 && !ch.some(c=>c.vip) && JSON.parse(f.modulo_vcf).telefono1==='111' && !JSON.parse(f.modulo_vcf).telefono2 && !JSON.parse(f.modulo_vcf).indirizzo,'modello C: nel Base 5 link, niente VIP Vault e solo i contatti principali');
  ok(riga('finitaprova').review_url && riga('finitaprova').gallery_data,'modello C: i contenuti avanzati restano conservati nel database');
  r=await call('get-profile.js',{query:{u:'finitaprova'},headers:conSessione(jwtAnna)});
  ok(r.body.fields.review_url && r.body.fields.piano_effettivo==='BASE' && JSON.parse(r.body.fields.config_canali)[2].pin==='4321','il proprietario riceve tutto (l\'editor conserva i contenuti) e il piano effettivo');
  r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'finitaprova',bio:'aggiornata'}});
  ok(r.code===200 && riga('finitaprova').bio==='aggiornata','modello C: dopo la prova la tag si può ancora modificare');
  r=await call('add-lead.js',{method:'POST',body:{u:'finitaprova',nome:'X',contatto:'3330000000'}});
  ok(r.code===404,'modello C: nel Base il Vasetto contatti non riceve nuovi contatti');
  r=await call('quickpass.js',{method:'POST',body:{u:'finitaprova',azione:'invito',nome:'X',dispositivo:'telefono-x-000000001'}});
  ok(r.code===410,'modello C: nel Base QuickGift non crea nuovi link');
  r=await call('get-profile.js',{query:{u:'omaggiogold'}});
  ok(r.body.fields.piano_effettivo==='GOLD' && r.body.fields.review_url,'piano Gold assegnato (omaggio): tutto visibile anche dopo la prova');
  // VIP Vault: verifica del PIN sul server
  r=await call('get-profile.js',{method:'POST',body:{azione:'vault',u:'inprova',vault:2,pin:'0000'},ip:'6.6.6.1'});
  ok(r.code===403 && !JSON.stringify(r.body).includes('segreto'),'VIP Vault: PIN errato rifiutato, nessun link');
  r=await call('get-profile.js',{method:'POST',body:{azione:'vault',u:'inprova',vault:2,pin:'4321'},ip:'6.6.6.1'});
  ok(r.code===200 && r.body.url==='https://segreto.it/listino.pdf','VIP Vault: con il PIN giusto il server restituisce il link');
  r=await call('get-profile.js',{method:'POST',body:{azione:'vault',u:'inprova',vault:0,pin:'4321'},ip:'6.6.6.1'});
  ok(r.code===404,'VIP Vault: un canale non riservato non si apre con il PIN');
  r=await call('get-profile.js',{method:'POST',body:{azione:'vault',u:'finitaprova',vault:2,pin:'4321'},ip:'6.6.6.1'});
  ok(r.code===404,'VIP Vault: nel piano Base il canale riservato non si apre');
  let bloccato=false;
  for(let i=0;i<12;i++){ r=await call('get-profile.js',{method:'POST',body:{azione:'vault',u:'intolleranza',vault:2,pin:'9'+i},ip:'6.6.6.9'}); if(r.code===429) bloccato=true; }
  ok(bloccato,'VIP Vault: tentativi limitati (niente prove a raffica del PIN)');
  // La tag pubblica (anteprima del proprietario) usa gli STESSI elenchi del server
  const { CAMPI_GOLD, CAMPI_PREMIUM, LINK_BASE } = await import(R.replace('/api/','/lib/')+'abbonamento.js');
  const tl=fs.readFileSync(new URL('../tag-logic.js', import.meta.url),'utf8');
  const elenco=nome=>JSON.parse(tl.match(new RegExp('const '+nome+' = (\\[[\\s\\S]*?\\]);'))[1].replace(/'/g,'"'));
  ok(JSON.stringify(elenco('CAMPI_GOLD_TAG'))===JSON.stringify(CAMPI_GOLD) && JSON.stringify(elenco('CAMPI_PREMIUM_TAG'))===JSON.stringify(CAMPI_PREMIUM) && tl.includes('const LINK_BASE_TAG = '+LINK_BASE+';'),'piano: tag pubblica e server usano gli stessi elenchi di sezioni');
  ok(!tl.includes('pinRiservato') && !/input\.value === /.test(tl),'VIP Vault: nessun confronto del PIN nel browser');
  const el=fs.readFileSync(new URL('../edit-logic.js', import.meta.url),'utf8'), eh=fs.readFileSync(new URL('../edit.html', import.meta.url),'utf8');
  ok(!eh.includes('sbloccaPianoInAnteprima') && !el.includes("userPlan = pianoSimulato") && el.includes("data.fields?.piano_effettivo"),'editor: niente più «Simula», il piano arriva dal server');
}
{
  // CONTATORI ANONIMI DEL PERCORSO (17/11/2026): solo totali per giorno, nessun dato personale; pagina Numeri riservata
  const conta = ev => [...contatori].filter(([k]) => k.endsWith('|'+ev)).reduce((t,[,n]) => t+n, 0);
  const prima = Object.fromEntries(['home_visita','nome_verificato','nome_prenotato','console_aperta','tag_condivisa'].map(e => [e, conta(e)]));
  await call('track-view.js',{method:'POST',query:{evento:'home'},ip:'9.9.9.1'});
  await call('check-and-create.js',{method:'POST',body:{tag:'contatoretest'},ip:'9.9.9.2'});
  await call('account.js',{method:'POST',headers:conSessione(jwtAnna),body:{azione:'mie-tag'}});
  rows.push({id:'ct1',username_system:'contaclick',stato:'attivo',data_scadenza:'2099-01-01',created_at:new Date().toISOString(),analytics_log:'[]'});
  await call('track-click.js',{method:'POST',body:{u:'contaclick',sezione:'CONDIVISIONE TAG'},ip:'9.9.9.3'});
  ok(conta('home_visita')===prima.home_visita+1 && conta('nome_verificato')===prima.nome_verificato+1 && conta('nome_prenotato')===prima.nome_prenotato+1 && conta('console_aperta')===prima.console_aperta+1 && conta('tag_condivisa')===prima.tag_condivisa+1,
    'contatori: home, nome provato, nome prenotato, Identity Console e condivisione contati');
  const d0=conta('nome_digitato'); await call('track-view.js',{method:'POST',query:{evento:'digitato'},ip:'9.9.9.4'});
  ok(conta('nome_digitato')===d0+1,'contatori: «nome iniziato a scrivere» nella home contato (audit home 07/12/2026)');
  // PAGINA DI ATTIVAZIONE (24/12/2026): conta solo con il nome di una tag in attesa; tag già attiva = «piani consultati»
  rows.push({id:'ckatt',username_system:'attesacheckout',stato:'in attesa',created_at:new Date().toISOString()});
  const ck0=conta('checkout_visita'), pv0=conta('piani_visti');
  await call('track-view.js',{method:'POST',query:{evento:'checkout'},ip:'9.9.8.1'});
  await call('track-view.js',{method:'POST',query:{evento:'checkout',u:'nonesiste'},ip:'9.9.8.2'});
  ok(conta('checkout_visita')===ck0 && conta('piani_visti')===pv0,'attivazione: pagina aperta senza nome o con un nome inesistente non si conta');
  await call('track-view.js',{method:'POST',query:{evento:'checkout',u:'attesacheckout'},ip:'9.9.8.3'});
  ok(conta('checkout_visita')===ck0+1,'attivazione: con il nome di una tag in attesa si conta');
  await call('track-view.js',{method:'POST',query:{evento:'checkout',u:'contaclick'},ip:'9.9.8.4'});
  ok(conta('checkout_visita')===ck0+1 && conta('piani_visti')===pv0+1,'attivazione: tag già attiva («Cambia piano») conta come piani consultati, non come attivazione');
  // PROVENIENZA (15/12/2026): ?da= dei link dei social, solo valori dell'elenco chiuso
  const ig0=conta('da_ig_home'), th0=conta('da_threads_tag'), tot0=contatori.size;
  await call('track-view.js',{method:'POST',query:{evento:'home',da:'IG'},ip:'9.9.9.5'});
  await call('track-view.js',{method:'POST',query:{evento:'home',da:'mario_rossi'},ip:'9.9.9.6'});
  rows.push({id:'ct0',username_system:'fontetag',stato:'attivo',data_scadenza:'2099-01-01',created_at:new Date().toISOString(),views:0});
  await call('track-view.js',{method:'POST',query:{u:'fontetag',da:'threads'},ip:'9.9.9.7'});
  ok(conta('da_ig_home')===ig0+1 && conta('da_threads_tag')===th0+1 && ![...contatori.keys()].some(k=>k.includes('mario')),
    'provenienza: ?da=ig sulla home e ?da=threads su una tag contati; valori fuori elenco ignorati');
  const { contaEvento, eventoFonte } = await import(R.replace('/api/','/lib/')+'contatori.js');
  ok(eventoFonte('x','home')==='da_x_home' && eventoFonte('X','tag')==='da_x_tag' && eventoFonte('twitter','home')===null,'provenienza: sigla ?da=x per X accettata (17/12/2026)');
  const n=contatori.size; await contaEvento('email_di_mario@x.it'); await contaEvento('evento_inventato');
  ok(contatori.size===n,'contatori: solo eventi dell\'elenco chiuso, nessun dato personale come nome di evento');
  ok([...contatori.keys()].every(k=>/^\d{4}-\d{2}-\d{2}\|[a-z_]+$/.test(k)),'contatori: nel database solo giorno, evento e numero');
  for(let i=0;i<25;i++) await call('track-view.js',{method:'POST',query:{evento:'home'},ip:'9.9.9.50'});
  const h0=conta('home_visita');
  await call('track-view.js',{method:'POST',query:{evento:'home'},ip:'9.9.9.60',headers:{'user-agent':'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'}});
  await call('track-view.js',{method:'POST',query:{evento:'home'},ip:'9.9.9.61',headers:{'user-agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36'}});
  ok(conta('home_visita')===h0,'contatori: i robot (Google, browser senza schermo) non contano come visite');
  rows.push({id:'ct2',username_system:'visitecitta',stato:'attivo',data_scadenza:'2099-01-01',created_at:new Date().toISOString(),views:0});
  await call('track-view.js',{method:'POST',query:{u:'visitecitta'},ip:'9.9.9.62',headers:{'user-agent':'Mozilla/5.0 (Linux; Android 14) Mobile','x-vercel-ip-city':'La%20Spezia','x-vercel-ip-country':'IT'}});
  await call('track-view.js',{method:'POST',query:{u:'visitecitta'},ip:'9.9.9.64',headers:{'user-agent':'Mozilla/5.0 (Linux; Android 14) Mobile','x-vercel-ip-city':'Council%20Bluffs','x-vercel-ip-country':'US'}});
  await call('track-view.js',{method:'POST',query:{u:'visitecitta'},ip:'9.9.9.63',headers:{'user-agent':'Googlebot/2.1'}});
  ok(riga('visitecitta').views===1 && Object.keys(JSON.parse(riga('visitecitta').analytics_data).geo).includes('La Spezia, IT'),'statistiche: città in chiaro (niente %20); robot e centri dati non contano come visite');
  // +1 visita iniziale, +2 delle prove sulla provenienza, +20 al massimo dallo stesso indirizzo
  ok(conta('home_visita')<=prima.home_visita+23,'contatori: le visite della home a raffica dallo stesso indirizzo non gonfiano i numeri');
  let r=await call('account.js',{method:'POST',headers:conSessione(jwtAnna),body:{azione:'numeri'}});
  ok(r.code===403,'Numeri: riservati all\'account ufficiale (gli altri account non li vedono)');
  process.env.NUMERI_EMAIL=anna.email;
  r=await call('account.js',{method:'POST',headers:conSessione(jwtAnna),body:{azione:'numeri',giorni:30}});
  ok(r.code===200 && Array.isArray(r.body.numeri.eventi) && r.body.numeri.eventi.some(e=>e.evento==='home_visita') && !JSON.stringify(r.body).includes('@esempio.it'),'Numeri: l\'account ammesso vede i totali, senza email');
  r=await call('account.js',{method:'POST',headers:conSessione(jwtAnna),body:{azione:'mie-tag'}});
  ok(r.body.vede_numeri===true,'Identity Console: il link «Numeri» compare solo all\'account ammesso');
  delete process.env.NUMERI_EMAIL;
  r=await call('account.js',{method:'POST',body:{azione:'numeri'}});
  ok(r.code===401,'Numeri: senza accesso nessun dato');
}
{
  // QUICK PASS ONLINE (02/11/2026): dove si usa il pass e recapito per l'uso online
  rows.push({id:'qp3',username_system:'negoziowebqp',stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',created_at:new Date().toISOString()});
  let r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'negoziowebqp',quickpass_modo:'online',quickpass_contatto:'+39 333 1234567'}});
  ok(r.code===200 && riga('negoziowebqp').quickpass_modo==='online' && riga('negoziowebqp').quickpass_contatto==='+39 333 1234567','quick pass online: modo e recapito salvati');
  r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'negoziowebqp',quickpass_modo:'ovunque'}});
  ok(riga('negoziowebqp').quickpass_modo==='online','quick pass online: un modo non previsto viene ignorato');
  r=await call('get-profile.js',{query:{u:'negoziowebqp'}});
  ok(r.body.fields.quickpass_modo==='online' && r.body.fields.quickpass_contatto==='+39 333 1234567','quick pass online: la tag pubblica sa dove si usa il pass e a chi scrivere');
}
{
  // CANCELLAZIONE DI TAG E ACCOUNT (26/11/2026): l'utente può andarsene in qualsiasi momento
  const dario={id:'44444444-4444-4444-4444-444444444444',email:'dario@esempio.it',email_confirmed_at:'2026-11-01T00:00:00Z'}; utentiExtra.push(dario);
  const jwtDario=apriSessione(dario);
  rows.push({id:'del1',username_system:'dariouno',stato:'attivo',proprietario_id:dario.id,data_scadenza:'2099-01-01',bio:'Ciao',lead_capture_leads:'[{"id":"l1","nome":"Zoe"}]',created_at:new Date().toISOString()});
  rows.push({id:'del2',username_system:'dariodue',stato:'in attesa',proprietario_id:dario.id,created_at:new Date().toISOString()});
  rows.push({id:'del3',username_system:'annaresta',stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',created_at:new Date().toISOString()});
  tabelleQP.quickpass_inviti.push({codice:'invdario',tag:'dariouno'}); tabelleQP.quickpass_pass.push({codice:'passdario',tag:'dariouno'});
  // Tag attiva vuota: la Console dice cosa manca (prima l'account, poi la tag)
  let r=await call('account.js',{method:'POST',headers:conSessione(jwtDario),body:{azione:'mie-tag'}});
  const uno=r.body.tags.find(t=>t.username_system==='dariouno');
  ok(r.code===200 && JSON.stringify(uno.mancanti)==='["foto","contatto"]' && !('mancanti' in r.body.tags.find(t=>t.username_system==='dariodue')),'Identity Console: per una tag attiva incompleta indica cosa manca (foto, contatto)');
  // Tag: serve il nome scritto per conferma
  r=await call('account.js',{method:'POST',headers:conSessione(jwtDario),body:{azione:'elimina-tag',u:'dariouno'}});
  ok(r.code===400 && riga('dariouno'),'elimina tag: senza la conferma scritta non cancella niente');
  r=await call('account.js',{method:'POST',body:{azione:'elimina-tag',u:'dariouno',conferma:'dariouno'}});
  ok(r.code===401 && riga('dariouno'),'elimina tag: senza accesso non cancella niente');
  const adesso=Math.floor(Date.now()/1000), pwdDario=apriSessione(dario,{amr:[{method:'password',timestamp:adesso}]});
  r=await call('account.js',{method:'POST',headers:conSessione(pwdDario),body:{azione:'elimina-tag',u:'annaresta',conferma:'annaresta'}});
  ok(r.code===404 && riga('annaresta'),'elimina tag: la tag di un altro account non si può cancellare');
  // Serve la password appena scritta (26/12/2026): sessione vecchia, o entrata senza password → niente
  for (const [amr,caso] of [[undefined,'senza password'],[[{method:'password',timestamp:adesso-3600}],'password di un\'ora fa'],[[{method:'otp',timestamp:adesso}],'solo codice email']]) {
    const j=apriSessione(dario,{amr});
    r=await call('account.js',{method:'POST',headers:conSessione(j),body:{azione:'elimina-tag',u:'dariouno',conferma:'dariouno'}});
    const r2=await call('account.js',{method:'POST',headers:conSessione(j),body:{azione:'elimina-account',conferma:'ELIMINA'}});
    ok(r.code===403 && r2.code===403 && riga('dariouno') && accountEliminati.length===0,'elimina tag e account: '+caso+' → rifiutato');
  }
  r=await call('account.js',{method:'POST',headers:conSessione(pwdDario),body:{azione:'elimina-tag',u:'@DarioUno',conferma:'dario uno'}});
  ok(r.code===200 && !riga('dariouno') && !tabelleQP.quickpass_inviti.some(x=>x.tag==='dariouno') && !tabelleQP.quickpass_pass.some(x=>x.tag==='dariouno') && riga('dariodue'),'elimina tag: cancellata con contenuti e QuickGift, le altre tag restano');
  r=await call('check-and-create.js',{method:'POST',body:{tag:'dariouno'}});
  ok(r.code===200 && r.body.success,'elimina tag: il nome torna libero');
  // Account: serve ELIMINA
  r=await call('account.js',{method:'POST',headers:conSessione(jwtDario),body:{azione:'elimina-account',conferma:'si'}});
  ok(r.code===400 && accountEliminati.length===0,'elimina account: senza «ELIMINA» non cancella niente');
  process.env.RESEND_API_KEY='re_test'; const primaEmail=emailInviate.length;
  r=await call('account.js',{method:'POST',headers:conSessione(pwdDario),body:{azione:'elimina-account',conferma:'elimina'}});
  ok(r.code===200 && accountEliminati.includes(dario.id) && !rows.some(x=>x.proprietario_id===dario.id) && riga('annaresta'),'elimina account: cancellati account e tutte le sue tag, gli altri account restano');
  const conferma=emailInviate.slice(primaEmail).find(e=>[].concat(e.to).includes('dario@esempio.it'));
  ok(conferma && /eliminato/.test(conferma.subject) && conferma.html.includes('@dariodue'),'elimina account: arriva l\'email di conferma con i nomi delle tag');
  delete process.env.RESEND_API_KEY;
  r=await call('account.js',{method:'POST',headers:conSessione(jwtDario),body:{azione:'mie-tag'}});
  ok(r.code===401,'elimina account: la vecchia sessione non vale più');
}
{
  // NOME MOSTRATO CON PUNTI E TRATTINI (28/11/2026, @lagarage voleva «La.Garage»): stesse lettere, punteggiatura libera
  rows.push({id:'lg1',username_system:'lagarage',stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',created_at:new Date().toISOString()});
  let r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'lagarage',username_display:'@La.Garage'}});
  ok(r.code===200 && riga('lagarage').username_display==='@La.Garage','nome mostrato: «@La.Garage» accettato per @lagarage');
  r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'lagarage',username_display:'La-Garage_TO'}});
  ok(riga('lagarage').username_display==='@La.Garage','nome mostrato: lettere diverse dal @nome rifiutate (resta il precedente)');
  const src=fs.readFileSync(new URL('../edit-logic.js', import.meta.url),'utf8');
  ok(/mqtNome\.canonico\(inputVal\)/.test(src) && !/sono ammessi unicamente gli spazi/.test(src),'editor: il nome mostrato usa la stessa regola del server (non più «solo spazi»)');
}
{
  // TOCCO DELLE FESTE (01/12/2026): solo i valori previsti, visibile ai visitatori (lo mostra feste.js nel periodo)
  rows.push({id:'fe1',username_system:'festetag',stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',created_at:new Date().toISOString()});
  let r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'festetag',tocco_feste:'filigrana'}});
  ok(r.code===200 && riga('festetag').tocco_feste==='filigrana','tocco delle feste: «filigrana» salvato');
  await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'festetag',tocco_feste:'<script>'}});
  await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'festetag',tocco_feste:'cristalli'}});
  ok(riga('festetag').tocco_feste==='filigrana','tocco delle feste: valori non previsti ignorati (anche i temi scartati)');
  await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'festetag',tocco_feste:'nessuno'}});
  r=await call('get-profile.js',{query:{u:'festetag'}});
  ok(riga('festetag').tocco_feste==='nessuno' && r.body.fields.tocco_feste==='nessuno','tocco delle feste: «nessuno» lo spegne e la tag pubblica lo riceve');
  const fj=fs.readFileSync(new URL('../feste.js', import.meta.url),'utf8');
  ok(/PERIODI: \[\{ nome: 'Natale', dal: '12-01', al: '12-26', temi: \['broccato', 'filigrana', 'notte'\] \}/.test(fj),'tocco delle feste: Natale dal 1° al 26 dicembre con i tre temi scelti');
  for (const v of ['fuochi','perlage','mezzanotte']) { await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'festetag',tocco_feste:v}}); ok(riga('festetag').tocco_feste===v,'tocco delle feste, Capodanno: «'+v+'» salvato'); }
}
{
  // STATISTICHE SENZA IL TITOLARE (02/12/2026): visite e clic del proprietario non si contano, anche se il telefono
  // non lo riconosce (es. QR inquadrato con la fotocamera): basta la sessione del suo account
  rows.push({id:'st1',username_system:'statpulite',stato:'attivo',proprietario_id:anna.id,views:0,data_scadenza:'2099-01-01',created_at:new Date().toISOString()});
  let r=await call('track-view.js',{method:'POST',query:{u:'statpulite'},headers:conSessione(jwtAnna),ip:'10.9.9.1'});
  ok(r.body.contata===false && r.body.titolare===true && (riga('statpulite').views||0)===0,'statistiche: la visita del titolare (con la sua sessione) non si conta');
  r=await call('track-view.js',{method:'POST',query:{u:'statpulite'},headers:conSessione(jwtBruno),ip:'10.9.9.2'});
  ok(r.code===200 && riga('statpulite').views===1,'statistiche: la visita di un altro account si conta');
  r=await call('track-view.js',{method:'POST',query:{u:'statpulite'},ip:'10.9.9.3'});
  ok(r.code===200 && riga('statpulite').views===2,'statistiche: la visita senza account si conta');
  r=await call('track-click.js',{method:'POST',body:{u:'statpulite',sezione:'NETWORK'},headers:conSessione(jwtAnna),ip:'10.9.9.1'});
  ok(r.body.titolare===true && !String(riga('statpulite').analytics_log||'').includes('NETWORK'),'statistiche: i clic del titolare non finiscono nel registro');
  r=await call('track-click.js',{method:'POST',body:{u:'statpulite',sezione:'NETWORK'},ip:'10.9.9.4'});
  ok(r.code===200 && String(riga('statpulite').analytics_log||'').includes('NETWORK'),'statistiche: i clic dei visitatori sì');
}
{
  // STATISTICHE PER GIORNO, ORA E PROVENIENZA (27/12/2026, lib/visite.js)
  const {aggiungiVisita,giornoEOra,provenienza,dispositivo}=await import('../lib/visite.js');
  rows.push({id:'gio1',username_system:'statgiorni',stato:'attivo',views:5,data_scadenza:'2099-01-01',created_at:new Date().toISOString(),analytics_data:JSON.stringify({os:{iOS:0,Android:4,Other:1},geo:{'Turin, IT':5}})});
  const iph={'user-agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Instagram 350','x-vercel-ip-city':'Cuneo','x-vercel-ip-country':'IT'};
  await call('track-view.js',{method:'POST',query:{u:'statgiorni'},headers:iph,ip:'10.8.1.1'});
  await call('track-view.js',{method:'POST',query:{u:'statgiorni',da:'qr'},headers:iph,ip:'10.8.1.2'});
  await call('track-view.js',{method:'POST',query:{u:'statgiorni',r:'mario<b>'},headers:{'user-agent':'Mozilla/5.0 (Linux; Android 14)'},ip:'10.8.1.3'});
  const d=JSON.parse(riga('statgiorni').analytics_data),{giorno,ora}=giornoEOra();
  ok(riga('statgiorni').views===8 && d.os.iOS===2 && d.os.Android===5,'statistiche: gli iPhone si contano come iOS e i totali vecchi restano');
  ok(d.geo['Turin, IT']===5 && d.geo['Cuneo, IT']===2,'statistiche: le città vecchie restano');
  ok(d.giorni[giorno] && Object.values(d.giorni[giorno].h).reduce((a,b)=>a+b,0)===3 && ora in d.giorni[giorno].h,'statistiche: visite con giorno e ora di Roma');
  ok(d.giorni[giorno].f.ig===1 && d.giorni[giorno].f.qr===1 && d.giorni[giorno].f.diretto===1 && Object.keys(d.giorni[giorno].f).length===3,'statistiche: provenienza da app, QR e link diretto (solo sigle note)');
  ok(giornoEOra(new Date('2026-12-31T23:30:00Z')).giorno==='2027-01-01' && giornoEOra(new Date('2026-12-31T23:30:00Z')).ora==='0' && giornoEOra(new Date('2026-07-01T10:00:00Z')).ora==='12','statistiche: mezzanotte e ora legale giuste');
  ok(provenienza('IG')==='ig' && provenienza('','google')==='google' && provenienza('','','x FBAN')==='fb' && dispositivo('Windows NT')==='Desktop','statistiche: provenienza e dispositivo riconosciuti');
  let v={}; for(let i=0;i<500;i++) v=aggiungiVisita(v,{os:'iOS',luogo:'C'+i+', IT',fonte:'ig',adesso:new Date(Date.UTC(2026,0,1,12)+i*86400000)});
  const g=Object.values(v.giorni);
  ok(g.length===367 && g.filter(x=>x.h).length===93 && g.filter(x=>x.n===1).length===274 && Object.keys(v.geo).length===41 && v.geo.Altre===460,'statistiche: il registro resta piccolo (un anno, ore per 92 giorni, 40 città)');
  ok(aggiungiVisita([1],{os:'iOS',luogo:'X',fonte:'ig'}).os.iOS===1,'statistiche: dati rovinati non fermano il conteggio');
}
{
  // PAGAMENTI E LISTINO PREZZI (10/12/2026): valori in ordine, niente codice, solo Premium e Gold per i visitatori
  rows.push({id:'pg1',username_system:'pagatag',stato:'attivo',proprietario_id:anna.id,data_scadenza:'2099-01-01',created_at:new Date().toISOString()});
  const pag={intestatario:'Mario  Rossi',iban:'it60 x054 2811 1010 0000 0123 456',paypal:'paypal.me/mario',satispay:'https://tag.satispay.com/mario',revolut:'https://evil.com/revolut.me',extra:'x'};
  const lis=[{nome:'Taglio uomo',durata:'30 min',prezzo:'€ 20'},{nome:'<b>Barba</b>',prezzo:'10 €',nota:''},{nome:'',prezzo:'5'},...Array.from({length:50},(_, i)=>({nome:'Voce '+i,prezzo:'1'}))];
  let r=await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'pagatag',pagamenti_data:JSON.stringify(pag),listino_data:JSON.stringify(lis)}});
  const p=JSON.parse(riga('pagatag').pagamenti_data||'{}'), l=JSON.parse(riga('pagatag').listino_data||'[]');
  ok(r.code===200 && p.iban==='IT60X0542811101000000123456' && p.intestatario==='Mario Rossi','pagamenti: IBAN maiuscolo senza spazi, intestatario in ordine');
  ok(p.paypal==='https://paypal.me/mario' && p.satispay==='https://tag.satispay.com/mario' && !p.revolut && !p.extra,'pagamenti: link solo https ai domini del servizio (un altro dominio si scarta)');
  ok(l.length===40 && l[0].durata==='30 min' && l[1].nome==='‹b›Barba‹/b›' && !('nota' in l[1]) && l.every(v=>v.nome),'listino: massimo 40 voci, senza codice, le voci senza nome si scartano');
  await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'pagatag',listino_data:JSON.stringify({titolo:'<b>Menu</b> del giorno molto molto lungo',voci:lis,altro:'x'})}});
  const lt=JSON.parse(riga('pagatag').listino_data);
  ok(lt.titolo.startsWith('‹b›Menu') && lt.titolo.length<=24 && lt.voci.length===40 && !lt.altro,'listino: il nome scelto dal titolare si salva corto e senza codice');
  await call('update-profile.js',{method:'POST',headers:conSessione(jwtAnna),body:{username_system:'pagatag',pagamenti_data:JSON.stringify({iban:'IT12 non valido'})}});
  ok(riga('pagatag').pagamenti_data==='{}','pagamenti: IBAN non valido scartato');
  r=await call('get-profile.js',{query:{u:'pagatag'}});
  ok(r.body.fields.listino_data && r.body.fields.listino_data.includes('Taglio uomo'),'listino: la tag pubblica lo riceve (in prova = tutto sbloccato)');
  const { filtraPerPiano } = await import(R.replace('/api/','/lib/')+'abbonamento.js');
  const fb=filtraPerPiano({listino_data:'[1]',pagamenti_data:'{}',bio:'x'},'BASE'), fp=filtraPerPiano({listino_data:'[1]',pagamenti_data:'{}'},'PREMIUM');
  ok(!fb.listino_data && !fb.pagamenti_data && fb.bio && fp.listino_data && fp.pagamenti_data,'pagamenti e listino: esclusi dal Base, inclusi da Premium in su');
}
