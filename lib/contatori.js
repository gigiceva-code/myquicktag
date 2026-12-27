// ============================================================
// CONTATORI ANONIMI DEL PERCORSO (17/11/2026) — tabella "contatori", migrazione 20261117000000
// ============================================================
// Solo numeri totali per giorno: niente IP, nomi, email o identificativi. Gli eventi sono un elenco chiuso
// e li conta solo il server. Un contatore che non va non deve mai fermare il sito: gli errori si ignorano.
import { contaEventoDb, numeriLancioDb } from './db.js';

export const EVENTI = [
  'home_visita',        // qualcuno apre la home
  'nome_digitato',      // nella home qualcuno inizia a scrivere un nome, anche se poi non preme (07/12/2026)
  'nome_verificato',    // qualcuno prova un @nome
  'nome_prenotato',     // il nome era libero ed è stato prenotato
  'attiva_premuto',     // nell'editor qualcuno preme "Attiva gratis" su una tag prenotata (23/11/2026)
  'checkout_visita',    // si apre la pagina di attivazione con il nome di una tag in attesa (dal 24/12/2026 solo così)
  'piani_visti',        // un titolare di una tag già attiva apre la pagina dei piani («Cambia piano», «Scopri i piani») (24/12/2026)
  'tag_attivata',       // la prenotazione diventa una tag attiva (account collegato)
  'guida_aperta',       // dopo l'attivazione il titolare apre «Configura la tua tag» (guida.html, 27/12/2026)
  'guida_finita',       // e arriva all'ultima schermata
  'console_aperta',     // un titolare apre la sua Identity Console (chi torna)
  'tag_visita',         // visita a una tag pubblica (oltre ai limiti anti-raffica)
  'tag_condivisa',      // clic su CONDIVIDI in una tag
  'contatto_lasciato',  // un visitatore lascia il recapito nel Vasetto
  'quickgift_link',     // qualcuno crea il suo link QuickGift
  'quickgift_richiesto',// qualcuno riceve un regalo QuickGift
  'quickgift_usato'     // un regalo o un premio QuickGift viene confermato in cassa
];

// PROVENIENZA (15/12/2026, richiesta del titolare): i link dei social finiscono con ?da=ig, ?da=threads… Si conta solo
// «una visita arrivata da Instagram», per la home e per le tag: niente IP, niente dati di chi visita. Elenco chiuso.
export const FONTI = ['ig', 'threads', 'tiktok', 'fb', 'linkedin', 'yt', 'wa', 'email', 'x'];
for (const f of FONTI) EVENTI.push('da_' + f + '_home', 'da_' + f + '_tag');
export function eventoFonte(da, dove) {
  const f = String(da || '').toLowerCase();
  return FONTI.includes(f) ? 'da_' + f + '_' + dove : null;
}

export async function contaEvento(evento) {
  if (!EVENTI.includes(evento)) return;
  try { await contaEventoDb(evento); } catch (e) { console.error('Contatore non registrato:', evento, e.dettagli || e.message); }
}

export function numeriLancio(giorni = 30) { return numeriLancioDb(giorni); }

// Chi può vedere la pagina "Numeri": le email elencate in NUMERI_EMAIL su Vercel (separate da virgola),
// altrimenti l'account ufficiale del sito
export function puoVedereNumeri(email) {
  const ammessi = String(process.env.NUMERI_EMAIL || 'info@myquicktag.it').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  return !!email && ammessi.includes(String(email).toLowerCase());
}
