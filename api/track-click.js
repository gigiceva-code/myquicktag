import { registraClick, trovaTag } from '../lib/db.js';
import { richiestaDelTitolare, tokenAccount } from '../lib/sessione.js';
import { contaEvento } from '../lib/contatori.js';
import { nomeTag } from '../lib/nome-canonico.js';
import { entroILimiti } from '../lib/limiti.js';

// ============================================================
// STATISTICHE: un visitatore apre una sezione della tag pubblica
// ============================================================
// Il browser invia solo il nome della sezione; data, ora e orario li decide il server e la
// voce viene aggiunta in cima al registro nel database (massimo 1000 voci).
// Oltre i limiti (click a raffica dallo stesso telefono) il click non si conta, senza errori.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Metodo non consentito' });

  const body = req.body || {};
  const username = nomeTag(body.u);
  const sezione = String(body.sezione || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 40);
  if (!username || !sezione) return res.status(400).json({ success: false, error: 'Dati mancanti' });

  if (!(await entroILimiti(req, username, [
    { nome: 'click', per: 'ip+tag', max: 60, finestra: 3600 },
    { nome: 'click-ip', per: 'ip', max: 600, finestra: 86400 }
  ]))) {
    return res.status(200).json({ success: true, contato: false });
  }

  const ora = new Date();
  const click = {
    sezione,
    data: ora.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' }),
    ora: ora.toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }),
    timestamp: ora.getTime()
  };

  try {
    // Il titolare che usa la propria tag non finisce nelle sue statistiche (02/12/2026). Si controlla solo se la
    // richiesta ha una sessione: i visitatori senza account non costano nessuna lettura in più.
    if (tokenAccount(req)) {
      const tag = await trovaTag(username, ['proprietario_id']);
      if (tag && await richiestaDelTitolare(req, tag.fields.proprietario_id)) {
        // le sue condivisioni contano solo nel totale anonimo di myquicktag (pagina Numeri), non nella sua tag
        if (/^CONDIVISIONE|^QUICKGIFT CONDIVISO|^QUICKGIFT LINK TITOLARE/.test(sezione.toUpperCase())) await contaEvento('tag_condivisa');
        return res.status(200).json({ success: true, contato: false, titolare: true });
      }
    }
    const trovata = await registraClick(username, click);
    if (!trovata) return res.status(404).json({ success: false, error: 'Tag non trovata' });
    if (/^CONDIVISIONE|^QUICKGIFT CONDIVISO|^QUICKGIFT LINK TITOLARE/.test(sezione.toUpperCase())) await contaEvento('tag_condivisa');
    return res.status(200).json({ success: true });
  } catch (e) {
    console.error('CRASH TRACK-CLICK:', e.dettagli || e);
    return res.status(500).json({ success: false, error: 'Errore server' });
  }
}
