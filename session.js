// ============================================================
// ACCOUNT E SESSIONI (Supabase Auth) + PORTACHIAVI DELLE TAG
// ============================================================
// L'accesso dei titolari è un ACCOUNT (email verificata + password) gestito da Supabase Auth:
// registrazione, verifica, recupero e cambio password li fa la libreria ufficiale di Supabase
// (caricata solo quando serve) e la password non passa mai dal nostro server.
// - Ogni chiamata a /api/ parte con la sessione dell'account (intestazione Authorization): il
//   server verifica con Supabase chi sei e se la tag è tua (lib/sessione.js).
// - mqt_session_tokens conserva solo le RICEVUTE di prenotazione (tag in attesa, 24 ore).
// - mqt_keys / mqt_logged_user ricordano su questo dispositivo quali tag apri (comodità, non
//   sono una prova di identità).
(function () {
    // Progetto Supabase: SEMPRE quello del server (api/account.js?azione=config), così il sito di prova
    // e quello pubblico usano ciascuno il proprio database senza impostazioni diverse nel browser.
    const LIBRERIA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.js';
    const INTEGRITA = 'sha384-BWcjm9OdFth9TbhCxZPdm+gAOUMAzQy9nmTs12ioXdCcbVnJaPMn+fMUoQCLt60R';
    const fetchOriginale = window.fetch.bind(window);

    async function leggiConfig() {
        try { const c = JSON.parse(sessionStorage.getItem('mqt_supabase') || 'null'); if (c && c.url && c.chiave) return c; } catch (e) {}
        const r = await fetchOriginale('/api/account?azione=config');
        const c = await r.json();
        if (!c.success) throw new Error('Configurazione di accesso non disponibile');
        try { sessionStorage.setItem('mqt_supabase', JSON.stringify({ url: c.url, chiave: c.chiave })); } catch (e) {}
        return c;
    }

    // Link arrivati via email (conferma dell'account, recupero password): li gestisce accesso.html
    (function () {
        const h = location.hash || '';
        if (location.pathname !== '/accesso.html' && /(^#|&)(access_token|error_code)=/.test(h)) {
            const recupero = /(^#|&)type=recovery(&|$)/.test(h);
            location.replace('/accesso.html' + (recupero ? '?modo=nuova-password' : '') + h);
        }
    })();

    function leggiTokens() {
        try { return JSON.parse(localStorage.getItem('mqt_session_tokens') || '{}') || {}; }
        catch (e) { return {}; }
    }
    function normalizza(tag) {
        return String(tag || '').replace('@', '').trim().toLowerCase();
    }
    // ============================================================
    // ACCESSO TEMPORANEO (26/12/2026, richiesta del titolare: demo sul telefono di un altro)
    // ============================================================
    // Senza la spunta «Resta collegato» (accesso.html) la sessione sta in sessionStorage: vale solo per quella scheda,
    // non lascia nel telefono né l'accesso né l'elenco delle tag, e finisce dopo 30 minuti senza usarla
    // (Chrome può riaprire una scheda chiusa con la sua memoria: la scadenza serve per questo).
    const TEMP = 'mqt_accesso_temporaneo', TEMP_MS = 30 * 60 * 1000;
    function temporaneo() { try { return sessionStorage.getItem(TEMP) !== null; } catch (e) { return false; } }
    function memorie() { const m = []; try { m.push(sessionStorage); } catch (e) {} try { m.push(localStorage); } catch (e) {} return m; }
    const memoriaSessione = {
        getItem: function (k) { for (const m of memorie()) { const v = m.getItem(k); if (v !== null) return v; } return null; },
        setItem: function (k, v) {
            const temp = temporaneo();
            (temp ? sessionStorage : localStorage).setItem(k, v);
            (temp ? localStorage : sessionStorage).removeItem(k);
        },
        removeItem: function (k) { memorie().forEach(function (m) { m.removeItem(k); }); }
    };
    // Accesso temporaneo fermo da troppo: si cancella. true = appena scaduto
    function scadenzaTemporaneo() {
        if (!temporaneo() || Date.now() - Number(sessionStorage.getItem(TEMP)) < TEMP_MS) return false;
        chiaviSessione().forEach(function (k) { memoriaSessione.removeItem(k); });
        sessionStorage.removeItem(TEMP);
        return true;
    }
    function usatoOra() { if (!scadenzaTemporaneo() && temporaneo()) try { sessionStorage.setItem(TEMP, String(Date.now())); } catch (e) {} }
    ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, usatoOra, { capture: true, passive: true }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && scadenzaTemporaneo()) location.reload(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted && scadenzaTemporaneo()) location.reload(); });

    // C'è una sessione dell'account salvata su questo dispositivo? (la validità la decide Supabase)
    function chiaviSessione() {
        const out = [];
        memorie().forEach(function (m) { for (let i = 0; i < m.length; i++) { const k = m.key(i); if (/^sb-.+-auth-token$/.test(k) && !out.includes(k)) out.push(k); } });
        return out;
    }
    function haSessioneSalvata() {
        scadenzaTemporaneo();
        return chiaviSessione().some(function (k) {
            try {
                const s = JSON.parse(memoriaSessione.getItem(k) || 'null');
                return !!(s && (s.refresh_token || (s.currentSession && s.currentSession.refresh_token)));
            } catch (e) { return false; }
        });
    }

    let promessaClient = null;
    function client() {
        if (promessaClient) return promessaClient;
        promessaClient = new Promise(async function (risolvi, rifiuta) {
            let config;
            try { config = await leggiConfig(); } catch (e) { promessaClient = null; return rifiuta(e); }
            function crea() {
                try {
                    const chiave = 'sb-' + new URL(config.url).hostname.split('.')[0] + '-auth-token';
                    risolvi(window.supabase.createClient(config.url, config.chiave, {
                        auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: chiave, storage: memoriaSessione }
                    }));
                } catch (e) { rifiuta(e); }
            }
            if (window.supabase && window.supabase.createClient) return crea();
            const s = document.createElement('script');
            s.src = LIBRERIA; s.integrity = INTEGRITA; s.crossOrigin = 'anonymous';
            s.onload = crea;
            s.onerror = function () { promessaClient = null; rifiuta(new Error('Libreria di accesso non disponibile')); };
            document.head.appendChild(s);
        });
        return promessaClient;
    }

    // CONFERMA CON LA PASSWORD (26/12/2026): per eliminare una tag o l'account e per cambiare email. Apre con Supabase una
    // sessione nuova, solo in memoria: il server accetta l'eliminazione solo da una sessione appena aperta con la password
    // (lib/sessione.js → passwordAppenaScritta). La password non passa mai dal nostro server.
    // { token, chiudi } oppure { errore }
    async function confermaPassword(password) {
        const { data } = await (await client()).auth.getSession();
        if (!data || !data.session) return { errore: 'Accesso scaduto: entra di nuovo.', scaduta: true };
        const config = await leggiConfig();
        const sb = window.supabase.createClient(config.url, config.chiave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'mqt-conferma' } });
        const r = await sb.auth.signInWithPassword({ email: data.session.user.email, password: password });
        if (r.error || !r.data || !r.data.session) {
            const m = String((r.error && r.error.message) || '');
            if (/rate|security|many/i.test(m)) return { errore: 'Troppi tentativi: riprova tra qualche minuto.' };
            if (/fetch|network/i.test(m)) return { errore: 'Errore di connessione. Riprova.' };
            return { errore: 'La password non è corretta.' };
        }
        return { token: r.data.session.access_token, chiudi: async function () { try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {} } };
    }

    // Token di accesso aggiornato (la libreria lo rinnova da sola se è scaduto), oppure null
    async function tokenAccount() {
        if (!haSessioneSalvata()) return null;
        try {
            const sb = await client();
            const { data } = await sb.auth.getSession();
            return data && data.session ? data.session.access_token : null;
        } catch (e) { return null; }
    }

    // Ogni chiamata alle nostre API parte con la sessione dell'account, se c'è
    window.fetch = async function (risorsa, opzioni) {
        try {
            const url = typeof risorsa === 'string' ? risorsa : (risorsa && risorsa.url) || '';
            const nostra = url.startsWith('/api/') || url.startsWith(location.origin + '/api/');
            if (nostra) {
                const token = await tokenAccount();
                if (token) {
                    opzioni = Object.assign({}, opzioni || {});
                    const h = new Headers(opzioni.headers || (typeof risorsa !== 'string' && risorsa.headers) || {});
                    if (!h.has('Authorization')) h.set('Authorization', 'Bearer ' + token);
                    opzioni.headers = h;
                }
            }
        } catch (e) { /* in caso di problemi la chiamata parte comunque, senza sessione */ }
        return fetchOriginale(risorsa, opzioni);
    };

    function aggiungiChiave(tag) {
        tag = normalizza(tag);
        if (!tag || temporaneo()) return;
        let chiavi = [];
        try { chiavi = JSON.parse(localStorage.getItem('mqt_keys') || '[]'); } catch (e) {}
        if (!chiavi.includes(tag)) chiavi.push(tag);
        try { localStorage.setItem('mqt_keys', JSON.stringify(chiavi)); } catch (e) {}
    }

    // ============================================================
    // POCKET NELL'ACCOUNT (23/11/2026): con un account le tag salvate stanno anche nella tabella "pocket"
    // (Supabase, protetta: ognuno vede solo le sue) e si ritrovano su ogni browser e dispositivo.
    // Senza account restano in questo browser (mqt_pocket), come prima; al primo accesso passano nell'account.
    // ============================================================
    const P_LISTA = 'mqt_pocket', P_ATTESA = 'mqt_pocket_attesa', P_TOLTE = 'mqt_pocket_tolte', P_UNITO = 'mqt_pocket_unito';
    function leggiJson(k, predefinito) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? predefinito : v; } catch (e) { return predefinito; } }
    function scriviJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    const nomeValido = u => /^[a-z0-9_-]{1,40}$/.test(String(u || ''));
    const riga = v => ({ username: v.username, nome: String(v.nome || '').slice(0, 80) || null, salvata_il: v.dataSalvataggio || new Date().toISOString() });
    async function sessionePocket() {
        // Accesso temporaneo: il Pocket del telefono (di un'altra persona) non si mescola con quello dell'account
        if (!haSessioneSalvata() || temporaneo()) return null;
        try {
            const sb = await client();
            const { data } = await sb.auth.getSession();
            return data && data.session ? { sb: sb, uid: data.session.user.id } : null;
        } catch (e) { return null; }
    }
    // ============================================================
    // ALTRI ACCOUNT SU QUESTO TELEFONO (28/11/2026, richiesta del titolare: ha un account personale e quello di
    // @myquicktag e voleva salvare le tag nel Pocket dell'uno, dell'altro o di tutti e due). Come il cambio account di
    // Instagram: l'account principale resta quello di sempre (sb-…-auth-token); gli altri hanno ciascuno la propria
    // sessione Supabase in una chiave separata (mqt-altro-N-auth, che chiaviSessione NON conta come principale).
    // Servono solo al Pocket: le pagine del titolare e le API usano sempre l'account principale.
    // ============================================================
    const A_ELENCO = 'mqt_altri_account';
    const clientAltri = {};
    function elencoAltri() { const l = leggiJson(A_ELENCO, []); return Array.isArray(l) ? l.filter(x => x && x.id && x.email) : []; }
    async function clientAltro(id) {
        if (clientAltri[id]) return clientAltri[id];
        await client(); // carica la libreria e la configurazione
        const config = await leggiConfig();
        clientAltri[id] = window.supabase.createClient(config.url, config.chiave, {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'mqt-altro-' + id + '-auth' }
        });
        return clientAltri[id];
    }
    async function emailPrincipale() {
        if (!haSessioneSalvata()) return '';
        try { const sb = await client(); const { data } = await sb.auth.getSession(); return data && data.session ? String(data.session.user.email || '').toLowerCase() : ''; } catch (e) { return ''; }
    }
    function dimenticaAltro(id) {
        scriviJson(A_ELENCO, elencoAltri().filter(x => x.id !== id));
        try { localStorage.removeItem('mqt-altro-' + id + '-auth'); } catch (e) {}
        delete clientAltri[id];
    }
    const altriAccount = {
        elenco: elencoAltri,
        // Collega un altro account con email e password (solo account già confermati). { ok } oppure { errore }
        aggiungi: async function (email, password) {
            email = String(email || '').trim().toLowerCase();
            if (!haSessioneSalvata()) return { errore: 'Prima accedi con il tuo account principale.' };
            if (temporaneo()) return { errore: 'Con un accesso temporaneo non si possono collegare altri account.' };
            if (email === await emailPrincipale()) return { errore: 'È già l\'account con cui sei entrato.' };
            if (elencoAltri().some(x => x.email === email)) return { errore: 'Questo account è già collegato.' };
            const id = Date.now().toString(36);
            const sb = await clientAltro(id);
            const { data, error } = await sb.auth.signInWithPassword({ email: email, password: password });
            if (error || !data || !data.session) {
                delete clientAltri[id]; try { localStorage.removeItem('mqt-altro-' + id + '-auth'); } catch (e) {}
                const m = error ? String(error.message || '') : '';
                return { errore: /confirm/i.test(m) ? 'Questo account non ha ancora confermato l\'email.' : (/rate|many/i.test(m) ? 'Troppi tentativi: riprova tra qualche minuto.' : 'Email o password non corretti.') };
            }
            scriviJson(A_ELENCO, elencoAltri().concat([{ id: id, email: email }]));
            return { ok: true, id: id };
        },
        // Scollega da questo telefono (l'account e il suo Pocket restano: si esce solo qui)
        togli: async function (id) {
            try { const sb = await clientAltro(id); await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
            dimenticaAltro(id);
        },
        // Sessione valida di un altro account, oppure null (accesso scaduto: va ricollegato)
        sessione: async function (id) {
            try { const sb = await clientAltro(id); const { data } = await sb.auth.getSession(); return data && data.session ? { sb: sb, uid: data.session.user.id } : null; } catch (e) { return null; }
        },
        emailPrincipale: emailPrincipale,
        dimenticaTutti: function () { elencoAltri().forEach(x => dimenticaAltro(x.id)); }
    };

    const pocket = {
        // Salva in un altro account collegato. true = salvata
        aggiungiIn: async function (id, voce) {
            if (!voce || !nomeValido(voce.username)) return false;
            const s = await altriAccount.sessione(id);
            if (!s) return false;
            const { error } = await s.sb.from('pocket').upsert(riga(voce), { onConflict: 'utente,username' });
            return !error;
        },
        // Elenco del Pocket di un altro account (null se l'accesso è scaduto)
        elencoDi: async function (id) {
            const s = await altriAccount.sessione(id);
            if (!s) return null;
            const { data, error } = await s.sb.from('pocket').select('username,nome,salvata_il').order('salvata_il', { ascending: true });
            if (error || !Array.isArray(data)) return null;
            return data.map(r => ({ username: r.username, nome: r.nome || '@' + r.username, url: location.origin + '/u/' + r.username, dataSalvataggio: r.salvata_il }));
        },
        togliDa: async function (id, username) {
            const s = await altriAccount.sessione(id);
            if (!s) return false;
            const { error } = await s.sb.from('pocket').delete().eq('username', username);
            return !error;
        },
        locale: function () { const l = leggiJson(P_LISTA, []); return Array.isArray(l) ? l : []; },
        // Salva la tag: subito in questo browser e, se c'è un account, nell'account. true = è nell'account
        aggiungi: async function (voce) {
            if (!voce || !nomeValido(voce.username)) return false;
            const l = this.locale();
            if (!l.some(x => x.username === voce.username)) { l.push(voce); scriviJson(P_LISTA, l); }
            scriviJson(P_TOLTE, leggiJson(P_TOLTE, []).filter(u => u !== voce.username));
            const s = await sessionePocket();
            if (s) {
                const { error } = await s.sb.from('pocket').upsert(riga(voce), { onConflict: 'utente,username' });
                if (!error) return true;
            }
            const attesa = leggiJson(P_ATTESA, []);
            if (!attesa.includes(voce.username)) { attesa.push(voce.username); scriviJson(P_ATTESA, attesa); }
            return false;
        },
        togli: async function (username) {
            scriviJson(P_LISTA, this.locale().filter(x => x.username !== username));
            scriviJson(P_ATTESA, leggiJson(P_ATTESA, []).filter(u => u !== username));
            const s = await sessionePocket();
            if (s) { const { error } = await s.sb.from('pocket').delete().eq('username', username); if (!error) return; }
            const tolte = leggiJson(P_TOLTE, []);
            if (!tolte.includes(username)) { tolte.push(username); scriviJson(P_TOLTE, tolte); }
        },
        // Unione con l'account: la prima volta su questo browser carica tutto il Pocket locale, poi solo
        // le aggiunte e le rimozioni fatte senza account; alla fine il browser ha la stessa lista dell'account.
        // Restituisce la lista aggiornata, oppure null (nessun account o rete assente: resta quella locale)
        sincronizza: async function () {
            const s = await sessionePocket();
            if (!s) return null;
            try {
                const prima = leggiJson(P_UNITO, '') !== s.uid;
                const attesa = leggiJson(P_ATTESA, []);
                const daCaricare = this.locale().filter(x => nomeValido(x.username) && (prima || attesa.includes(x.username)));
                if (daCaricare.length) {
                    const { error } = await s.sb.from('pocket').upsert(daCaricare.map(riga), { onConflict: 'utente,username', ignoreDuplicates: true });
                    if (error) return null;
                }
                const tolte = leggiJson(P_TOLTE, []);
                if (tolte.length) await s.sb.from('pocket').delete().in('username', tolte);
                const { data, error } = await s.sb.from('pocket').select('username,nome,salvata_il').order('salvata_il', { ascending: true });
                if (error || !Array.isArray(data)) return null;
                const lista = data.map(r => ({ username: r.username, nome: r.nome || '@' + r.username, url: location.origin + '/u/' + r.username, dataSalvataggio: r.salvata_il }));
                scriviJson(P_LISTA, lista); scriviJson(P_ATTESA, []); scriviJson(P_TOLTE, []); scriviJson(P_UNITO, s.uid);
                return lista;
            } catch (e) { return null; }
        }
    };

    window.mqtSessione = {
        pocket: pocket,
        altriAccount: altriAccount,
        client: client,
        tokenAccount: tokenAccount,
        haAccount: haSessioneSalvata,
        confermaPassword: confermaPassword,
        // Da chiamare prima dell'accesso: false = accesso temporaneo, solo in questa scheda
        restaCollegato: function (si) {
            try { if (si) sessionStorage.removeItem(TEMP); else sessionStorage.setItem(TEMP, String(Date.now())); } catch (e) {}
        },

        // Ricevuta di prenotazione della tag (le vecchie sessioni "@nome + password" non valgono più)
        token: function (tag) {
            return leggiTokens()[normalizza(tag)] || '';
        },

        salva: function (tag, token) {
            tag = normalizza(tag);
            if (!tag || !token) return;
            const tokens = leggiTokens();
            tokens[tag] = token;
            try { localStorage.setItem('mqt_session_tokens', JSON.stringify(tokens)); } catch (e) {}
        },

        // Puoi provare a lavorare su questa tag da qui? Account collegato su questo dispositivo, oppure
        // ricevuta di prenotazione non scaduta. L'ultima parola è del server (proprietario o no).
        valida: function (tag) {
            if (haSessioneSalvata()) return true;
            const parti = this.token(tag).split('.');
            return parti.length === 3 && Number(parti[1]) > Date.now();
        },

        // Ricorda su questo dispositivo le tag dell'account (dashboard, login)
        ricordaTags: function (tags) {
            (tags || []).forEach(aggiungiChiave);
            (tags || []).forEach(t => this.segnaMiaTag(t));
        },
        // TAG DEL TITOLARE SU QUESTO TELEFONO (02/12/2026): memoria che resta anche dopo "Esci", così le visite del
        // titolare alla propria tag non si contano nelle statistiche nemmeno senza accesso. Solo sul telefono, mai inviata.
        segnaMiaTag: function (tag) {
            tag = normalizza(tag); if (!tag || temporaneo()) return;
            const l = leggiJson('mqt_mie_tag_dispositivo', []);
            if (Array.isArray(l) && !l.includes(tag)) { l.push(tag); scriviJson('mqt_mie_tag_dispositivo', l.slice(-20)); }
        },
        eMiaTag: function (tag) {
            const l = leggiJson('mqt_mie_tag_dispositivo', []);
            return Array.isArray(l) && l.includes(normalizza(tag));
        },
        dimenticaMiaTag: function (tag) {
            const l = leggiJson('mqt_mie_tag_dispositivo', []);
            if (Array.isArray(l)) scriviJson('mqt_mie_tag_dispositivo', l.filter(x => x !== normalizza(tag)));
        },
        ricorda: aggiungiChiave,

        // Toglie la tag dal portachiavi del dispositivo. Bozze locali e Pocket restano.
        rimuovi: function (tag) {
            tag = normalizza(tag);
            try {
                let chiavi = [];
                try { chiavi = JSON.parse(localStorage.getItem('mqt_keys') || '[]'); } catch (e) {}
                localStorage.setItem('mqt_keys', JSON.stringify(chiavi.filter(k => normalizza(k) !== tag)));
                const tokens = leggiTokens();
                delete tokens[tag];
                localStorage.setItem('mqt_session_tokens', JSON.stringify(tokens));
                if (normalizza(localStorage.getItem('mqt_logged_user')) === tag) localStorage.removeItem('mqt_logged_user');
            } catch (e) {}
        },

        // Esci dall'account su questo dispositivo (ovunque = tutti i dispositivi)
        esci: async function (ovunque) {
            try { const sb = await client(); await sb.auth.signOut({ scope: ovunque ? 'global' : 'local' }); } catch (e) {}
            try {
                chiaviSessione().forEach(function (k) { memoriaSessione.removeItem(k); });
                // Accesso temporaneo sul telefono di un altro: i suoi dati (Pocket, tag, altri account) non si toccano
                if (temporaneo()) { sessionStorage.removeItem(TEMP); return; }
                localStorage.removeItem('mqt_keys');
                localStorage.removeItem('mqt_logged_user');
                // Il Pocket già unito all'account resta nell'account: su questo browser non si lascia una copia
                if (localStorage.getItem(P_UNITO)) [P_LISTA, P_ATTESA, P_TOLTE, P_UNITO].forEach(function (k) { localStorage.removeItem(k); });
                // Uscendo dall'account principale si scollegano anche gli altri account di questo telefono
                altriAccount.dimenticaTutti();
            } catch (e) {}
        },

        // Pagine del proprietario: il server dice se la tag è dell'account (fields.sei_proprietario).
        // false → si va alle proprie tag (o all'accesso, se su questo dispositivo non c'è un account).
        proprietarioOppureEsci: function (fields, tag) {
            if (!fields || !fields.has_password || fields.sei_proprietario) return true;
            if (haSessioneSalvata()) window.location.href = '/dashboard.html?avviso=non-tua';
            else this.scaduta(tag);
            return false;
        },

        // Sessione scaduta o mancante: avvisa e porta all'accesso, poi si torna qui
        scaduta: function (tag) {
            alert('Accedi al tuo account\n\nPer sicurezza entra di nuovo con la tua email e la tua password. Le modifiche non pubblicate restano salvate su questo dispositivo.');
            window.location.href = '/accesso.html?motivo=sessione&torna=' + encodeURIComponent(location.pathname + location.search);
        }
    };

    // Se c'è una sessione salvata, la libreria si prepara subito (rinnovo del token in anticipo)
    if (haSessioneSalvata()) client().catch(function () {});
})();

// ============================================================
// PULIZIA DEI TESTI DEGLI UTENTI PRIMA DI MOSTRARLI (stessa logica di lib/pulizia.js)
// ============================================================
// Protegge anche i dati salvati prima della pulizia lato server e le bozze locali:
// niente caratteri per scrivere codice HTML, niente link "javascript:" e simili.
(function () {
    const SOSTITUZIONI = { '<': '‹', '>': '›', '"': '”', '`': "'" };
    const ENTITA = { colon: ':', tab: '\t', newline: '\n', sol: '/', lpar: '(', rpar: ')', period: '.', comma: ',', excl: '!', num: '#', amp: '&', semi: ';' };

    function decodificaEntita(s) {
        return s
            .replace(/&#x([0-9a-f]+);?/gi, (m, h) => String.fromCodePoint(parseInt(h, 16) || 32))
            .replace(/&#(\d+);?/g, (m, d) => String.fromCodePoint(Number(d) || 32))
            .replace(/&([a-z]+);/gi, (m, n) => (ENTITA[n.toLowerCase()] !== undefined ? ENTITA[n.toLowerCase()] : m));
    }

    function linkPericoloso(s) {
        const normale = decodificaEntita(s).replace(/[\s\u0000-\u001f\u007f-\u009f]+/g, '').toLowerCase();
        return /^(javascript|vbscript|livescript):/.test(normale) || /^data:(text|application|image\/svg)/.test(normale);
    }

    function testo(valore) {
        if (typeof valore !== 'string') return valore;
        if (linkPericoloso(valore)) return '';
        return valore.replace(/[<>"`]/g, c => SOSTITUZIONI[c]);
    }

    // Un testo che contiene a sua volta un elenco JSON (es. modulo_vcf o gallery_data dentro la bozza
    // draft_json) si pulisce dentro, senza rovinarne le virgolette: come lib/pulizia.js sul server.
    // Senza questo, "Pubblica" dalla tag rimandava al server recapiti e galleria con ” al posto di ".
    function valore(v) {
        if (typeof v === 'string') {
            const t = v.trim();
            if ((t[0] === '{' && t[t.length - 1] === '}') || (t[0] === '[' && t[t.length - 1] === ']')) {
                try { return JSON.stringify(valore(JSON.parse(t))); } catch (e) {}
            }
            return testo(v);
        }
        if (Array.isArray(v)) return v.map(valore);
        if (v && typeof v === 'object') {
            const pulito = {};
            Object.keys(v).forEach(k => { pulito[k] = valore(v[k]); });
            return pulito;
        }
        return v;
    }

    // Campi di una tag: i testi JSON (canali, partner, galleria...) si puliscono dentro
    function campi(fields) {
        const pulito = {};
        Object.keys(fields || {}).forEach(k => {
            const v = fields[k];
            const t = typeof v === 'string' ? v.trim() : '';
            if (t && (t[0] === '[' || t[0] === '{')) {
                try { pulito[k] = JSON.stringify(valore(JSON.parse(t))); return; } catch (e) {}
            }
            pulito[k] = valore(v);
        });
        return pulito;
    }

    window.mqtPulisci = { testo, valore, campi };
})();

// ============================================================
// ANTEPRIMA DELLA FORMA CANONICA DEL @NOME (solo aiuto per l'utente)
// ============================================================
// Stessa trasformazione di lib/nome-canonico.js: "Cristiáno Ronaldo" → "cristianoronaldo".
// La decisione vera la prende sempre il server (api/check-and-create.js).
(function () {
    function canonico(v) {
        const nome = String(v == null ? '' : v)
            .normalize('NFKD')
            .replace(/[̀-ͯ]/g, '')
            .toLowerCase()
            .trim()
            .replace(/^@+/, '')
            .replace(/[\s._-]+/g, '');
        if (!nome) return { errore: 'Scrivi un @nome.' };
        if (/[^a-z0-9]/.test(nome)) return { errore: 'Il @nome può contenere solo lettere e numeri (spazi, punti, trattini e accenti vengono adattati automaticamente).' };
        if (nome.length > 30) return { errore: 'Il @nome può avere al massimo 30 caratteri.' };
        return { nome };
    }
    window.mqtNome = { canonico };
})();

// ============================================================
// @NOME NEL BADGE DELLA TAG (tag pubblica ed editor)
// ============================================================
// Scrive il nome in modo sicuro (textContent) e rimpicciolisce il carattere finché il nome,
// insieme alla "@", sta nella capsula: un nome lungo senza spazi (es. CONCESSIONARIAAUDICUNEO)
// non può andare a capo e prima usciva dai bordi. La misura usa un canvas, quindi funziona
// anche quando la tag è ancora nascosta dietro la copertina.
(function () {
    const LARGHEZZA_TESTO = 196;  // capsula 290px - margini interni (badge) = spazio delle altre forme (220 - 24)
    const MINIMO_PX = 9;
    let canvas = null;

    function larghezza(testo, stile, px, peso) {
        canvas = canvas || document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        ctx.font = `${peso || stile.fontWeight} ${px}px ${stile.fontFamily}`;
        const spaziatura = parseFloat(stile.letterSpacing) || 0;
        return ctx.measureText(testo).width + spaziatura * testo.length;
    }

    function scrivi(el, testoBruto) {
        if (!el) return '';
        let testo = String(testoBruto || 'TUONOME').replace(/[\s\u00A0]+/g, ' ').trim().toUpperCase();
        if (testo.startsWith('@')) testo = testo.substring(1).trim();

        el.textContent = '';
        const brand = document.createElement('span');
        brand.className = 'brand-text';
        brand.style.position = 'relative';
        const at = document.createElement('span');
        at.className = 'at-symbol';
        // In linea con il nome (centrato insieme), stesso colore e peso (style.css, 20/11/2026)
        at.textContent = '@';
        const nome = document.createElement('span');
        nome.id = 'safe-username-span';
        nome.textContent = testo;
        brand.append(at, nome);
        el.appendChild(brand);

        el.dataset.nomeBadge = testo;
        el.style.whiteSpace = 'normal'; el.style.wordBreak = 'normal';
        adatta(el, testo);
        // Il carattere Inter arriva da Google Fonts: quando è caricato si rimisura.
        if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (el.dataset.nomeBadge === testo) adatta(el, testo); });
        return testo;
    }

    function adatta(el, testo) {
        el.style.overflowWrap = 'break-word';
        let px = testo.length > 25 ? 13.6 : testo.length > 18 ? 15.2 : 16.8; // 0.85 / 0.95 / 1.05rem
        el.style.fontSize = px + 'px';

        const stile = getComputedStyle(el);
        const spazio = Math.min(LARGHEZZA_TESTO, (window.innerWidth || 400) - 120);

        // Forma "divider": se il nome sta su una riga il rombo va sotto (classe nome-corto), se va a capo
        // il rombo va esattamente tra le due righe. Si decide misurando il nome, non contando le lettere:
        // "RISTORANTEDALUIGI" (17) sta su una riga e prima aveva il rombo sopra le lettere.
        // 25/11/2026: si contano le righe vere sullo schermo ("@MASSIMO GIACHINO" andava a capo ma la
        // misura senza la "@" diceva una riga, e il rombo finiva sotto invece che in mezzo).
        const wrapper = el.closest('.username-capsule-wrapper');
        if (wrapper) {
            const vere = righeVere(el, px);
            wrapper.classList.toggle('nome-corto', vere ? vere === 1 : larghezza('@' + testo, stile, px) <= spazio);
        }

        // Solo l'esagono (layout "badge", quello di base) rimpicciolisce il nome: nelle forme "divider" e
        // "pure" il nome lungo va a capo apposta.
        const contenitore = el.closest('[data-layout]');
        if (contenitore && (contenitore.getAttribute('data-layout') || 'badge') !== 'badge') return;

        // La parola più lunga deve stare su una riga, "@" compresa.
        const parolaLunga = testo.split(' ').reduce((a, b) => (b.length > a.length ? b : a), '');
        const serve = (p) => larghezza(parolaLunga, stile, p) + larghezza('@', stile, p) + 1;
        while (px > MINIMO_PX && serve(px) > spazio) px -= 0.25;
        el.style.fontSize = px + 'px';
        if (serve(px) > spazio) el.style.overflowWrap = 'anywhere';
    }

    // Righe in cui il nome è davvero disposto (0 se la tag non è ancora visibile: allora si misura)
    function righeVere(el, px) {
        const tops = [];
        const passa = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (passa.nextNode()) {
            const r = document.createRange(); r.selectNodeContents(passa.currentNode);
            for (const q of r.getClientRects()) if (q.width > 0) tops.push(q.top);
        }
        if (!tops.length) return 0;
        tops.sort((a, b) => a - b);
        let n = 1;
        for (let i = 1; i < tops.length; i++) if (tops[i] - tops[i - 1] > px * 0.8) n++;
        return n;
    }

    window.mqtBadgeNome = { scrivi };
})();

// ============================================================
// TESTO DA LEGGERE (Biografia) CON LA PRIMA FRASE IN EVIDENZA (07/12/2026, richiesta del titolare)
// ============================================================
// Tag pubblica ed editor usano la stessa funzione, così l'anteprima è uguale alla tag. Testo sempre
// con textContent (nessun HTML). La prima frase finisce al primo a capo o al primo . ! ? … seguito da
// uno spazio; non si spezza dopo abbreviazioni (Dott., Sig., Ing., es.), iniziali (M.) e sigle (S.r.l.). Se la prima frase
// è tutto il testo o è troppo lunga (oltre 180 caratteri) non si evidenzia niente.
(function () {
    const ABBREVIAZIONI = new Set(['dott', 'dr', 'sig', 'sigg', 'sigra', 'ing', 'avv', 'geom', 'arch', 'prof', 'rag',
        'p', 'es', 'ecc', 'etc', 'n', 'nr', 'tel', 'cell', 'fax', 'cap', 'loc', 'fraz', 'str', 'pza', 'c', 'ca', 'vs', 'st']);
    function primaFrase(testo) {
        const t = String(testo || '').trim();
        const aCapo = t.indexOf('\n');
        const re = /[.!?…]+(?=\s)/g;
        let m, fine = -1;
        while ((m = re.exec(t))) {
            const prima = (t.slice(0, m.index).split(/\s+/).pop() || '').toLowerCase();
            if (m[0] === '.' && (ABBREVIAZIONI.has(prima) || /^[a-zà-ÿ]$/.test(prima) || prima.includes('.'))) continue;
            fine = m.index + m[0].length; break;
        }
        if (aCapo !== -1 && (fine === -1 || aCapo < fine)) fine = aCapo;
        if (fine <= 0 || fine > 180 || t.slice(fine).trim() === '') return null;
        return [t.slice(0, fine), t.slice(fine)];
    }
    function testoLettura(testo) {
        const div = document.createElement('div');
        div.className = 'testo-lettura';
        const parti = primaFrase(testo);
        if (!parti) { div.textContent = String(testo || '').trim(); return div; }
        const attacco = document.createElement('span');
        attacco.className = 'testo-attacco';
        attacco.textContent = parti[0];
        div.appendChild(attacco);
        div.appendChild(document.createTextNode(parti[1].replace(/^\s+/, ''))); // la prima frase va su una riga sua
        return div;
    }
    window.mqtTesto = { primaFrase, lettura: testoLettura };
})();

// ============================================================
// PAGAMENTI E LISTINO PREZZI (10/12/2026): stesso disegno sulla tag e nell'anteprima dell'editor.
// Tutto con textContent (niente HTML scritto dall'utente). I dati li mette in ordine il server
// (lib/pagamenti.js); qui si ricontrolla comunque che i link siano https.
// ============================================================
(function () {
    const CSS = `
#corpoSezione:has(.mqt-sez) { justify-content: flex-start !important; }
#corpoSezione .mqt-sez { display: block !important; width: 100% !important; box-sizing: border-box; margin: 10px 0 auto !important; padding: 0 4px; text-align: left; animation: mqtSezEntra .6s cubic-bezier(.25,1,.3,1) both; }
@keyframes mqtSezEntra { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
#corpoSezione .mqt-sez i { font-size: 1.05rem !important; opacity: 1; margin: 0 !important; }
.mqt-voce { display: flex; align-items: baseline; gap: 12px; padding: 16px 2px; border-bottom: 1px solid rgba(255,255,255,0.06); }
.mqt-voce:last-child { border-bottom: none; }
.mqt-voce-testi { flex: 1; min-width: 0; }
.mqt-voce-nome { color: #f5f5f7; font-size: 0.95rem; font-weight: 400; line-height: 1.35; overflow-wrap: anywhere; }
.mqt-voce-info { color: #86868b; font-size: 0.75rem; margin-top: 4px; line-height: 1.4; overflow-wrap: anywhere; }
.mqt-voce-prezzo { color: #e5c158; font-size: 0.95rem; font-weight: 500; white-space: nowrap; letter-spacing: 0.3px; }
.mqt-iban { background: rgba(229,193,88,0.05); border: 1px solid rgba(229,193,88,0.3); border-radius: 16px; padding: 18px; margin-bottom: 18px; }
.mqt-etichetta { color: #e5c158; font-size: 0.68rem; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 10px; }
.mqt-iban-nome { color: #f5f5f7; font-size: 0.9rem; margin-bottom: 6px; overflow-wrap: anywhere; }
.mqt-iban-codice { color: #f5f5f7; font-size: 0.95rem; letter-spacing: 1.2px; word-spacing: 4px; line-height: 1.6; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.mqt-copia { margin-top: 14px; width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; background: transparent; border: 1px solid #e5c158; color: #e5c158; border-radius: 10px; padding: 13px; font-size: 0.75rem; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; cursor: pointer; font-family: inherit; }
.mqt-copia:active { transform: scale(0.98); background: rgba(229,193,88,0.1); }
.mqt-paga { display: flex; align-items: center; gap: 14px; padding: 16px 4px; border-bottom: 1px solid rgba(255,255,255,0.06); color: #f5f5f7; text-decoration: none; font-size: 0.95rem; }
.mqt-paga:last-of-type { border-bottom: none; }
.mqt-paga .mqt-freccia { margin-left: auto !important; color: #86868b; font-size: 0.8rem !important; }
.mqt-paga-icona { width: 22px; text-align: center; color: #e5c158; }
.mqt-sez-nota { color: #6e6e73; font-size: 0.72rem; line-height: 1.5; margin-top: 18px; text-align: center; }
@media (prefers-reduced-motion: reduce) { #corpoSezione .mqt-sez { animation: none; } }`;
    function stile() {
        if (document.getElementById('mqt-sezioni-stile')) return;
        const s = document.createElement('style');
        s.id = 'mqt-sezioni-stile';
        s.textContent = CSS;
        document.head.appendChild(s);
    }
    function el(tag, classe, testo) {
        const e = document.createElement(tag);
        if (classe) e.className = classe;
        if (testo !== undefined) e.textContent = testo;
        return e;
    }
    function icona(classi) { const i = document.createElement('i'); i.className = classi; i.setAttribute('aria-hidden', 'true'); return i; }
    function leggi(v, vuoto) {
        if (v && typeof v === 'object') return v;
        try { const x = JSON.parse(String(v || '')); return x && typeof x === 'object' ? x : vuoto; } catch (e) { return vuoto; }
    }
    // Il listino è un elenco di voci oppure { titolo, voci } quando il titolare gli dà un nome suo (26/12/2026)
    function voci(v) { const d = leggi(v, []), l = Array.isArray(d) ? d : d.voci; return Array.isArray(l) ? l.filter(r => r && String(r.nome || '').trim()) : []; }
    function linkSicuro(u) { return /^https:\/\/[^\s]+$/i.test(String(u || '')) ? String(u) : ''; }
    function pagamenti(v) {
        const p = leggi(v, {});
        if (Array.isArray(p)) return {};
        const out = {};
        if (/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(String(p.iban || ''))) { out.iban = p.iban; out.intestatario = String(p.intestatario || '').trim(); }
        ['paypal', 'satispay', 'revolut'].forEach(k => { const l = linkSicuro(p[k]); if (l) out[k] = l; });
        return out;
    }
    function copia(testo) {
        if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(testo);
        return new Promise((ok, ko) => {
            const t = document.createElement('textarea');
            t.value = testo; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0;';
            document.body.appendChild(t); t.select();
            try { document.execCommand('copy') ? ok() : ko(); } catch (e) { ko(e); } finally { t.remove(); }
        });
    }
    const SERVIZI = [
        { k: 'paypal', nome: 'Paga con PayPal', icona: 'fab fa-paypal' },
        { k: 'satispay', nome: 'Paga con Satispay', icona: 'fas fa-wallet' },
        { k: 'revolut', nome: 'Paga con Revolut', icona: 'fas fa-money-bill-transfer' }
    ];

    // opzioni: { nome: '@mario', avviso: fn(testo), alClic: fn(cosa) }
    function disegnaPagamenti(dati, opzioni = {}) {
        stile();
        const p = pagamenti(dati);
        const box = el('section', 'mqt-sez mqt-pagamenti');
        if (p.iban) {
            const card = el('div', 'mqt-iban');
            card.appendChild(el('div', 'mqt-etichetta', 'Bonifico'));
            if (p.intestatario) card.appendChild(el('div', 'mqt-iban-nome', p.intestatario));
            card.appendChild(el('div', 'mqt-iban-codice', p.iban.replace(/(.{4})/g, '$1 ').trim()));
            const btn = el('button', 'mqt-copia');
            btn.type = 'button';
            btn.appendChild(icona('far fa-copy'));
            btn.appendChild(document.createTextNode('Copia IBAN'));
            btn.onclick = () => {
                if (opzioni.alClic) opzioni.alClic('COPIA IBAN');
                copia(p.iban).then(() => opzioni.avviso && opzioni.avviso('IBAN copiato'))
                    .catch(() => opzioni.avviso && opzioni.avviso('Copia non riuscita: tieni premuto sul codice'));
            };
            card.appendChild(btn);
            box.appendChild(card);
        }
        SERVIZI.forEach(s => {
            if (!p[s.k]) return;
            const a = el('a', 'mqt-paga');
            a.href = p[s.k]; a.target = '_blank'; a.rel = 'noopener noreferrer';
            const ic = el('div', 'mqt-paga-icona'); ic.appendChild(icona(s.icona));
            a.appendChild(ic);
            a.appendChild(el('div', '', s.nome));
            const fr = icona('fas fa-arrow-up-right-from-square mqt-freccia'); a.appendChild(fr);
            a.onclick = () => { if (opzioni.alClic) opzioni.alClic('PAGA CON ' + s.k.toUpperCase()); };
            box.appendChild(a);
        });
        const chi = opzioni.nome ? `a ${opzioni.nome}` : 'al titolare';
        box.appendChild(el('div', 'mqt-sez-nota', `Il pagamento va direttamente ${chi}. myquicktag non gestisce denaro.`));
        return box;
    }
    function disegnaListino(dati) {
        stile();
        const box = el('section', 'mqt-sez mqt-listino');
        voci(dati).forEach(v => {
            const riga = el('div', 'mqt-voce');
            const testi = el('div', 'mqt-voce-testi');
            testi.appendChild(el('div', 'mqt-voce-nome', String(v.nome).trim()));
            const info = [v.durata, v.nota].map(x => String(x || '').trim()).filter(Boolean).join(' · ');
            if (info) testi.appendChild(el('div', 'mqt-voce-info', info));
            riga.appendChild(testi);
            if (String(v.prezzo || '').trim()) riga.appendChild(el('div', 'mqt-voce-prezzo', String(v.prezzo).trim()));
            box.appendChild(riga);
        });
        return box;
    }
    function haPagamenti(dati) { return Object.keys(pagamenti(dati)).length > 0; }
    function haListino(dati) { return voci(dati).length > 0; }
    function titoloListino(dati) {
        const d = leggi(dati, []);
        return (!Array.isArray(d) && String(d.titolo || '').trim().slice(0, 24)) || 'Listino prezzi';
    }
    // IN EVIDENZA (26-27/12/2026): i canali con la stella; mai quelli chiusi con il PIN. I social diventano icone (al massimo 5),
    // le pagine proprie riquadri con il nome (al massimo 3). Tutti gli altri restano in NETWORK.
    const MAX_EVIDENZA = 3, MAX_SOCIAL = 5;
    function vero(x) { return x === true || x === 'true'; }
    function eSocial(c) { return /^fab fa-/.test((c && c.iconClass) || '') && !/paypal/.test(c.iconClass); }
    function scelti(canali, social) {
        const l = leggi(canali, []);
        return Array.isArray(l) ? l.filter(c => c && vero(c.evidenza) && !vero(c.vip) && String(c.nome || '').trim() && c.url && eSocial(c) === social).slice(0, social ? MAX_SOCIAL : MAX_EVIDENZA) : [];
    }
    // opzioni: { link: fn(url) → indirizzo sicuro, alClic: fn(canale), anteprima: true = non si apre il link }
    function disegnaScelti(box, canali, opzioni, social) {
        if (!box) return;
        box.textContent = '';
        scelti(canali, social).forEach(c => {
            const indirizzo = opzioni.anteprima ? '' : (opzioni.link ? opzioni.link(c.url) : linkSicuro(c.url));
            if (!indirizzo && !opzioni.anteprima) return;
            const a = el(opzioni.anteprima ? 'button' : 'a', social ? 'mqt-social' : 'mqt-evidenza');
            if (opzioni.anteprima) a.type = 'button';
            else { a.href = indirizzo; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
            a.appendChild(icona(/^[a-z0-9 -]{3,60}$/i.test(c.iconClass || '') ? c.iconClass : 'fas fa-link'));
            if (social) { a.setAttribute('aria-label', String(c.nome).trim()); a.title = String(c.nome).trim(); }
            else { a.appendChild(el('span', '', String(c.nome).trim())); a.appendChild(icona('fas fa-chevron-right mqt-evidenza-freccia')); }
            a.onclick = () => { if (opzioni.alClic) opzioni.alClic(c); };
            box.appendChild(a);
        });
        box.hidden = !box.children.length;
    }
    function disegnaEvidenza(box, canali, opzioni = {}) { disegnaScelti(box, canali, opzioni, false); }
    function disegnaSocial(box, canali, opzioni = {}) { disegnaScelti(box, canali, opzioni, true); }
    // STATO IN COPERTINA (27/12/2026): pallino e parole del titolare («In cantiere, lasciami un vocale»); senza parole ONLINE/BUSY/OFFLINE
    function disegnaStato(b, f) {
        if (!b) return false;
        const tipi = { green: ['#10b981', 'Online'], yellow: ['#f59e0b', 'Busy'], red: ['#ef4444', 'Offline'] }, t = tipi[f.live_status_color];
        b.textContent = '';
        b.hidden = !t;
        if (!t) return false;
        const punto = el('i', 'mqt-stato-punto'); punto.style.background = t[0]; punto.style.boxShadow = '0 0 8px ' + t[0];
        b.append(punto, el('span', '', String(f.live_status_micro || '').trim() || String(f.live_status_text || '').trim() || t[1]));
        return true;
    }
    // RIGHE SOTTO GLI AMBIENTI (27/12/2026): cosa c'è dentro davvero, in base a quello che il titolare ha compilato.
    // Al massimo 3 cose, le più utili prima. I nomi degli ambienti restano quelli (scelta del titolare).
    function pieno(v) { return String(v === undefined || v === null ? '' : v).trim() !== ''; }
    function elenco(v) { const l = leggi(v, []); return Array.isArray(l) ? l : []; }
    function contenutiAmbienti(f) {
        const vcf = leggi(f.modulo_vcf, {});
        const canali = elenco(f.config_canali).filter(c => c && pieno(c.nome));
        const breve = (t, max) => { t = String(t).trim(); return t.length > max ? t.slice(0, max - 1).trim() + '…' : t; };
        const scaduto = d => pieno(d) && new Date(d) < new Date();
        const righe = {
            identity: [pieno(f.bio) && 'Biografia', pieno(f.cv) && 'Curriculum', 'QR'],
            business: [haListino(f.listino_data) && titoloListino(f.listino_data), vero(f.lead_capture_attivo) && 'Fatti ricontattare', pieno(f.review_url) && 'Recensioni', haPagamenti(f.pagamenti_data) && 'Pagamenti'],
            media: [elenco(f.gallery_data).length && 'Foto', pieno(f.video_url) && 'Video', pieno(f.pdf_url) && breve(f.pdf_label || 'Documento PDF', 22)],
            network: [(['telefono1', 'telefono2', 'indirizzo', 'email1', 'email2'].some(k => pieno(vcf[k])) || pieno(f.email)) && 'Contatti',
                canali.length && (canali.length === 1 ? breve(canali[0].nome, 22) : 'Social e link'), pieno(f.sito_web) && 'Sito web', elenco(f.partners_data).length && 'Partner'],
            action_center: [pieno(f.quick_action_tipo) && pieno(f.quick_action_url) && !vero(f.quick_action_copertina) && breve(f.quick_action_label || 'Azione rapida', 22),
                pieno(f.flash_text) && !scaduto(f.flash_expiry) && breve(f.flash_micro || 'Promo', 22),
                pieno(f.quickpass_premio_a) && pieno(f.quickpass_premio_b) && !scaduto(f.quickpass_scadenza) && !(pieno(f.quickpass_limite) && parseInt(f.quickpass_limite) <= 0) && 'Un regalo']
        };
        Object.keys(righe).forEach(k => { righe[k] = righe[k].filter(Boolean).slice(0, 3).join(' · '); });
        return righe;
    }
    function descriviAmbienti(f) {
        const righe = contenutiAmbienti(f || {});
        Object.keys(righe).forEach(k => {
            const stanza = document.getElementById('room-' + k.replace('_', '-'));
            if (!stanza) return;
            let riga = stanza.querySelector('.ambiente-riga');
            if (!riga) { riga = el('small', 'ambiente-riga'); stanza.appendChild(riga); }
            riga.textContent = righe[k];
            riga.hidden = !righe[k];
        });
    }
    window.mqtSezioni = { contenutiAmbienti, descriviAmbienti, disegnaPagamenti, disegnaListino, haPagamenti, haListino, titoloListino, eSocial, disegnaEvidenza, disegnaSocial, disegnaStato, MAX_EVIDENZA, MAX_SOCIAL };
})();
