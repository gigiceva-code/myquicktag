# Passaggio di consegne — myquicktag

Da leggere all'inizio di ogni nuova sessione di lavoro, insieme a `PRE-LANCIO.md`
(decisioni aperte e cose da fare prima del lancio). Aggiornato al 27/12/2026.

---

## Come lavorare con il titolare

- Scrivere **in italiano** e **dare del tu** al titolare (richiesta del 23/10/2026), con spiegazioni semplici e concrete: il titolare non è uno sviluppatore.
  Dire cosa cambia per lui e per i clienti, non i dettagli tecnici.
- **Nomi e parole (04/11/2026, richiesta del titolare):** il marchio si scrive sempre **myquicktag**, tutto minuscolo
  (mai "MyQuickTag"). Nei testi usare il maschile universale ("l'amico", non "l'amica").
- **"Clic", non "tocco" (05/11/2026, richiesta del titolare):** nei testi si scrive "con un clic", "fai clic".
- **Marketing e conversione (richiesta del 27/10/2026):** il titolare non è un esperto di web marketing. Per ogni
  cosa che vedono i clienti proporre sempre, di propria iniziativa, la versione più professionale e orientata alla
  conversione (testi, posizione dei pulsanti, anteprime, misurazione), spiegando in breve il perché. Non limitarsi a
  "far funzionare" quello che chiede.
- Prima di cambiare il **prodotto** (piani, prezzi, cosa vede il cliente) chiedere; per correzioni e
  sicurezza si può procedere spiegando dopo.
- **Flusso git:** si lavora sul ramo `sviluppo-v2` (o sul ramo `claude/…` assegnato alla sessione, poi `sviluppo-v2` si riallinea a `main`); quando è pronto si apre una pull request verso
  `main` e, se il titolare lo chiede, la si unisce con "merge commit" (finora l'ha sempre chiesto).
  Dopo l'unione riallineare `sviluppo-v2` a `main` (fast-forward).
- **Prove:** il titolare prova dal telefono. Il Preview di Vercel è protetto (serve l'accesso a Vercel
  o un "link di condivisione"). Dall'11/10/2026 il Preview deve usare il **database di prova**
  (`myquicktag-prova`, vedi sotto): mai provare il codice di `sviluppo-v2` sul database di produzione.
- Il titolare non vuole spese: piano gratuito di Supabase e di Vercel.
- ChatGPT fa da "product strategist": il titolare a volte incolla i suoi messaggi. Valutarli nel merito
  (si può dissentire motivando); l'ultima parola è del titolare.
- **Chi fa cosa (dicembre 2026):** Claude fa immagini, video, testi e codice; **Muse** (assistente AI del titolare,
  lo chiama «Luigi») genera clip AI, pubblica sui social e scrive didascalie e SEO; ChatGPT manda brief da «product
  strategist». **Prima di eseguire un brief di ChatGPT o di Muse se ne parla col titolare** (sua richiesta del 20/12).
  Claude non pubblica mai sui social al posto del titolare.
- **Unione al sito:** si unisce solo quando il titolare scrive «unisci». Il 25/12 ha detto «unisci direttamente senza
  chiedermelo» per la sola PR del passaggio di consegne: non vale come regola generale.
- **Regole del tono e dei contenuti (dicembre 2026, tutte del titolare):**
  - sempre **lusso**, mai «fatto in casa»; colori nero, smeraldo `#50C878`, bianco (oro per i video delle feste);
  - «**IL NUOVO LINK IN BIO**» ben visibile nei video promozionali (eccezioni decise dal titolare: TikTok «donna in rosso»
    e gli auguri di Natale, che sono un augurio e non una pubblicità);
  - le sezioni della tag si chiamano **ambienti**, mai «stanze»;
  - prima il **linguaggio della gente** (numero, Instagram, lavori, «dove ti trovo»), il @nome solo dopo;
  - il titolare **non mostra mai il volto**; niente volti o voci di persone famose; le scene AI su TikTok hanno
    l'etichetta AI (la mette Muse);
  - niente nomi di persone o attività reali senza permesso; i nomi inventati (es. @sofiaranieri, @vittoriadelmar)
    vanno indicati come esempi nei materiali;
  - **mai nominare i concorrenti** nei materiali pubblici;
  - **mai prezzi di Premium/Gold** e **mai «gratis per sempre»**; mai numeri o storie di utenti inventati;
  - **QuickGift resta spento** (decisione del 19/12): non mostrarlo come attivo; confermato il
    27/12: si propone solo dopo il parere legale **e** la prova con tre telefoni;
  - niente dettagli della famiglia del titolare nei materiali.
- **Frase madre (scelta dal titolare il 20/12):** «Ognuno ha qualcosa da condividere. myquicktag gli dà uno spazio
  digitale personale per farlo.» Negli auguri si usa solo la prima metà.

## Scelte volute (non segnalarle come errori negli audit)

- **Tono e stile "lusso"** (24/10/2026, decisione del titolare): grafica, testi, manifest ed esperienza restano sulla linea
  del lusso (es. nero e verde, parole come "Identity", "Elite"). Il glossario "più semplice" proposto nell'audit (punto 2.2)
  non va applicato d'ufficio: eventuali ritocchi ai testi solo se il titolare li chiede e restando in quel tono.

- **Checkout senza pagamento** (`checkout.html`, rifatto il 23/10/2026: "Oggi paghi 0,00 €", "Nessuna carta richiesta",
  niente loghi delle carte): è il segnaposto del futuro pagamento con Stripe. Durante la prova l'attivazione resta gratuita. Va collegato a Stripe quando il titolare decide prezzi e aspetti fiscali.
- **Nomi lunghi senza spazi nelle forme divider e pure** (03/12/2026, decisione del titolare): vanno a capo anche a metà
  parola (es. «@AGRIMACELLERIALAGE / NUINACEVA»); solo l'esagono (badge) rimpicciolisce il nome. Non va «corretto»: il
  titolare deve usare il campo «Come si scrive il tuo nome», che accetta spazi e punti e lo spiega
  (es. «Agri Macelleria La Genuina Ceva», che con il divider va a capo tra le parole).
- Se il titolare indica altre scelte volute, aggiungerle qui.

## Dove sta cosa

- **Sito pubblico:** https://myquicktag.it (Vercel, ramo `main`). Tag pubblica: `/@<nome>` (dal 25/11/2026, rinvio in
  `vercel.json` verso `/u/<nome>`, che resta l'indirizzo vero: manifest, app installate, anteprime WhatsApp, QR).
  ⚠️ **`/@nome` è un indirizzo pubblico** (nelle bio Instagram e nei biglietti dei clienti): la regola in `vercel.json` non va
  mai tolta né cambiata senza un rinvio equivalente. La controllano 12 prove in `test/api.test.mjs` («indirizzo /@nome»),
  che falliscono se la regola sparisce. Su **Instagram** il link va scritto con `https://` davanti
  (`https://myquicktag.it/@nome`), altrimenti per via della `@` lo dà non valido (Massimo, 26/11/2026).
- **Documenti per il titolare:** `KIT-LANCIO-SOCIAL.md` (lancio social e tag ufficiale), `SCHEDA-LEGALE-QUICKGIFT.md`
  (domande per il legale). Tag ufficiale: `@myquicktag` (account info@myquicktag.it, piano GOLD assegnato).
- **Vercel:** team `gigiceva-codes-projects`, progetto `myquicktag`. È l'unico progetto collegato al codice: il doppione
  `myquicktag-e34a` (senza variabili né dominio, rifaceva ogni pubblicazione) è stato eliminato dal titolare il 23/10/2026.
  Variabili: `SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (Production → progetto `myquicktag`;
  Preview → progetto `myquicktag-prova`, impostato il 12/10/2026). Facoltativa: `RINNOVO_GRATUITO=si`
  accende il rinnovo gratuito dalla dashboard (spento di base).
  Funzioni server: 12 su 12 consentite (dal 29/10/2026, con `api/quickpass.js`) dal piano gratuito (limite riportato da forum/issue, da confermare nel pannello).
- **Supabase produzione:** progetto `myquicktag` (id `atlhrkkfovblkhgzfeuo`, Francoforte).
  Tabelle: `tags` (una riga per tag, con `proprietario_id` dopo la migrazione dell'11/10), `limiti` (contatori anti-abuso),
  `nomi_riservati` (nomi protetti: system/black/gold, con `categoria`, `attivo`, `assegnato_a`).
  Tutte con RLS attivo e nessuna policy: ci accede solo il server con la chiave segreta (scelta voluta: il browser non legge mai le tabelle).
  Struttura e funzioni SQL in `supabase/migrations/` (vanno applicate anche al database, non bastano nel codice).
  La migrazione `20261011000000_account_proprietari.sql` è applicata anche alla produzione dal 18/10/2026.
- **Supabase prova:** progetto `myquicktag-prova` (id `lmxxoxrsrwmtunyqlpbh`, Francoforte, gratuito), creato l'11/10/2026
  con tutte le 7 migrazioni. Serve al Preview di Vercel e alle prove di account/recupero password.
  Contiene il nome gold di prova `barsport` assegnato a `mario@esempio.it`.
- **Account (Supabase Auth):** email privata + password, verifica con codice, recupero, sessioni. Le email
  (codici) le manda Supabase: senza un servizio SMTP collegato arrivano **solo ai membri del team del progetto**
  (limite di Supabase), quindi prima del lancio va collegato un servizio di invio (vedi `PRE-LANCIO.md`).
- **Resend (email):** dominio `notifiche.myquicktag.it` verificato il 14/10/2026 (record DNS su register.it) e collegato a
  `myquicktag-prova` e, dal 18/10/2026, anche a `myquicktag` (produzione).
  Modelli in italiano e script di collegamento in `supabase/email/` (vedi `PRE-LANCIO.md` → C).
  Il Supabase di prova risponde con codici di **8 cifre** (`mailer_otp_length`); la pagina di accesso li accetta.
- **Airtable:** non più usato (le basi restano solo come archivio).

## Come è fatto il codice

- Pagine statiche HTML/JS (`index`, `tag` + `tag-logic.js`, `edit` + `edit-logic.js`, `profile`
  = dashboard della singola tag, `contatti`, `account`, `pocket`, `analytics`, `checkout`, `celebration`;
  `accesso` = accedi / crea account / codice / password dimenticata; `dashboard` = tutte le tag dell'account).
- `api/` = funzioni server Vercel; `lib/` = moduli comuni del server:
  `db.js` (Supabase), `pulizia.js` (testi senza codice), `password.js` (scrypt), `limiti.js`,
  `nome-canonico.js` (forma unica dei @nomi: usarla per ogni nome che arriva dal browser),
  `nomi-riservati.js`, `abbonamento.js` (90 giorni + 14 di grazia).
- **Accesso (dall'11/10/2026):** account Supabase Auth. Il browser usa la libreria ufficiale (caricata da `session.js`
  solo quando serve) e ogni chiamata a `/api/` parte con la sessione (intestazione Authorization). Il server
  (`lib/sessione.js`) chiede a Supabase chi è l'utente e controlla `tags.proprietario_id`: è l'unica prova di proprietà.
  Le **ricevute di prenotazione** (HMAC con `SESSION_SECRET`, 24 ore) valgono solo per una tag "in attesa" senza
  proprietario: servono a provare l'editor prima di avere un account. Il vecchio accesso "@nome + password" è dismesso
  (`api/login.js`, `api/change-password.js` rimossi). Tolto il 15/10/2026, su richiesta del titolare, anche il
  collegamento delle tag "create prima degli account" (riquadro della dashboard e azione `collega-vecchia`): la
  produzione non ha tag vecchie, quindi non servirà mai.
- `api/account.js`: elenco delle tag dell'account (dashboard) e configurazione pubblica di Supabase.
- `api/track-view.js` e `api/track-click.js` (statistiche): dal 23/10/2026 hanno limiti per IP (`lib/limiti.js`), oltre i quali
  la visita o il click non si conta (risposta normale, il visitatore non vede nulla).
- **Anteprima dei link (24/10/2026):** WhatsApp, Facebook, iMessage, Telegram ecc. non eseguono il JavaScript della tag.
  `vercel.json` riconosce questi programmi dallo user-agent e li manda a `api/manifest.js?anteprima=1`, che risponde
  con una pagina minima: titolo `@Nome`, bio come descrizione, foto della tag (Cloudinary, ritagliata 600×600) oppure
  l'immagine del marchio `icons/og-image.png` (1200×630, usata anche dalla home). Tag non attiva → anteprima generica;
  tag scaduta → solo il nome. Le persone ricevono sempre `tag.html`. Sta in `manifest.js` per restare a 11 funzioni.
  WhatsApp tiene in memoria le anteprime: per rivedere un link già mandato può servire qualche ora.
  Provato dal titolare il 24/10 (immagine, @nome e bio compaiono). Il link va scritto con `https://` e serve
  aspettare qualche secondo prima di inviarlo, altrimenti WhatsApp non prepara l'anteprima. Dal 25/10 "Condividi",
  QR, condivisione di sezione e Quick Pass usano tutti l'indirizzo `/u/<nome>` (prima `tag.html?u=`, senza anteprima).
  **Facebook (05/12/2026, PR #88):** la pagina di anteprima aveva un `<meta http-equiv="refresh">` verso tag.html; il
  programma di Facebook lo segue e finiva su tag.html (titolo «myquicktag», nessuna foto), quindi il post mostrava solo
  «myquicktag.it». WhatsApp lo ignora (per questo lì funzionava). Ora niente meta refresh: le persone passano alla tag
  con uno script. **Non rimettere il meta refresh.** Facebook ricorda l'anteprima per indirizzo: dopo una correzione serve
  developers.facebook.com/tools/debug → «Scrape Again». L'app Facebook del titolare mostra l'anteprima solo dopo la
  pubblicazione («Verrà aggiunta un'anteprima…»), non mentre si scrive.
- `api/segnala.js` (20/10/2026): "Segnala questa tag" dal pannello del QR; salva in `segnalazioni` (Table Editor,
  colonna `stato`: nuova / in esame / chiusa) e manda un'email a info@myquicktag.it con Resend (`RESEND_API_KEY` su Vercel).
- **Pocket del visitatore (13/10/2026, testi approvati dal titolare; dal 19/10 la conferma dice "@NOME è nel tuo Pocket…"):** "SALVA" sulla tag pubblica mette la tag nel
  Pocket (`pocket.html`) **solo su quel telefono** (`localStorage` `mqt_pocket`), senza account e senza dati al server.
  Al primo salvataggio un invito facoltativo; nel Pocket un riquadro "Ritrovalo con un tocco" per metterlo sulla
  schermata Home ("No, grazie" lo nasconde per sempre) e in fondo una sola riga "Hai un'attività? Crea anche tu la tua tag."
  Va percepito come un servizio, non come pubblicità: niente finestre automatiche, niente richieste di email.
  Il Pocket ha un suo manifest (`pocket-manifest.json`), ma **non su iPhone**: lì l'app installata avrebbe una memoria
  separata da Safari e risulterebbe vuota, quindi l'icona sulla Home apre Safari. Rimossa la vecchia sincronizzazione
  "cloud" del Pocket (era legata al login dismesso).
- **Pocket nell'account (23/11/2026, fatto):** con un account le tag salvate vanno anche nella tabella `pocket`
  (Supabase, RLS: ognuno vede solo le sue; migrazione `20261123000000_pocket_account.sql`), scritta dal browser con la
  sessione (`session.js` → `mqtSessione.pocket`), quindi senza funzioni server in più. Senza account resta `mqt_pocket`
  nel browser con l'invito "Accedi per ritrovarla ovunque"; al primo accesso il Pocket del browser passa nell'account.
  Motivo: sul telefono fotocamera (QR) e PWA del Pocket usano browser diversi, ognuno con la sua memoria.
  Test: `test/pocket.e2e.mjs`.
  **28/11/2026 (segnalato dal titolare con 3 screenshot):** aperto da un'app/browser in cui non si è entrati (es. dal
  menu di un'altra tag installata, su Samsung può essere un altro browser) il Pocket diceva «è vuoto» anche con le tag
  nell'account. Ora mostra il riquadro «Hai salvato delle tag con il tuo account? … Accedi al tuo account» (o «Accedi di
  nuovo» se la sessione è scaduta/la lista non arriva). I salvataggi nell'account funzionavano (verificato nel database).
  Sotto il titolo «Tag salvate nell'account g•••@gmail.com» (email in parte nascosta): il Pocket è **dell'account**, non
  della tag; chi ha due account (come il titolare: personale e @myquicktag) ha due Pocket diversi, ed è giusto così.
  **Più account sullo stesso telefono (28/11/2026, richiesta del titolare):** nel Pocket «Account su questo telefono»
  collega altri account (email + password). Ognuno ha la sua sessione Supabase in una chiave separata
  (`mqt-altro-N-auth`, elenco in `mqt_altri_account`; `session.js` → `mqtSessione.altriAccount`, `pocket.aggiungiIn` /
  `elencoDi` / `togliDa`): servono solo al Pocket, pagine del titolare e API usano sempre l'account principale.
  Con più account «Salva questa tag» chiede **dove salvare** (caselle per account + «Tutti gli account»,
  `scegliAccountPocket` in tag-logic.js); con un solo account dopo il salvataggio c'è «Salva anche in un altro account».
  Nel Pocket le linguette scelgono quale Pocket guardare; «Scollega» toglie l'account solo dal telefono; uscendo dal
  principale si scollegano tutti. Nessuna tabella o funzione nuova (RLS della tabella `pocket`). Prova:
  `test/pocket-account.e2e.mjs` (15). Lista e riquadri del Pocket ora scorrono insieme (`.area-scorrevole`). **Provato dal titolare sul telefono il 28/11: salva su entrambi gli account.**
- **Statistiche rifatte (27/12/2026, richiesta del titolare: «gli orari sono poco chiari»; approvata il 27/12/2026):**
  piano Base = visite, clic, andamento e orari degli ultimi 30 giorni; il resto è Premium e Gold (deciso dal titolare).
  `analytics.html` in un solo stile (nero, bianco, smeraldo solo per il valore più alto; niente più Chart.js da CDN): periodo
  7/30/90 giorni/tutto, andamento, frase sugli orari (solo da 20 dati in su), ore, fasce del giorno, settimana, azioni con nomi
  in italiano, provenienza, città, dispositivi. Il server (`lib/visite.js`, da `api/track-view.js`) salva in `analytics_data.giorni`
  ore e provenienza di ogni giorno (ore per 92 giorni, totali per un anno); prima esisteva solo il totale, quindi lo storico delle
  visite parte da quando va online, i clic hanno già la data. I QR nuovi portano `?da=qr` (i vecchi funzionano, ma risultano
  «link diretto»). Nuovi clic contati: ESPLORA (chi entra dopo la copertina), telefono, WhatsApp, email, mappa, sito e canali
  dentro le sezioni. Corretti: iPhone mai riconosciuti, «Caricamento…» che restava visibile, ore fuori ordine. Le visite dai
  centri dati (elenco di piccole città in `lib/visite.js`, copiato in `analytics.html`) non si contano più. Limite noto: il registro
  dei clic tiene 1000 voci per tag; con molte visite al giorno servirà un conteggio per giorno anche lì.
  Prove: `test/statistiche-pagina.e2e.mjs`, `test/statistiche-caricamento.e2e.mjs`, `test/api.test.mjs`.
- **Statistiche senza il titolare (02/12/2026, dubbio del titolare, confermato):** prima il titolare era riconosciuto solo
  dal telefono (`mqt_keys` + sessione), quindi le sue visite si contavano quando apriva la tag da un browser senza accesso
  (QR dalla fotocamera, browser interni di Instagram/WhatsApp, app su iPhone, dopo «Esci»). Ora: 1) sul server
  `track-view` e `track-click` non contano se la richiesta ha la sessione del proprietario (`richiestaDelTitolare` in
  lib/sessione.js; i clic di condivisione del titolare restano solo nel contatore anonimo `tag_condivisa`); 2) sul telefono
  `mqtSessione.segnaMiaTag` ricorda in `mqt_mie_tag_dispositivo` le tag del titolare **anche dopo «Esci»** (si cancella
  eliminando la tag o l'account) e `tag-logic.js` non manda la visita né i clic. Le visite già contate prima non si possono
  separare. Nelle prove nel browser serve uno user-agent da telefono vero: «HeadlessChrome» è scartato come robot.
  Prove: `test/api.test.mjs` (+5), `test/statistiche.e2e.mjs` (3).
- **Controlli dell'editor prima di pubblicare (01/12/2026, dopo i «raggi X» della tag di @mariosap):**
  `controlliPrimaDiPubblicare()` in edit-logic.js, chiamata da `salvaEDirigi` per «pubblica» e «checkout»:
  1) pulsante dell'azione rapida con il testo ma senza numero/link → avviso e si apre il pannello (chi non l'ha mai toccata
  non viene disturbato: la partenza di default è «WhatsApp, in copertina, vuoto», ed è il caso di Mario);
  2) canale riservato (VIP Vault) senza PIN → blocco; in `aggiungiLinkSmart` il PIN (min. 4) è obbligatorio e c'è una
  conferma che spiega il lucchetto, più una riga sotto l'interruttore (Mario aveva Instagram riservato, forse per sbaglio);
  3) annuncio flash con parole di prova (test, prova, asdf, lorem, bozza…) → conferma «Vuoi pubblicarlo lo stesso?».
  Nota per le analisi: `get-profile` non manda mai link e PIN dei canali VIP ai visitatori, quindi da fuori sembrano
  vuoti; per controllarli serve il database. Prova: `test/controlli-editor.e2e.mjs` (12).
  **Aggiunti il 05/12/2026 (PR #87, dalla tag di @zfcostruzioni):** 4) sito con `http://` → diventa `https://` da solo
  (`sitoSicuro()`, anche all'uscita dal campo); 5) secondo telefono uguale al primo (confronto sulle cifre, +39/0039
  ignorati) → «Lo tolgo?» (OK lo toglie e continua, Annulla apre Contatti). Prova ora con 17 controlli.
- **Stile festivo (01/12/2026, idea del titolare):** sfondo animato dentro la cornice, sotto i contenuti, nel colore
  dello stile (`--core-border`): **Broccato di luce** (lama di luce che rivela fiocchi in rilievo), **Filigrana** (angolari
  che si disegnano e brillano), **Notte d'inverno** (pini a linee, stelle, slitta che passa ogni 15 s). Con la forma
  divider il rombo diventa un cristallo che pulsa e sulla linea corre una scia. Codice: `feste.js` (canvas + SVG, nessuna
  immagine; fermo per chi riduce le animazioni; restano nel file i disegni scartati: cristalli, boutique, inciso). Scelta in
  Modifica la tag → Colori e stile → «Stile festivo» (visibile solo nel periodo), colonna `tocco_feste` (migrazione
  `20261201000000_tocco_feste.sql`; valori ammessi in `api/update-profile.js` → `TOCCHI_FESTE`, pubblica in `get-profile`).
  Migrazione applicata alla produzione il 01/12 (non alla prova, irraggiungibile). Periodi in `mqtFeste.PERIODI` (ora italiana): Natale 1–26 dicembre; **Capodanno 27 dicembre–6 gennaio** (28/12/2026: `fuochi`,
  `perlage` = «Bollicine», `mezzanotte` = anello di secondi attorno alla foto; nell'editor si vedono solo gli stili della festa in corso). Fuori
  periodo la tag torna normale da sola. Disponibile in tutti i piani. Scartate dal titolare: Cristalli di ghiaccio,
  Boutique, Cristallo inciso, e la prima serie (neve, filo di luci, luci dorate) «troppo home made». Anteprime: `_studio/feste.html`.
  Prova: `test/feste.e2e.mjs` (10).
- **Domande frequenti nella Identity Console (28/11/2026, idea del titolare):** 12 domande a fisarmonica in
  `dashboard.html` (`#faq`): modifica, nome con punteggiatura, installazione, condivisione, Pocket e più account,
  contatti e statistiche, dopo i 3 mesi, più tag, QuickGift, email/password, eliminazione, contatti. Se cambia una
  funzione, aggiornare anche la risposta (es. QuickGift da togliere se il legale lo sconsiglia).
- **Navigazione dashboard (01/11/2026, segnalato dal titolare dopo la prova di Martina):** le dashboard sono due:
  `dashboard.html` = **"Identity Console"** (account, nuova; nome scelto dal titolare l'01/11) e `profile.html` =
  **"Gestione tag"** della singola tag (piano, rinnovo, bozza, QR; grafica vecchia). Tutti i "torna alla dashboard" portano all'Identity Console: editor dopo "Salva in dashboard",
  pulsante "Dashboard" della tag, accesso dalla home con il proprio @nome. `profile.html` resta raggiungibile da
  "Gestisci (piano, bozza, QR)" e dal checkout del rinnovo. Nell'editor, con un account, pulsante **"‹ IDENTITY CONSOLE"** in basso
  a sinistra (speculare a EDITOR) e freccia in alto a sinistra nel menu: esce senza modificare (con modifiche non salvate
  chiede conferma e scarta la bozza locale).
- **CONDIVIDI (27/10/2026, richiesta del titolare: "il biglietto da visita a un tocco"):** in copertina pillola
  CONDIVIDI in alto a sinistra (speculare a SALVA); in ogni stanza e sezione CONDIVIDI in basso accanto a
  CHIUDI/INDIETRO. Il link `/u/<nome>?sezione=stanza.sezione` (es. `network.contatti`) riapre la tag direttamente lì
  (`apriSezioneDaLink`, solo stanze/sezioni che la tag mostra). Solo per tag attive. I pulsanti erano stati tolti
  durante i rifacimenti di giugno e agosto. Prova: `test/condividi.e2e.mjs`.
  Il link parte con un messaggio ("@Nome: contatti, social e servizi in un unico tocco." / "@Nome · Contatti");
  l'anteprima di WhatsApp di un link di sezione è "@Nome · Contatti" (`NOMI_SEZIONI` in `api/manifest.js`);
  le condivisioni dei visitatori si contano nelle statistiche come "CONDIVISIONE TAG" / "CONDIVISIONE <STANZA>".
  Iconcine accanto ai singoli recapiti (28/10/2026): numero/email/indirizzo si condividono come testo + link ai
  contatti della tag (prima il numero diventava un link → 404, segnalato dal titolare); link social senza `https://`
  completati; i canali VIP (con PIN) non hanno più l'iconcina, che condivideva il link privato.
- **Killer features: testi delle strategie e delle info (audit del 28/10/2026, `edit-logic.js` → `databaseStrategie`,
  `edit.html` → `mostraInsight`):** stessa struttura per tutte (perché / come usarla con esempi da copiare / cosa ottieni),
  tono professionale, nessuna statistica senza fonte, nessuna promessa che la funzione non mantiene. Da rispettare anche
  in futuro: Scudo Reputazione mai "filtro delle recensioni negative" (vietato da Google, vedi sotto); Acquisto Istantaneo
  solo con scadenze reali; Vasetto: per le promozioni serve il consenso. Prova automatica in `test/api.test.mjs`.
- **Quick Pass "porta un amico" (Fase 1, 29/10/2026, decisa con il titolare):** `api/quickpass.js` (12ª funzione:
  il piano gratuito di Vercel è al completo, per altre funzioni accorparle), `quickpass-tag.js` (tag pubblica), cassa
  nell'editor (`caricaCassaQuickPass` in `edit-logic.js`), tabelle `quickpass_inviti` e `quickpass_pass` (migrazione
  `20261029000000_quick_pass.sql`, applicata a `myquicktag-prova` e, il 28/10/2026 con l'ok del titolare, a `myquicktag`). Percorso: chi consiglia crea dalla tag (Action Center → Quick Pass) il suo invito
  personale `/u/<tag>?pass=<invito>` → l'amico ritira un pass personale (nome obbligatorio, recapito facoltativo con
  consenso → "I miei contatti") → in cassa il QR apre `/u/<tag>?cassa=<codice>`: convalida il titolare (sessione) o un
  dipendente con il **PIN di cassa** (4-6 cifre, salvato solo come impronta scrypt, 10 tentativi ogni 15 minuti) →
  ogni N amici usati (impostazione `quickpass_amici_per_premio`, decisa dal commerciante) chi ha consigliato riceve un
  pass premio, da usare a sua volta in cassa. Un pass per telefono, niente pass con il proprio invito, codici monouso,
  limite di pass e fine campagna veri. I vecchi link `?qp_ref=invito` danno ancora il pass all'amico (senza premio).
  Pass amico valido 30 giorni (o fino a fine campagna), premio 60 giorni.
  **Antifrode (01/11/2026, dopo la prova del titolare: invito da Chrome, pass ritirato dallo stesso telefono con il
  browser di WhatsApp e convalidato → premio sbloccato a se stesso):** il titolare (sessione) non crea inviti né ritira
  pass sulla propria tag e vede invece un pannello con "Apri la cassa" e i numeri; si salvano anche le impronte del
  **telefono** (caratteristiche uguali in ogni browser: schermo, processore, fuso, lingue) e della **rete** (IP): stesso
  telefono + stessa rete di chi ha creato l'invito → ritiro bloccato; stesso telefono da un'altra rete o stesso nome →
  pass `sospetto`, la cassa vede "⚠ … verifica che sia davvero un nuovo cliente". In cassa compare sempre "Consigliato da".
  Migrazione `20261101000000_quick_pass_antifrode.sql`. Limite noto: due telefoni uguali sulla stessa rete risultano
  "stesso telefono" (raro); un telefono diverso aggira il controllo, ma il pass si usa solo in cassa davanti al commerciante.
  **Configurazione guidata (01/11/2026, il titolare la trovava poco intuitiva e con esempi solo da bar):** il cassetto
  Quick Pass dell'editor è una procedura in 5 schermate: 0 "Come funziona" (3 schermate, solo la prima volta, poi dal
  tasto in fondo), 1 attività (locale/negozio, servizi e professionisti, vendita online, creator e consulenze: resta solo
  sul telefono e serve a proporre esempi, `QP_PROPOSTE`), 2 regalo per l'amico, 3 premio per chi consiglia + ogni N amici,
  4 riepilogo con "Modifica", opzioni avanzate (limite, fine campagna), cassa e "Salva e pubblica" (un tocco per le tag attive).
  Già configurato → si apre sul riepilogo. Campi `field-qp-*` invariati.
  **Modalità online (02/11/2026):** nel riepilogo "Dove si usa il pass" (`quickpass_modo`: negozio / online / entrambi,
  proposto in base all'attività) e, per l'online, "Dove ti scrivono" (`quickpass_contatto`: WhatsApp o email, precompilato
  con i recapiti della tag). Il pass dell'amico e il premio hanno "Usa il pass su WhatsApp / via email": messaggio già
  scritto con premio, codice e link `/u/<tag>?cassa=<codice>`, che il titolare tocca per convalidare. Solo online: niente QR.
  Migrazione `20261102000000_quick_pass_online.sql`.
  **QuickGift (04/11/2026, decisione del titolare dopo un audit di ChatGPT valutato insieme):** il Quick Pass si chiama
  **QuickGift** in tutto ciò che si vede ("Un regalo da condividere. Un premio da guadagnare."). Il nome tecnico resta
  `quickpass` (file, API, colonne, tabelle, chiavi del telefono, `?pass=`, `?cassa=`): nessuna migrazione, vecchi link e
  codici validi. **Parole fisse:** *regalo* = quello dell'amico invitato, *premio* = quello del cliente che condivide.
  Tag: pulsante "REGALA A UN AMICO" nell'Action Center; il cliente vede i tre passi (mandi il regalo → l'amico riceve X →
  quando lo usa guadagni Y), "Crea il tuo link regalo", poi "Il tuo link da condividere", barra di avanzamento
  ("Ti manca 1 amico…") e conteggi in parole semplici. L'amico vede: chi gli fa il regalo → il regalo in grande → dove si
  usa → nome → "Ricevi il tuo regalo"; recapito e consenso dopo, sotto "Facoltativo", mai spuntati. Dopo: riquadro "Come si
  usa" (negozio: "prima di pagare, mostra il QR…"; online: solo il pulsante). Cassa: "✓ VALIDO", "DA CONSEGNARE", per chi e
  chi glielo ha mandato, poi "Ho consegnato: conferma". Editor: schema delle tre figure sempre in vista (Tu → il tuo cliente
  → il suo amico, evidenziata quella del passo) e **3 passi** al posto di 5 (1 regalo + proposte per attività, 2 premio +
  "dopo quanti amici" 1·3·5 con 1 consigliato, 3 dove si usa + riepilogo + cassa); freccia in alto e INDIETRO tornano al
  passo precedente. Non adottate (motivato al titolare): le tre configurazioni "Semplice / Crescita / Fidelizzazione"
  (cambiavano solo il numero di amici: più scelte, più confusione). Da far vedere al legale: premiare chi porta clienti può
  rientrare nelle "operazioni a premio".
  **QuickGift universale e su larga scala (05/11/2026, dopo un secondo audit di ChatGPT valutato con il titolare):**
  "QuickGift non regala necessariamente qualcosa: permette di condividere qualcosa di valore" (materiale, digitale, un
  accesso, un'esperienza, un vantaggio), per attività, professionisti, creator e influencer. Niente più categorie di
  attività nell'editor (`QP_PROPOSTE` è un'unica lista di idee universali); domande "Che cosa vuoi regalare?" e "Che cosa
  riconosci a chi lo condivide?"; schema "Tu → Chi condivide → Chi riceve"; "In negozio" → "Di persona" (valore salvato
  sempre `negozio`); "dopo quanti utilizzi"; pulsante sulla tag "CONDIVIDI UN REGALO". **Link regalo del titolare**
  `/u/<tag>?regalo=1` (nel pannello del titolare sulla tag e nel riquadro cassa dell'editor): chi lo apre riceve il regalo
  con un codice personale, senza premio a nessuno (stessa strada dei vecchi `?qp_ref=invito`). **Conti giusti oltre le
  1.000 righe:** Supabase restituisce al massimo 1.000 righe per lettura, quindi i numeri ora si contano con
  `contaRighe` (lib/db.js, `Prefer: count=exact`) in info, ritira (numero massimo), stato, convalida (premio ogni N) e
  riepilogo (che restituisce solo gli ultimi 30 movimenti). **Limiti per connessione alzati** (molti operatori mobili fanno
  uscire migliaia di clienti dallo stesso IP): ritira 100/ora per IP e tag + 500/giorno per IP; link personali 30/ora per
  IP e tag + 100/giorno per IP. Prove "scala" in `test/api.test.mjs` (1.520 regali, 1.500 premi), che falliscono con il
  codice di prima. **Limiti noti, non risolti:** il premio scatta a ogni utilizzo (un influencer "affiliato" con
  "ogni 1" riceve un premio per ogni follower: usare "dopo quanti" e il numero massimo); la conferma resta manuale (online
  ogni persona scrive al titolare: non regge migliaia di utilizzi); un regalo per browser, non per persona (chi usa due
  browser ne riceve due: per i regali di valore impostare il numero massimo). **Prossima fase proposta: consegna
  automatica** per i regali digitali (chi riceve il regalo ottiene subito il contenuto o il link, l'utilizzo si registra
  da solo, senza cassa): da decidere con il titolare.
  **Dopo il terzo audit (05/11/2026):**
  - **Conferme simultanee:** due conferme insieme sullo stesso link potevano leggere lo stesso conteggio e far saltare
    un premio. Ora `allineaPremi` (api/quickpass.js) ricalcola a ogni conferma tutti i premi dovuti (uno per soglia,
    `ordine` 1, 2, 3…) e crea quelli mancanti; i doppioni li rifiuta il vincolo unique `(invito, ordine)` già esistente,
    quindi nessuna migrazione. Lo stesso ricalcolo parte quando chi condivide apre la sua pagina (azione `stato`): un
    premio perso per una conferma interrotta a metà si ricrea lì. Prove: "conferme simultanee" (ogni 1, 2, 3) e
    "conferma interrotta" in `test/api.test.mjs`, che falliscono con il codice precedente. ChatGPT chiedeva una
    transazione nel database (funzione SQL): possibile in futuro, ma il ricalcolo dà la stessa garanzia senza migrazioni.
  - **Avviso nell'editor** (non un blocco) con "1 utilizzo" e nessun numero massimo: "chi condivide guadagnerà un premio
    per ogni regalo effettivamente utilizzato… non è previsto un tetto ai premi maturabili" (passo 2 e riepilogo).
  - **Limiti per connessione attuali:** `ritira` 100/ora per IP e tag + 500/giorno per IP; link personali 30/ora per IP e
    tag + 100/giorno per IP; PIN di cassa 10 tentativi ogni 15 minuti. Altre protezioni non legate all'IP: un regalo per
    browser, numero massimo di regali facoltativo, codici monouso. Rischio residuo: un grande evento su un unico Wi-Fi
    (oltre 100 regali all'ora dallo stesso IP). **Proposta (non fatta):** verifica anti-robot invisibile (Cloudflare
    Turnstile, gratuita) che scatta solo oltre la soglia, al posto del blocco.
  - **Prove di carico (proposta, non fatte):** le prove "scala" verificano i conti oltre le 1.000 righe su un database
    finto, non la tenuta sotto migliaia di richieste insieme. Prova realistica, solo su `myquicktag-prova` e sul Preview
    (mai sulla produzione): 1) caricare 5.000-10.000 righe finte con SQL su una tag di prova; 2) uno script (es. k6 o
    autocannon) con il bypass della protezione del Preview: 20-50 ritiri al secondo per 2-3 minuti da indirizzi diversi,
    più conferme simultanee; 3) misurare errori, tempi e i limiti del piano gratuito (Vercel: durata e numero delle
    chiamate; Supabase: connessioni); 4) cancellare le righe di prova.
  - **Parole:** "clic" al posto di "tocco" in tutto il sito e nelle email (richiesta del titolare); "CONDIVIDI UN
    REGALO" anche nell'anteprima dell'editor; corona al posto del negozio per "Tu" nello schema. I modelli in
    `supabase/email/` vanno ricaricati su entrambi i progetti (`applica.py`, serve `SUPABASE_ACCESS_TOKEN`) oppure
    corretti a mano in Supabase → Authentication → Email Templates.
  - **Affiliazione:** il titolare non vuole un programma di affiliazione per ora. Chiunque, influencer compresi, può già
    creare il suo link personale da una tag: basta così finché myquicktag non sarà molto diffuso.
  **QuickGift in una pagina (08/11/2026, idea del titolare):** la configurazione dell'editor non ha più passi. In alto
  la frase "Come funziona il tuo QuickGift" che si compila mentre si scrive (`qpFrase`), poi una scheda per persona
  nell'ordine in cui succede: **Tu · titolare della tag** (dove si usa) → **Amico A · chi manda il link** (premio e "dopo
  quanti utilizzi", con l'avviso senza tetto) → **Amico B · chi riceve il link** (regalo); idee da scegliere con un clic
  (4 per campo), opzioni avanzate, cassa e link regalo, un solo pulsante "Salva e pubblica". Al salvataggio, se manca
  qualcosa si viene portati al campo. "Amico A / Amico B" sono le parole della configurazione; sulla tag pubblica i testi
  restano "chi condivide / chi riceve".
  Poi (stesso giorno, richiesta del titolare): **nessun campo precompilato** nella pagina (niente idee da scegliere,
  niente esempi nei campi, il recapito online non si riempie da solo); le idee per regalo e premio stanno nella
  **Strategia** di QuickGift (riquadro "Idee per il regalo e il premio"), raggiungibile dal link "Ti servono idee…" sotto la
  frase. La Strategia non mostra più "Scopri i piani e sblocca" a chi è già Gold.
  **Tutto in myquicktag (09/11/2026, decisione del titolare: il titolare deve lavorare nell'app, non su WhatsApp):**
  - **Online con il codice personale** (funziona come un coupon, ma nei testi non si dice "sconto"): niente più "Usa il
    regalo su WhatsApp". L'amico B ha "Copia il codice" e l'istruzione "indica questo codice quando ordini, prenoti o
    richiedi il regalo"; il titolare lo verifica e lo conferma nella cassa. La casella `quickpass_contatto` ora contiene un
    **link facoltativo dove si usa il regalo** ("Vai dove usarlo"); i vecchi valori (numero o email) non vengono mostrati
    come link. Nessuna migrazione.
  - **Parole neutre (09/11/2026, richiesta del titolare):** mai "codice sconto" nei testi di QuickGift, perché farebbe
    pensare che il regalo debba essere uno sconto. Online si parla di "codice personale" da indicare "quando ordini,
    prenoti o richiedi il regalo"; in cassa "Prima consegna il regalo, poi conferma". I campi restano vuoti: decide il titolare.
  - **Condivisione dell'amico A:** WhatsApp (pulsante principale), Telegram, Facebook, SMS, email, copia link, **mostra
    QR** (il QR del link sullo schermo, da far inquadrare dal vivo) e "Altre app" (menu del telefono: Instagram, Messenger…).
  - **Cassa dei dipendenti senza invii:** tolto "Invia il link della cassa ai dipendenti"; c'è il **QR della cassa** da far
    inquadrare al telefono o tablet della cassa e la frase "Il PIN dillo a voce… basta inserirlo una volta".
  - **E-commerce con centinaia di ordini al giorno (piano, non fatto):** 1) conferma di più codici insieme in cassa
    (si incolla l'elenco dei codici degli ordini); 2) conferma automatica: una chiave segreta per tag e un'azione nuova in
    `api/quickpass.js` (nessuna funzione in più) che il negozio chiama quando riceve un ordine con il codice, tramite
    Shopify Flow, WooCommerce webhook, Zapier o Make; la parte myquicktag è piccola, il collegamento va configurato per
    ogni negozio. Da costruire quando arriva un cliente con quei numeri.
  **Quattro domande (15/11/2026, wireframe del titolare valutato con ChatGPT):** la configurazione è solo: 1 "Cosa ottiene
  chi ti porta un amico?" (premio, `field-qp-premio-a`), 2 "Cosa offri all'amico che arriva?" (regalo, `field-qp-premio-b`),
  3 "Ogni quanti amici lo ottiene?" (Ogni 1 · 3 · 5; "ogni" perché il premio si ripete), 4 "Dove si usa l'offerta?" (Di
  persona · Online · Entrambi, con link facoltativo per l'online). Sottotitolo "Il passaparola che ti porta nuove persone".
  **Nessun esempio** nei campi (decisione del titolare: il primo esempio diventa il modello); idee e spiegazioni solo nella
  **Strategia** (come funziona, come si diffonde, l'amico che arriva, quando si conferma, chi porta un amico, idee da
  adattare). Riepilogo che si compila sopra il pulsante; "Altre impostazioni" chiuse (numero massimo, fine campagna, avviso
  senza tetto, elimina). Pulsante "Attiva QuickGift" → "Salva le modifiche" quando è già attivo; da attivo, in alto il
  riquadro "QuickGift è attivo" con cassa, PIN, QR, numeri e link. Due verbi fissi: "ottiene" per chi porta l'amico,
  "offri/offerta" per l'amico. Motore, database e API invariati.
  **"Pubblica la tua offerta" (16/11/2026, il titolare non capiva a cosa servisse il suo link):** il link del titolare
  (`?regalo=1`) resta, ma nel pannello sulla tag e nel riquadro "QuickGift è attivo" ora si chiama "Pubblica la tua offerta",
  con la spiegazione "chi lo apre riceve l'offerta… qui nessuno ottiene un premio, perché a portarli sei tu" e il pulsante
  "Pubblica l'offerta". Nei testi per il titolare "offerta" al posto di "regalo" (numeri: "offerte richieste / usate");
  le pagine di chi riceve continuano a dire "il tuo regalo".
  Nell'**Identity Console** ogni tag con QuickGift ha il pulsante "Cassa QuickGift · conferma i regali" (`/u/<tag>?cassa=1`). Prove: `test/api.test.mjs`,
  `test/quickpass.e2e.mjs` (tre telefoni). **Fase 2 (da fare):** scheda risultati con stima in euro, avviso al
  commerciante a ogni pass usato, testi di rinnovo basati sui risultati.
- **Nomi assegnati anche se "black" (09/11/2026):** in `controllaNome` (lib/nomi-riservati.js) un nome con una riga
  "esatto" e `assegnato_a` vale per quella sola email verificata, qualunque sia il tipo (tranne `system`). Serve per dare
  **@myquicktag** al titolare del sito: le righe `quicktag` e `myquicktag` "contiene" (black) continuano a bloccare per
  tutti gli altri ogni nome che contiene "quicktag" (anche "myquicktagofficial"). Per assegnarlo: in `nomi_riservati`
  la riga `myquicktag` diventa regola `esatto` con `assegnato_a` = email dell'account del titolare.
- **Modello C e piano effettivo (17/11/2026, deciso dal titolare dopo l'audit pre-lancio):** una regola sola sul server,
  `pianoEffettivo(record)` in `lib/abbonamento.js`: tag in attesa o attiva nei 90 giorni + 14 di tolleranza → **GOLD**
  (prova con tutto sbloccato); dopo → il piano pagato (colonna `plan`, scritta solo dal server, oggi solo a mano per gli
  omaggi) oppure **BASE**. La tag **non si spegne mai**: `get-profile` manda ai visitatori solo le sezioni del piano
  (`filtraPerPiano`: elenchi `CAMPI_GOLD`, `CAMPI_PREMIUM`, contatti estesi del VCF, 5 link nel Base) e il campo
  `piano_effettivo`; il proprietario riceve tutto (contenuti conservati) e `tag-logic.js` applica la stessa regola alla
  sua anteprima (`filtraCampiPiano`, elenchi uguali controllati da una prova). Editor: `userPlan` = `piano_effettivo`,
  tolti i pulsanti "Simula" (il cassetto "Scegli il piano" ora spiega la prova e mostra "Il tuo piano / Gratis per
  sempre / A pagamento · in arrivo"); lucchetti con gli stessi elenchi di `apriDrawer`. `update-profile` non blocca più
  le tag oltre la prova; Vasetto (`add-lead`) e QuickGift (`quickpass`) funzionano solo con piano Gold; anteprima dei
  link (`manifest`) sempre con bio e foto. Identity Console, `profile.html` e `account.html`: "Prova in chiusura",
  "Base", nessun "Disattivata". Termini (ora punto 8) e FAQ della home riscritti per il modello C.
- **VIP Vault verificato sul server (17/11/2026):** prima link e PIN dei canali riservati arrivavano in chiaro al browser
  e il PIN si confrontava nella pagina. Ora `filtraPerPiano` toglie url e PIN dei canali VIP (resta la posizione
  `vault`) e `get-profile` accetta `POST {azione:'vault', u, vault, pin}`: confronto sul server (tempo costante), 10
  tentativi ogni 15 minuti per connessione e tag, solo piano Gold; con il PIN giusto restituisce solo quel link. Il PIN
  resta in chiaro nel database (lo legge solo il server). Limite intrinseco: chi conosce il PIN può girare il link.
- **Privacy e cookie (17/11/2026):** aggiunti Cloudinary (immagini e documenti) e i video YouTube/Vimeo incorporati; i
  video YouTube ora usano youtube-nocookie.com.
- **Contatori anonimi del percorso (17/11/2026, ok del titolare):** tabella `contatori` (giorno, evento, conteggio) con
  le funzioni `conta_evento` e `numeri_lancio` (migrazione `20261117000000_contatori.sql`, applicata a prova e
  produzione; solo il server le usa). Nessun IP, nome o email: solo totali per giorno di un elenco chiuso di eventi
  (`lib/contatori.js` → `EVENTI`): home (`track-view?evento=home`, max 20/ora per IP), nomi provati e prenotati
  (`check-and-create`), tag attivate (`update-profile`), aperture della Identity Console (`account` mie-tag), visite e
  condivisioni delle tag (`track-view`, `track-click`), contatti lasciati, link/regali/conferme QuickGift. Account
  confermati, prenotazioni e attivazioni per giorno e i totali (tag complete = foto + bio + un contatto) si ricavano dai
  dati esistenti in `numeri_lancio`. Pagina **`numeri.html`** (link "Numeri di myquicktag" nella Identity Console) solo
  per le email in `NUMERI_EMAIL` su Vercel (separate da virgola; se manca: info@myquicktag.it). Un contatore che non va
  non blocca mai il sito.
- **Piani assegnati (17/11/2026):** @myquicktag (account info@myquicktag.it) ha `plan = 'GOLD'` permanente. Le tag con
  piano assegnato (omaggio o, in futuro, pagato) mostrano "Gold"/"Premium · piano attivo, senza scadenza" in Identity
  Console, `account.html` e `profile.html`, senza date né avvisi di fine prova.
- **Visite vere (17/11/2026):** `track-view` non conta più robot e anteprime automatiche (user-agent con bot, crawl,
  spider, headless, lighthouse, preview, inspection, facebookexternalhit, curl, python… o vuoto): né nelle statistiche
  della tag né nei Numeri. Le città si salvano in chiaro (`decodeURIComponent`: prima "Council%20Bluffs") e
  `analytics.html` decodifica anche quelle già salvate. Nella Identity Console dell'account ufficiale i Numeri sono un
  riquadro in cima con l'anteprima dei 7 giorni; in `profile.html` sotto "Gold" c'è scritto "Piano".
- **QuickGift e responsabilità (17/11/2026, prima del lancio):** termini, nuovo **punto 6** ("QuickGift: offerte e premi del
  titolare della tag": il titolare è l'unico promotore e risponde delle norme sulle promozioni; myquicktag fornisce solo lo
  strumento; può sospendere campagne abusive); gli altri punti scalano di uno. Nell'editor una **dichiarazione
  obbligatoria** del titolare (casella `qp-dichiarazione`, mai già spuntata, si azzera a ogni apertura) senza la quale
  QuickGift non si salva. `SCHEDA-LEGALE-QUICKGIFT.md`: scheda di una pagina con le tre domande da portare a una
  consulenza (anche gratuita). Il titolare ha scelto di lanciare con QuickGift attivo; se l'avvocato lo sconsiglia, si
  nasconde dietro "in arrivo".
- **Consenso alle offerte nel Vasetto (28/10/2026, richiesto dal titolare):** casella facoltativa e mai già spuntata
  «Accetto di ricevere offerte e novità da @Nome» sotto il modulo, con nota «Facoltativo…» e link alla Privacy.
  `api/add-lead.js` salva nel contatto `consenso_offerte` (solo se `true` esplicito), `consenso_testo` (il testo accettato)
  e `consenso_data`; "I miei contatti" mostra chi ha accettato. Informativa privacy aggiornata (punto 3).
- **Scudo Reputazione (28/10/2026, approvato dal titolare: "nessuna grana legale"):** chi dà 1-3 stelle riceve
  prima il contatto diretto, ma vede sempre anche il link alla recensione pubblica. Prima il link a Google era nascosto
  sotto le 4 stelle: è il "review gating", vietato dalle regole di Google.
- **Invito a installare dopo il checkout (25/10/2026):** il checkout porta a `/u/<nome>` e chiede l'invito con un segno in
  `sessionStorage` (`mqt_benvenuto`), non più con `?welcome=1` nell'indirizzo: l'iPhone salva nell'icona l'indirizzo da cui
  è stata creata e l'invito ricompariva a ogni apertura (segnalato da Martina, iPhone 16). Le icone vecchie con
  `welcome=1` ora aprono la tag senza invito.
- **Pulizia nel browser e "Pubblica" (25/10/2026):** `mqtPulisci` (session.js) pulisce anche dentro i JSON annidati nella
  bozza (recapiti, galleria…), come `lib/pulizia.js`. Prima "Pubblica" dalla tag salvava `{”telefono1”:…}` (illeggibile):
  è successo solo alla tag `martina` in produzione, riparata a mano il 25/10.
- **Nome mostrato con punteggiatura (28/11/2026, @lagarage voleva «La.Garage»):** il campo «Come si scrive il tuo nome»
  (Foto e nome) accetta maiuscole, spazi, punti, trattini e "_" purché le lettere restino quelle del @nome
  (`mqtNome.canonico`, stessa regola di `lib/nome-canonico.js` usata dal server). Prima l'editor ammetteva solo gli spazi.
  L'indirizzo resta solo lettere e numeri: «la.garage» e «lagarage» sono lo stesso nome (anti-imitazione, come Instagram).
- **Copertina centrata sugli schermi bassi (04/12/2026, segnalato dal titolare: aperta da un QR nel browser la tag era
  meno bella dell'app installata):** sotto i 761 px di altezza `centraCopertina()` (tag-logic.js) misura lo spazio tra i
  pulsanti in alto e ESPLORA TAG e ci centra il blocco (variabile `--centra`, classe `centrata`), con la foto a 104 px
  (classe `foto-media`) quando ci sta; se il blocco non ci sta valgono le vecchie regole a soglie di style.css. Sopra i
  761 px non cambia niente. Provato da 560 a 800 px con e senza foto, pulsante in copertina e nome su due righe.
- **Forma "divider" del @nome:** il rombo va sotto il nome se sta su una riga, esattamente tra le due righe se va a capo.
  Lo decide `session.js` → `mqtBadgeNome` contando le righe vere sullo schermo (`righeVere`, dal 25/11/2026: prima
  misurava il nome senza la "@" e con "@MASSIMO GIACHINO" il rombo finiva sotto). Nell'esagono il nome lungo si
  rimpicciolisce fino a stare dentro.
- `session.js` (caricato da tutte le pagine): `mqtSessione` (account, ricevute, portachiavi del dispositivo,
  `proprietarioOppureEsci`) e `mqtPulisci` (pulizia dei testi prima di mostrarli).
- I dati privati del proprietario (contatti del vasetto, statistiche, Pocket, bozza) arrivano solo al proprietario
  (`api/get-profile.js` usa elenchi espliciti dei campi). I visitatori scrivono solo tramite `api/add-lead.js` e `api/track-click.js`.
- **Account omaggio al lancio (intenzione del titolare, chiarita il 12/10/2026):** il titolare regalerà l'uso di
  myquicktag ad alcune persone scelte (titolari di attività, amici influencer), configurando lui le loro tag **sul
  telefono di ciascuno**, a mano, con l'account e l'email della persona. Quando lo chiederà, servirà un modo per rendere
  quegli account **senza obbligo di rinnovo** (per un anno o per sempre): **non è ancora nel codice**, non anticiparlo.
  ⚠️ Malinteso della sessione precedente: il titolare **non** ha mai chiesto di "assegnare una tag Gold a un'altra persona".
- **Nome protetto riservato a un'email (`nomi_riservati.assegnato_a`, nel codice dall'11/10):** se il nome di una persona
  scelta è nella lista dei nomi protetti (es. un nome famoso), si scrive la sua email in `assegnato_a`: solo il suo
  account può prenotarlo ("Identity Console" → "Aggiungi una tag") e la tag nasce già sua. Non c'entra con il piano Gold né
  con la durata. Dopo l'attivazione si può svuotare `assegnato_a`. Il titolare non conosce mai la password della persona.
- `.vercelignore` esclude dal sito pubblico documenti interni, test e `supabase/`.
- **Biografia (07/12/2026, audit chiesto dal titolare, PR #90-91):** il testo riceveva `.cascade-item` (animazione) e con
  lei lo stile dei pulsanti del menu: lettere spaziate 2px, 13,6px, effetto tocco (si rimpiccioliva e diventava oro).
  Ora (in fondo a `style.css`, copiato in fondo a `edit-style.css` perché l'editor non carica style.css): 16px, avorio
  caldo (niente bianco puro né lettere spaziate: il titolare teme l'effetto «cibernetico» invece del lusso), centrato in
  verticale e allineato a sinistra, nessun effetto tocco; **prima frase su una riga sua**, più chiara e un po' più grande
  (`mqtTesto.lettura` / `primaFrase` in session.js, solo textContent: finisce al primo a capo o . ! ? … seguito da spazio;
  non spezza dopo abbreviazioni come Dott./Ing./es., iniziali, sigle tipo S.r.l., né negli orari 8.30; niente evidenza se
  c'è una sola frase o se supera 180 caratteri); filo corto sotto il titolo e velo di luce in alto nel **colore dello
  stile** (`--theme-border` da `body[data-qr-theme]` sulla tag; nell'editor `apriSezioneAnteprima` lo imposta
  sull'overlay). Editor = tag (prima l'anteprima era centrata e fatta con innerHTML). Sotto il campo Biografia il consiglio
  «La prima frase è in evidenza…» con un esempio (`#consiglio-bio`). Prova: `test/biografia.e2e.mjs` (16).
- **Video della tag (PR #93, #95, #96):** `convertiUrlInEmbed` (tag-logic.js) riconosce anche i link
  `youtube.com/shorts/ID` (prima davano errore) e li apre con youtube-nocookie. In `apriSmartVideo` il riquadro
  `#video-vault-container` diventa **verticale 9:16** per gli Shorts (largo `min(90vw, 68vh·9/16)`, così restano visibili
  la X e il pulsante sotto), orizzontale 16:9 per gli altri. Mentre YouTube carica gira una **rotellina oro**
  (`#video-vault-attesa`, CSS in fondo a style.css): sparisce all'evento `load` del lettore o dopo 10 secondi.
  Prova: `test/video.e2e.mjs` (7).
- **Accessi (online dal 26/12/2026, PR #116):** 1) eliminare una tag o l'account
  chiede la password: il browser apre con Supabase una sessione nuova e il server accetta solo una sessione aperta con la
  password da meno di 5 minuti (`passwordAppenaScritta`, campo `amr` del JWT); la password non passa dal nostro server.
  Anche «Cambia email» la chiede, ma lì il controllo è solo nella pagina. 2) `accesso.html` ha «Resta collegato»,
  spuntato: senza spunta la sessione sta in sessionStorage, vale per quella scheda e scade dopo 30 minuti di inattività,
  senza lasciare tag o Pocket sul telefono. Nessuna scadenza per chi resta collegato (scelta voluta).
  Prova: `test/accesso-temporaneo.e2e.mjs` (13).
- **Home nuova (online dal 26/12/2026, PR #115; numero da battere: 5 nomi iniziati su 55 visite, riguardare dopo altre 50):** sostituisce la cima del 07/12
  descritta qui sotto. Stesso percorso di Linktree, Beacons e Link.bio (video del titolare): titolo, campo bianco
  `myquicktag.it/@`, pulsante, poi una tag che cambia esempio e prende il nome scritto (`avviaTagHome`); sotto foto, tre
  passi, esempi, domande, barra con l'invito che segue. Sfondo nero scelto dal titolare. Prenotazione, contatori e
  finestre sono quelli di prima. Barbiere aggiunto il 26/12 (sorgenti in
  `materiali-social/sorgenti-home-barbiere/`). Foto in `icons/home/` (persone generate con l'AI, detto in fondo alla pagina): il
  titolare vuole queste, non clienti veri. Bozza: `_studio/home-bozza/`. Prova: `test/home.e2e.mjs` (12).
- **Home «lusso» (online dal 01/01/2027, PR #129; le 50 visite da aspettare ripartono da qui):** per il titolare la home aveva perso il lusso. Tutta nera con
  linee sottili (via blocchi bianchi e verdi), titoli leggeri; al posto della tag a mezzo busto un telefono intero che si sfoglia
  (copertina → ESPLORA TAG → ambienti → menu → contatti, con un dito che preme: il cerchietto verde non piaceva; schermate vere in `icons/home/tag-daluigi-*.webp` e `tag-marcoferri-*.webp`,
  attività inventate). Testo: la tag si può anche tenere sul proprio telefono. Pizzeria prima tra gli esempi.
- **Cima della home (audit del 07/12/2026, PR #94):** su 35 visite della home solo 9 provavano un nome. Tolte le 3 spunte
  (ripetevano i 3 passi) per alzare il campo; testo «Il tuo biglietto da visita digitale: contatti, lavori e recensioni
  in un link e un QR…»; sopra il campo «Esiste un solo @tuonome. È ancora libero?» (`#solo-uno`); «3 mesi tutto
  sbloccato, senza carta. Poi gratis.». Il link «Guarda una tag dal vivo» resta su @myquicktag (scelta del titolare).
  Nuovo contatore anonimo **`nome_digitato`** (prima lettera scritta nel campo, una volta per apertura; `evento=digitato`
  in api/track-view.js, riga «Nomi iniziati a scrivere» in numeri.html): confrontato con «Nomi provati» dice se la gente
  si ferma prima di scrivere o prima di premere. Il verde della home è quello del logo: non toccato (domanda aperta).
  Prova: `test/home.e2e.mjs` (8).
- **«Attiva gratis» sempre a portata (10/12/2026, PR #97, caso @edoardobenzi):** Edoardo, registrandosi, non trovava
  «Attiva gratis» e andava avanti e indietro tra editor e anteprima (alla fine ha attivato). Causa: dentro «Modifica la
  tag» (cassetto a tutto schermo) non c'era un passo avanti, e il toast diceva «premi Pubblica» mentre il pulsante si
  chiama «Attiva gratis». Ora, per le tag non attive: dentro il cassetto `#master-action-btn` diventa «Attiva gratis» con
  sotto «3 mesi tutto sbloccato · senza carta» (`#master-action-nota`); tornando all'anteprima compare la mini guida
  `#guida-attiva` (fumetto sopra la barra con freccia verso il pulsante verde, che pulsa con la classe `indicato`):
  `mostraGuidaAttiva` / `chiudiGuidaAttiva` in edit-logic.js, una volta per visita (`sessionStorage
  mqt_guida_attiva_vista`). Per chi deve attivare `mostraPromemoriaPubblica` mostra la guida invece del toast. Il
  titolare aveva proposto un pulsante trasparente al centro: scartato perché copre l'anteprima. Prova:
  `test/guida-attiva.e2e.mjs` (10).
- **Listino prezzi e Pagamenti (10/12/2026, PR #97, piano PREMIUM e GOLD; idea nata dal concorrente «Giangi»):** due
  pulsanti nella stanza BUSINESS. Colonne testo JSON `listino_data` (`[{nome, durata, prezzo, nota}]`, max 40 voci) e
  `pagamenti_data` (`{intestatario, iban, paypal, satispay, revolut}`), migrazione `20261210000000_pagamenti_listino.sql`
  (**applicata alla produzione il 10/12** prima dell'unione: senza colonne `update-profile`/`get-profile` si
  romperebbero; manca su `myquicktag-prova`). Server: `lib/pagamenti.js` (IBAN maiuscolo senza spazi e con la forma
  giusta, sennò scartato; link solo https e solo ai domini del servizio: paypal.me/.com, satispay.com, revolut.me/.com;
  testi accorciati), campi in `CAMPI_JSON`, `CAMPI_PUBBLICI` e `CAMPI_PREMIUM` (+ `CAMPI_PREMIUM_TAG`). Disegno unico per
  tag e anteprima dell'editor in `session.js` → `mqtSezioni` (solo textContent, CSS iniettato una volta): listino con
  prezzi in oro; riquadro «Bonifico» con IBAN a gruppi di 4 e «Copia IBAN» (copia senza spazi, toast «IBAN copiato»);
  pulsanti «Paga con PayPal/Satispay/Revolut»; nota «Il pagamento va direttamente a @nome. myquicktag non gestisce
  denaro.» (myquicktag non tocca mai i soldi). Editor: voci in BUSINESS, cassetti `drawer-listino` (righe aggiunte e
  tolte, `disegnaListinoEditor`/`leggiListinoEditor`) e `drawer-pagamenti` (avviso se l'IBAN è incompleto). Prove:
  `test/listino-pagamenti.e2e.mjs` (24) e 5 prove in api.test.
- **Musicisti e icone (10/12/2026, PR #97):** **non si caricano file audio (mp3)**: il brano è un **link**. L'azione rapida
  `demo` (editor: «Ascolta un brano (musicisti)», tag: «Ascolta il mio brano», icona nota musicale) apre il link
  scritto dall'utente (Spotify, SoundCloud, YouTube, Apple Music, Bandcamp…). Nei social riconosciuti in automatico
  (`rilevaSocialAutomatico`) e nelle icone (`socialIcons`) aggiunti PayPal, Satispay, Revolut, YouTube Music,
  music.apple.com, Bandcamp, Deezer, Amazon Music, Tidal. SoundCloud e Spotify c'erano già. Caricare mp3 non è previsto:
  costerebbe spazio su Cloudinary (piano gratuito) e i diritti sui brani sono un problema; i musicisti hanno già i brani
  sulle piattaforme.
- **Schermata del codice in `accesso.html` (04/12/2026, PR #86):** la nota sotto il codice dice di cercare «myquicktag»
  nella posta (anche Spam e Promozioni) e che vale solo il codice dell'ultima email (caso della moglie del titolare:
  due codici chiesti, limite «troppi tentativi»).

## Test

- **Controllo automatico su GitHub (26/11/2026):** `.github/workflows/prove.yml` lancia `node test/api.test.mjs` a ogni
  pull request e a ogni push su `main`/`sviluppo-v2`. Se è rosso, **non unire**: prima correggere. Le prove nel browser
  (`*.e2e.mjs`) non sono nel controllo (servono Playwright e la libreria di Supabase): si lanciano a mano.
- `node test/api.test.mjs` → circa 329 prove delle funzioni `api/` con un finto database e un finto Supabase Auth
  (nessuna installazione). Rilanciarle dopo ogni modifica al server e aggiungerne per le novità.
- `test/account.e2e.mjs` + `test/finto-supabase.mjs` → 62 prove nel browser (telefono simulato): registrazione con
  codice, attivazione, multi-tag, nome gold assegnato, tag di altri account, recupero password, revoca delle sessioni,
  uscita, pagina ricaricata mentre si aspetta il codice (succede passando all'app della posta). Istruzioni in testa al file (servono Playwright e la libreria di Supabase).
- `test/quickpass.e2e.mjs` → 42 prove nel browser di QuickGift: dal link alla cassa, uso online e configurazione guidata nell'editor (istruzioni in testa al file).
- `test/attivazione.e2e.mjs` → 14 prove nel browser: tag vuota → attivazione → account, «in preparazione», «Completa la tua tag»,
  cancellazione di tag e account.
- `test/pocket-account.e2e.mjs` → 15 prove: più account sullo stesso telefono, scelta del Pocket in cui salvare.
- `test/pocket.e2e.mjs` → 11 prove del Pocket nell'account (tag salvata in un browser, ritrovata in un altro).
- `test/piano.e2e.mjs` → 7 prove nel browser del piano effettivo (modello C) e del VIP Vault verificato sul server.
- `test/condividi.e2e.mjs` → 12 prove nel browser di CONDIVIDI e dei link alle sezioni (istruzioni in testa al file).
- `test/controlli-editor.e2e.mjs` → 17 prove dei controlli prima di pubblicare (azione rapida, VIP senza PIN, annuncio di
  prova, sito `https://`, telefono doppio).
- `test/biografia.e2e.mjs` → 16 prove della Biografia (leggibilità, prima frase, filo nei 4 stili colorati, editor).
- `test/video.e2e.mjs` → 7 prove del video (link YouTube/Shorts/Vimeo, riquadro verticale per gli Shorts, rotellina).
- `test/home.e2e.mjs` → 12 prove della home nuova (pulsante visibile senza scorrere, testi, nome sulla tag, barra che segue, contatore `nome_digitato`).
- `test/guida-attiva.e2e.mjs` → 10 prove di «Attiva gratis» nel cassetto e della mini guida (caso Edoardo).
- **Dentro la tag, layout «centrata» (27/12/2026, scelto dal titolare tra due; online dalla PR #119):** un solo stile, niente
  riquadri né testi piccoli. Le righe descrittive sotto gli ambienti le ha **bocciate** («fanno disordine»): non riproporle.
  Ordine: link con la stella, lineetta, ambienti, social come icone (al massimo 5, con la stella), HOME. Ambienti in italiano:
  PROFILO, SERVIZI, VETRINA, CONTATTI, PER TE (gli id interni restano identity, business, media, network, action-center).
  **Un solo colore d'accento:** icone, riquadri, prezzi e pulsanti dentro la tag (regalo, video, PIN compresi) seguono lo stile scelto
  tramite `--mqt-rgb` (style.css, edit-style.css); non scrivere più l'oro a mano. I comandi dell'editor restano dorati.
  Il Live Status sta in copertina. Corrette le icone di X, Threads e TripAdvisor (vuote) e il riconoscimento dei social dal dominio.
- `test/link-evidenza.e2e.mjs` → 37 prove di link in evidenza, link propri, nome del listino, elenchi lunghi e «Chiama». **Approvato dal
  titolare il 26/12/2026, per tutti i piani** (regola: struttura uguale per tutte le attività, parole e priorità le sceglie chi usa la tag):
  - fino a 3 link con la stella (`config_canali[].evidenza`), subito dopo «Esplora tag» e prima degli ambienti (`mqtSezioni.disegnaEvidenza`);
  - in «Social e link» si aggiunge qualsiasi pagina web con un nome, non solo i social riconosciuti;
  - il listino può avere un nome (Menu, Trattamenti…): `listino_data` diventa `{ titolo, voci }`, senza nome resta un elenco;
  - «Chiama» in copertina per tutti (`modulo_vcf.chiama`, interruttore in «Contatti»): acceso per chi inserisce il numero da ora, spento per chi
    lo aveva già; l'Azione rapida fissata in copertina ha la precedenza;
  - gli elenchi più alti dello schermo non si tagliano più in alto. Nessuna modifica al database.
- `test/listino-pagamenti.e2e.mjs` → 24 prove di Listino e Pagamenti (tag, piano Base escluso, editor e anteprima).
- **Attenzione:** il finto server tiene le prenotazioni in memoria e un nome prenotato resta bloccato 24 ore. Le prove
  che prenotano nomi fissi (attivazione, account…) vanno lanciate con il finto server **appena avviato**
  (`pkill -f finto-supabase` e riavvio), altrimenti si bloccano su «CREA LA MIA TAG» non visibile.
- `test/feste.e2e.mjs` (10) e `test/statistiche.e2e.mjs` (3): stile festivo e visite del titolare escluse.
- `test/xss-tag.e2e.mjs` → prova nel browser che la tag pubblica non esegua codice nascosto
  (istruzioni d'uso in testa al file; serve Playwright).
- Dalla sessione cloud non si raggiungono `*.vercel.app` né molti siti esterni: le prove sul sito vero
  le fa il titolare, poi si controllano i log/dati su Supabase.

## Prossimi passi (in ordine)

**Decisioni del 25/12/2026 (sera), già applicate al database di produzione (nessuna modifica al codice):**
- **Gold a vita (promessa del titolare, da non togliere):** @enricopistone, @zfcostruzioni e @massimogiachino, gli unici che
  usano davvero la tag (`plan` = `GOLD`). Hanno `GOLD` anche le tag del titolare: @myquicktag, @luigimicelli, @tradingvision.
- **Altri 3 mesi con tutto sbloccato alle altre 14 tag attive:** `data_scadenza` già spostata di 90 giorni (**non rifarlo
  alla vecchia scadenza**). Nuove scadenze dal 23/04 (@martina) al 10/06/2027, più i 14 giorni di tolleranza. Sono amici
  iscritti su richiesta del titolare, più la famiglia (@martina, @danielasito); @martina non la usa ma si tiene.
  Vale solo per queste 14: le nuove tag hanno i normali 90 + 14 giorni.
- **Eliminate @boh e @ciao** (tag di prova). Resta il loro account di prova, senza tag.
- **Bio di @myquicktag corretta:** il finale ora è «Tre mesi con tutto sbloccato, senza carta. Poi la tua tag resta online,
  gratis con il piano Base.»
- **Prima la strategia, poi altri rinnovi (richiesta del titolare):** niente altri 3 mesi gratis generalizzati senza un
  obiettivo.

**Strategia fino a fine marzo 2027 (proposta di Claude, il titolare non l'ha ancora confermata):**
- Dati del 25/12: ultimi 14 giorni contro i 14 precedenti: visite alla home 44 (61), nomi prenotati 3 (10), tag attivate
  2 (7), visite alle tag 94 (184). Tra le tag degli altri nessuno usa listino, pagamenti, video, Vasetto o QuickGift; la più
  usata è la galleria. Gli iscritti sono arrivati per invito del titolare: non si sa ancora se il prodotto convince uno
  sconosciuto.
- Obiettivo proposto: **10 attività locali che non siano amici del titolare**, con la tag usata davvero (QR esposto, link in
  bio); a marzo chiedere a loro se pagherebbero (es. 4,90 €/mese), senza incassare. Nel frattempo niente funzioni nuove.
- Primo passo: messaggio WhatsApp ai tre con il Gold a vita (dove usano la tag? è mai servita davvero?). Testo dato in chat;
  **si aspettano le risposte**, da cui ricavare la frase per presentarsi agli sconosciuti.

**Da fare, emerso il 25/12:**
- **Email di avviso di fine prova: non esiste.** `emailScadenza` riguarda solo le prenotazioni non attivate. Serve entro
  metà marzo 2027, quando finisce la prova di chi si è iscritto dopo il 12/12.
- «Gratis per sempre» compare ancora in `dashboard.html` (domande frequenti) e `edit-logic.js` (scelta del piano): chiedere
  al titolare se la regola «mai gratis per sempre» vale anche lì.

**Stato al 27/12/2026 (sera):** online fino alla PR #124 (`main` = `sviluppo-v2`).
- **Fatto il 26–27/12:** accessi (#116), home nuova (#115), link in evidenza per tutti, interno della tag «centrata» (#119),
  statistiche rifatte (#120, #121), tolto l'invito «Crea anche tu la tua tag» sotto le tag su computer e tablet (#122),
  @myquicktag rifatta e nuova galleria (#123, provata dal titolare sul telefono).
- **PDF sulla tag @myquicktag (27/12, caricato dal titolare da solo dall'editor, verificato):** Vetrina → «Funzioni di
  myquicktag». È una copia su Cloudinary: se si rifà il PDF, il titolare deve ricaricarlo (VETRINA → VETRINA PDF → Pubblica).
- **Il titolare conosce poco l'editor** (non sapeva in quale ambiente andasse il PDF): dargli i passaggi uno per uno, con i
  nomi scritti come sullo schermo. Con i passaggi non ha avuto problemi; resta da vedere come se la cava, **senza
  istruzioni**, chi si iscrive.
- **Niente spiegazioni tecniche o scuse nelle pagine dei titolari** (27/12: una nota su un errore passato gli è sembrata
  «poco professionale»). Numeri e testi si correggono in silenzio, a lui si spiega in chat.
- **Materiale per presentarsi, in `materiali-social/scheda-tecnica/`:** `scheda.png` (una sola immagine verticale, per i
  messaggi) e `myquicktag-scheda-tecnica.pdf` (A4, 2 pagine, link e QR verso la home; per email, WhatsApp e stampa). I
  testi stanno solo in `scheda.html`: si cambia lì e si rilanciano `crea.mjs` e `pdf.mjs`. Senza QuickGift e senza prezzi.
- **Come ci si presenta (regole del titolare):** si dice cosa fa myquicktag, senza confronti con altri servizi; ogni voce
  spiegata dal punto di vista dell'attività e dei **suoi** clienti; l'immagine con la tag dell'attività si intitola «Ecco un
  esempio di come potrebbe essere la vostra tag» (mai «bozza»: penserebbero che la configuri lui). Non si vende: si chiede
  un parere. Gli esempi con nomi e foto di attività vere restano privati, **mai nel progetto né online** senza permesso.
- **Configurazione guidata (`guida.html`, 27/12, chiesta e approvata dal titolare, unita il 27/12):** dopo
  l'attivazione, «Configura la tua tag» (o «La configuro dopo»): cinque domande (mestiere, frase, foto, azione principale,
  social), salvate una per una; «Salta» non cancella niente. **Solo per il titolare di una tag attiva: per chi è in attesa
  non cambia nulla** (regola del titolare). In Numeri: guida iniziata e finita. Prova: `test/guida-configura.e2e.mjs`.
  Dal 28/12 si ritrova nella Identity Console (voce «Configurazione guidata», solo per le tag attive) e chi è entrato con un
  altro account trova l'avviso nella Console invece della tag da visitatore. Caricamento della foto provato dal titolare: funziona.
  Per arrivare al 100% vale anche la frase sotto il nome, non solo la bio (Console, editor, email e Numeri).
  Il mestiere non si salva nel database. Il pulsante WhatsApp della tag aggiunge da solo il 39 ai cellulari senza prefisso.
- **Google Search Console (mail del 27/12, «Pagina con reindirizzamento»):** myquicktag.it rimanda a www.myquicktag.it, ma
  canonical, sitemap e robots indicavano l'indirizzo senza www. Allineati **a www** (non il contrario: accessi e Pocket sono
  salvati nel browser sull'indirizzo con www). L'avviso per l'indirizzo senza www resta normale.
- **Primo contatto fuori dagli amici:** il titolare ha scritto il 27/12 a un'attività conosciuta di persona; **si aspetta la
  risposta** (guardarla insieme prima che risponda). Proposta di Claude, non ancora confermata: altre 4 attività di mestieri
  diversi, conosciute o raggiungibili di persona, e intanto niente funzioni nuove. Per ognuna il titolare manda nome,
  mestiere, come si conoscono e link; Claude prepara l'esempio privato e il messaggio. Se il primo contatto non risponde
  entro il 31/12–01/01, preparare un breve messaggio di ripresa.
- **Home:** non toccarla finché non ci sono circa 50 visite nuove.

**Stato al 25/12/2026:** online fino alla PR #113 (`main` = `sviluppo-v2`).
- **PR #99–#111 (10–19/12):** brano dentro la tag; copertina col testo ingrandito e contatore social 0/5; cornice della
  foto nella copertina stretta; `materiali-social/` esclusa dal sito (`.vercelignore`); **provenienza delle visite con
  `?da=`** (ig, threads, tiktok, fb, linkedin, yt, wa, email, x → eventi `da_<sigla>_home` / `da_<sigla>_tag`, poi
  l'indirizzo torna pulito); barra di completamento con il prossimo passo nella Identity Console; statistiche con
  «Caricamento…» invece degli zeri; descrizione per Google e titolo personale della tag; editor senza «campanello»;
  anteprima dell'editor uguale alla tag pubblica (semaforo e PER TE).
- **PR #112 (24/12) — contatore della pagina di attivazione:** il titolare aveva visto «Pagina di attivazione aperta: 1»
  senza nessun nome nuovo prenotato. Prima si contava appena la pagina si apriva (anche senza nome, da link diretti, da
  anteprime e da «Cambia piano»/«Scopri i piani» di chi ha già la tag). Ora `api/track-view.js?evento=checkout&u=…`
  conta `checkout_visita` solo se il nome è di una tag **in attesa**; se la tag è già attiva conta `piani_visti`
  («Piani consultati da chi ha già la tag» nei Numeri). Nessuna migrazione: la tabella `contatori` accetta qualsiasi
  evento dell'elenco `EVENTI` di `lib/contatori.js`. I numeri vecchi restano.
- **Visite (controllo del 24/12):** il conteggio funziona (@myquicktag 211 → 217 visite dal 20/12; home e tag contate
  ogni giorno). Il titolare non vede le proprie visite (voluto). «Oggi» di mattina è quasi sempre vuoto: guardare 7 giorni.
- **Supabase:** il titolare non riusciva a entrare. Spiegato: supabase.com → Sign in con lo stesso metodo usato alla
  creazione (probabilmente GitHub) o «Forgot password». I Numeri si vedono comunque dalla pagina `numeri.html`.
- **Video fatti a dicembre (in `materiali-social/`, sorgenti nelle cartelle `sorgenti-…` con un LEGGIMI ciascuna):**
  - «Ognuno ha qualcosa da condividere» (telefono vero appoggiato sul tavolo, tag @myquicktag che si apre sugli ambienti);
  - TikTok «La donna in rosso: il boss» ep. 1 (clip di Muse, sottotitoli e tag di esempio @vittoriadelmar);
  - Reel 2/10 «Dove ti trovo?» (clip di Muse, tag di esempio @sofiaranieri inserita sullo schermo con il tracciamento
    OpenCV, **QR vero** verso myquicktag.it);
  - **Auguri di Natale «L'albero che si accende»** (24/12): albero di luci oro e smeraldo che si accende a ogni dedica,
    44 s, in tre formati: 9:16 Reel/TikTok, **4:5 Facebook/LinkedIn**, **Storie** (testi fuori dalle zone coperte).
    Il titolare l'ha trovato «bellissimo e commovente» e sta facendo molte visualizzazioni. Hashtag consigliati per
    Facebook: #BuonNatale #Natale2026 #Condividere #UnaLuceInPiù #myquicktag.
  - **Capodanno «Di' solo il tuo nome»** (28/12): 22 s, 9:16, con la tag @myquicktag e lo stile «Mezzanotte»; da pubblicare
    il 30 o 31 dicembre. Non usare @luigimicelli nei video: ha il logo dell'azienda del titolare.
- **Nuova serie di reel (29/12/2026):** devono incuriosire e portare sulla **home**, non spiegare tutto. Finale fisso: «Se è ancora
  libero» (il nome si controlla solo sulla home) + frase madre «Ognuno ha qualcosa da condividere.» Primo: «Questo non è un link»
  (`materiali-social/reel-questo-non-e-un-link-*`), 25,5 secondi, telefoni veri in 3D. Link in bio: `https://www.myquicktag.it/?da=ig`.
- **Reel di auguri «Falla.» (pubblicato il 31/12/2026):** `materiali-social/reel-buon-2027-falla-*`. Motivante, myquicktag solo come firma.
  Dopo circa 7 ore: X 736 visualizzazioni, YouTube 156, Instagram 23 (28 follower), Threads 14, TikTok 4; 3 like in tutto.
- **Bio di Instagram:** il titolare ha già messo la home come link (`?da=ig`). Il 31/12 da Instagram: 4 visite alla home (prima una sola
  dal 15/12) e il titolare conferma di non averlo aperto lui. Quel giorno nessuno ha provato un nome.
- **Prossimo reel:** «Questo non è un link», proposto per lunedì 4 gennaio tra le 19 e le 21 (video, copertina e testo pronti). Dopo 3 giorni
  guardare in Numeri: visite alla home da Instagram, nomi digitati, nomi prenotati. Se dopo tre video le visite alla home da
  Instagram sono meno di 20, cambiare idea invece di farne altri.
- **Contatti con le attività:** nessun nuovo messaggio fino al 7 gennaio, poi un solo promemoria a chi non ha risposto.
- **Logo vettoriale e merchandising (29/12/2026):** `materiali-social/logo-per-stampa/` (`definitivo/` = file per il laboratorio).
  Maglietta nera con il logo intero sul cuore (8 cm), niente dietro; cappellino invernale nero, stesso logo sul risvolto (5,5 cm).
  Il marchio è sempre lente sopra, nome sotto e lineetta verde: non toglierla e non affiancare lente e nome.
- **Come si fanno i video (metodo usato a dicembre):** pagina HTML con `prepara()`/`disegna(t)` → fotogrammi con
  Playwright (Chromium in `/opt/pw-browsers/chromium`) → ffmpeg (libx264 crf 17, aac 192k, `+faststart`). La tag vera
  si registra dal finto server (`test/finto-supabase.mjs`, porta 8788) con dati di esempio. La musica si sintetizza in
  Python (numpy). **Claude non può ascoltare l'audio:** il titolare deve sempre ascoltare prima di pubblicare.
- **Da fare / da ricordare al titolare:**
  - serie del fotografo «Dove ti trovo?», ep. 1 da pubblicare dal **27/12**; altri reel della serie 2/10 secondo i brief
    di Muse;
  - nel Reel «donna in rosso» la finestra della clip A ha un cielo al tramonto mentre le altre sono di notte (piccolo,
    da rifare solo se il titolare vuole);
  - rinnovo del dominio su register.it: controllare verso **marzo 2027**;
  - parlare di prezzi e partita IVA prima di incassare (commercialista).

**Stato al 10/12/2026:** online fino alla PR #97 (`main` = `sviluppo-v2`).
- **PR #97** passaggio di consegne al 09/12 + «Attiva gratis» sempre a portata (caso Edoardo) + Listino prezzi e
  Pagamenti + musicisti e icone (vedi in «Come è fatto il codice»). Migrazione applicata alla produzione il 10/12.
- **@edoardobenzi (10/12):** attivato (Numeri 10/12: attiva_premuto 1, checkout_visita 3, tag_attivata 1) ma senza bio,
  foto né email. Se il titolare segnala altri casi «non trovo Attiva gratis», riguardare la mini guida.
- **Da fare dal titolare:** provare Listino e Pagamenti sulla tag @myquicktag (es. listino «Tag Premium / Tag Gold»).
- **Concorrente «Giangi» (mtcommunication.net, visto il 10/12 da screenshot: il sito non si raggiunge dal container):**
  biglietto da visita NFC fisico a 100 € una tantum, tanti moduli (listino, pagamenti, prenotazioni, recensioni),
  venduto con «Richiedi informazioni» (niente prova libera). Da lì sono nati Listino e Pagamenti. Le prenotazioni da noi
  ci sono già: azione rapida «Prenota appuntamento» + link Calendly. Il nostro vantaggio: si prova gratis in un minuto,
  dal telefono, senza carta.
- **Idee di marketing discusse il 10/12 (solo consigli, niente codice):** puntare a chi pubblicizza Linktree e simili,
  scegliendo **piccole attività locali con pochi follower** e messaggi personali, pochi alla volta (non in massa); i
  post «da imprenditrice» di Instagram che catturano l'attenzione: copiare il meccanismo (frase d'apertura forte, storia
  vera, una sola richiesta), non il personaggio; profilo TikTok @antoniosmn segnalato come possibile utente da
  agganciare (TikTok non si raggiunge dal container: servono screenshot).
- **PR #92** passaggio di consegne; **PR #93** link YouTube Shorts; **PR #94** cima della home e contatore
  `nome_digitato`; **PR #95** riquadro verticale per gli Shorts; **PR #96** rotellina d'attesa del video
  (vedi «Video della tag» e «Cima della home» in «Come è fatto il codice»).
- **Video sulla tag @myquicktag (09/12, sul database con l'OK del titolare):** il titolare ha creato su YouTube il canale
  «myquicktag» (account brand del suo Google) e caricato `materiali-social/video-professionisti-9x16.mp4` come Short.
  `video_url` = `https://youtube.com/shorts/Z4sSKIV_pYM` (tolto il `?is=` di tracciamento), `video_cta_text` «Prenota il
  tuo @nome», `video_cta_url` https://www.myquicktag.it/. Verificato dal titolare con una registrazione dello schermo.
- **Da guardare verso il 14/12:** in Numeri «Visite della home» → «Nomi iniziati a scrivere» → «Nomi provati», e i clic su
  «Prenota il tuo @nome» della tag @myquicktag. Pochi che scrivono = il messaggio in cima; molti che scrivono ma pochi
  che premono = il pulsante o il passaggio dopo.
- **LinkedIn:** il titolare c'è da pochi giorni (profilo «Fondatore di myquicktag»); gli arrivano molti messaggi di
  vendita subito dopo il collegamento. Gli è stato corretto un post in prima persona su questo; consiglio dato: aggiungere
  «Se volete provarlo e dirmi cosa non va: myquicktag.it» (o il link nel primo commento).
- **Cartella `materiali-social/`:** sta nel progetto su GitHub, non è pubblicata sul sito. Per dare un file al titolare
  si manda direttamente in chat.
- **PR #86** aiuto nella schermata del codice; **PR #87** editor: sito `https://` e telefono doppio; **PR #88** anteprima
  dei link su Facebook (vedi «Anteprima dei link»).
- **PR #89** passaggio di consegne; **PR #90** Biografia da leggere (vedi «Biografia» in «Come è fatto il codice»);
  **PR #91** consiglio sulla prima frase sotto il campo Biografia dell'editor.
- **Tag ufficiale @myquicktag rifatta (27/12, applicata da Claude sul database con l'OK del titolare):** stile Emerald come il
  logo, frase «Un solo link per tutto quello che fai», stato «3 mesi con tutto sbloccato», pulsante «Crea la tua tag»; in
  evidenza «Esempi di tag» (`/#s2`) e «Domande frequenti» (`/#s4`): se cambiano quegli id nella home, aggiornare i link.
  Galleria con 4 esempi inventati (`icons/esempi/tag-*.jpg`), quattro social in vista, listino tolto. Valori di prima in
  `materiali-social/tag-ufficiale-prima-del-27-12.json`. Sostituisce la versione del 07/12 qui sotto.
- **Tag ufficiale @myquicktag rifatta per la conversione (07/12, applicata da Claude sul database con l'OK del titolare):**
  pulsante in copertina «Prenota il tuo @nome»; sottotitolo «Esiste un solo @tuonome. Prenotalo.»; bio corta con
  «3 mesi con tutto sbloccato, senza carta. Poi resta tuo, gratis per sempre.»; testo del pallino ONLINE «Nomi ancora
  liberi: prenota il tuo.»; tolto il sito (ripeteva il pulsante); annuncio flash di Natale per 24 ore; email in minuscolo.
  Testi di prima salvati solo nello scratchpad della sessione (non nel progetto). **Da fare dal titolare:** galleria con
  4–5 screenshot di clienti veri (prima Pier). Fra una settimana confrontare visite e clic su «Prenota il tuo @nome»
  (molte visite vengono da server di Google/Meta: USA, Olanda, Finlandia). Nota: «Contatta per info» non era visibile in
  copertina (solo aprendo il pallino) e l'email c'era già: errori dell'analisi di Claude, corretti col titolare.
- **Messaggio automatico su Instagram** (formatore con spunta blu, «è un'azienda tua?»): non ha risposto alla risposta del
  titolare → messaggio automatico per trovare clienti. Linea del titolare: niente spese in corsi o consulenze.
- **Nuovi utenti:** @zfcostruzioni (Pierfranco Zoppi, impresa di scavi, amico del titolare: attivazione senza problemi,
  **permesso di usare la tag sui social**; il 05/12 aveva ancora sito `http://` e telefono doppio, si correggono da soli
  al prossimo «Pubblica»); @danielasito (moglie del titolare, attivata il 04/12). La macelleria @agrimacellerialagenuinaceva
  aveva lasciato scadere la prenotazione: il titolare doveva ripassare.
- **Social, cosa ha deciso il titolare:** i testi «da agenzia» non gli piacciono; su Facebook scrive in prima persona,
  diretto (chi lo conosce sa come scrive). Formula scelta: **«Diamo il benvenuto in myquicktag a … , ecco la sua tag»**
  con il link e la persona taggata: può diventare una rubrica fissa per ogni nuovo cliente (sempre con il suo permesso).
  **Reddit: non conviene** (pubblico tecnico/straniero, ostile alla promozione); semmai un post su r/SideProject per
  avere pareri. Meglio gruppi Facebook di paese/commercianti, il messaggio WhatsApp della campagna e i clienti veri.
  Reel Facebook «Chi sei, in due righe»: 100 riproduzioni in 2 giorni; la prima immagine era quasi nera → caricare
  sempre una copertina. **Dominio: myquicktag.it** (non .com: in chat era scappato un .com nei testi proposti).
- **Email info@myquicktag.it:** casella su register.it inoltrata a Gmail del titolare. **Funziona** (prova del 07/12
  inviata con Resend, arrivata). Se il titolare scrive a info@ dal suo stesso Gmail non la vede arrivare: Gmail la mostra
  solo in «Inviati». Per le prove usare un altro mittente.
- **Logo di un'azienda nella foto profilo:** i loghi larghi vengono tagliati dal cerchio (la foto riempie il cerchio).
  Soluzione usata per il logo C.T.I. del titolare: metterlo al centro di un quadrato con margine (largo ~78%), su fondo
  bianco o nero. Possibile idea futura: nell'editor, opzione «logo intero» (contain) per la foto.

**26/11/2026 — attivazione, cancellazione, editor (dopo la prova di Luca Turletti e le fatiche di Mario e Massimo):**
- **Cosa era successo a Luca:** ha prenotato @lucaturle e @luca, ha premuto 12 volte «Attiva gratis» e non è mai arrivato
  al checkout (Numeri: attiva_premuto 12, checkout_visita 0, account 0). Con la tag vuota il pulsante riapriva il pannello
  Modifica con la frase «Ci siamo quasi…» e lui pensava di aver sbagliato. Prenotazioni senza account: si liberano da sole
  dopo 24 ore.
- **Prima l'account, poi la tag (decisione del titolare, «strada A»):** «Attiva gratis» porta sempre al checkout, anche
  con la tag vuota (`gestisciAzioneMaster` in edit-logic.js; tolti la nota e `verificaCompletamentoBase`). Una tag attiva
  ma vuota: ai visitatori «Tag in preparazione. Torna a trovarci presto.» senza ESPLORA TAG (`tagHaContenuti` e
  `segnaInPreparazione` in tag-logic.js); al titolare il pulsante fisso «Completa la tua tag» (`mostraCompletaTag`);
  nella Identity Console il pulsante verde «Completa la tua tag · manca …» (`mie-tag` restituisce `mancanti`, da
  `partiMancanti` di lib/email.js). L'email di prenotazione in scadenza non chiede più di aggiungere un contenuto.
- **Cancellazione da parte dell'utente (richiesta del titolare: «deve potersi disiscrivere in qualsiasi momento»):**
  nella Identity Console «Elimina questa tag» / «Annulla la prenotazione» (conferma scrivendo il nome) e la scheda
  «Elimina l'account» (conferma scrivendo ELIMINA). Server: azioni `elimina-tag` ed `elimina-account` in api/account.js
  (nessuna funzione nuova), che chiamano le funzioni SQL `elimina_tag_account` ed `elimina_account` della migrazione
  `20261126000000_elimina_account.sql` (applicata alla produzione il 27/11; **manca su `myquicktag-prova`**, che andava in timeout) (controllo del proprietario e cancellazione in un'unica operazione: tag, regali e
  link QuickGift, Pocket a cascata, account di Supabase Auth). Il nome torna libero subito. All'account eliminato parte
  un'email di conferma (`emailAccountEliminato`). Restano solo segnalazioni (max 24 mesi) e contatori anonimi.
  **Non si cancellano da sole le foto su Cloudinary** (il caricamento è senza chiave segreta): la privacy promette la
  rimozione entro 30 giorni, quindi per ora va fatta a mano dal pannello di Cloudinary (o automatizzata con la chiave
  API di Cloudinary su Vercel). Privacy (punto 6) e termini (punto 11) aggiornati.
- **Editor più chiaro:** pulsante in basso «Modifica la tag»; pannello «Modifica la tag» con i 6 campi più usati a un
  clic (Foto e nome, Chi sei, Telefono/email/indirizzo, Social e link, Sito web, Colori e stile) e sotto ogni sezione una
  riga in italiano (es. NETWORK → «Telefono, email, social, sito»); i nomi delle sezioni restano quelli del tono lusso. Con la
  tag vuota l'anteprima mostra «Inizia da qui».
- Prove: `test/api.test.mjs` (+10, ora 309), nuovo `test/attivazione.e2e.mjs` (14 prove nel browser).

**Stato al 25/11/2026 (sera):** online fino alla PR #75 (`main` = `sviluppo-v2`).
- **PR #75 (25/11, sera):** l'informativa privacy (`privacy.html`, punto «Pocket») dice ora che con un account le tag
  salvate vanno nell'account (@nome, nome mostrato e data), visibili solo al titolare e cancellate con l'account; senza
  account restano solo sul telefono. Prima diceva «solo sul tuo telefono» anche per chi aveva fatto l'accesso. Da far
  vedere al legale insieme al resto. `PRE-LANCIO.md` allineato: durata della tag con il modello C, Pocket nell'account e
  social fatti (resta LinkedIn).
- **Fatto il 24-25/11:** video TikTok «Prova a mettere myquicktag nella tua bio» (`materiali-social/video-tiktok-linkinbio.mp4`,
  44 s, senza emoji, ritmo lento: pubblicato dal titolare su TikTok, Instagram, Facebook, Pinterest; post LinkedIn dal
  profilo personale con il link nel primo commento). Rombo del divider tra le righe vere; foto profilo da Cloudinary
  ridotta a 320×320 (`fotoProfiloLeggera` in tag-logic.js); foto profilo +40% (118/106 px) **solo da 761 px di altezza**,
  sotto invariata, con bottoni in copertina cresce verso l'alto (style.css e edit-style.css, in fondo). Indirizzo
  `myquicktag.it/@nome`: CONDIVIDI, sezioni, contatti, statistiche, QuickGift ed email usano già `/@`.
- **Clienti con la tag nella bio:** Massimo Giachino (`@massimogiachino`, Instagram) e il titolare (@myquicktag). Possono
  sostituire il link in bio con la forma `/@nome` (il vecchio `/u/` funziona comunque). Da verificare sulla tag vera di
  Massimo: rombo in mezzo, foto più grande e caricamento rapido (dal container non si raggiungono il sito né Cloudinary).
- **Idea aperta:** dominio personale (es. massimogiachino.it) come vantaggio del piano GOLD — il titolare non ha deciso.
  Proposto anche: istruzioni per la firma email Gmail con "@nome" cliccabile da dare ai clienti.
- **Video (dal 30/11/2026 gli strumenti restano nel progetto):** cartella `_studio/` (esclusa dal sito con
  `.vercelignore`): `studio.html` (scene e scritte animate, telefono con la tag dentro un iframe, `?formato=45` per il 4:5),
  `registra.mjs` (crea la tag di esempio @marcorossi nel finto server, registra con il Playwright di sistema
  `/opt/node-tools`, che ha il suo ffmpeg) e `avatar-esempio.png`. Icone e QR vengono da npm
  (`@fortawesome/fontawesome-free@6.4.0`, `qrcodejs@1.0.0`) perché cdnjs non è raggiungibile dal container. Poi ffmpeg:
  `-ss <inizio> -t <durata>`, libx264 crf 18, yuv420p, 30 fps, traccia audio muta, `+faststart`.
  Video dei professionisti: `materiali-social/video-professionisti-9x16.mp4` e `-4x5.mp4`, testi in `KIT-LANCIO-SOCIAL.md`
  → Parte 7.

**Lavoro da finire (17/11/2026), da ricordare al titolare finché non è chiuso:**
- **Cancellazione automatica delle foto su Cloudinary** (rimandata dal titolare il 27/11, forse domenica): piano e cosa
  serve in `PRE-LANCIO.md` → "Cancellazione e attivazione". Da ricordare anche: migrazione `20261126000000` da applicare a
  `myquicktag-prova` (il 27/11 andava in timeout).
- **Parere legale su QuickGift:** il titolare deve portare `SCHEDA-LEGALE-QUICKGIFT.md` a una consulenza (anche
  gratuita). Se il legale lo sconsiglia: nascondere QuickGift dietro "in arrivo" (~30 minuti). Se dà indicazioni:
  adeguare termini (punto 6), dichiarazione nell'editor e privacy. Dettagli in `PRE-LANCIO.md` → "Audit pre-lancio".
- **Lancio social:** kit pronto in `KIT-LANCIO-SOCIAL.md` (tag ufficiale @myquicktag, bio, messaggi, 7 post, 5 video).
  Quando il titolare manda i link dei profili: sostituirli a "I canali ufficiali sono in arrivo" nel footer della home.
  (Fatto il 22-23/11: Instagram, TikTok, Facebook, Pinterest nel menu e in fondo alla home; LinkedIn quando c'è la pagina.)

**Idee in attesa del parere degli utenti (24/11/2026, decisione del titolare: prima sentire chi installa la tag):**
- **Social in copertina per chi usa la tag come "link in bio":** una fila di icone social (max 5, sobrie, nel colore
  dello stile) sotto il bottone principale, prese dai social già inseriti in NETWORK, con l'interruttore "Mostra i
  social in copertina". Restare con UN solo bottone grande (no effetto raccoglitore di link); esempi pronti per il
  bottone a scelta (tipo "Link" dell'Azione rapida); sull'iPhone SE icone più piccole. Nessun costo server.
- **Nomi delle stanze in italiano** (Chi sono · Contatti · Servizi · Vetrina · Offerte): da provare su 2–3 tag omaggio.
- **«Lascia un messaggio» tra tag (07/12/2026, idea del titolare: «@myquicktag può scrivere a @zfcostruzioni?»):**
  **niente chat** (concorrenza persa con WhatsApp, notifiche, spam, moderazione, privacy, prodotto più pesante). Versione
  leggera proposta: pulsante visibile solo a chi ha una tag e ha fatto l'accesso → due righe → al titolare della tag arriva
  un'**email** «Messaggio da @nome» con il testo e il link alla tag del mittente (mittente verificato); risponde come vuole.
  Limite di pochi messaggi al giorno, nessuna casella da controllare, azione dentro `api/account.js` (nessuna funzione nuova).
  Da fare solo se 2–3 clienti (es. Pier, Mario) dicono che la userebbero.
- **Frase vera di un cliente in home** (Mario @mariosap, Massimo, Luca @lucam) appena il titolare la raccoglie.
- **Numeri:** a inizio dicembre confrontare visite → nomi provati → prenotati → Attiva premuto → attivazione aperta →
  account → attivate (pagina Numeri) per capire dove si fermano le persone.
- **Pulizia Supabase:** colonna vuota `tags.promemoria_a` da cancellare (la cancellazione via MCP chiede una conferma
  che non arriva al titolare).


0. **Account con Supabase Auth: online su myquicktag.it dal 18/10/2026** (pull request #7 unita in `main`, produzione
   configurata). Restano le prove sul sito vero: account del titolare, iPhone (app installata), visitatore da un altro
   telefono con "SALVA" → Pocket (vedi `PRE-LANCIO.md` → "Account", punti D ed E).
   **Stato al 28/10/2026:** online fino alla PR #20 (`main` = `sviluppo-v2`). Dal 23/10: limiti a visite e click,
   checkout rifatto, anteprima WhatsApp, CONDIVIDI ovunque, correzioni dalla prova di Martina (iPhone). Tutto provato
   dal titolare sul sito vero. Il titolare sta per elencare nuove richieste.
   **Stato al 23/10/2026:** online fino alla PR #14 (`main` = `sviluppo-v2`). Prove fatte dal titolare: email e codici,
   recupero password, seconda tag, "Esci da tutti i dispositivi", Android, iPhone, visitatore → Pocket, segnalazioni
   (arrivano a info@myquicktag.it, inoltrata a Gmail). Da fare: ricontrollo della cornice su iPhone dopo la PR #10,
   revisione legale da un professionista, "3 mesi tutto sbloccato" nell'ultima settimana prima del lancio.
1. **Audit di UI, UX e marketing: fatto (04/10/2026)** → `AUDIT-UI-UX-MARKETING.md` (schermate in `audit/`).
   Contiene il piano di lavoro A/B/C: prima le correzioni (A, a partire dall'errore "contenuti non pubblicati
   all'attivazione"), poi i testi (B, serve l'ok del titolare) e le decisioni di prodotto (C).
   Per rifare le schermate: copia locale del sito con finto database + Playwright (vedi "Come è stato fatto" nel file).
2. **Nomi protetti**: sistema e liste attivi (3.238 nomi, sorgente `supabase/nomi-protetti/`). Correggere i
   buchi o i blocchi sbagliati che segnala il titolare (Table Editor, o `liste.py` → `genera.py` → caricamento).
3. **Test con due telefoni** (in sospeso): un visitatore lascia un contatto nel vasetto → il titolare lo
   trova in Dashboard → I miei contatti.
4. Decisioni di prodotto aperte (vedi `PRE-LANCIO.md`): modello dei piani e prezzi, pagamenti Stripe,
   aspetti fiscali (prima di incassare: commercialista).

- **Idea per il futuro: più sedi nella stessa tag (31/12/2026, approvata dal titolare come idea, non da costruire adesso).** Per chi ha
  più punti vendita: ogni sede con nome, indirizzo sulla mappa, telefono, WhatsApp e orari propri. Oggi la tag ha un solo
  gruppo di contatti. Si costruisce quando la chiede un cliente vero. Vista in un altro servizio per attività locali.
