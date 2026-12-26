// ============================================================
// PAGAMENTI E LISTINO PREZZI (10/12/2026, piano PREMIUM e GOLD)
// ============================================================
// pagamenti_data: { intestatario, iban, paypal, satispay, revolut } — il visitatore copia l'IBAN
// o apre il link di pagamento. myquicktag non tocca mai i soldi: sono solo indicazioni.
// listino_data: [{ nome, durata, prezzo, nota }] — le voci del listino, in ordine. Con un nome scelto dal titolare
// (es. «Menu», «Trattamenti», 26/12/2026) diventa { titolo, voci: [...] }.
// Qui si mettono in ordine i valori; la pulizia dal codice nascosto la fa poi lib/pulizia.js.

const MAX_VOCI_LISTINO = 40;

function leggi(valore, vuoto) {
  if (valore && typeof valore === 'object') return valore;
  try { const v = JSON.parse(String(valore || '')); return v && typeof v === 'object' ? v : vuoto; } catch { return vuoto; }
}

function testo(v, max) {
  return String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

// IBAN: maiuscolo, senza spazi; se non ha la forma giusta si scarta
export function normalizzaIban(v) {
  const iban = String(v ?? '').replace(/[\s-]+/g, '').toUpperCase();
  return /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban) ? iban : '';
}

// Link di pagamento: solo https e solo i domini del servizio scelto
const DOMINI = {
  paypal: ['paypal.me', 'paypal.com'],
  satispay: ['satispay.com'],
  revolut: ['revolut.me', 'revolut.com']
};
export function normalizzaLinkPagamento(servizio, v) {
  let s = String(v ?? '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  let url;
  try { url = new URL(s); } catch { return ''; }
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const ammessi = DOMINI[servizio] || [];
  if (!ammessi.some(d => host === d || host.endsWith('.' + d))) return '';
  url.protocol = 'https:';
  const fuori = url.toString();
  return fuori.length <= 200 ? fuori : '';
}

export function normalizzaPagamenti(valore) {
  const p = leggi(valore, {});
  if (Array.isArray(p)) return '{}';
  const out = {};
  const intestatario = testo(p.intestatario, 60);
  const iban = normalizzaIban(p.iban);
  if (iban) { out.iban = iban; if (intestatario) out.intestatario = intestatario; }
  for (const servizio of Object.keys(DOMINI)) {
    const link = normalizzaLinkPagamento(servizio, p[servizio]);
    if (link) out[servizio] = link;
  }
  return JSON.stringify(out);
}

export function normalizzaListino(valore) {
  const dati = leggi(valore, []);
  const l = Array.isArray(dati) ? dati : dati.voci;
  if (!Array.isArray(l)) return '[]';
  const titolo = Array.isArray(dati) ? '' : testo(dati.titolo, 24);
  const voci = [];
  for (const r of l) {
    if (!r || typeof r !== 'object') continue;
    const voce = { nome: testo(r.nome, 60), durata: testo(r.durata, 20), prezzo: testo(r.prezzo, 20), nota: testo(r.nota, 80) };
    if (!voce.nome) continue;
    for (const k of ['durata', 'nota']) if (!voce[k]) delete voce[k];
    voci.push(voce);
    if (voci.length >= MAX_VOCI_LISTINO) break;
  }
  return JSON.stringify(titolo && voci.length ? { titolo, voci } : voci);
}
