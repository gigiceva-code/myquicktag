import { trovaTag, aggiornaTag } from '../lib/db.js';
import { contaEvento, eventoFonte } from '../lib/contatori.js';
import { nomeTag } from '../lib/nome-canonico.js';
import { entroILimiti } from '../lib/limiti.js';
import { richiestaDelTitolare } from '../lib/sessione.js';
import { aggiungiVisita, daCentroDati, dispositivo, provenienza } from '../lib/visite.js';
export default async function handler(req, res) {
  // Accetta solo richieste POST
  if (req.method !== 'POST') return res.status(405).send('Metodo non consentito');

  // Robot e anteprime automatiche (motori di ricerca, controlli dei link, browser senza schermo) non sono visite vere:
  // non si contano, così le statistiche dei titolari e i Numeri restano fedeli alle persone
  const agente = String(req.headers['user-agent'] || '');
  if (!agente || /bot|crawl|spider|slurp|headless|lighthouse|preview|inspection|facebookexternalhit|python|curl|wget|java\/|go-http|axios|node-fetch|scrapy|monitor|uptime/i.test(agente)) {
    return res.status(200).json({ success: true, contata: false, automatica: true });
  }

  // Contatore anonimo della home (lib/contatori.js): solo +1 al giorno, niente dati; limite contro le raffiche
  if (req.query.evento === 'home') {
    if (await entroILimiti(req, 'home', [{ nome: 'home', per: 'ip', max: 20, finestra: 3600 }])) {
      await contaEvento('home_visita');
      const fonte = eventoFonte(req.query.da, 'home'); // ?da= del link del social (lib/contatori.js → FONTI)
      if (fonte) await contaEvento(fonte);
    }
    return res.status(200).json({ success: true });
  }
  // Passaggi intermedi (23/11/2026; "digitato" 07/12/2026: nella home qualcuno inizia a scrivere un nome): tasto "Attiva gratis" nell'editor e pagina di checkout
  // Pagina di attivazione (24/12/2026): si conta solo se dentro c'è il nome di una tag davvero in attesa di attivazione.
  // Pagina aperta senza nome, link diretti e anteprime non contano; una tag già attiva (titolare che arriva da
  // «Cambia piano» o «Scopri i piani») conta a parte come «piani consultati».
  if (req.query.evento === 'checkout') {
    const nome = nomeTag(req.query.u || '');
    if (nome && await entroILimiti(req, 'passo-checkout', [{ nome: 'passo-checkout', per: 'ip', max: 20, finestra: 3600 }])) {
      try {
        const tag = await trovaTag(nome, ['stato']);
        const stato = tag && tag.fields.stato;
        if (stato === 'in attesa') await contaEvento('checkout_visita');
        else if (stato === 'attivo') await contaEvento('piani_visti');
      } catch (e) { console.error('Contatore attivazione non registrato:', e.dettagli || e.message); }
    }
    return res.status(200).json({ success: true });
  }
  const PASSI = { digitato: 'nome_digitato', attiva: 'attiva_premuto', guida: 'guida_aperta', guidafine: 'guida_finita' };
  if (PASSI[req.query.evento]) {
    if (await entroILimiti(req, 'passo-' + req.query.evento, [{ nome: 'passo-' + req.query.evento, per: 'ip', max: 20, finestra: 3600 }])) await contaEvento(PASSI[req.query.evento]);
    return res.status(200).json({ success: true });
  }

  const { u } = req.query;
  if (!u) return res.status(400).json({ error: "Utente mancante" });

  // --- FIX SICUREZZA: Protezione da iniezioni ---
  // Forma canonica del nome (lib/nome-canonico.js): solo lettere e numeri.
  const safeUsername = nomeTag(u);

  // Contro le visite gonfiate (ricariche a raffica, programmi): oltre questi numeri la visita
  // non si conta, ma il visitatore non vede nessun errore. Larghi apposta: dietro lo stesso IP
  // possono esserci molti telefoni (rete del locale, operatori mobili).
  if (!(await entroILimiti(req, safeUsername, [
    { nome: 'visita', per: 'ip+tag', max: 10, finestra: 3600 },
    { nome: 'visita-ip', per: 'ip', max: 300, finestra: 86400 }
  ]))) {
    return res.status(200).json({ success: true, contata: false });
  }

  try {
    // ====================================================
    // 1. CATTURA DATI INVISIBILI (Dispositivo e Località)
    // ====================================================
    const userAgent = req.headers['user-agent'] || '';
    // Vercel ci regala la città e lo stato in questi header speciali
    // Vercel manda il nome della città codificato (es. "Council%20Bluffs"): lo si salva in chiaro
    let city = req.headers['x-vercel-ip-city'] || 'Sconosciuta';
    try { city = decodeURIComponent(city); } catch (e) { /* nome non decodificabile: resta com'è */ }
    const country = req.headers['x-vercel-ip-country'] || 'XX';

    const os = dispositivo(userAgent);

    // Formattazione stringa località (Es. "Milano, IT")
    const locationKey = city !== 'Sconosciuta' ? `${city}, ${country}` : 'Sconosciuta';

    // Controlli automatici dai centri dati (lib/visite.js): non sono persone, non si contano (27/12/2026)
    if (daCentroDati(locationKey)) return res.status(200).json({ success: true, contata: false, automatica: true });

    // ====================================================
    // 2. RECUPERA I DATI ATTUALI DAL DATABASE
    // ====================================================
    // Leggiamo solo 'views' e 'analytics_data'
    const record = await trovaTag(safeUsername, ['views', 'analytics_data', 'proprietario_id']);

    if (!record) {
        return res.status(404).json({ error: "Utente non trovato" });
    }
    // Il titolare che guarda la propria tag non è una visita (02/12/2026)
    if (await richiestaDelTitolare(req, record.fields.proprietario_id)) {
        return res.status(200).json({ success: true, contata: false, titolare: true });
    }

    const recordId = record.id;
    const currentViews = record.fields.views || 0;
    
    // Inizializza o recupera il pallottoliere JSON
    let analyticsData = {};
    if (record.fields.analytics_data) {
        try {
            analyticsData = JSON.parse(record.fields.analytics_data);
        } catch (e) {
            console.error("Dati analytics vecchi o corrotti, li resetto.");
        }
    }

    // 3. AGGIORNA IL PALLOTTOLIERE (dispositivo, città, giorno, ora e provenienza: lib/visite.js)
    analyticsData = aggiungiVisita(analyticsData, { os, luogo: locationKey, fonte: provenienza(req.query.da, req.query.r, userAgent) });

    // ====================================================
    // 4. SALVA IL PACCHETTO COMPRESSO NEL DATABASE
    // ====================================================
    await aggiornaTag(recordId, {
        views: currentViews + 1,
        analytics_data: JSON.stringify(analyticsData) // Impacchettiamo tutto in una sola cella
    });
    await contaEvento('tag_visita');
    const fonte = eventoFonte(req.query.da, 'tag'); // ?da= del link del social (lib/contatori.js → FONTI)
    if (fonte) await contaEvento(fonte);
    return res.status(200).json({ success: true });

  } catch (e) {
    console.error("CRASH TRACK-VIEW:", e.dettagli || e.message);
    return res.status(500).json({ error: 'Errore server' });
  }
}
