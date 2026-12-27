// ============================================================
// VISITE DELLA TAG: IL PALLOTTOLIERE (27/12/2026) — sta in tags.analytics_data, letto da analytics.html
// ============================================================
// { os: {iOS, Android, Desktop, Other}, geo: {"Cuneo, IT": n},            ← totali dall'inizio
//   giorni: { "2026-12-27": { h: {"9": 2, "18": 1}, f: {ig: 1, qr: 2} } } ← ore (fuso di Roma) e provenienza
//             dopo 92 giorni resta solo { n: totale, f }, dopo un anno il giorno si toglie }
// Solo conteggi: niente IP e niente che riconosca chi visita.
const MAX_CITTA = 40, GIORNI_CON_ORE = 92, GIORNI_MAX = 366;

// Da dove arriva la visita: ?da= del link, poi il sito di partenza, poi il browser interno delle app
export const PROVENIENZE = ['ig', 'threads', 'tiktok', 'fb', 'linkedin', 'yt', 'wa', 'email', 'x', 'qr', 'google', 'altro'];
export function provenienza(da, sito, agente) {
  for (const s of [da, sito]) { const v = String(s || '').toLowerCase(); if (PROVENIENZE.includes(v)) return v; }
  const a = String(agente || '');
  if (/Instagram/i.test(a)) return 'ig';
  if (/FBAN|FBAV|FB_IAB/i.test(a)) return 'fb';
  if (/TikTok|musical_ly|BytedanceWebview/i.test(a)) return 'tiktok';
  if (/LinkedInApp/i.test(a)) return 'linkedin';
  return 'diretto';
}

export function dispositivo(agente) {
  const a = String(agente || '');
  if (/ipad|iphone|ipod/i.test(a)) return 'iOS';
  if (/android/i.test(a)) return 'Android';
  if (/windows|macintosh|linux|cros/i.test(a)) return 'Desktop';
  return 'Other';
}

// Piccole città con i grandi centri dati (Google, Meta, Amazon…): da lì aprono i link i controlli automatici, non le persone
const CENTRI_DATI = ['hamina, fi', 'luleå, se', 'oudeschip, nl', 'clonee, ie', 'council bluffs, us', 'altoona, us', 'prineville, us', 'moncks corner, us', 'boardman, us', 'forest city, us', 'ashburn, us'];
export const daCentroDati = luogo => CENTRI_DATI.includes(String(luogo || '').toLowerCase());

export function giornoEOra(adesso = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(adesso).map(x => [x.type, x.value]));
  return { giorno: `${p.year}-${p.month}-${p.day}`, ora: String(Number(p.hour)) };
}

const oggetto = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const piuUno = (o, k) => { o[k] = (Number(o[k]) || 0) + 1; };

// Aggiunge una visita e restituisce il pallottoliere aggiornato
export function aggiungiVisita(dati, { os, luogo, fonte, adesso = new Date() }) {
  const d = { ...oggetto(dati) };
  d.os = { iOS: 0, Android: 0, Other: 0, ...oggetto(d.os) };
  d.geo = { ...oggetto(d.geo) };
  d.giorni = { ...oggetto(d.giorni) };
  piuUno(d.os, os);

  const posto = Object.hasOwn(d.geo, luogo) || Object.keys(d.geo).filter(k => k !== 'Altre').length < MAX_CITTA;
  piuUno(d.geo, posto ? luogo : 'Altre');

  const { giorno, ora } = giornoEOra(adesso);
  const g = oggetto(d.giorni[giorno]);
  const nuovo = { ...g, h: { ...oggetto(g.h) }, f: { ...oggetto(g.f) } };
  piuUno(nuovo.h, ora); piuUno(nuovo.f, fonte);
  d.giorni[giorno] = nuovo;

  const oggi = Date.parse(giorno);
  for (const k of Object.keys(d.giorni)) {
    const eta = (oggi - Date.parse(k)) / 86400000;
    if (!(eta <= GIORNI_MAX)) delete d.giorni[k];
    else if (eta > GIORNI_CON_ORE && d.giorni[k].h) {
      d.giorni[k] = { n: Object.values(d.giorni[k].h).reduce((s, x) => s + x, 0), f: d.giorni[k].f };
    }
  }
  return d;
}
