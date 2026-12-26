// Schermo della tag di esempio @marcoferri con il codice vero del sito. Uso: finto-supabase sulla 8788, avatar copiato
// nella radice come avatar-barbiere-tmp.jpg, poi: node tag.mjs <cartella node_modules> <uscita.png>
import { createRequire } from 'module';
const [, , NM, USCITA] = process.argv, { chromium } = createRequire(NM + '/')('playwright'), B = 'http://localhost:8788';
const canali = [['Instagram', 'fab fa-instagram'], ['WhatsApp', 'fab fa-whatsapp']].map(([n, i]) => ({ nome: n, url: 'https://example.com/', vip: false, official: true, iconClass: i }));
await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ username_system: 'marcoferri', stato: 'attivo', data_scadenza: '2099-01-01', plan: 'GOLD', digital_layout: 'divider', digital_style: 'emerald', username_display: '@MARCOFERRI', sottotitolo: 'Barbiere', quick_action_tipo: 'link', quick_action_label: 'Prenota un taglio', quick_action_copertina: 'true', quick_action_url: 'https://example.com/', email: 'esempio@example.com', bio: 'Esempio.', config_canali: JSON.stringify(canali), avatar_url: '/avatar-barbiere-tmp.jpg' }) });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 836 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'it-IT' });
await p.addInitScript(() => { window.__mqtOggi = '2027-01-08'; });
await p.route(u => !u.href.startsWith(B), r => { const m = r.request().url().match(/font-awesome\/[^/]+\/(css|webfonts)\/([^?]+)/); return m ? r.fulfill({ path: NM + '/@fortawesome/fontawesome-free/' + m[1] + '/' + m[2] }) : r.abort(); });
await p.goto(B + '/tag.html?u=marcoferri'); await p.waitForTimeout(4000); await p.screenshot({ path: USCITA }); await b.close();
