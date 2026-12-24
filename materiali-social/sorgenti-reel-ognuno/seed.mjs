const B='http://localhost:8788';
const canali=[['Facebook','fab fa-facebook-f'],['Instagram','fab fa-instagram'],['TikTok','fab fa-tiktok'],['LinkedIn','fab fa-linkedin-in']].map(([n,i])=>({nome:n,url:'https://example.com/',vip:false,official:true,iconClass:i}));
const r=await fetch(B+'/__seed',{method:'POST',body:JSON.stringify({username_system:'myquicktag',stato:'attivo',plan:'GOLD',data_inizio:'2026-11-09',data_scadenza:'2027-02-07',
 username_display:'@MYQUICKTAG',sottotitolo:'Esiste un solo @tuonome. Prenotalo.',
 bio:'Il tuo biglietto da visita digitale in un solo @nome.',digital_style:'satin_rose',digital_layout:'divider',tocco_feste:'broccato',
 avatar_url:'/avatar-reel-tmp.png',email:'info@myquicktag.it',modulo_vcf:JSON.stringify({telefono1:'',telefono2:'',indirizzo:''}),
 config_canali:JSON.stringify(canali),sito_web:'https://www.myquicktag.it/',
 gallery_data:JSON.stringify(['/avatar-reel-tmp.png']),partners_data:JSON.stringify([{nome:'Partner',url:'https://www.myquicktag.it/'}]),
 quick_action_tipo:'link',quick_action_label:'Prenota il tuo @nome gratis',quick_action_url:'https://www.myquicktag.it/',quick_action_copertina:'true',
 live_status_color:'green',live_status_text:'Nomi ancora liberi: prenota il tuo.',live_status_action_type:'email',live_status_action_label:'Richiedi info',live_status_action_url:'info@myquicktag.it',
 quickpass_amici_per_premio:1,quickpass_modo:'negozio',video_url:'https://youtube.com/shorts/x',video_cta_text:'Prenota il tuo @nome',video_cta_url:'https://www.myquicktag.it/',
 lead_capture_attivo:'true',lead_capture_titolo:'Lascia la tua mail per ricevere informazioni',shop_attivo:'false',pagamenti_data:'{}',
 listino_data:JSON.stringify([{nome:'Piano gold gratuito per tre mesi',durata:'90 giorni',prezzo:'0,00 euro'}])})});
console.log(r.status, await r.text());
