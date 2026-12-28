// ============================================================
// ACCESSO AL DATABASE (Supabase, tabella "tags")
// ============================================================
// Usato SOLO dalle funzioni in api/, con la chiave segreta del server: il browser
// non parla mai direttamente col database.
//
// I record vengono restituiti nella stessa forma usata ai tempi di Airtable
// ({ id, createdTime, fields }), con i campi vuoti omessi, così la logica delle api/
// e le risposte al frontend restano identiche.
import { fetchConRetry } from './fetch-retry.js';
import { nomeTag } from './nome-canonico.js';

const TABELLA = 'tags';

function restUrl(query = '', percorso = TABELLA) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    throw new Error('Variabili d\'ambiente mancanti su Vercel: SUPABASE_URL e/o SUPABASE_SECRET_KEY');
  }
  return `${process.env.SUPABASE_URL}/rest/v1/${percorso}${query}`;
}

function intestazioni(extra = {}) {
  const chiave = process.env.SUPABASE_SECRET_KEY;
  const h = { apikey: chiave, 'Content-Type': 'application/json', ...extra };
  // Le vecchie chiavi "service_role" (JWT) vanno anche nell'header Authorization
  if (chiave && chiave.startsWith('eyJ')) h.Authorization = `Bearer ${chiave}`;
  return h;
}

async function errore(response, azione) {
  let dettagli;
  try { dettagli = await response.json(); } catch { dettagli = null; }
  const e = new Error(`Database: ${azione} non riuscito (${response.status})`);
  e.status = response.status;
  e.code = dettagli && dettagli.code;
  // Solo codice e messaggio: il campo "details" di Postgres può contenere i valori della riga
  // (es. "Failing row contains (...)", password protetta compresa) e non deve finire nei log
  e.dettagli = dettagli ? { code: dettagli.code, message: dettagli.message, hint: dettagli.hint } : null;
  return e;
}

// Riga del database → record "alla Airtable" (campi null o "" omessi)
function comeRecord(riga) {
  const { id, created_at, updated_at, ...colonne } = riga;
  const fields = {};
  for (const [k, v] of Object.entries(colonne)) {
    if (v !== null && v !== '') fields[k] = v;
  }
  return { id, createdTime: created_at, fields };
}

// Forma canonica (lib/nome-canonico.js): ogni ricerca usa la stessa forma salvata nel database
export function normalizzaUsername(username) {
  return nomeTag(username);
}

// Cerca una tag per username. colonne: elenco opzionale per leggere solo alcuni campi.
export async function trovaTag(username, colonne) {
  const select = colonne ? ['id', 'created_at', ...colonne].join(',') : '*';
  const query = `?username_system=eq.${encodeURIComponent(normalizzaUsername(username))}&select=${select}&limit=1`;
  const response = await fetchConRetry(restUrl(query), { headers: intestazioni() });
  if (!response.ok) throw await errore(response, 'lettura');
  const righe = await response.json();
  return righe.length > 0 ? comeRecord(righe[0]) : null;
}

// Crea una tag. Se lo username esiste già restituisce null (vincolo "unique" del database).
export async function creaTag(fields) {
  const response = await fetchConRetry(restUrl(), {
    method: 'POST',
    headers: intestazioni({ Prefer: 'return=representation' }),
    body: JSON.stringify(fields)
  }, 0); // niente retry: una creazione ripetuta risulterebbe "già occupata"
  if (response.status === 409) return null;
  if (!response.ok) throw await errore(response, 'creazione');
  const righe = await response.json();
  return comeRecord(righe[0]);
}

export async function aggiornaTag(id, fields) {
  const response = await fetchConRetry(restUrl(`?id=eq.${encodeURIComponent(id)}`), {
    method: 'PATCH',
    headers: intestazioni({ Prefer: 'return=minimal' }),
    body: JSON.stringify(fields)
  });
  if (!response.ok) throw await errore(response, 'aggiornamento');
}

export async function eliminaTag(id) {
  const response = await fetchConRetry(restUrl(`?id=eq.${encodeURIComponent(id)}`), {
    method: 'DELETE',
    headers: intestazioni({ Prefer: 'return=minimal' })
  });
  if (!response.ok) throw await errore(response, 'eliminazione');
}

// Aggiunge UNA voce in cima a un elenco (contatti o click) direttamente nel database,
// senza leggere e riscrivere l'elenco: nessun visitatore lo vede, nessun invio si perde.
// Restituisce false se la tag non esiste. Funzioni SQL in supabase/migrations/.
async function aggiungiInCima(funzione, campo, username, voce) {
  const response = await fetchConRetry(restUrl('', `rpc/${funzione}`), {
    method: 'POST',
    headers: intestazioni(),
    body: JSON.stringify({ p_username: normalizzaUsername(username), [campo]: voce })
  }, 0); // niente retry: una voce aggiunta due volte risulterebbe doppia
  if (!response.ok) throw await errore(response, funzione);
  return (await response.json()) === true;
}

export function aggiungiLead(username, lead) {
  return aggiungiInCima('aggiungi_lead', 'p_lead', username, lead);
}

export function registraClick(username, click) {
  return aggiungiInCima('registra_click', 'p_click', username, click);
}

// Azioni del proprietario sui contatti raccolti: 'visti', 'richiamato', 'elimina'.
// Restituisce l'elenco aggiornato (array) oppure null se la tag non esiste.
export async function gestisciLead(username, azione, id = null, valore = true) {
  const response = await fetchConRetry(restUrl('', 'rpc/gestisci_lead'), {
    method: 'POST',
    headers: intestazioni(),
    body: JSON.stringify({ p_username: normalizzaUsername(username), p_azione: azione, p_id: id, p_valore: valore })
  });
  if (!response.ok) throw await errore(response, 'gestisci_lead');
  const testo = await response.json();
  return testo === null ? null : JSON.parse(testo);
}

// Contatori anonimi del percorso (lib/contatori.js): +1 all'evento di oggi
export async function contaEventoDb(evento) {
  const response = await fetchConRetry(restUrl('', 'rpc/conta_evento'), {
    method: 'POST', headers: intestazioni(), body: JSON.stringify({ p_evento: evento })
  }, 0); // niente retry: un evento contato due volte sarebbe doppio
  if (!response.ok) throw await errore(response, 'conta_evento');
}
// Numeri per la pagina del titolare (solo totali, nessun dato personale)
export async function numeriLancioDb(giorni) {
  const response = await fetchConRetry(restUrl('', 'rpc/numeri_lancio'), {
    method: 'POST', headers: intestazioni(), body: JSON.stringify({ p_giorni: giorni })
  });
  if (!response.ok) throw await errore(response, 'numeri_lancio');
  return await response.json();
}

// Limiti ai tentativi: true se il tentativo è consentito (lib/limiti.js)
export async function consumaTentativo(chiave, max, finestraSecondi) {
  const response = await fetchConRetry(restUrl('', 'rpc/consuma_tentativo'), {
    method: 'POST',
    headers: intestazioni(),
    body: JSON.stringify({ p_chiave: chiave, p_max: max, p_finestra_secondi: finestraSecondi })
  }, 0);
  if (!response.ok) throw await errore(response, 'consuma_tentativo');
  return (await response.json()) === true;
}

// Nomi riservati (tabella nomi_riservati): 'black', 'gold' oppure null se il nome è libero
export async function tipoNomeRiservato(nome) {
  const response = await fetchConRetry(restUrl('', 'rpc/controlla_nome'), {
    method: 'POST',
    headers: intestazioni(),
    body: JSON.stringify({ p_nome: nome })
  });
  if (!response.ok) throw await errore(response, 'controlla_nome');
  return await response.json();
}

// Tag di un account (dashboard): solo le colonne che servono all'elenco
export async function tagDelProprietario(proprietarioId) {
  const colonne = 'id,created_at,username_system,username_display,stato,plan,data_inizio,data_scadenza,views,draft_json,lead_capture_leads,proprietario_id,quickpass_premio_a,quickpass_premio_b,avatar_url,sottotitolo,bio,email,modulo_vcf,config_canali';
  const query = `?proprietario_id=eq.${encodeURIComponent(proprietarioId)}&select=${colonne}&order=created_at.asc`;
  const response = await fetchConRetry(restUrl(query), { headers: intestazioni() });
  if (!response.ok) throw await errore(response, 'lettura tag dell\'account');
  return (await response.json()).map(comeRecord);
}

// Promemoria del giorno dopo (lib/email.js): tag attive con un promemoria in attesa,
// attivate da almeno "oreMinime" ore e non da più di 4 giorni (chi arriva tardi non lo riceve più)
export async function tagDaRicordare(oreMinime = 20, limite = 50) {
  const ora = Date.now();
  const prima = new Date(ora - oreMinime * 3600000).toISOString();
  const dopo = new Date(ora - 4 * 86400000).toISOString();
  const colonne = 'id,created_at,username_system,username_display,stato,avatar_url,sottotitolo,bio,email,modulo_vcf,config_canali,proprietario_id,email_benvenuto_il';
  const query = `?stato=eq.attivo&promemoria_in_attesa=eq.true&promemoria_il=is.null&proprietario_id=not.is.null&email_benvenuto_il=lt.${encodeURIComponent(prima)}&email_benvenuto_il=gt.${encodeURIComponent(dopo)}&select=${colonne}&limit=${limite}`;
  const response = await fetchConRetry(restUrl(query), { headers: intestazioni() });
  if (!response.ok) throw await errore(response, 'lettura promemoria');
  return (await response.json()).map(comeRecord);
}

// Prenotazioni in scadenza (lib/email.js → emailScadenza): tag "in attesa" collegate a un account,
// prenotate tra 12 e 24 ore fa (la prenotazione dura 24 ore) e ancora senza avviso
export async function prenotazioniInScadenza(limite = 50) {
  const ora = Date.now();
  const da = new Date(ora - 24 * 3600000).toISOString();
  const a = new Date(ora - 12 * 3600000).toISOString();
  const colonne = 'id,created_at,username_system,username_display,stato,proprietario_id';
  const query = `?stato=eq.${encodeURIComponent('in attesa')}&proprietario_id=not.is.null&avviso_scadenza_il=is.null&created_at=gt.${encodeURIComponent(da)}&created_at=lt.${encodeURIComponent(a)}&select=${colonne}&limit=${limite}`;
  const response = await fetchConRetry(restUrl(query), { headers: intestazioni() });
  if (!response.ok) throw await errore(response, 'lettura prenotazioni in scadenza');
  return (await response.json()).map(comeRecord);
}

// Email (verificata) del titolare, letta dagli account di Supabase solo al momento del promemoria:
// la tabella tags non contiene mai l'email dell'account (funzione SQL email_del_proprietario)
export async function emailDelProprietario(proprietarioId) {
  const response = await fetchConRetry(restUrl('', 'rpc/email_del_proprietario'), {
    method: 'POST', headers: intestazioni(), body: JSON.stringify({ p_id: proprietarioId })
  });
  if (!response.ok) throw await errore(response, 'lettura email del titolare');
  const email = await response.json();
  return typeof email === 'string' && email.includes('@') ? email : null;
}

// CANCELLAZIONE (26/11/2026, migrazione 20261126000000): funzioni SQL che controllano il proprietario
// e cancellano tutto insieme. eliminaTagAccount → true se la tag era sua ed è stata cancellata.
export async function eliminaTagAccount(proprietarioId, tag) {
  const response = await fetchConRetry(restUrl('', 'rpc/elimina_tag_account'), {
    method: 'POST', headers: intestazioni(), body: JSON.stringify({ p_utente: proprietarioId, p_tag: tag })
  }, 0);
  if (!response.ok) throw await errore(response, 'eliminazione tag');
  return (await response.json()) === true;
}

// Cancella tutte le tag dell'account e l'account di Supabase Auth. Restituisce quante tag ha cancellato.
export async function eliminaAccount(proprietarioId) {
  const response = await fetchConRetry(restUrl('', 'rpc/elimina_account'), {
    method: 'POST', headers: intestazioni(), body: JSON.stringify({ p_utente: proprietarioId })
  }, 0);
  if (!response.ok) throw await errore(response, 'eliminazione account');
  return Number(await response.json()) || 0;
}

// Assegna il proprietario SOLO se la tag non ne ha già uno (operazione unica nel database:
// due richieste contemporanee non possono assegnarla a due account). true = assegnata.
export async function assegnaProprietario(id, proprietarioId, altriCampi = {}) {
  const query = `?id=eq.${encodeURIComponent(id)}&proprietario_id=is.null`;
  const response = await fetchConRetry(restUrl(query), {
    method: 'PATCH',
    headers: intestazioni({ Prefer: 'return=representation' }),
    body: JSON.stringify({ ...altriCampi, proprietario_id: proprietarioId })
  }, 0);
  if (!response.ok) throw await errore(response, 'assegnazione proprietario');
  const righe = await response.json();
  return Array.isArray(righe) && righe.length === 1;
}

// Nome protetto assegnato a una persona precisa (colonna nomi_riservati.assegnato_a): email o null
export async function nomeAssegnatoA(nome) {
  const response = await fetchConRetry(restUrl('', 'rpc/nome_assegnato_a'), {
    method: 'POST',
    headers: intestazioni(),
    body: JSON.stringify({ p_nome: nome })
  });
  if (!response.ok) throw await errore(response, 'nome_assegnato_a');
  return await response.json();
}

// Segnalazione di un visitatore su una tag pubblica (tabella segnalazioni)
export async function aggiungiSegnalazione(segnalazione) {
  const response = await fetchConRetry(restUrl('', 'segnalazioni'), {
    method: 'POST',
    headers: intestazioni({ Prefer: 'return=minimal' }),
    body: JSON.stringify(segnalazione)
  }, 0); // niente retry: una segnalazione ripetuta risulterebbe doppia
  if (!response.ok) throw await errore(response, 'segnalazione');
}

// ============================================================
// QUICK PASS (tabelle quickpass_inviti e quickpass_pass, migrazione 20261029000000)
// ============================================================
// Accesso semplice alle righe: filtri "uguale a" (oggetto colonna → valore), ordinamento e limite.
function filtriQuery(filtri = {}) {
  return Object.entries(filtri).map(([k, v]) => `${encodeURIComponent(k)}=eq.${encodeURIComponent(v)}`).join('&');
}

export async function leggiRighe(tabella, filtri, { colonne = '*', ordine = null, limite = null } = {}) {
  let query = `?${filtriQuery(filtri)}&select=${colonne}`;
  if (ordine) query += `&order=${ordine}`;
  if (limite) query += `&limit=${limite}`;
  const response = await fetchConRetry(restUrl(query, tabella), { headers: intestazioni() });
  if (!response.ok) throw await errore(response, `lettura ${tabella}`);
  return response.json();
}

// Conta le righe senza leggerle: il database restituisce al massimo 1.000 righe per lettura,
// quindi "leggi e conta" sbaglia oltre quella soglia (es. un influencer con migliaia di regali)
export async function contaRighe(tabella, filtri) {
  const response = await fetchConRetry(restUrl(`?${filtriQuery(filtri)}&select=codice&limit=1`, tabella), { headers: intestazioni({ Prefer: 'count=exact' }) });
  if (!response.ok) throw await errore(response, `conteggio ${tabella}`);
  const totale = parseInt(String(response.headers.get('content-range') || '').split('/')[1], 10);
  if (!Number.isFinite(totale)) throw new Error(`conteggio ${tabella} non disponibile`);
  return totale;
}

// Inserisce una riga. Restituisce la riga creata, oppure null se viola un vincolo "unique" (409).
export async function inserisciRiga(tabella, valori) {
  const response = await fetchConRetry(restUrl('', tabella), {
    method: 'POST',
    headers: intestazioni({ Prefer: 'return=representation' }),
    body: JSON.stringify(valori)
  }, 0); // niente retry: un inserimento ripetuto creerebbe un doppione
  if (response.status === 409) return null;
  if (!response.ok) throw await errore(response, `inserimento ${tabella}`);
  return (await response.json())[0] || null;
}

// Aggiorna le righe che corrispondono ai filtri e le restituisce: con un filtro sullo stato
// (es. stato = 'attivo') è un'operazione atomica, che riesce una volta sola.
export async function aggiornaRighe(tabella, filtri, valori) {
  const response = await fetchConRetry(restUrl(`?${filtriQuery(filtri)}`, tabella), {
    method: 'PATCH',
    headers: intestazioni({ Prefer: 'return=representation' }),
    body: JSON.stringify(valori)
  }, 0);
  if (!response.ok) throw await errore(response, `aggiornamento ${tabella}`);
  return response.json();
}
