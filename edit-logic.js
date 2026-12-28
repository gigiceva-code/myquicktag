
 let formModificato = false; // Il vero Dirty Flag
 // Modifiche fatte in questa visita e non ancora pubblicate (non si azzera chiudendo un cassetto): serve a
 // "‹ Console" per non perdere il lavoro senza avvisare (20/11/2026)
 let modificheDaPubblicare = false;

        // FIX: Salva nel disco locale istantaneamente ad ogni tocco
 document.addEventListener('input', () => { 
            formModificato = true; if (!isLoadingDati) modificheDaPubblicare = true;
            if(typeof eseguiAutoSaveInvisibile === 'function') eseguiAutoSaveInvisibile(); 
        });
 document.addEventListener('change', () => { 
            formModificato = true; if (!isLoadingDati) modificheDaPubblicare = true;
            if(typeof eseguiAutoSaveInvisibile === 'function') eseguiAutoSaveInvisibile(); 
        });
        let ultimoSalvataggio = null; // Memoria del Dirty Flag
        const NOME_SISTEMA = getNomeBrandReale();
        let isDrawerOpen = false;
        let statoUtente = 'in attesa'; 
        let userPlan = 'BASE';
        let datiPrenotazioneServer = null; // {scadenzaLocale}: scadenza del server tradotta sull'orologio locale, calcolata una sola volta al caricamento
        let isLoadingDati = true;
        
        function getNomeBrandReale() {
            try {
                const params = new URLSearchParams(window.location.search);
                const nomeUrl = params.get('u') || params.get('user');
                if (nomeUrl) return nomeUrl.replace('@', '').trim().toLowerCase();
                
                const utenteLoggato = localStorage.getItem('mqt_logged_user');
                if (utenteLoggato) return utenteLoggato.replace('@', '').trim().toLowerCase();
            } catch(e) {}
            return "tuonome.it";
        }

        // ==========================================
        // MOTORE ANTEPRIMA LIVE (Le Stanze WYSIWYG)
        // ==========================================
        function toggleRoom(roomId) {
            const roomSelezionata = document.getElementById(roomId);
            if (!roomSelezionata || roomSelezionata.innerHTML.trim() === '') return;

            if (roomSelezionata.classList.contains('open')) {
                roomSelezionata.classList.remove('open');
                return;
            }

            const tutteLeStanze = document.querySelectorAll('.room-content');
            tutteLeStanze.forEach(stanza => { stanza.classList.remove('open'); });

            roomSelezionata.classList.add('open');
            if (navigator.vibrate) navigator.vibrate(10);
        }

      // Aggiorna fisicamente il DOM della pagina simulando il design finale
       // Aggiorna fisicamente il DOM della pagina simulando il design finale
        // COPERTINA CHE CONVERTE (21/11/2026): riga sotto il nome, azione fissata in copertina, "Salva in rubrica"
        function aggiornaCopertinaAnteprima() {
            const box = document.getElementById('copertina-azioni');
            if (!box) return;
            const val = id => (document.getElementById(id) ? document.getElementById(id).value.trim() : '');
            const sotto = val('field-sottotitolo');
            const elSotto = document.getElementById('copertina-sottotitolo');
            elSotto.textContent = sotto; elSotto.hidden = !sotto;

            const cta = document.getElementById('copertina-cta');
            const fissa = document.getElementById('input-qa-copertina') && document.getElementById('input-qa-copertina').checked;
            const haCta = !!(fissa && val('field-qa-label') && val('field-qa-url'));
            cta.textContent = '';
            if (haCta) {
                const icone = { whatsapp: 'fab fa-whatsapp', calling: 'fas fa-phone-alt', email: 'far fa-envelope', maps: 'fas fa-map-marker-alt', appointment: 'far fa-calendar-alt', quote: 'fas fa-file-signature', demo: 'fas fa-music', link: 'fas fa-external-link-alt' };
                const i = document.createElement('i'); i.className = icone[val('field-qa-tipo')] || 'fas fa-bolt';
                const t = document.createElement('span'); t.textContent = val('field-qa-label');
                cta.append(i, t);
            }
            const haChiama = !haCta && !!val('field-tel1') && !!document.getElementById('input-chiama')?.checked;
            if (haChiama) {
                cta.insertAdjacentHTML('afterbegin', '<i class="fas fa-phone-alt"></i>');
                cta.appendChild(Object.assign(document.createElement('span'), { textContent: 'Chiama' }));
            }
            cta.onclick = e => { e.stopPropagation(); apriDrawer(haChiama ? 'drawer-contatti' : 'drawer-quick'); };
            const haBottone = haCta || haChiama;
            cta.hidden = !haBottone;

            const haRubrica = !!(val('field-tel1') || val('field-tel2') || val('field-email'));
            document.getElementById('copertina-rubrica').hidden = !haRubrica;

            const haStato = !!window.mqtSezioni && mqtSezioni.disegnaStato(document.getElementById('copertina-stato'), { live_status_color: val('field-status-color'), live_status_text: val('field-status-text') });
            box.hidden = !(sotto || haStato || haBottone || haRubrica);
            const container = document.getElementById('profile-content');
            if (container) container.classList.toggle('con-copertina', haStato || haBottone || haRubrica);
        }

        // GUIDA IN 3 TAPPE (audit 22/11/2026): Foto · Bio · Un contatto, spuntate guardando i campi
        function aggiornaGuida() {
            const box = document.getElementById('guida-tappe');
            if (!box) return;
            const val = id => (document.getElementById(id) ? String(document.getElementById(id).value || '').trim() : '');
            const track = document.getElementById('social-internal-track');
            const fatte = {
                foto: !!val('field-avatar-url'),
                bio: !!(val('field-bio') || val('field-sottotitolo')),
                contatto: !!(val('field-tel1') || val('field-tel2') || val('field-email') || (track && track.children.length > 0))
            };
            let n = 0;
            box.querySelectorAll('.guida-tappa').forEach(b => { const ok = fatte[b.dataset.tappa]; b.classList.toggle('fatta', ok); if (ok) n++; });
            document.getElementById('guida-conta').textContent = n + '/3';
            document.getElementById('guida-avanzamento').style.width = Math.round(n / 3 * 100) + '%';
            box.hidden = n === 3;
            const inizia = document.getElementById('inizia-qui');
            if (inizia) inizia.hidden = n > 0;
            const pallino = document.getElementById('pallino-guida');
            if (pallino) pallino.hidden = n === 3;
        }

// Numero di telefono leggibile (24/11/2026): la tastiera numerica di Android non ha lo spazio, quindi
        // "3385630421" diventa "338 5630421" e "+393385630421" diventa "+39 338 5630421". I fissi italiani
        // (prefisso di lunghezza variabile) e i numeri esteri restano come sono, con solo gli spazi in ordine.
        function formattaTelefono(valore) {
            const grezzo = String(valore || '').trim();
            if (!grezzo) return '';
            let n = grezzo.replace(/[\s.\-\/()]/g, '');
            if (/^0039/.test(n)) n = '+39' + n.slice(4);
            let prefisso = '';
            if (n.startsWith('+39')) { prefisso = '+39'; n = n.slice(3); }
            else if (n.startsWith('+')) return grezzo.replace(/\s+/g, ' ');
            if (!/^\d+$/.test(n)) return grezzo.replace(/\s+/g, ' ');
            if (!/^3\d{8,9}$/.test(n)) return grezzo.replace(/\s+/g, ' ');
            const corpo = n.slice(0, 3) + ' ' + n.slice(3);
            return (prefisso ? prefisso + ' ' : '') + corpo;
        }
        // All'uscita dal campo il numero si mette in ordine da solo (spazio dopo il prefisso)
        document.addEventListener('focusout', e => {
            if (e.target && (e.target.id === 'field-tel1' || e.target.id === 'field-tel2')) {
                const bello = formattaTelefono(e.target.value);
                if (bello !== e.target.value) { e.target.value = bello; e.target.dispatchEvent(new Event('input', { bubbles: true })); }
            }
        });

        function aggiornaAnteprimaLive() {
            aggiornaGuida();
            const previewCopertina = document.getElementById('preview-copertina');
            const roomIdentity = document.getElementById('room-identity');
            const roomBusiness = document.getElementById('room-business');
            const roomMedia = document.getElementById('room-media'); 
            const roomNetwork = document.getElementById('room-network');
            const roomAction = document.getElementById('room-action-center');
            
            if(!roomIdentity || !roomBusiness || !roomMedia || !roomNetwork || !roomAction || !previewCopertina) return;

            // Svuota la copertina
            previewCopertina.innerHTML = '';
            aggiornaCopertinaAnteprima();
            
            // Annuncio flash: sulla tag pubblica sta dentro PER TE (non in alto), qui lo stesso (19/12/2026)
            const flashText = document.getElementById('field-flash-text') ? document.getElementById('field-flash-text').value.trim() : "";

            const qaInput = document.getElementById('field-qa-label');
            const qaCopertina = document.getElementById('input-qa-copertina') && document.getElementById('input-qa-copertina').checked;
            let hasActionInRoom = false;

            if (qaInput && qaInput.value.trim() !== "") {
                const testoScelto = qaInput.value.trim().toUpperCase();
                if (qaCopertina) {
                    // In copertina: lo mostra aggiornaCopertinaAnteprima(), come sulla tag pubblica
                } else {
                    hasActionInRoom = true;
                }
            }

            // --- IN EVIDENZA (26-27/12/2026): come sulla tag pubblica; un clic apre «Social e link» ---
            if (window.mqtSezioni) {
                const canali = [...document.querySelectorAll('#social-internal-track .social-block-live')].map(b => ({ nome: b.getAttribute('data-nome'), url: b.getAttribute('data-url'), iconClass: b.getAttribute('data-icon'), vip: b.getAttribute('data-vip'), evidenza: b.getAttribute('data-evidenza') }));
                const opzioni = { anteprima: true, alClic: () => apriDrawer('drawer-social') };
                mqtSezioni.disegnaEvidenza(document.getElementById('in-evidenza'), canali, opzioni);
                mqtSezioni.disegnaSocial(previewCopertina, canali, opzioni);
            }

            // --- 2. ACCENSIONE STANZE (Puntano al nuovo overlay 1:1) ---
            const hasBio = document.getElementById('field-bio') && document.getElementById('field-bio').value.trim() !== "";
            const hasCV = document.getElementById('field-cv') && document.getElementById('field-cv').value.trim() !== "";
            roomIdentity.style.display = (hasBio || hasCV) ? 'flex' : 'none';
            roomIdentity.onclick = () => apriMacroAreaAnteprima('identity');

            const hasReview = document.getElementById('field-review-url') && document.getElementById('field-review-url').value.trim() !== "";
            const hasLead = document.getElementById('input-lead-attivo') && document.getElementById('input-lead-attivo').checked;
            const hasListinoPag = window.mqtSezioni && (mqtSezioni.haListino(leggiListinoEditor()) || mqtSezioni.haPagamenti(pagamentiPerAnteprima()));
            roomBusiness.style.display = (hasReview || hasLead || hasListinoPag) ? 'flex' : 'none';
            roomBusiness.onclick = () => apriMacroAreaAnteprima('business');

            const hasVideo = document.getElementById('field-video-url') && document.getElementById('field-video-url').value.trim() !== "";
            const hasPdf = document.getElementById('field-pdf-url') && document.getElementById('field-pdf-url').value.trim() !== "";
            const galleryData = document.getElementById('field-gallery-data') ? document.getElementById('field-gallery-data').value : "[]";
            const hasGallery = galleryData !== "[]" && galleryData !== "";
            roomMedia.style.display = (hasVideo || hasPdf || hasGallery) ? 'flex' : 'none';
            roomMedia.onclick = () => apriMacroAreaAnteprima('media');

            const hasTel = document.getElementById('field-tel1') && document.getElementById('field-tel1').value.trim() !== "";
            const hasEmail = document.getElementById('field-email') && document.getElementById('field-email').value.trim() !== "";
            const hasSito = document.getElementById('field-sito') && document.getElementById('field-sito').value.trim() !== "";
            const trackSocial = document.getElementById('social-internal-track');
            const hasSocial = trackSocial && trackSocial.children.length > 0;
            const partnersData = document.getElementById('field-partners-data') ? document.getElementById('field-partners-data').value : "[]";
            const hasPartners = partnersData !== "[]" && partnersData !== "";
            roomNetwork.style.display = (hasTel || hasEmail || hasSito || hasSocial || hasPartners) ? 'flex' : 'none';
            roomNetwork.onclick = () => apriMacroAreaAnteprima('network');

            const hasQuickPass = document.getElementById('field-qp-premio-a') && document.getElementById('field-qp-premio-a').value.trim() !== "";
            const hasShop = document.getElementById('input-shop-attivo') && document.getElementById('input-shop-attivo').checked;
            roomAction.style.display = (hasQuickPass || hasShop || hasActionInRoom || flashText !== "") ? 'flex' : 'none';
            roomAction.onclick = () => apriMacroAreaAnteprima('action_center');
        }

       let anteprimaMacroAreaCorrente = '';

        // --- 3. RENDERING SECONDO LIVELLO (SOTTOMENU LUXURY) ---
        function apriMacroAreaAnteprima(area) {
            const overlay = document.getElementById('overlaySezione');
            const titolo = document.getElementById('titoloSezione');
            const corpo = document.getElementById('corpoSezione');
            if(!overlay || !titolo || !corpo) return;

            anteprimaMacroAreaCorrente = area; // Salviamo lo stato per il tasto Indietro
            corpo.innerHTML = '';
            let html = '';
            
            // Stili clonati da tag.html per simulare la pulsantiera
            const btnStyle = "display: flex; flex-direction: column; justify-content: center; align-items: center; background: transparent; border: none; border-bottom: 1px solid rgba(255, 255, 255, 0.04); padding: 25px 10px; width: 100%; text-align: center; cursor: pointer;";
            const spanStyle = "font-size: 0.85rem; letter-spacing: 3px; font-weight: 300; color: #e8e8ed; margin-top: 12px; text-transform: uppercase;";
            const iconBase = "font-size: 1.6rem; opacity: 0.9;";

            if(area === 'identity') {
                titolo.textContent = 'PROFILO';
                html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('qr')"><i class="fas fa-qrcode" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">IL MIO QR</span></div>`;
                
                const bio = document.getElementById('field-bio') ? document.getElementById('field-bio').value.trim() : "";
                if(bio) {
                    html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('bio')"><i class="fas fa-pen-nib" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">BIOGRAFIA</span></div>`;
                }
                const cv = document.getElementById('field-cv') ? document.getElementById('field-cv').value.trim() : "";
                if(cv) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('cv')"><i class="fas fa-file-alt" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">CURRICULUM VITAE</span></div>`;
            }
            else if(area === 'business') {
                titolo.textContent = 'SERVIZI';
                const review = document.getElementById('field-review-url') ? document.getElementById('field-review-url').value.trim() : "";
                if(review) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('review')"><i class="fas fa-star" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">LASCIA UN FEEDBACK</span></div>`;
                if (window.mqtSezioni && mqtSezioni.haListino(leggiListinoEditor())) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('listino')"><i class="fas fa-list-ul" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">${escListino(mqtSezioni.titoloListino(leggiListinoEditor()).toUpperCase())}</span></div>`;
                if (window.mqtSezioni && mqtSezioni.haPagamenti(pagamentiPerAnteprima())) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('pagamenti')"><i class="fas fa-credit-card" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">PAGAMENTI</span></div>`;
                
                const leadAttivo = document.getElementById('input-lead-attivo') && document.getElementById('input-lead-attivo').checked;
                if(leadAttivo) {
                    const leadTitolo = document.getElementById('input-lead-titolo') ? document.getElementById('input-lead-titolo').value.trim() : "Lascia il tuo contatto";
                    html += `<div style="margin-top: 25px; background: rgba(var(--mqt-rgb, 229, 193, 88), 0.05); border: 1px solid rgba(var(--mqt-rgb, 229, 193, 88), 0.3); padding: 20px; border-radius: 16px; text-align: left; width: 100%; box-sizing: border-box;"><div style="color: rgb(var(--mqt-rgb, 229, 193, 88)); font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 10px;"><i class="fas fa-bullseye"></i> Richiesta Contatto</div><div style="font-size: 0.8rem; color: #fff; margin-bottom: 16px;">${leadTitolo}</div><div style="background: rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.15); padding: 14px; border-radius: 10px; color: rgba(255,255,255,0.5); font-size: 0.8rem; margin-bottom: 10px;">Il tuo Nome</div><div style="background: rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.15); padding: 14px; border-radius: 10px; color: rgba(255,255,255,0.5); font-size: 0.8rem; margin-bottom: 10px;">Email o Telefono</div><div style="background: rgb(var(--mqt-rgb, 229, 193, 88)); color: #000; padding: 14px; border-radius: 10px; font-weight: 800; font-size: 0.8rem; text-align: center;">INVIA ORA</div></div>`;
                }
            }
            else if(area === 'media') {
                titolo.textContent = 'VETRINA';
                const pdfLabel = document.getElementById('field-pdf-label') ? document.getElementById('field-pdf-label').value.trim() : "DOCUMENTO PDF";
                const pdfUrl = document.getElementById('field-pdf-url') ? document.getElementById('field-pdf-url').value.trim() : "";
                if(pdfUrl) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('pdf')"><i class="fas fa-file-pdf" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">${pdfLabel}</span></div>`;
                
                const videoUrl = document.getElementById('field-video-url') ? document.getElementById('field-video-url').value.trim() : "";
                if(videoUrl) html += `<div style="${btnStyle} border: 1px solid rgba(var(--mqt-rgb, 229, 193, 88), 0.3); background: rgba(var(--mqt-rgb, 229, 193, 88), 0.05); border-radius: 14px; margin-bottom: 15px;" onclick="apriSezioneAnteprima('video')"><i class="fas fa-play-circle" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle} color: rgb(var(--mqt-rgb, 229, 193, 88)); font-weight: 600;">GUARDA IL VIDEO</span></div>`;
                
                const galleryData = document.getElementById('field-gallery-data') ? document.getElementById('field-gallery-data').value : "[]";
                let arrayFoto = []; try { arrayFoto = JSON.parse(galleryData); } catch(e){}
                if(arrayFoto.length > 0) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('gallery')"><i class="fas fa-images" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">GALLERIA IMMAGINI</span></div>`;
            }
            else if(area === 'network') {
                titolo.textContent = 'CONTATTI';
                const sito = document.getElementById('field-sito') ? document.getElementById('field-sito').value.trim() : "";
                if(sito) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('sito')"><i class="fas fa-globe" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">SITO WEB UFFICIALE</span></div>`;
                
                const trackSocial = document.getElementById('social-internal-track');
                if(trackSocial && trackSocial.children.length > 0) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('social')"><i class="fas fa-share-nodes" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">SOCIAL & LINK</span></div>`;
                
                const tel = document.getElementById('field-tel1') ? document.getElementById('field-tel1').value.trim() : "";
                const email = document.getElementById('field-email') ? document.getElementById('field-email').value.trim() : "";
                if(tel || email) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('contatti')"><i class="fas fa-address-card" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">RUBRICA & CONTATTI</span></div>`;
                
                const partnersData = document.getElementById('field-partners-data') ? document.getElementById('field-partners-data').value : "[]";
                let partners = []; try { partners = JSON.parse(partnersData); } catch(e){}
                if(partners.length > 0) {
                    html += `<div style="margin: 20px 0 8px 0; font-size: 0.65rem; color: rgb(var(--mqt-rgb, 229, 193, 88)); letter-spacing: 2px; text-transform: uppercase; font-weight: 600; text-align: left; width: 100%;">Cerchia di Fiducia</div>`;
                    partners.forEach(p => {
                        html += `<div style="${btnStyle} border: 1px solid rgba(var(--mqt-rgb, 229, 193, 88), 0.3); background: rgba(var(--mqt-rgb, 229, 193, 88), 0.05); border-radius: 14px; margin-bottom: 10px; cursor: default;"><i class="fas fa-handshake" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88)); margin-bottom: 8px;"></i><span style="font-weight: 600; font-size: 0.85rem; color: #fff; letter-spacing: 0.5px;">${p.nome}</span><span style="font-size: 0.6rem; color: rgba(var(--mqt-rgb, 229, 193, 88), 0.7); margin-top: 4px; letter-spacing: 1px; text-transform: uppercase;">Visita Partner ↗</span></div>`;
                    });
                }
            }
            else if(area === 'action_center') {
                titolo.textContent = 'PER TE';
                const qaInput = document.getElementById('field-qa-label');
                const qaCopertina = document.getElementById('input-qa-copertina') && document.getElementById('input-qa-copertina').checked;
                if(qaInput && qaInput.value.trim() !== "" && !qaCopertina) {
                    html += `<div style="${btnStyle}"><i class="fas fa-bolt" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">${qaInput.value.toUpperCase()}</span></div>`;
                }
                const qpA = document.getElementById('field-qp-premio-a') ? document.getElementById('field-qp-premio-a').value.trim() : "";
                if(qpA) html += `<div style="${btnStyle}" onclick="apriSezioneAnteprima('quickpass')"><i class="fas fa-gift" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">CONDIVIDI UN REGALO</span></div>`;
                
                const shopAttivo = document.getElementById('input-shop-attivo') && document.getElementById('input-shop-attivo').checked;
                if(shopAttivo) html += `<div style="${btnStyle} border: 1px solid rgba(var(--mqt-rgb, 229, 193, 88), 0.3); background: rgba(var(--mqt-rgb, 229, 193, 88), 0.05); border-radius: 14px;"><i class="fas fa-shopping-cart" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle} color: rgb(var(--mqt-rgb, 229, 193, 88));">ACQUISTO ISTANTANEO</span></div>`;
                const flash = document.getElementById('field-flash-text') ? document.getElementById('field-flash-text').value.trim() : "";
                if(flash) html += `<div style="${btnStyle}" onclick="apriDrawer('drawer-flash')"><i class="fas fa-bolt" style="${iconBase} color: rgb(var(--mqt-rgb, 229, 193, 88));"></i><span style="${spanStyle}">PROMO FLASH</span></div>`;
            }

            corpo.innerHTML = html;
            
            // Tasto Chiudi per le Macro Aree (Riporta alla Copertina)
            const btn = document.querySelector('#overlaySezione button');
            if(btn) {
                btn.innerHTML = '<i class="fas fa-times"></i> CHIUDI';
                btn.onclick = chiudiSezioneAnteprima;
            }

            overlay.style.display = 'flex';
            setTimeout(() => { overlay.style.opacity = '1'; }, 10);
        }

        // --- 4. RENDERING TERZO LIVELLO (IL DETTAGLIO DELLA SEZIONE - 1:1 CON TAG.HTML) ---
        function apriSezioneAnteprima(tipo) {
            const titolo = document.getElementById('titoloSezione');
            const corpo = document.getElementById('corpoSezione');
            
            const btn = document.querySelector('#overlaySezione button');
            if(btn) {
                btn.innerHTML = '<i class="fas fa-chevron-left"></i> INDIETRO';
                btn.onclick = () => apriMacroAreaAnteprima(anteprimaMacroAreaCorrente);
            }

            // Calcolo del colore dinamico del tema per i bordi e le icone (esattamente come su tag.html)
            const theme = document.querySelector('input[name="digital_style"]:checked')?.value || 'black_dna';
            let themeBorder = 'rgba(255, 255, 255, 0.3)';
            if(theme === 'emerald') themeBorder = '#00E680';
            if(theme === 'obsidian_gold') themeBorder = '#e5c158';
            if(theme === 'satin_rose') themeBorder = '#c8968e';
            if(theme === 'titanium') themeBorder = '#b0b0b5';

            // Il bottone di condivisione standard usato in tag.html
            const btnCondividiHTML = `<button style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.1); color:#ffffff; padding:7px 10px; border-radius:8px; cursor:default; flex-shrink:0;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg></button>`;

           if ((tipo === 'listino' || tipo === 'pagamenti') && window.mqtSezioni) {
                // Stesso disegno della tag pubblica (session.js → mqtSezioni)
                titolo.textContent = tipo === 'listino' ? mqtSezioni.titoloListino(leggiListinoEditor()) : 'PAGAMENTI';
                corpo.innerHTML = '';
                const nomeTag = '@' + String(document.getElementById('field-username_display')?.value || NOME_SISTEMA || '').trim().replace(/^@+/, '');
                corpo.appendChild(tipo === 'listino'
                    ? mqtSezioni.disegnaListino(leggiListinoEditor())
                    : mqtSezioni.disegnaPagamenti(pagamentiPerAnteprima(), { nome: nomeTag, avviso: avvisoAnteprima }));
                return;
            }
           if (tipo === 'bio') {
                titolo.textContent = 'BIOGRAFIA';
                // Filo sotto il titolo nel colore dello stile (sulla tag lo dà body[data-qr-theme])
                document.getElementById('overlaySezione')?.style.setProperty('--theme-border', themeBorder);
                const bio = document.getElementById('field-bio') ? document.getElementById('field-bio').value.trim() : "";
                corpo.innerHTML = '';
                corpo.appendChild(mqtTesto.lettura(bio)); // come sulla tag (session.js), senza HTML
            }
            else if (tipo === 'qr') {
                titolo.textContent = 'IL MIO QR';
                corpo.innerHTML = `
                    <div style="display:flex; flex-direction:column; align-items:center; gap:20px; padding-top: 20px;">
                        <div style="width:190px; height:190px; border-radius: 20px; padding:10px; background:#fff; display:flex; justify-content:center; align-items:center;">
                            <i class="fas fa-qrcode" style="font-size: 5rem; color: #000;"></i>
                        </div>
                        <div style="font-size: 0.8rem; color: #86868b; text-align: center; line-height: 1.5;">Simulazione QR Code in anteprima.<br>La condivisione è disabilitata.</div>
                    </div>`;
            }
            else if (tipo === 'sito') {
                titolo.textContent = 'SITO WEB';
                const sito = document.getElementById('field-sito') ? document.getElementById('field-sito').value.trim() : "";
                const dominioPulito = sito.replace(/https?:\/\/(www\.)?/, '').split('/')[0];
                corpo.innerHTML = `
                    <div style="display:flex; align-items:center; gap:12px; padding:14px 0; border-bottom:1px solid rgba(255,255,255,0.06); width: 100%;">
                        <div style="display:flex; align-items:center; gap:12px; flex:1; text-decoration:none; color:inherit;">
                            <i class="fas fa-globe" style="font-size:1.1rem; width:22px; text-align:center; color:#ffffff;"></i>
                            <span style="font-size:0.95rem; color:#f5f5f7; font-weight:500;">${dominioPulito || sito}</span>
                        </div>
                        ${btnCondividiHTML}
                    </div>`;
            }
            else if (tipo === 'contatti') {
                titolo.textContent = 'CONTATTI';
                const tel = document.getElementById('field-tel1') ? document.getElementById('field-tel1').value.trim() : "";
                const email = document.getElementById('field-email') ? document.getElementById('field-email').value.trim() : "";
                let html = '';
                
                if(tel) {
                    html += `
                    <div style="display:flex; align-items:center; gap:12px; padding:14px 0; border-bottom:1px solid rgba(255,255,255,0.06); width: 100%;">
                        <div style="display:flex; align-items:center; gap:12px; flex:1; text-decoration:none; color:inherit;">
                            <i class="fas fa-phone" style="font-size:1.1rem; width:22px; text-align:center; color:#ffffff;"></i>
                            <span style="font-size:0.9rem; color:#f5f5f7;">${tel}</span>
                        </div>
                        ${btnCondividiHTML}
                    </div>`;
                }
                if(email) {
                    html += `
                    <div style="display:flex; align-items:center; gap:12px; padding:14px 0; border-bottom:1px solid rgba(255,255,255,0.06); width: 100%;">
                        <div style="display:flex; align-items:center; gap:12px; flex:1; text-decoration:none; color:inherit;">
                            <i class="fas fa-envelope" style="font-size:1.1rem; width:22px; text-align:center; color:#ffffff;"></i>
                            <span style="font-size:0.9rem; color:#f5f5f7;">${email}</span>
                        </div>
                        ${btnCondividiHTML}
                    </div>`;
                }

                // INSERIMENTO 1:1 DEL BOTTONE SALVA IN RUBRICA
                html += `
                <div style="width: 100%; margin-top: 25px; padding: 16px; background: rgba(255, 255, 255, 0.03); border: 1px solid ${themeBorder}; border-radius: 12px; color: #e8e8ed; font-size: 0.8rem; font-weight: 300; letter-spacing: 3px; text-transform: uppercase; cursor: default; display: flex; justify-content: center; align-items: center; gap: 12px; box-shadow: 0 10px 20px rgba(0,0,0,0.2); box-sizing: border-box;">
                    <i class="fas fa-address-book" style="font-size: 1.15rem; color: ${themeBorder};"></i> SALVA IN RUBRICA
                </div>`;

                corpo.innerHTML = html;
            }
            else if (tipo === 'social') {
                titolo.textContent = 'SOCIAL E LINK';
                const trackSocial = document.getElementById('social-internal-track');
                let html = '';
                if(trackSocial) {
                    trackSocial.querySelectorAll('.social-block-live').forEach(block => {
                        const nome = block.getAttribute('data-nome');
                        const icona = block.getAttribute('data-icon') || "fas fa-link";
                        const isVip = block.getAttribute('data-vip') === 'true';
                        const lockHtml = isVip ? `<i class="fas fa-lock" style="color: rgb(var(--mqt-rgb, 229, 193, 88)); font-size: 0.8rem; margin-left: 8px;"></i>` : '';

                        html += `
                        <div style="display:flex; align-items:center; gap:12px; padding:14px 0; border-bottom:1px solid rgba(255,255,255,0.06); width: 100%;">
                            <div style="display:flex; align-items:center; gap:12px; flex:1; text-decoration:none; color:inherit;">
                                <i class="${icona}" style="font-size:1.2rem; width:22px; text-align:center; color:#ffffff;"></i>
                                <span style="font-size:0.95rem; font-weight:500;">${nome}</span>${lockHtml}
                            </div>
                            ${btnCondividiHTML}
                        </div>`;
                    });
                }
                corpo.innerHTML = html;
            }
            else if (tipo === 'cv' || tipo === 'pdf') {
                // Legge il link reale direttamente dal campo nascosto dell'editor
                let pdfLink = tipo === 'cv' ? document.getElementById('field-cv').value : document.getElementById('field-pdf-url').value;
                
                if (pdfLink) {
                    // Normalizza l'URL per sicurezza
                    if (pdfLink.startsWith('http://')) {
                        pdfLink = pdfLink.replace('http://', 'https://');
                    } else if (!pdfLink.startsWith('https://') && !pdfLink.startsWith('/')) {
                        pdfLink = 'https://' + pdfLink;
                    }
                    // Apre il PDF in una nuova scheda pulita
                    window.open(pdfLink, '_blank', 'noopener noreferrer');
                }
                
                // Chiude dolcemente la finestra di overlay per non lasciarla bloccata al ritorno
                chiudiSezioneAnteprima();
                return;
            }
            else if (tipo === 'video') {
                titolo.textContent = 'SMART VIDEO';
                corpo.innerHTML = `<div style="padding: 40px; text-align: center;"><i class="fas fa-play-circle" style="font-size: 3rem; color: #10b981; margin-bottom: 15px;"></i><br><span style="color: #fff; font-size: 0.9rem;">Player Video attivo solo nella versione live.</span></div>`;
            }
            else if (tipo === 'gallery') {
                titolo.textContent = 'GALLERIA';
                const galleryData = document.getElementById('field-gallery-data') ? document.getElementById('field-gallery-data').value : "[]";
                let arrayFoto = []; try { arrayFoto = JSON.parse(galleryData); } catch(e){}
                // Come sulla tag pubblica: fino a 4 foto due per riga, poi tre; miniature verticali 4:5
                let html = `<div style="display: grid; grid-template-columns: repeat(${arrayFoto.length <= 4 ? 2 : 3}, 1fr); gap: ${arrayFoto.length <= 4 ? 10 : 8}px; width: 100%; padding: 15px 0;">`;
                arrayFoto.forEach(url => {
                    html += `<div style="aspect-ratio: 4 / 5; border-radius: 8px; background-image: url('${url}'); background-size: cover; background-position: center; border: 1px solid rgba(255,255,255,0.08);"></div>`;
                });
                html += '</div>';
                corpo.innerHTML = html;
            }
            else if (tipo === 'review') {
                titolo.textContent = 'IL TUO FEEDBACK';
                corpo.innerHTML = `<div style="text-align:center; padding:10px 0; font-size:1.05rem; font-weight:300; color:#fff; line-height:1.6;">Come valuti la tua esperienza?</div><div style="display: flex; justify-content: center; gap: 12px; margin-top: 15px; margin-bottom: 25px;"><i class="far fa-star" style="font-size: 2.2rem; color: rgba(255,255,255,0.2);"></i><i class="far fa-star" style="font-size: 2.2rem; color: rgba(255,255,255,0.2);"></i><i class="far fa-star" style="font-size: 2.2rem; color: rgba(255,255,255,0.2);"></i><i class="far fa-star" style="font-size: 2.2rem; color: rgba(255,255,255,0.2);"></i><i class="far fa-star" style="font-size: 2.2rem; color: rgba(255,255,255,0.2);"></i></div>`;
            }
            else if (tipo === 'quickpass') {
                titolo.textContent = 'QUICKGIFT';
                const pB = document.getElementById('field-qp-premio-b') ? document.getElementById('field-qp-premio-b').value : "Regalo";
                const pA = document.getElementById('field-qp-premio-a') ? document.getElementById('field-qp-premio-a').value : "Premio";
                // Stessa schermata della tag pubblica (quickpass-tag.js, sezione prima del link), con il pulsante solo dimostrativo
                const escQ = t => String(t || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
                const nAmici = parseInt(document.getElementById('field-qp-amici')?.value, 10) || 1;
                const passoQ = (k, t) => `<div style="display: flex; gap: 12px; align-items: flex-start; text-align: left;"><div style="flex-shrink: 0; width: 24px; height: 24px; border-radius: 50%; border: 1px solid rgb(var(--mqt-rgb, 229, 193, 88)); color: rgb(var(--mqt-rgb, 229, 193, 88)); font-size: 0.72rem; font-weight: 700; display: flex; align-items: center; justify-content: center;">${k}</div><div style="font-size: 0.86rem; color: #e8e8ed; line-height: 1.5; padding-top: 2px;">${t}</div></div>`;
                corpo.innerHTML = `<div style="text-align: center; padding: 6px 4px 0; width: 100%;">
                    <i class="fas fa-gift" style="font-size: 2.8rem; color: rgb(var(--mqt-rgb, 229, 193, 88)); filter: drop-shadow(0 0 20px rgba(var(--mqt-rgb, 229, 193, 88), 0.2)); margin-bottom: 14px;"></i>
                    <div style="font-size: 1.05rem; color: #fff; font-weight: 500; line-height: 1.45;">Un regalo da condividere.<br><span style="color: rgb(var(--mqt-rgb, 229, 193, 88));">Un premio da guadagnare.</span></div>
                    <div style="display: flex; flex-direction: column; gap: 12px; margin: 18px 0;">
                        ${passoQ(1, 'Mandi il regalo a chi vuoi, con un clic')}
                        ${passoQ(2, `Chi lo riceve ottiene <strong style="color: #fff;">${escQ(pB)}</strong>`)}
                        ${passoQ(3, `${nAmici > 1 ? `Ogni ${nAmici} persone che lo usano` : 'Quando viene usato'}, tu guadagni <strong style="color: rgb(var(--mqt-rgb, 229, 193, 88));">${escQ(pA)}</strong>`)}
                    </div>
                    <div style="width: 100%; box-sizing: border-box; background: rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.15); color: rgba(255,255,255,0.4); padding: 14px 16px; border-radius: 12px; text-align: left; margin-bottom: 16px;">Il tuo nome</div>
                    <div style="width: 100%; padding: 16px; background: rgb(var(--mqt-rgb, 229, 193, 88)); color: #000; border-radius: 12px; font-weight: 800; font-size: 0.85rem; letter-spacing: 1.5px; text-transform: uppercase; box-sizing: border-box;">Crea il tuo link regalo</div>
                    <div style="font-size: 0.7rem; color: rgba(255,255,255,0.45); margin-top: 12px; line-height: 1.5;">Anteprima: sulla tag pubblica chi ti segue scrive il nome, crea il suo link regalo e lo condivide con chi vuole.</div>
                </div>`;
            }
        }
        function chiudiSezioneAnteprima() {
            const overlay = document.getElementById('overlaySezione');
            if(overlay) {
                overlay.style.opacity = '0';
                setTimeout(() => { overlay.style.display = 'none'; }, 400);
            }
        }
        function chiudiSezioneAnteprima() {
            const overlay = document.getElementById('overlaySezione');
            if(overlay) {
                overlay.style.opacity = '0';
                setTimeout(() => { overlay.style.display = 'none'; }, 400);
            }
        }
      function sbloccaTagPreview() {
            const container = document.getElementById('profile-content');
            if (!container || !container.classList.contains('locked')) return;
            container.classList.remove('locked');
            container.classList.add('unlocked');
            
            // Nasconde dolcemente il tasto Editor
            const telecomando = document.querySelector('div[onclick="apriDrawer(\'drawer-master\')"]');
            if(telecomando) {
                telecomando.style.transition = 'opacity 0.4s ease';
                telecomando.style.opacity = '0';
                telecomando.style.pointerEvents = 'none';
            }
        }

        function bloccaTagPreview() {
            const container = document.getElementById('profile-content');
            if (!container || !container.classList.contains('unlocked')) return;
            container.classList.remove('unlocked');
            container.classList.add('locked');
            
            // Fa riapparire il tasto Editor
            const telecomando = document.querySelector('div[onclick="apriDrawer(\'drawer-master\')"]');
            if(telecomando) {
                telecomando.style.transition = 'opacity 0.4s ease';
                telecomando.style.opacity = '1';
                telecomando.style.pointerEvents = 'auto';
            }
        }
       
   // 1. MOTORE DI APERTURA (Con Router di Cronologia)
        function apriDrawer(idDrawer) {
            const masterDrawer = document.getElementById('drawer-master');
            if (idDrawer === 'drawer-quickpass') qpAvvia();
            
            if (idDrawer === 'drawer-master' && window.entratoDaPreview === true) {
                window.entratoDaPreview = false; 
                chiudiSenzaSalvare(); 
                return; 
            }

            if (idDrawer.startsWith('env-')) {
                if (masterDrawer && !masterDrawer.classList.contains('open')) window.entratoDaPreview = true;
                else if (masterDrawer && masterDrawer.classList.contains('open')) window.entratoDaPreview = false;
            }
            
            const esclusiveGold = ['drawer-review', 'drawer-lead-capture', 'drawer-live-status', 'drawer-flash', 'drawer-shop', 'drawer-quickpass', 'drawer-video', 'drawer-showcase']; 
            if (esclusiveGold.includes(idDrawer) && userPlan !== 'GOLD') {
                mostraPopupPremium("ESCLUSIVA GOLD 👑", "Questa funzione è un'esclusiva del piano GOLD.<br><br>Premi GESTIONE PIANI per sbloccarla e iniziare a monetizzare.", "GOLD");
                return;
            }

            const esclusivePremium = ['drawer-gallery', 'drawer-quick', 'drawer-listino', 'drawer-pagamenti']; 
            if (esclusivePremium.includes(idDrawer) && userPlan === 'BASE') {
                mostraPopupPremium("ESCLUSIVA PREMIUM 🚀", "Questa funzione richiede almeno il piano PREMIUM.<br><br>Premi GESTIONE PIANI per espandere la tua vetrina e i tuoi contatti.", "PREMIUM");
                return;
            } 

            const drawerTarget = document.getElementById(idDrawer);
            const backdrop = document.getElementById('drawer-backdrop');
            
            document.querySelectorAll('#dynamic-trigger-area').forEach(el => {
                el.style.opacity = '0';
                el.style.pointerEvents = 'none';
            });

            if (backdrop) backdrop.classList.add('active');

            if (drawerTarget) {
                drawerTarget.style.zIndex = "9999"; 
                drawerTarget.style.pointerEvents = "auto"; 
                setTimeout(() => { drawerTarget.classList.add('open'); }, 10);
            }

            setTimeout(() => {
                document.querySelectorAll('.drawer-glass').forEach(d => {
                    if (d.id !== idDrawer) {
                        d.classList.remove('open');
                        d.style.zIndex = "2000"; 
                    }
                });
            }, 300);

            // 🎯 IL BISTURI: Registra l'ID esatto del cassetto per creare i "passi" per il tasto indietro
            if (window.location.hash !== '#' + idDrawer) {
                history.pushState({ drawer: idDrawer }, "", "#" + idDrawer);
            }
        }

      // 2. MOTORE DI CHIUSURA (Silenzioso ma con salvataggio garantito)
        function chiudiSenzaSalvare() {
            eseguiChiusuraGrafica();
            // Tornando all'anteprima, chi ha una tag in prenotazione vede dove si attiva (10/12/2026)
            if (statoUtente !== 'attivo') setTimeout(mostraGuidaAttiva, 450);
            
            // FIX: Assicura il salvataggio quando si preme "SALVA"
            if(typeof eseguiAutoSaveInvisibile === 'function') eseguiAutoSaveInvisibile();

            // Promemoria discreto: solo se è stata davvero fatta una modifica
            if (formModificato && typeof mostraPromemoriaPubblica === 'function') {
                mostraPromemoriaPubblica();
                formModificato = false;
            }
            
            // Pulisce l'URL svuotando l'hash in modo silenzioso, senza far scattare falsi ritorni
            if (window.location.hash !== '') {
                history.replaceState(null, "", window.location.pathname + window.location.search);
            }
        }

        // 2b. TOAST: mostra e poi nasconde da solo il promemoria "Applicato"
        // MINI GUIDA «ATTIVA GRATIS» (10/12/2026, caso @edoardobenzi): chi prenota un nome non trovava il pulsante
        // verde e faceva avanti e indietro tra «Modifica la tag» e l'anteprima. Tornando all'anteprima compare un
        // fumetto che indica il pulsante; «Ho capito» (o premere il pulsante) la chiude fino alla prossima visita.
        function mostraGuidaAttiva() {
            if (statoUtente === 'attivo') return;
            try { if (sessionStorage.getItem('mqt_guida_attiva_vista') === '1') return; } catch (e) {}
            if (document.querySelector('.drawer-glass.open')) return;
            const g = document.getElementById('guida-attiva');
            if (!g || !g.hidden) return;
            g.hidden = false;
            document.getElementById('btn-pubblica-barra')?.classList.add('indicato');
        }
        function chiudiGuidaAttiva() {
            const g = document.getElementById('guida-attiva');
            if (g) g.hidden = true;
            document.getElementById('btn-pubblica-barra')?.classList.remove('indicato');
            try { sessionStorage.setItem('mqt_guida_attiva_vista', '1'); } catch (e) {}
        }

        function mostraPromemoriaPubblica() {
            // Tag in prenotazione: niente «premi Pubblica» (il pulsante si chiama «Attiva gratis»), ma la mini guida
            if (statoUtente !== 'attivo') { mostraGuidaAttiva(); return; }
            const toast = document.getElementById('toast-applica');
            if (!toast) return;
            toast.style.opacity = "1";
            toast.style.transform = "translateX(-50%) translateY(0)";
            clearTimeout(window._toastApplicaTimer);
            window._toastApplicaTimer = setTimeout(() => {
                toast.style.opacity = "0";
                toast.style.transform = "translateX(-50%) translateY(20px)";
            }, 2200);
        }

        // 3. CHIUSURA GRAFICA (Intatta)
        function eseguiChiusuraGrafica() {
            document.querySelectorAll('.drawer-glass').forEach(d => {
                d.classList.remove('open');
                d.style.zIndex = "2000";
            });
            const backdrop = document.getElementById('drawer-backdrop');
            if (backdrop) {
                setTimeout(() => backdrop.classList.remove('active'), 300);
            }
        }

        // 4. IL CERVELLO DEL TASTO ANDROID (Ascolta e naviga a ritroso)
        window.addEventListener('popstate', function(event) {
            const hash = window.location.hash;
            const insightDrawer = document.getElementById('drawer-insight');
            const strategiaDrawer = document.getElementById('drawer-strategia'); 
            const overlayPremium = document.getElementById('premium-alert-overlay');
            const overlayAnteprima = document.getElementById('overlaySezione');

            // Livello Superiore: chiude i popup se aperti
            if (overlayPremium && overlayPremium.style.display === 'flex') {
                chiudiPremiumAlert();
                return;
            }
            if (insightDrawer && insightDrawer.classList.contains('open')) {
                insightDrawer.classList.remove('open');
                return;
            }
            if (strategiaDrawer && strategiaDrawer.classList.contains('open')) { 
                strategiaDrawer.classList.remove('open');
                return;
            }
            if (overlayAnteprima && overlayAnteprima.style.display === 'flex' && hash === '') {
                chiudiSezioneAnteprima();
                return;
            }

            // 🎯 ROUTING DEI CASSETTI (Il fix per il tasto Indietro)
            if (hash === '' || hash === '#') {
                // Hash vuoto: siamo tornati alla base. Chiudi tutto.
                eseguiChiusuraGrafica();
            } else {
                // L'hash ci dice esattamente dove eravamo prima (es. #env-identity)
                const targetId = hash.substring(1); 
                const cassettoDaRiaprire = document.getElementById(targetId);
                
                if (cassettoDaRiaprire && cassettoDaRiaprire.classList.contains('drawer-glass')) {
                    // Chiudi tutti gli altri cassetti
                    document.querySelectorAll('.drawer-glass').forEach(d => {
                        if (d.id !== targetId) {
                            d.classList.remove('open');
                            d.style.zIndex = "2000";
                        }
                    });
                    
                    // Riaccendi solo il cassetto precedente
                    const backdrop = document.getElementById('drawer-backdrop');
                    if (backdrop) backdrop.classList.add('active');
                    
                    cassettoDaRiaprire.style.zIndex = "9999";
                    cassettoDaRiaprire.style.pointerEvents = "auto";
                    cassettoDaRiaprire.classList.add('open');
                }
            }
        });
        // ==========================================
        // 💾 IL MOTORE DI SALVATAGGIO (Riscritto per WYSIWYG)
        // ==========================================
        function raccogliDatiDalForm() {
            const displayVal = document.getElementById("field-username_display")?.value.trim() || "";
            const styleVal = document.querySelector('input[name="digital_style"]:checked')?.value || "black_dna";
            const layoutVal = document.querySelector('input[name="digital_layout"]:checked')?.value || "badge";
            const toccoFeste = document.querySelector('input[name="tocco_feste"]:checked')?.value || "nessuno";
            const qaCopertina = document.getElementById('input-qa-copertina') ? document.getElementById('input-qa-copertina').checked : false;

            const vcfObject = {
                telefono1: document.getElementById('field-tel1')?.value.trim() || "",
                telefono2: document.getElementById('field-tel2')?.value.trim() || "",
                indirizzo: document.getElementById('field-indirizzo')?.value.trim() || ""
            };

            // «Chiama» in copertina (26/12/2026): si salva solo se c'è un numero
            if (vcfObject.telefono1 && document.getElementById('input-chiama')?.checked) vcfObject.chiama = 'true';

            const canaliSocial = [];
            const internalTrack = document.getElementById('social-internal-track');
            if (internalTrack) {
                internalTrack.querySelectorAll('.social-block-live').forEach(block => {
                    canaliSocial.push({ 
                        nome: block.getAttribute('data-nome'), url: block.getAttribute('data-url'),
                        vip: block.getAttribute('data-vip') === 'true', pin: block.getAttribute('data-pin') || "",
                        official: block.getAttribute('data-official') === 'true', iconClass: block.getAttribute('data-icon') || "fas fa-link",
                        ...(block.getAttribute('data-evidenza') === 'true' ? { evidenza: true } : {})
                    });
                });
            }

            return { 
                username_system: NOME_SISTEMA, 
                username_display: displayVal ? '@' + displayVal.toUpperCase() : '@' + NOME_SISTEMA.toUpperCase(), 
                digital_style: styleVal, digital_layout: layoutVal, tocco_feste: toccoFeste, 
                sottotitolo: document.getElementById('field-sottotitolo')?.value.trim() || "",
                bio: document.getElementById('field-bio')?.value.trim() || "", 
                sito_web: document.getElementById('field-sito')?.value.trim() || "", 
                email: document.getElementById('field-email')?.value.trim() || "",
                quick_action_tipo: document.getElementById('field-qa-tipo')?.value || "", 
                quick_action_label: document.getElementById('field-qa-label')?.value.trim() || "", 
                quick_action_url: document.getElementById('field-qa-url')?.value.trim() || "", 
                quick_action_copertina: qaCopertina ? 'true' : 'false',
                avatar_url: document.getElementById('field-avatar-url')?.value || "", 
                partners_data: document.getElementById('field-partners-data')?.value || "[]",
                live_status_color: document.getElementById('field-status-color')?.value || "", 
                live_status_text: document.getElementById('field-status-text')?.value.trim() || "",   
                live_status_action_type: document.getElementById('field-status-action-type')?.value || "nessuna", 
                live_status_action_label: document.getElementById('field-status-action-label')?.value.trim() || "", 
                live_status_action_url: document.getElementById('field-status-action-url')?.value.trim() || "",
                lead_capture_attivo: document.getElementById('input-lead-attivo')?.checked ? 'true' : 'false', 
                lead_capture_titolo: document.getElementById('input-lead-titolo')?.value.trim() || "", 
                lead_capture_leads: document.getElementById('field-lead-leads-data')?.value || "[]",
                flash_text: document.getElementById('field-flash-text')?.value.trim() || "", 
                flash_expiry: document.getElementById('field-flash-text')?.value.trim() !== "" ? new Date(Date.now() + 86400000).toISOString() : "",
                pdf_label: document.getElementById('field-pdf-label')?.value.trim() || "", 
                pdf_url: document.getElementById('field-pdf-url')?.value || "",      
                gallery_data: document.getElementById('field-gallery-data')?.value || "[]", 
                listino_data: JSON.stringify(leggiListinoEditor()),
                pagamenti_data: JSON.stringify(leggiPagamentiEditor()),
                cv: document.getElementById('field-cv')?.value.trim() || "",
                quickpass_premio_a: document.getElementById('field-qp-premio-a')?.value.trim() || "", 
                quickpass_premio_b: document.getElementById('field-qp-premio-b')?.value.trim() || "", 
                quickpass_limite: document.getElementById('field-qp-limite')?.value || "", 
                quickpass_scadenza: document.getElementById('field-qp-scadenza')?.value || "",
                quickpass_amici_per_premio: document.getElementById('field-qp-amici')?.value || "1",
                quickpass_modo: document.getElementById('field-qp-modo')?.value || "negozio",
                quickpass_contatto: document.getElementById('field-qp-contatto')?.value.trim() || "",
                modulo_vcf: JSON.stringify(vcfObject), 
                config_canali: JSON.stringify(canaliSocial), 
                review_url: document.getElementById('field-review-url')?.value.trim() || "", 
                review_contact: document.getElementById('field-review-contact')?.value.trim() || "", 
                video_url: document.getElementById('field-video-url')?.value.trim() || "", 
                video_cta_text: document.getElementById('field-video-cta-text')?.value.trim() || "", 
                video_cta_url: document.getElementById('field-video-cta-url')?.value.trim() || "",
                shop_attivo: document.getElementById('input-shop-attivo')?.checked ? 'true' : 'false', 
                shop_titolo: document.getElementById('input-shop-titolo')?.value.trim() || "", 
                shop_prezzo: document.getElementById('input-shop-prezzo')?.value.trim() || "", 
                shop_link: document.getElementById('input-shop-link')?.value.trim() || "", 
                shop_scadenza: document.getElementById('input-shop-scadenza')?.value || ""
            }; 
        } 

 let ultimaFotografiaDati = null; 

    async function eseguiAutoSaveInvisibile() {
            if(NOME_SISTEMA === "tuonome.it" || isLoadingDati) return;
            const payloadDati = raccogliDatiDalForm();
            
            // AGGIUNGI QUESTA RIGA: Salva tutto nel disco del telefono
            localStorage.setItem('mqt_draft_full_' + NOME_SISTEMA, JSON.stringify(payloadDati));

            localStorage.setItem('mqt_cache_' + NOME_SISTEMA, payloadDati.username_display);
            localStorage.setItem('mqt_theme_' + NOME_SISTEMA, payloadDati.digital_style);
            localStorage.setItem('mqt_layout_' + NOME_SISTEMA, payloadDati.digital_layout);
            applicaTemaLive();
        }

        // Pulizia testo all'uscita dal campo (usata da onblur in edit.html): toglie spazi
        // superflui e righe vuote in eccesso, senza toccare il contenuto
        function pulisciTesto(testo) {
            return String(testo || '')
                .replace(/[ \t]+/g, ' ')
                .replace(/ *\n */g, '\n')
                .replace(/\n{3,}/g, '\n\n')
                .trim();
        }

        // BARRA FISSA (20/11/2026): "Pubblica" apre la scelta "Pubblica adesso" / "Salva in dashboard" (bozza);
        // per una tag in prenotazione porta all'attivazione
        function pubblicaDallaBarra() {
            gestisciAzioneMaster();
        }

        // 3. IL TASTONE VERDE (Apre il bivio o manda in cassa)
        function gestisciAzioneMaster() {
            chiudiGuidaAttiva();
            if (statoUtente === 'attivo') {
                apriDrawer('drawer-salvataggio');
            } else {
                try { fetch('/api/track-view?evento=attiva', { method: 'POST', keepalive: true }).catch(() => {}); } catch (e) {}
                // PRIMA L'ACCOUNT, POI LA TAG (26/11/2026, decisione del titolare dopo la prova di Luca: 12 clic su
                // "Attiva gratis" con la tag vuota e nessun checkout aperto). Si va sempre all'attivazione: il nome
                // diventa suo e la guida in 3 tappe lo accompagna dopo. Ai visitatori una tag ancora vuota
                // compare "in preparazione" (tag-logic.js → segnaInPreparazione).
                salvaEDirigi('checkout');
            }
        }

        // CONTROLLI PRIMA DI PUBBLICARE (01/12/2026, raggi X di @mariosap): errori che l'editor prima lasciava passare
        // senza dire niente. false = fermati (si apre il pannello da correggere).
        function sitoSicuro() {
            const c = document.getElementById('field-sito');
            if (c && /^http:\/\//i.test(c.value.trim())) c.value = 'https://' + c.value.trim().slice(7);
        }
        document.addEventListener('change', e => { if (e.target && e.target.id === 'field-sito') sitoSicuro(); });

        function controlliPrimaDiPubblicare() {
            const val = id => (document.getElementById(id)?.value || '').trim();
            // 1. Azione rapida iniziata e lasciata a metà: con il testo ma senza numero/link il pulsante non compare
            //    (chi non l'ha mai toccata non viene disturbato: la partenza di default è vuota)
            if (val('field-qa-label') && !val('field-qa-url')) {
                const tipo = document.getElementById('field-qa-tipo');
                const cosa = tipo && ['whatsapp', 'calling'].includes(tipo.value) ? 'il numero' : (tipo && tipo.value === 'email' ? "l'indirizzo email" : 'il link');
                alert("Manca " + cosa + " del pulsante\n\nIl pulsante «" + val('field-qa-label') + "» non ha ancora " + cosa + ": senza, sulla tag non compare. Aggiungilo oppure svuota il testo del pulsante.");
                apriDrawer('drawer-quick'); setTimeout(() => document.getElementById('field-qa-url')?.focus(), 400);
                return false;
            }
            // 2. Canali riservati senza PIN (salvati prima del controllo): nessuno riuscirebbe ad aprirli
            const senzaPin = [...document.querySelectorAll('#social-internal-track .social-block-live')].filter(b => b.getAttribute('data-vip') === 'true' && String(b.getAttribute('data-pin') || '').trim().length < 4);
            if (senzaPin.length) {
                alert("Canale riservato senza PIN\n\n«" + senzaPin[0].getAttribute('data-nome') + "» è riservato ma non ha un PIN: nessuno potrebbe aprirlo. Toglilo e aggiungilo di nuovo, con il PIN oppure senza VIP Vault.");
                apriDrawer('drawer-social');
                return false;
            }
            // 3. Annuncio che sembra una prova ("Sconto test"): lo vede chiunque apra la tag
            const flash = val('field-flash-text');
            if (flash && /\b(test|testing|prova|provo|asdf|qwerty|xxx|lorem|bozza)\b/i.test(flash)) {
                if (!confirm("L'annuncio sembra una prova\n\n«" + flash + "» comparirà sulla tag per 24 ore e lo vedrà chiunque la apra.\n\nVuoi pubblicarlo lo stesso?")) { apriDrawer('drawer-flash'); return false; }
            }
            // 4. Sito con http:// (05/12/2026, @zfcostruzioni): il telefono avvisa "sito non sicuro". Si corregge da solo.
            sitoSicuro();
            // 5. Secondo telefono uguale al primo (05/12/2026, @zfcostruzioni): in rubrica comparirebbe due volte
            const cifre = s => s.replace(/\D/g, '').replace(/^(0039|39)(?=3\d{8,9}$|0\d{5,10}$)/, '');
            const t1 = val('field-tel1'), t2 = val('field-tel2');
            if (t1 && t2 && cifre(t1) && cifre(t1) === cifre(t2)) {
                if (confirm("Il secondo telefono è uguale al primo\n\n" + t2 + " comparirebbe due volte. Lo tolgo?\n\nOK = toglilo e continua · Annulla = lo correggo io")) {
                    document.getElementById('field-tel2').value = '';
                } else { apriDrawer('drawer-contatti'); setTimeout(() => document.getElementById('field-tel2')?.focus(), 400); return false; }
            }
            return true;
        }

        // 4. IL VERO MOTORE DI SALVATAGGIO API (Su comando manuale)
        async function salvaEDirigi(azione) {
            if ((azione === 'pubblica' || azione === 'checkout') && !controlliPrimaDiPubblicare()) return;
            const payloadDati = raccogliDatiDalForm();
            
            // Chiudiamo graficamente i cassetti
            document.querySelectorAll('.drawer-glass').forEach(d => d.classList.remove('open'));
            const backdrop = document.getElementById('drawer-backdrop');
            if (backdrop) backdrop.classList.remove('active');

            try {
                const btnMasterText = document.getElementById('master-action-text');
                const testoOriginale = btnMasterText ? btnMasterText.innerText : "PUBBLICA ONLINE";
                if(btnMasterText) btnMasterText.innerText = "ELABORAZIONE...";

                              let bodyRichiesta = {};
                if (azione === 'pubblica') {
                    // Svuota la bozza e pubblica ufficialmente
                    bodyRichiesta = { ...payloadDati, draft_json: "" }; 
                } else {
                    // Invia i dati SOLO alla colonna draft_json
                    bodyRichiesta = { username_system: NOME_SISTEMA, draft_json: JSON.stringify(payloadDati) };
                }

                               // Alleghiamo il token di sessione corretto per QUESTA tag (portachiavi multi-account)
                let tokenSalvati = {};
                try {
                    tokenSalvati = JSON.parse(localStorage.getItem('mqt_session_tokens') || '{}');
                } catch(e) {
                    tokenSalvati = {};
                }
                bodyRichiesta.sessionToken = tokenSalvati[NOME_SISTEMA];
                // Diagnostica (18/11/2026): solo numeri e sì/no, nessun contenuto
                try {
                    const lun = id => (document.getElementById(id)?.value || '').length;
                    bodyRichiesta._diag = { bio: lun('field-bio'), email: lun('field-email'), foto: lun('field-avatar-url'),
                        bottone: lun('field-qa-url'), social: document.querySelectorAll('#social-internal-track .social-block-live').length,
                        caricamento: !!isLoadingDati, bozzaLocale: !!localStorage.getItem('mqt_draft_full_' + NOME_SISTEMA),
                        pubblica: azione === 'pubblica', visibile: document.visibilityState === 'visible' };
                } catch (e) {}

                const response = await fetch('/api/update-profile', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bodyRichiesta) 
                });

                if (response.status === 401) {
                    // Il lavoro è già al sicuro nella bozza locale (mqt_draft_full_): non va perso
                    if (statoUtente === 'attivo' || mqtSessione.haAccount()) {
                        mqtSessione.scaduta(NOME_SISTEMA);
                    } else {
                        alert("Prenotazione non valida su questo dispositivo\n\nLa prenotazione è scaduta oppure è stata fatta da un altro dispositivo o browser. Torna alla home per verificare il nome.");
                        if (btnMasterText) btnMasterText.innerText = testoOriginale;
                    }
                    return;
                }
                
                if (response.status === 403) {
                    alert("Tag disattivata\n\nRinnova dalla dashboard per poter salvare le modifiche. Il tuo lavoro resta salvato su questo dispositivo.");
                    if (btnMasterText) btnMasterText.innerText = testoOriginale;
                    return;
                }
                const data = await response.json();
                
                if (data.success) {
                    window.onbeforeunload = null; // Rimuove eventuali blocchi di uscita
                    localStorage.removeItem('mqt_draft_full_' + NOME_SISTEMA);
                    if (azione === 'checkout') {
                        window.location.href = `/checkout.html?u=${NOME_SISTEMA}`;
                    } else if (azione === 'bozza') {
                        // La bozza resta privata: si torna all'Identity Console, dove la tag mostra "bozza non pubblicata"
                        window.location.href = '/dashboard.html'; 
                    } else if (azione === 'pubblica') {
                        window.location.href = `/tag.html?u=${NOME_SISTEMA}`; 
                    }
                } else {
                    alert("Errore durante il salvataggio. Riprova.");
                    if (btnMasterText) btnMasterText.innerText = testoOriginale;
                }
            } catch (error) { 
                console.error("Errore API:", error); 
                alert("Errore di rete. Controlla la connessione.");
                const btnMasterText = document.getElementById('master-action-text');
                if (btnMasterText) btnMasterText.innerText = "RIPROVA";
            }
        }
        // ==========================================
        // MOTORE DI CARICAMENTO E SUPPORTO (Invariati)
        // ==========================================
        function applicaTemaLive() {
            const temaInput = document.querySelector('input[name="digital_style"]:checked');
            const layoutInput = document.querySelector('input[name="digital_layout"]:checked');
            const profileContent = document.getElementById('profile-content');

            if(temaInput && profileContent) { profileContent.setAttribute('data-theme', temaInput.value); document.body.setAttribute('data-qr-theme', temaInput.value); }
            if(layoutInput && profileContent) { profileContent.setAttribute('data-layout', layoutInput.value); }
            
            const fieldDisplay = document.getElementById('field-username_display');
            if(fieldDisplay && fieldDisplay.value.trim() !== '') formattaBadge(fieldDisplay.value);
            aggiornaFesteEditor();

            aggiornaAnteprimaLive();
        }

        // TOCCO DELLE FESTE (01/12/2026, feste.js): la sezione compare solo nel periodo; l'anteprima segue la scelta
        function aggiornaFesteEditor() {
            if (!window.mqtFeste) return;
            const periodo = mqtFeste.periodo();
            const sezione = document.getElementById('sezione-feste');
            if (sezione) sezione.hidden = !periodo;
            if (periodo) document.querySelectorAll('input[name="tocco_feste"]').forEach(r => { const v = r.closest('label'); if (v) v.style.display = r.value === 'nessuno' || periodo.temi.includes(r.value) ? '' : 'none'; }); // solo gli stili della festa in corso
            const nota = document.getElementById('nota-feste');
            if (nota && periodo) {
                const fine = new Date('2000-' + periodo.al + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
                nota.textContent = 'Un dettaglio elegante nel colore del tuo stile. Si vede fino al ' + fine + ', poi si spegne da solo.';
            }
            const scelta = document.querySelector('input[name="tocco_feste"]:checked')?.value || 'nessuno';
            const contenitore = document.getElementById('profile-content');
            if (contenitore) mqtFeste.applica(contenitore, scelta);
        }

       function formattaBadge(testoBruto) {
            const el = document.getElementById('tag-username');
            if(!el) return;
            // Nome scritto in modo sicuro e adattato alla larghezza della capsula (session.js)
            mqtBadgeNome.scrivi(el, testoBruto);

            // Rombo sotto o tra le righe (forma "divider"): lo decide mqtBadgeNome misurando il nome
        }
      async function inizializzaPagina() {  
            if(NOME_SISTEMA === "tuonome.it") {
                isLoadingDati = false;
                
                return; 
            }
            try {
               let tokenPerLettura = {};
try {
    tokenPerLettura = JSON.parse(localStorage.getItem('mqt_session_tokens') || '{}');
} catch (e) {
    tokenPerLettura = {};
}
const tokenAttuale = tokenPerLettura[NOME_SISTEMA] || '';
const response = await fetch(`/api/get-profile?u=${NOME_SISTEMA}&token=${encodeURIComponent(tokenAttuale)}`);
                const data = await response.json();

                // Tag con un titolare: si modifica solo con l'account che la possiede (verificato dal server)
                if (data.fields && data.fields.has_password && !data.fields.sei_proprietario) {
                    if (mqtSessione.haAccount()) {
                        alert("Questa tag non è collegata al tuo account.");
                        window.location.href = '/dashboard.html';
                    } else {
                        mqtSessione.scaduta(NOME_SISTEMA);
                    }
                    return;
                }
                // Modello C: finita la prova la tag resta online e modificabile con il piano Base
                abbonamentoEditor = data.abbonamento || null;

                statoUtente = (data.fields?.stato || 'in attesa').toLowerCase().trim();
                // Piano deciso SOLO dal server (lib/abbonamento.js → pianoEffettivo): Gold durante la prova, poi piano pagato o Base
                userPlan = (data.fields?.piano_effettivo || 'BASE').toUpperCase().trim();

                // PRENOTAZIONE 24H: il server (get-profile.js) fornisce reservation_expires_at + server_now
                // solo per i record "in attesa". Traduciamo subito la scadenza sull'orologio di QUESTO
                // dispositivo (una tantum, qui), cosi' il countdown puo' poi ticchettare in locale senza
                // richiamare il server ogni secondo, restando comunque ancorato al tempo reale del server.
                if (data.reservation_expires_at && data.server_now) {
                    const scadenzaServerMs = new Date(data.reservation_expires_at).getTime();
                    const nowServerMs = new Date(data.server_now).getTime();
                    const msRimanentiAlFetch = scadenzaServerMs - nowServerMs;
                    datiPrenotazioneServer = { scadenzaLocale: Date.now() + msRimanentiAlFetch };
                } else {
                    datiPrenotazioneServer = null;
                }

                // I vecchi pulsanti "Simula" salvavano un piano finto sul telefono: si cancella, non vale più
                try { localStorage.removeItem('mqt_temp_plan_' + NOME_SISTEMA); } catch (e) {}
                aggiornaStatoPiani();
                
               // ========================================================
                // MOTORE SAAS DI SELF-HEALING (Sincronizzazione Intelligente)
                // ========================================================
                let liveData = data.fields || data;
                let f = { ...liveData }; // 1. La roccia: Partiamo dai dati LIVE ufficiali
                const localDraft = localStorage.getItem('mqt_draft_full_' + NOME_SISTEMA);
                if (localDraft) {
                    try { Object.assign(f, JSON.parse(localDraft)); } catch(e) {}
                }

                if (liveData.draft_json && liveData.draft_json.trim() !== "") {
                    try {
                        let draftData = JSON.parse(liveData.draft_json);
                        
                        // 2. DIAGNOSTICA: La bozza è corrotta dal nostro vecchio bug?
                        // Se nel live c'è un logo, ma nella bozza è sparito, è un'anomalia di sistema.
                        let isBozzaCorrotta = !draftData.avatar_url && liveData.avatar_url;

                        if (isBozzaCorrotta) {
                            // 3. AUTO-CURA: Iniettiamo i parametri vitali dal Live alla Bozza
                            console.warn("myquicktag: Rilevata bozza corrotta. Ripristino asset dal database Live.");
                            draftData.avatar_url = liveData.avatar_url;
                            draftData.digital_style = liveData.digital_style;
                            draftData.digital_layout = liveData.digital_layout;
                        }

                        // 4. FUSIONE: La bozza (ora curata) si sovrappone al live
                        f = { ...liveData, ...draftData };

                    } catch(e) {
                        console.error("myquicktag: Errore lettura bozza. Fallback forzato sui dati Live.");
                    }
                }

                // FIX: la bozza locale (non ancora sincronizzata col server) deve avere sempre priorità
                // sull'ultimo merge, altrimenti le modifiche fatte con "SALVA BIO" ecc. spariscono al refresh
                if (localDraft) {
                    try { Object.assign(f, JSON.parse(localDraft)); } catch(e) {}
                }

                // I contatti lasciati dai visitatori li scrive solo il server (api/add-lead.js):
                // valgono sempre quelli appena letti dal server, mai la copia vecchia di una bozza.
                if (liveData.lead_capture_leads !== undefined) f.lead_capture_leads = liveData.lead_capture_leads;
                else delete f.lead_capture_leads;
                // ========================================================

                if (f) {
                    // Vecchi valori salvati in maiuscolo ("TITANIUM", "OBSIDIAN GOLD"): stesso nome dei pulsanti dell'editor
                    if (f.digital_style) { f.digital_style = String(f.digital_style).trim().toLowerCase().replace(/\s+/g, '_').replace(/^black$/, 'black_dna').replace(/^obsidian$/, 'obsidian_gold'); }
                    if (f.digital_style) { localStorage.setItem('mqt_theme_' + NOME_SISTEMA, f.digital_style); const radioTheme = document.querySelector(`input[name="digital_style"][value="${f.digital_style}"]`); if (radioTheme) radioTheme.checked = true; }
                    if (f.tocco_feste) { const radioFeste = document.querySelector(`input[name="tocco_feste"][value="${f.tocco_feste}"]`); if (radioFeste) radioFeste.checked = true; }
                    if (f.digital_layout) { localStorage.setItem('mqt_layout_' + NOME_SISTEMA, f.digital_layout); const radioLayout = document.querySelector(`input[name="digital_layout"][value="${f.digital_layout}"]`); if (radioLayout) radioLayout.checked = true; }

                    const nomeDaMostrare = f.username_display || NOME_SISTEMA;
                    if (nomeDaMostrare && nomeDaMostrare !== "tuonome.it") {
                        const inputField = document.getElementById('field-username_display');
                        if (inputField) inputField.value = nomeDaMostrare.replace('@', '');
                        localStorage.setItem('mqt_cache_' + NOME_SISTEMA, nomeDaMostrare); 
                        formattaBadge(nomeDaMostrare);
                    }

                    if (f.sottotitolo && document.getElementById('field-sottotitolo')) document.getElementById('field-sottotitolo').value = f.sottotitolo;
                    if (f.bio && document.getElementById('field-bio')) document.getElementById('field-bio').value = f.bio;
                    if (f.sito_web && document.getElementById('field-sito')) document.getElementById('field-sito').value = f.sito_web;
                    if (f.email && document.getElementById('field-email')) document.getElementById('field-email').value = f.email;

                    if (f.quick_action_tipo && document.getElementById('field-qa-tipo')) document.getElementById('field-qa-tipo').value = f.quick_action_tipo;
                    aggiornaAiutoBrano();
                    if (f.quick_action_label && document.getElementById('field-qa-label')) document.getElementById('field-qa-label').value = f.quick_action_label;
                    if (f.quick_action_url && document.getElementById('field-qa-url')) document.getElementById('field-qa-url').value = f.quick_action_url;
                    if (document.getElementById('input-qa-copertina')) document.getElementById('input-qa-copertina').checked = (f.quick_action_copertina === 'true' || !f.quick_action_url); // mai configurata: in copertina di partenza (21/11/2026)

                    if (f.live_status_color) selezionaStatus(f.live_status_color);
                    if (f.live_status_text && document.getElementById('field-status-text')) document.getElementById('field-status-text').value = f.live_status_text;

                    if (f.live_status_action_type && document.getElementById('field-status-action-type')) {
                        document.getElementById('field-status-action-type').value = f.live_status_action_type;
                        if (f.live_status_action_type !== 'nessuna') {
                            document.getElementById('status-action-container').style.display = 'flex';
                            document.getElementById('status-action-details').style.display = 'flex';
                            if (f.live_status_action_label) document.getElementById('field-status-action-label').value = f.live_status_action_label;
                            if (f.live_status_action_url) document.getElementById('field-status-action-url').value = f.live_status_action_url;
                        }
                    }

                    if (document.getElementById('input-shop-attivo')) document.getElementById('input-shop-attivo').checked = (f.shop_attivo === 'true');
                    if (f.shop_titolo && document.getElementById('input-shop-titolo')) document.getElementById('input-shop-titolo').value = f.shop_titolo;
                    if (f.shop_prezzo && document.getElementById('input-shop-prezzo')) document.getElementById('input-shop-prezzo').value = f.shop_prezzo;
                    if (f.shop_link && document.getElementById('input-shop-link')) document.getElementById('input-shop-link').value = f.shop_link;
                    if (f.shop_scadenza && document.getElementById('input-shop-scadenza')) document.getElementById('input-shop-scadenza').value = f.shop_scadenza;

                    if (f.review_url && document.getElementById('field-review-url')) document.getElementById('field-review-url').value = f.review_url;
                    if (f.review_contact && document.getElementById('field-review-contact')) document.getElementById('field-review-contact').value = f.review_contact;
                    
                    if (f.video_url && document.getElementById('field-video-url')) document.getElementById('field-video-url').value = f.video_url;
                    if (f.video_cta_text && document.getElementById('field-video-cta-text')) document.getElementById('field-video-cta-text').value = f.video_cta_text;
                    if (f.video_cta_url && document.getElementById('field-video-cta-url')) document.getElementById('field-video-cta-url').value = f.video_cta_url; 

                    if (f.flash_text && document.getElementById('field-flash-text')) document.getElementById('field-flash-text').value = f.flash_text;
                    
                    if (f.pdf_label && document.getElementById('field-pdf-label')) document.getElementById('field-pdf-label').value = f.pdf_label;
                    if (f.pdf_url && document.getElementById('field-pdf-url')) {
                        document.getElementById('field-pdf-url').value = f.pdf_url;
                        const pt = document.getElementById('pdf-upload-text');
                        if (pt) { pt.innerHTML = 'PDF CARICATO ✅'; pt.style.color = '#10b981'; }
                    }

                    if (document.getElementById('input-lead-attivo')) document.getElementById('input-lead-attivo').checked = (f.lead_capture_attivo === 'true');
                    if (f.lead_capture_titolo && document.getElementById('input-lead-titolo')) document.getElementById('input-lead-titolo').value = f.lead_capture_titolo;
                    if (f.lead_capture_leads && document.getElementById('field-lead-leads-data')) {
                        document.getElementById('field-lead-leads-data').value = f.lead_capture_leads;
                        try { disegnaListaLeads(JSON.parse(f.lead_capture_leads)); } catch(e) {}
                    }

                    if (f.partners_data && document.getElementById('field-partners-data')) {
                        document.getElementById('field-partners-data').value = f.partners_data;
                        try { disegnaListaPartners(JSON.parse(f.partners_data)); } catch(e) {}
                    }
                    caricaListinoEditor(f.listino_data);
                    caricaPagamentiEditor(f.pagamenti_data);
                    if (f.gallery_data && document.getElementById('field-gallery-data')) {
                        document.getElementById('field-gallery-data').value = f.gallery_data;
                        disegnaGrigliaGalleria();
                    }
                    if (f.cv && document.getElementById('field-cv')) {
                        document.getElementById('field-cv').value = f.cv;
                        const c = document.getElementById('cv-upload-text');
                        if (c) { c.innerHTML = 'CV CARICATO ✅'; c.style.color = '#10b981'; }
                    }

                    if (f.quickpass_premio_a && document.getElementById('field-qp-premio-a')) document.getElementById('field-qp-premio-a').value = f.quickpass_premio_a;
                    if (f.quickpass_premio_b && document.getElementById('field-qp-premio-b')) document.getElementById('field-qp-premio-b').value = f.quickpass_premio_b;
                    if (f.quickpass_limite && document.getElementById('field-qp-limite')) document.getElementById('field-qp-limite').value = f.quickpass_limite;
                    if (f.quickpass_scadenza && document.getElementById('field-qp-scadenza')) document.getElementById('field-qp-scadenza').value = f.quickpass_scadenza;
                    if (f.quickpass_amici_per_premio && document.getElementById('field-qp-amici')) document.getElementById('field-qp-amici').value = String(f.quickpass_amici_per_premio);
                    if (f.quickpass_modo && document.getElementById('field-qp-modo')) document.getElementById('field-qp-modo').value = f.quickpass_modo;
                    if (f.quickpass_contatto && document.getElementById('field-qp-contatto')) document.getElementById('field-qp-contatto').value = f.quickpass_contatto;

                   
                      // 1. CARICAMENTO AVATAR (Sganciato e Immediato)
                    if (f.avatar_url && document.getElementById('field-avatar-url')) {
                        document.getElementById('field-avatar-url').value = f.avatar_url;
                        const liveImg = document.getElementById('live-avatar-img');
                        if(liveImg) {
                            liveImg.src = f.avatar_url;
                            document.getElementById('live-avatar-container').style.display = 'flex';
                            const box = document.getElementById('avatar-preview-box');
                            if(box) {
                                box.style.backgroundImage = `url('${f.avatar_url}')`; box.style.backgroundSize = 'cover'; box.style.backgroundPosition = 'center'; box.style.border = '1px solid rgba(255,255,255,0.4)';
                                const icon = document.getElementById('avatar-icon'); if(icon) icon.style.display = 'none';
                            }
                        }
                    }

                    // 2. CARICAMENTO RUBRICA E CONTATTI
                    if (f.modulo_vcf) {
                        try {
                            const vcf = typeof f.modulo_vcf === 'string' ? JSON.parse(f.modulo_vcf) : f.modulo_vcf;
                            // Chi aveva già il numero prima del 26/12/2026 non si trova «Chiama» in copertina senza averlo scelto
                            if (vcf.telefono1 && document.getElementById('input-chiama')) document.getElementById('input-chiama').checked = String(vcf.chiama) === 'true';
                            if (vcf.telefono1 && document.getElementById('field-tel1')) document.getElementById('field-tel1').value = vcf.telefono1;
                            if (vcf.telefono2 && document.getElementById('field-tel2')) document.getElementById('field-tel2').value = vcf.telefono2;
                            if (vcf.indirizzo && document.getElementById('field-indirizzo')) document.getElementById('field-indirizzo').value = vcf.indirizzo;
                        } catch(e) {}
                    } 

                    // ==========================================================
                    // 3. 🌐 POPOLAMENTO STANZE IN ANTEPRIMA (Contenuti Reali)
                    // ==========================================================
                    const bioContainer = document.getElementById('preview-bio-content');
                    if (bioContainer) {
                        bioContainer.innerHTML = f.bio ? `<p style="color: #cbd5e1; font-size: 0.9rem; line-height: 1.6; text-align: center; padding: 10px;">${f.bio}</p>` : `<p style="color: #64748b; font-size: 0.85rem; text-align: center;">Nessuna biografia inserita.</p>`;
                    }
                    
                    const cvContainer = document.getElementById('preview-cv-content');
                    if (cvContainer) {
                        cvContainer.innerHTML = f.cv ? `<a href="${f.cv}" target="_blank" class="room-link" style="display: block; text-align: center; text-decoration: none; margin-top: 15px;">📄 SCARICA CURRICULUM VITAE</a>` : `<p style="color: #64748b; font-size: 0.85rem; text-align: center;">Nessun CV caricato.</p>`;
                    }
                    // ==========================================================

                    if (f.config_canali) {
                        try {
                            const canali = typeof f.config_canali === 'string' ? JSON.parse(f.config_canali) : f.config_canali;
                            const track = document.getElementById('social-internal-track');
                            if (track) {
                                track.innerHTML = ""; 
                                canali.forEach(canale => {
                                    const blockId = 'social-' + Math.random().toString(36).substr(2, 9);
                                    const block = document.createElement('div'); block.className = 'social-block-live'; block.id = blockId;
                                    const isVip = canale.vip === true || canale.vip === 'true';
                                    const isOfficial = canale.official === true || canale.official === 'true';

                                    block.setAttribute('data-nome', canale.nome); block.setAttribute('data-url', canale.url); block.setAttribute('data-vip', isVip); block.setAttribute('data-pin', canale.pin || ""); block.setAttribute('data-official', isOfficial); block.setAttribute('data-icon', canale.iconClass || "fas fa-link"); block.setAttribute('data-evidenza', !isVip && (canale.evidenza === true || canale.evidenza === 'true'));

                                    // Stessa icona della tag pubblica (niente icone caricate da servizi esterni)
                                    const iconaVisualizzata = `<i class="${canale.iconClass || 'fas fa-link'}" style="color: #fff; font-size: 1.2rem; width: 24px; text-align: center;"></i>`;

                                    let officialBadge = isOfficial ? `<i class="fas fa-certificate" style="color: #1DA1F2; font-size: 0.75rem; margin-left: 6px;" title="Canale Ufficiale Verificato"></i>` : "";
                                    let vipBadge = isVip ? `<i class="fas fa-lock" style="color: #e5c158; font-size: 0.75rem; margin-left: 6px;" title="Protetto da VIP Vault"></i>` : "";

                                    block.style.cssText = "display: flex; align-items: center; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 14px 16px; border-radius: 12px;";
                                    block.innerHTML = `
                                        <div class="drag-handle" style="color: rgba(255,255,255,0.3); padding-right: 15px; font-size: 1.2rem; cursor: grab;">⋮⋮</div>
                                        <div class="block-content" style="flex: 1; display: flex; align-items: center; gap: 12px;">
                                            <div style="display:flex; justify-content:center; align-items:center; width:24px;">${iconaVisualizzata}</div>
                                            <div style="display:flex; align-items:center;">
                                                <span style="font-size: 0.95rem; color: #fff; font-weight: 500;">${canale.nome}</span>
                                                ${officialBadge} ${vipBadge}
                                            </div>
                                        </div>
                                        <div class="block-actions" style="padding-left: 10px;">
                                            ${isVip ? '' : stellaEvidenza(blockId)}
                                            <i class="fas fa-trash" style="color: #ff4444; cursor: pointer; font-size: 1.1rem; opacity: 0.8;" onclick="rimuoviBlocco('${blockId}')"></i>
                                        </div>
                                    `;
                                    track.appendChild(block);
                                });
                            }
                        } catch(e) {}
                    }
                    aggiornaLucchetti();
                    applicaTemaLive(); 
                    aggiornaLimitiSocial(); 
                }     
            } catch (e) { 
                console.error("Errore caricamento", e); 
      } finally {
                isLoadingDati = false;
                
                // Setta il bottone in base allo stato
                if (statoUtente === 'attivo') {
                    document.getElementById('master-action-text').innerText = "PUBBLICA ONLINE";
                } else {
                    document.getElementById('master-action-text').innerText = "ATTIVA GRATIS";
                    // Tag in prenotazione: il passo avanti c'è anche dentro «Modifica la tag» (10/12/2026)
                    const tasto = document.getElementById('master-action-btn');
                    const nota = document.getElementById('master-action-nota');
                    if (tasto) { tasto.style.display = 'flex'; tasto.classList.add('tasto-attiva-cassetto'); }
                    if (nota) nota.hidden = false;
                }
                // Computer: il pannello delle modifiche si apre subito accanto all'anteprima (edit-style.css)
                try { if (window.matchMedia('(min-width: 1100px)').matches) setTimeout(() => apriDrawer('drawer-master'), 400); } catch (e) {}
                // Dalla Identity Console, «Prossimo passo» (18/12/2026): ?apri=foto|bio|contatto apre subito il campo giusto
                try {
                    const cassetto = ({ foto: 'drawer-identita', bio: 'drawer-bio', contatto: 'drawer-contatti' })[new URLSearchParams(location.search).get('apri')];
                    if (cassetto) setTimeout(() => apriDrawer(cassetto), 700);
                } catch (e) {}
                // Barra fissa in basso: "Pubblica" per una tag attiva, "Attiva" per la prima configurazione
                const testoBarra = document.getElementById('testo-pubblica-barra');
                if (testoBarra) testoBarra.innerText = statoUtente === 'attivo' ? 'Pubblica' : 'Attiva gratis';
                // Sotto "Attiva gratis" una riga che toglie la paura del pagamento (23/11/2026)
                const notaAttiva = document.getElementById('nota-attiva');
                if (notaAttiva) notaAttiva.hidden = statoUtente === 'attivo';

                // 🚀 FORZA L'AGGIORNAMENTO GRAFICO (Evita blocchi se ci sono stati errori di rete)
                if (typeof applicaTemaLive === "function") applicaTemaLive();

                // 🚀 Stesso principio: il badge di prenotazione non deve dipendere dal resto del caricamento
                if (typeof initReservationMonitor === "function") initReservationMonitor();

                // 🚀 I DATI SONO CARICATI: APRIAMO IL SIPARIO (FADE IN)
                document.getElementById('profile-content').style.opacity = '1';
                const triggerArea = document.getElementById('dynamic-trigger-area');
                if(triggerArea) triggerArea.style.opacity = '1';

            } 
        }
        // ==========================================
        // ALTRE FUNZIONI ESISTENTI INVARIATE
        // ==========================================
        function accendiIControlli() {
            const fieldDisplay = document.getElementById('field-username_display');
            const labelSistema = document.getElementById('label-nome-sistema');

            if (labelSistema) { labelSistema.innerText = '@' + NOME_SISTEMA.toUpperCase(); }
            if (!fieldDisplay) return;

            fieldDisplay.addEventListener('input', () => {
                const inputVal = fieldDisplay.value;
                const inseritoSenzaSpazi = inputVal.toLowerCase().replace(/\s/g, '');
                if (inputVal.trim() === '') {
                    fieldDisplay.style.borderColor = "rgba(255,255,255,0.1)"; fieldDisplay.style.boxShadow = "none";
                    formattaBadge(NOME_SISTEMA);
                } else if (inseritoSenzaSpazi !== NOME_SISTEMA) {
                    fieldDisplay.style.borderColor = "#ff4444"; fieldDisplay.style.boxShadow = "0 0 8px rgba(255, 68, 68, 0.5)";
                    formattaBadge(NOME_SISTEMA); 
                } else {
                    fieldDisplay.style.borderColor = "rgba(255,255,255,0.1)"; fieldDisplay.style.boxShadow = "none";
                    formattaBadge(inputVal);
                }
            });
        }

        function salvaIdentitaEApriStile() {
            const fieldDisplay = document.getElementById('field-username_display');
            if(!fieldDisplay) return;
            const inputVal = fieldDisplay.value;
            // Stessa regola del server (lib/nome-canonico.js, 28/11/2026): maiuscole, spazi, punti, trattini e "_"
            // sono ammessi per scrivere il brand come si deve (es. @La.Garage), le lettere devono restare quelle del
            // @nome. Prima qui erano ammessi solo gli spazi e «La.garage» veniva rifiutato (segnalato dal titolare).
            const forma = window.mqtNome ? mqtNome.canonico(inputVal) : { nome: inputVal.toLowerCase().replace(/[\s._-]/g, '').replace(/^@+/, '') };

            if (inputVal.trim() !== '' && forma.nome !== NOME_SISTEMA) {
                alert("Il nome mostrato deve restare @" + NOME_SISTEMA + "\n\nPuoi cambiare maiuscole e minuscole e aggiungere spazi, punti, trattini o trattini bassi (es. @" + NOME_SISTEMA.charAt(0).toUpperCase() + NOME_SISTEMA.slice(1) + "), ma non le lettere: il tuo indirizzo resta myquicktag.it/@" + NOME_SISTEMA + ".");
                fieldDisplay.value = NOME_SISTEMA; formattaBadge(NOME_SISTEMA); return; 
            }
            chiudiSenzaSalvare();
        }

       // Cassetto "Scegli il piano" (modello C, 17/11/2026): solo spiegazione e stato, il piano lo decide il server
       let abbonamentoEditor = null;
       function aggiornaStatoPiani() {
            const fmt = d => { try { return new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
            const a = abbonamentoEditor;
            const inProva = !a || a.fase !== 'scaduta';
            const box = document.getElementById('piano-spiegazione');
            if (box) box.innerHTML = inProva
                ? `<b style="color:#e5c158;">Prova con tutto sbloccato</b>${a && a.data_scadenza ? ` fino al ${fmt(a.data_scadenza)}` : ' per 90 giorni dall\'attivazione'}. Poi la tua tag resta online <b>gratis con il piano Base</b>; Premium e Gold saranno a pagamento. Nessun addebito automatico.`
                : (userPlan === 'BASE' ? `<b style="color:#e5c158;">La prova è terminata.</b> La tua tag resta online gratis con il piano Base: le sezioni avanzate sono nascoste, non cancellate. Premium e Gold a pagamento stanno arrivando.` : `<b style="color:#e5c158;">Piano ${userPlan === 'GOLD' ? 'Gold' : 'Premium'} attivo.</b>`);
            document.querySelectorAll('.piano-stato').forEach(el => {
                const p = el.dataset.piano, mio = p === userPlan;
                el.textContent = mio ? (inProva && p === 'GOLD' ? 'Incluso nella tua prova' : 'Il tuo piano') : (p === 'BASE' ? 'Gratis per sempre' : 'A pagamento · in arrivo');
                el.style.background = mio ? '#e5c158' : 'transparent';
                el.style.color = mio ? '#111827' : '#6b7280';
                el.style.borderColor = mio ? '#e5c158' : '#d1d5db';
            });
            aggiornaLucchetti();
       }

     function aggiornaLucchetti() {
   // Stessi elenchi di apriDrawer e del server (lib/abbonamento.js → CAMPI_GOLD / CAMPI_PREMIUM)
   const cassettiGold = ['drawer-review', 'drawer-lead-capture', 'drawer-live-status', 'drawer-flash', 'drawer-shop', 'drawer-quickpass', 'drawer-video', 'drawer-showcase'];
    const cassettiPremium = ['drawer-gallery', 'drawer-quick', 'drawer-listino', 'drawer-pagamenti']; 
    
    document.querySelectorAll('.premium-field-container').forEach(container => {
        const overlay = container.querySelector('.premium-lock-overlay');
        if (overlay) {
            const parentDrawer = container.closest('.drawer-glass');
            if (parentDrawer) {
                const drawerId = parentDrawer.id;
                
                if (cassettiGold.includes(drawerId)) {
                    overlay.style.display = (userPlan === 'GOLD') ? 'none' : 'flex';
                } else if (cassettiPremium.includes(drawerId)) {
                    overlay.style.display = (userPlan === 'PREMIUM' || userPlan === 'GOLD') ? 'none' : 'flex';
                } else if (drawerId === 'drawer-contatti') {
                    // Eccezione: i campi Tel2 e Maps dentro Contatti sono Premium
                    overlay.style.display = (userPlan === 'PREMIUM' || userPlan === 'GOLD') ? 'none' : 'flex';
                    const icon = overlay.querySelector('.fa-lock');
                    if(icon) { icon.style.color = '#10b981'; } // Lucchetto verde
                }
            }
        }
    });
    if(typeof aggiornaLimitiSocial === 'function') aggiornaLimitiSocial();
}
        function selezionaStatus(colore) {
            document.getElementById('btn-status-green').style.opacity = '0.3';
            document.getElementById('btn-status-yellow').style.opacity = '0.3';
            document.getElementById('btn-status-red').style.opacity = '0.3';

            const btnSelezionato = document.getElementById('btn-status-' + colore);
            if (btnSelezionato) btnSelezionato.style.opacity = '1';

            const fieldColor = document.getElementById('field-status-color');
            if (fieldColor) fieldColor.value = colore;

            const fieldText = document.getElementById('field-status-text');
            if (fieldText && fieldText.value.trim() === '') {
                if (colore === 'green') fieldText.placeholder = "Es. In ufficio, contattami pure";
                if (colore === 'yellow') fieldText.placeholder = "Es. In cantiere, lasciami un vocale";
                if (colore === 'red') fieldText.placeholder = "Es. In ferie fino al 20 Agosto";
            }
            aggiornaAnteprimaLive();
        }

        function spegniStatus() {
            document.getElementById('btn-status-green').style.opacity = '1';
            document.getElementById('btn-status-yellow').style.opacity = '1';
            document.getElementById('btn-status-red').style.opacity = '1';

            if (document.getElementById('field-status-color')) document.getElementById('field-status-color').value = '';
            
            const fieldText = document.getElementById('field-status-text');
            if (fieldText) { fieldText.value = ''; fieldText.placeholder = "Seleziona uno stato..."; }

            if (document.getElementById('field-status-action-type')) document.getElementById('field-status-action-type').value = 'nessuna';
            if (document.getElementById('field-status-action-label')) document.getElementById('field-status-action-label').value = '';
            if (document.getElementById('field-status-action-url')) document.getElementById('field-status-action-url').value = '';
            
            if (document.getElementById('status-action-details')) document.getElementById('status-action-details').style.display = 'none';
            if (document.getElementById('status-action-container')) document.getElementById('status-action-container').style.display = 'none';

            aggiornaAnteprimaLive();
        }

        function toggleStatusAction() {
            const container = document.getElementById('status-action-container');
            if (!container) return;
            container.style.display = (container.style.display === 'none') ? 'flex' : 'none';
        }

        function autoCompilaAzioneStatus() {
            const selectType = document.getElementById('field-status-action-type');
            const detailsContainer = document.getElementById('status-action-details');
            const labelInput = document.getElementById('field-status-action-label');
            const urlInput = document.getElementById('field-status-action-url');

            if (!selectType || !detailsContainer || !labelInput || !urlInput) return;
            const tipo = selectType.value;

            if (tipo === 'nessuna') { detailsContainer.style.display = 'none'; return; }

            detailsContainer.style.display = 'flex';

            if (tipo === 'whatsapp') {
                labelInput.placeholder = "Es. Mandami un vocale";
                if (labelInput.value === '') labelInput.value = "Scrivimi su WhatsApp";
                const telRubrica = document.getElementById('field-tel1') ? document.getElementById('field-tel1').value : '';
                if (urlInput.value === '') urlInput.value = telRubrica;
            } 
            else if (tipo === 'chiamata') {
                labelInput.placeholder = "Es. Chiamami ora";
                if (labelInput.value === '') labelInput.value = "Chiama il mio studio";
                const telRubrica = document.getElementById('field-tel1') ? document.getElementById('field-tel1').value : '';
                if (urlInput.value === '') urlInput.value = telRubrica;
            }
            else if (tipo === 'email') {
                labelInput.placeholder = "Es. Inviami una richiesta";
                if (labelInput.value === '') labelInput.value = "Mandami un'email";
                const emailRubrica = document.getElementById('field-email') ? document.getElementById('field-email').value : '';
                if (urlInput.value === '') urlInput.value = emailRubrica;
            }
            else if (tipo === 'link') {
                labelInput.placeholder = "Es. Guarda la diretta su Twitch";
                labelInput.value = "";
                urlInput.placeholder = "https://...";
                urlInput.value = "";
            }
        }

     
function gestisciVIPSwitch(checkbox) {
            if(userPlan !== 'GOLD') {
                checkbox.checked = false;
                mostraPopupPremium("FUNZIONE VIP VAULT", "Il modulo VIP Vault è un'esclusiva del Piano Gold.<br><br>Consente di proteggere link riservati o listini privati tramite PIN protetto.");
                return;
            }
            document.getElementById('vip-pin-container').style.display = checkbox.checked ? 'block' : 'none';
        }
        function rilevaSocialAutomatico() {
            const urlStr = document.getElementById('smart-link-url').value.toLowerCase();
            const nameInput = document.getElementById('smart-link-name');
            const iconEl = document.getElementById('smart-link-icon');

            // 10/12/2026: pagamenti (PayPal, Satispay, Revolut) e piattaforme musicali. Le voci più specifiche
            // vanno prima (music.youtube.com prima di youtube.com): vince la prima che compare nel link
            const mappa = {
                'paypal.me': { n: 'PayPal', i: 'fab fa-paypal' }, 'paypal.com': { n: 'PayPal', i: 'fab fa-paypal' },
                'satispay.com': { n: 'Satispay', i: 'fas fa-wallet' }, 'revolut.me': { n: 'Revolut', i: 'fas fa-money-bill-transfer' },
                'revolut.com': { n: 'Revolut', i: 'fas fa-money-bill-transfer' },
                'music.youtube.com': { n: 'YouTube Music', i: 'fab fa-youtube' }, 'music.apple.com': { n: 'Apple Music', i: 'fab fa-apple' },
                'bandcamp.com': { n: 'Bandcamp', i: 'fab fa-bandcamp' }, 'deezer.com': { n: 'Deezer', i: 'fas fa-music' },
                'music.amazon': { n: 'Amazon Music', i: 'fas fa-music' }, 'tidal.com': { n: 'Tidal', i: 'fas fa-music' },
                'instagram.com': { n: 'Instagram', i: 'fab fa-instagram' }, 'tiktok.com': { n: 'TikTok', i: 'fab fa-tiktok' },
                'facebook.com': { n: 'Facebook', i: 'fab fa-facebook-f' }, 'linkedin.com': { n: 'LinkedIn', i: 'fab fa-linkedin-in' },
                'x.com': { n: 'X', i: 'fab fa-x-twitter' }, 'twitter.com': { n: 'X', i: 'fab fa-x-twitter' },
                'youtube.com': { n: 'YouTube', i: 'fab fa-youtube' }, 'wa.me': { n: 'WhatsApp', i: 'fab fa-whatsapp' },
                't.me': { n: 'Telegram', i: 'fab fa-telegram-plane' }, 'spotify.com': { n: 'Spotify', i: 'fab fa-spotify' },
                'tripadvisor': { n: 'TripAdvisor', i: 'fab fa-tripadvisor' }, 'thefork': { n: 'TheFork', i: 'fas fa-utensils' },
                'onlyfans.com': { n: 'OnlyFans', i: 'fas fa-star' }, 'github.com': { n: 'GitHub', i: 'fab fa-github' },
                'twitch.tv': { n: 'Twitch', i: 'fab fa-twitch' }, 'strava.com': { n: 'Strava', i: 'fab fa-strava' },
                'pinterest.com': { n: 'Pinterest', i: 'fab fa-pinterest-p' }, 'discord.com': { n: 'Discord', i: 'fab fa-discord' },
                'discord.gg': { n: 'Discord', i: 'fab fa-discord' }, 'snapchat.com': { n: 'Snapchat', i: 'fab fa-snapchat-ghost' },
                'threads.net': { n: 'Threads', i: 'fab fa-threads' }, 'threads.com': { n: 'Threads', i: 'fab fa-threads' }, 'calendly.com': { n: 'Calendly', i: 'far fa-calendar-check' },
                'patreon.com': { n: 'Patreon', i: 'fab fa-patreon' }, 'behance.net': { n: 'Behance', i: 'fab fa-behance' },
                'dribbble.com': { n: 'Dribbble', i: 'fab fa-dribbble' }, 'vimeo.com': { n: 'Vimeo', i: 'fab fa-vimeo-v' },
                'reddit.com': { n: 'Reddit', i: 'fab fa-reddit-alien' }, 'medium.com': { n: 'Medium', i: 'fab fa-medium-m' },
                'soundcloud.com': { n: 'SoundCloud', i: 'fab fa-soundcloud' }, 'apple.com/it/music': { n: 'Apple Music', i: 'fab fa-apple' }
            };

            // Si guarda il dominio, non tutto l'indirizzo (27/12/2026): «hotelphoenix.com» contiene «x.com» ma non è X
            const senzaInizio = urlStr.trim().replace(/^[a-z]+:\/\//, '');
            const dominio = senzaInizio.split(/[/?#]/)[0].split(':')[0];
            const combacia = key => key.includes('/') ? ('.' + senzaInizio).includes('.' + key)
                : /\.(com|net|me|tv|gg)$/.test(key) ? dominio === key || dominio.endsWith('.' + key)
                : ('.' + dominio).includes('.' + key + '.');
            let trovato = false;
            for (const [key, val] of Object.entries(mappa)) {
                if (combacia(key)) {
                    nameInput.value = val.n; 
                    iconEl.className = val.i + " smart-detected-icon"; 
                    iconEl.style.color = "#10b981";
                    iconEl.setAttribute('data-official', 'true');
                    trovato = true; break;
                }
            }

            if(!trovato && urlStr.length > 5) {
                iconEl.className = "fas fa-link smart-detected-icon"; 
                iconEl.style.color = "#d4af37";
                iconEl.setAttribute('data-official', 'false');
            } else if (urlStr.length <= 5) { 
                iconEl.className = "fas fa-link"; iconEl.style.color = "#86868b"; iconEl.removeAttribute('data-official');
            }
        }

        function aggiungiLinkSmart() {
            const internalTrack = document.getElementById('social-internal-track');
         let limit = 5; if (userPlan === 'PREMIUM' || userPlan === 'GOLD') limit = 999;
            
            if (internalTrack && internalTrack.children.length >= limit) {
                alert("Avviso di Sistema\n\nIl piano attuale consente l'inserimento di un massimo di " + limit + " canali.\nProcedere all'upgrade per rimuovere questo limite.");
                return;
            }

            const url = document.getElementById('smart-link-url').value.trim();
            let nome = document.getElementById('smart-link-name').value.trim();
            const iconEl = document.getElementById('smart-link-icon');
            const vipSwitch = document.getElementById('smart-link-vip');
            const isVip = vipSwitch ? vipSwitch.checked : false;
            const vipPin = document.getElementById('smart-link-pin') ? document.getElementById('smart-link-pin').value : "";

            if(url === "") { alert("Inserire un URL valido."); return; }
            // CANALE RISERVATO (01/12/2026, raggi X di @mariosap): mai senza PIN, e chi lo attiva sa che diventa chiuso per tutti
            if (isVip) {
                if (String(vipPin).trim().length < 4) { alert("Canale riservato senza PIN\n\nScegli un PIN di almeno 4 cifre: è quello che darai alle persone che vuoi far entrare. Se il canale deve essere visibile a tutti, spegni «VIP Vault»."); document.getElementById('smart-link-pin')?.focus(); return; }
                if (!confirm("Canale riservato\n\nChi apre la tua tag vedrà «" + (nome || 'questo canale') + "» con un lucchetto e potrà aprirlo solo con il PIN.\n\nVuoi davvero renderlo riservato?")) return;
            }
            const isOfficial = iconEl.getAttribute('data-official') === 'true';

            // LINK PROPRI (26/12/2026): oltre ai social si può aggiungere qualsiasi pagina web (lavori, negozio, prenotazioni…),
            // purché sia un indirizzo vero e abbia un nome che dica a chi guarda che cosa trova
            if (!isOfficial) {
                let valido = false;
                try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(url) ? url : 'https://' + url); valido = /^https?:$/.test(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname); } catch (e) {}
                if (!valido) { alert("Controlla il link\n\nDeve essere l'indirizzo di una pagina web, per esempio www.iltuosito.it/lavori."); return; }
                if (nome === "") { alert("Dai un nome al link\n\nScrivi cosa trova chi lo apre, per esempio «I miei lavori» o «Prenota»."); document.getElementById('smart-link-name').focus(); return; }
            }

            if(nome === "") nome = "Visita il link";
            let iconClass = iconEl.className.replace('smart-detected-icon', '').trim();

            const track = document.getElementById('social-internal-track');
            const blockId = 'social-' + Date.now();
            const block = document.createElement('div');
            block.className = 'social-block-live'; block.id = blockId;

            // I primi 5 social nuovi nascono con la stella: chi non tocca niente ha già le icone nella tag
            if (!isVip && mqtSezioni.eSocial({ iconClass }) && quantiInEvidenza(true) < mqtSezioni.MAX_SOCIAL) block.setAttribute('data-evidenza', 'true');
            block.setAttribute('data-nome', nome); block.setAttribute('data-url', url); block.setAttribute('data-vip', isVip); block.setAttribute('data-pin', vipPin); block.setAttribute('data-official', isOfficial); block.setAttribute('data-icon', iconClass);

            block.style.cssText = "display: flex; align-items: center; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 14px 16px; border-radius: 12px;";

            let iconaVisualizzata = `<i class="${iconClass}" style="color: #fff; font-size: 1.2rem; width: 24px; text-align: center;"></i>`;
            let officialBadge = isOfficial ? `<i class="fas fa-certificate" style="color: #1DA1F2; font-size: 0.75rem; margin-left: 6px;" title="Canale Ufficiale Verificato"></i>` : "";
            let vipBadge = isVip ? `<i class="fas fa-lock" style="color: #e5c158; font-size: 0.75rem; margin-left: 6px;" title="Protetto da VIP Vault"></i>` : "";

            block.innerHTML = `
                <div class="drag-handle" style="color: rgba(255,255,255,0.3); padding-right: 15px; font-size: 1.2rem; cursor: grab;">⋮⋮</div>
                <div class="block-content" style="flex: 1; display: flex; align-items: center; gap: 12px;">
                    <div style="display:flex; justify-content:center; align-items:center; width:24px;">${iconaVisualizzata}</div>
                    <div style="display:flex; align-items:center;"><span style="font-size: 0.95rem; color: #fff; font-weight: 500;">${nome}</span>${officialBadge} ${vipBadge}</div>
                </div>
                <div class="block-actions" style="padding-left: 10px;">
                    ${isVip ? '' : stellaEvidenza(blockId)}
                    <i class="fas fa-trash" style="color: #ff4444; cursor: pointer; font-size: 1.1rem; opacity: 0.8;" onclick="rimuoviBlocco('${blockId}')"></i>
                </div>
            `;

            track.appendChild(block);
            document.getElementById('smart-link-url').value = ""; document.getElementById('smart-link-name').value = "";
            if(vipSwitch) { vipSwitch.checked = false; document.getElementById('vip-pin-container').style.display = "none"; document.getElementById('smart-link-pin').value = ""; }
            iconEl.className = "fas fa-link"; iconEl.style.color = "#86868b"; iconEl.removeAttribute('data-official');

            aggiornaLimitiSocial(); aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile();
        }

        // STELLA «IN EVIDENZA» (26/12/2026): fino a 3 link subito visibili dopo «Esplora tag»
        function stellaEvidenza(id) {
            return `<button type="button" class="stella-evidenza" aria-label="Metti in evidenza" onclick="cambiaEvidenza('${id}')"><i class="fas fa-star"></i></button>`;
        }
        function quantiInEvidenza(social) {
            return [...document.querySelectorAll('#social-internal-track .social-block-live[data-evidenza="true"]')].filter(b => mqtSezioni.eSocial({ iconClass: b.getAttribute('data-icon') }) === social).length;
        }
        function cambiaEvidenza(id) {
            const block = document.getElementById(id);
            if (!block) return;
            const accesa = block.getAttribute('data-evidenza') === 'true';
            const social = mqtSezioni.eSocial({ iconClass: block.getAttribute('data-icon') });
            const max = social ? mqtSezioni.MAX_SOCIAL : mqtSezioni.MAX_EVIDENZA;
            if (!accesa && quantiInEvidenza(social) >= max) { alert(`Hai già ${max} ${social ? 'social' : 'link'} in evidenza\n\nTogli la stella a uno di quelli scelti per mettere questo.`); return; }
            block.setAttribute('data-evidenza', !accesa);
            aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile();
        }

        function rimuoviBlocco(id) {
            const block = document.getElementById(id);
            if(block) block.remove();
            aggiornaLimitiSocial(); aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile();
        }

       function aggiornaLimitiSocial() {
    const internalTrack = document.getElementById('social-internal-track');
    if (!internalTrack) return;
    const count = internalTrack.children.length;
    const counterEl = document.getElementById('social-counter');
    const btnAdd = document.getElementById('btn-add-social');

    // --- LA PARTE CENTRALE MODIFICATA (Base a 5, Premium/Gold Illimitati) ---
    let limit = 5; 
    let planName = "Piano Base";
    
    if (userPlan === 'PREMIUM' || userPlan === 'GOLD') { 
        limit = 999; 
        planName = (userPlan === 'GOLD') ? "Piano Gold" : "Piano Premium"; 
    }
    // ------------------------------------------------------------------------

    if (counterEl) {
        if (limit === 999) { counterEl.innerText = `${count}/∞ (${planName})`; } 
        else { counterEl.innerText = `${count}/${limit} (${planName})`; }
    }

    if (btnAdd) {
        if (count >= limit) {
            btnAdd.innerHTML = `<i class="fas fa-lock"></i> LIMITE RAGGIUNTO`;
            btnAdd.style.background = "rgba(255,255,255,0.1)"; btnAdd.style.color = "#ff4444";
            btnAdd.onclick = function(e) { if(e) e.preventDefault(); alert("Avviso di Sistema\n\nHai raggiunto il limite massimo di " + limit + " canali previsto dal tuo piano."); };
        } else {
            btnAdd.innerHTML = `+ AGGIUNGI AL PROFILO`;
            btnAdd.style.background = "#10b981"; btnAdd.style.color = "#000";
            btnAdd.onclick = aggiungiLinkSmart;
        }
    }
}
        function aggiungiPartner() {
            const nomeInput = document.getElementById('input-partner-nome');
            const urlInput = document.getElementById('input-partner-url');
            const hiddenData = document.getElementById('field-partners-data');
            
            if (!nomeInput || !urlInput || !hiddenData) return;

            const nome = nomeInput.value.trim();
            let url = urlInput.value.trim();

            if (nome === '' || url === '') { alert('Inserisci sia il nome che il link.'); return; }
            if (!url.startsWith('http://') && !url.startsWith('https://')) { url = 'https://' + url; }

            let partners = []; try { partners = JSON.parse(hiddenData.value || '[]'); } catch(e) { partners = []; }
            partners.push({ nome: nome, url: url });
            hiddenData.value = JSON.stringify(partners);

            nomeInput.value = ''; urlInput.value = '';
            disegnaListaPartners(partners); aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile();
        }

        function rimuoviPartner(index) {
            const hiddenData = document.getElementById('field-partners-data');
            if (!hiddenData) return;

            let partners = []; try { partners = JSON.parse(hiddenData.value || '[]'); } catch(e) {}
            partners.splice(index, 1);
            hiddenData.value = JSON.stringify(partners);

            disegnaListaPartners(partners); aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile();
        }

        function disegnaListaPartners(partners) {
            const track = document.getElementById('partners-internal-track');
            if (!track) return;
            track.innerHTML = '';
            partners.forEach((p, idx) => {
                const item = document.createElement('div');
                item.style.cssText = "display: flex; align-items: center; justify-content: space-between; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); padding: 12px 14px; border-radius: 10px;";
                item.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 10px; overflow: hidden;">
                        <i class="fas fa-handshake" style="color: #e5c158; font-size: 1rem;"></i>
                        <div style="display: flex; flex-direction: column; overflow: hidden;">
                            <span style="color: #fff; font-size: 0.85rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${p.nome}</span>
                            <span style="color: rgba(255,255,255,0.4); font-size: 0.6rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${p.url}</span>
                        </div>
                    </div>
                    <i class="fas fa-trash" style="color: #ff4444; cursor: pointer; font-size: 1rem; opacity: 0.8; padding: 5px;" onclick="rimuoviPartner(${idx})"></i>
                `;
                track.appendChild(item);
            });
        } 

        // L'elenco completo dei contatti è nella pagina "Contatti ricevuti" (contatti.html):
        // qui nell'editor si mostra solo quanti ne sono arrivati.
        function disegnaListaLeads(leadsArray) {
            const badge = document.getElementById('lead-count-badge');
            if (badge) badge.textContent = Array.isArray(leadsArray) ? leadsArray.length : 0;
        } 

        function spegniFlash() {
            document.getElementById('field-flash-text').value = '';
            aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile(); chiudiSenzaSalvare();
        }

        function eliminaAsset(tipo) {
            if (tipo === 'sito') { document.getElementById('field-sito').value = ''; } 
            else if (tipo === 'quick') { document.getElementById('field-qa-label').value = ''; document.getElementById('field-qa-url').value = ''; document.getElementById('field-qa-tipo').value = 'whatsapp'; } 
            else if (tipo === 'bio') { document.getElementById('field-bio').value = ''; } 
            else if (tipo === 'pdf') { document.getElementById('field-pdf-url').value = ''; document.getElementById('field-pdf-label').value = ''; const testopdf = document.getElementById('pdf-upload-text'); if (testopdf) { testopdf.innerHTML = 'Seleziona PDF'; testopdf.style.color = '#fff'; } } 
            else if (tipo === 'cv') { document.getElementById('field-cv').value = ''; const testocv = document.getElementById('cv-upload-text'); if (testocv) { testocv.innerHTML = 'Seleziona il PDF del tuo CV'; testocv.style.color = '#fff'; } } 
            else if (tipo === 'social') { const track = document.getElementById('social-internal-track'); if(track) track.innerHTML = ''; aggiornaLimitiSocial(); } 
            else if (tipo === 'contatti') { document.getElementById('field-tel1').value = ''; document.getElementById('field-tel2').value = ''; document.getElementById('field-email').value = ''; document.getElementById('field-indirizzo').value = ''; } 
            else if (tipo === 'gallery') { document.getElementById('field-gallery-data').value = '[]'; const grid = document.getElementById('gallery-preview-grid'); if (grid) grid.innerHTML = ''; } 
            else if (tipo === 'quickpass') { if (document.getElementById('field-qp-amici')) document.getElementById('field-qp-amici').value = '1'; if (document.getElementById('field-qp-modo')) document.getElementById('field-qp-modo').value = 'negozio'; if (document.getElementById('field-qp-contatto')) document.getElementById('field-qp-contatto').value = ''; document.getElementById('field-qp-premio-a').value = ''; document.getElementById('field-qp-premio-b').value = ''; document.getElementById('field-qp-limite').value = ''; document.getElementById('field-qp-scadenza').value = ''; } 
            else if (tipo === 'review') { if(document.getElementById('field-review-url')) document.getElementById('field-review-url').value = ''; if(document.getElementById('field-review-contact')) document.getElementById('field-review-contact').value = ''; } 
            else if (tipo === 'video') { if(document.getElementById('field-video-url')) document.getElementById('field-video-url').value = ''; if(document.getElementById('field-video-cta-text')) document.getElementById('field-video-cta-text').value = ''; if(document.getElementById('field-video-cta-url')) document.getElementById('field-video-cta-url').value = ''; } 
            else if (tipo === 'shop') { const checkShop = document.getElementById('input-shop-attivo'); if(checkShop) checkShop.checked = false; if(document.getElementById('input-shop-titolo')) document.getElementById('input-shop-titolo').value = ''; if(document.getElementById('input-shop-prezzo')) document.getElementById('input-shop-prezzo').value = ''; if(document.getElementById('input-shop-link')) document.getElementById('input-shop-link').value = ''; if(document.getElementById('input-shop-scadenza')) document.getElementById('input-shop-scadenza').value = ''; } 
            else if (tipo === 'listino') { document.getElementById('field-listino-titolo').value = ''; disegnaListinoEditor([]); }
            else if (tipo === 'pagamenti') { ['intestatario', 'iban', 'paypal', 'satispay', 'revolut'].forEach(k => { const c = document.getElementById('field-pag-' + k); if (c) c.value = ''; }); controllaIbanEditor(); }
            else if (tipo === 'partners') { document.getElementById('field-partners-data').value = '[]'; const trackP = document.getElementById('partners-internal-track'); if (trackP) trackP.innerHTML = ''; }
            
            aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile(); chiudiSenzaSalvare();
        }

    async function gestisciUploadAvatar(event) {
            const file = event.target.files[0];
            if (!file) return;

            // 1. Anteprima immediata locale nel pannello di modifica
            const previewUrl = URL.createObjectURL(file);
            const box = document.getElementById('avatar-preview-box');
            if (box) { 
                box.style.backgroundImage = `url('${previewUrl}')`; 
                box.style.backgroundSize = 'cover'; 
                box.style.backgroundPosition = 'center'; 
                box.style.border = '1px solid #10b981'; 
            }
            const icon = document.getElementById('avatar-icon');
            if(icon) icon.style.display = 'none';

            // 2. Accende il loader
            const loader = document.getElementById('avatar-loader');
            if(loader) loader.style.display = 'flex';

            const formData = new FormData();
            formData.append('file', file);
            formData.append('upload_preset', 'myquicktag_upload'); 

            try {
                // 3. Invio a Cloudinary
                const response = await fetch('https://api.cloudinary.com/v1_1/etgsaztr/image/upload', { 
                    method: 'POST', 
                    body: formData 
                });
                const data = await response.json();

                if (data.secure_url) {                            
                    const imageUrl = data.secure_url;
                    
                    // Assegna il link al campo nascosto
                    document.getElementById('field-avatar-url').value = imageUrl;
                    aggiornaGuida();

                    // 4. AGGIORNAMENTO FORZATO DELLA COPERTINA PRINCIPALE (Il fix visivo)
                    const liveContainer = document.getElementById('live-avatar-container');
                    const liveImg = document.getElementById('live-avatar-img');
                    
                    if(liveImg && liveContainer) {
                        liveImg.src = imageUrl;
                        liveContainer.style.display = 'flex'; // Rende visibile il cerchio dell'avatar
                    } 

                    // 5. Salva subito in bozza senza perdere tempo
                    await eseguiAutoSaveInvisibile();

                } else { 
                    alert("Errore dal server Cloudinary. Riprova."); 
                }
            } catch (error) { 
                alert("Errore di connessione. Verifica la tua rete.");
            } finally {
                if(loader) loader.style.display = 'none';
                event.target.value = ''; 
            }
        }
        async function gestisciUploadGalleria(event) {
            const files = event.target.files;
            if (!files || files.length === 0) return;

            const hiddenField = document.getElementById('field-gallery-data');
            let arrayAttuale = hiddenField.value && hiddenField.value !== "[]" ? JSON.parse(hiddenField.value) : [];

            const limiteMax = typeof userPlan !== 'undefined' && userPlan === 'GOLD' ? 9 : 6;

            if (arrayAttuale.length + files.length > limiteMax) {
                alert(`Attenzione: Il piano consente un massimo di ${limiteMax} foto.\nNe hai già caricate ${arrayAttuale.length} e stai cercando di aggiungerne ${files.length}.`);
                event.target.value = '';
                return;
            }

            const fileArray = Array.from(files);
            for (let i = 0; i < fileArray.length; i++) {
                if (!fileArray[i].type.startsWith('image/')) { alert("Seleziona solo file immagine."); event.target.value = ''; return; }
            }

            const loader = document.getElementById('gallery-loader');
            loader.style.display = 'block';

            setTimeout(async () => {
                let finalArray = [...arrayAttuale];
                let successCount = 0;

                for (let i = 0; i < fileArray.length; i++) {
                    const formData = new FormData();
                    formData.append('file', fileArray[i]);
                    formData.append('upload_preset', 'myquicktag_upload');

                    try {
                        const response = await fetch('https://api.cloudinary.com/v1_1/etgsaztr/image/upload', { method: 'POST', body: formData });
                        const data = await response.json();
                        
                        if (data.secure_url) {
                            finalArray.push(data.secure_url);
                            successCount++;
                            hiddenField.value = JSON.stringify(finalArray);
                            disegnaGrigliaGalleria();
                        }
                    } catch (error) { console.error("Errore foto " + i, error); }
                }

                if (successCount < fileArray.length) { alert(`Completato con errori: caricate ${successCount} su ${fileArray.length}.`); }

                loader.style.display = 'none';
                event.target.value = ''; 
                aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile();
            }, 100); 
        }

        async function gestisciUploadPDF(event) {
            const file = event.target.files[0];
            if (!file) return;

            if (file.type !== 'application/pdf') { alert("Seleziona un file PDF."); return; }

            document.getElementById('pdf-loader').style.display = 'block';
            const formData = new FormData();
            formData.append('file', file);
            formData.append('upload_preset', 'myquicktag_upload'); 

            try {
                const response = await fetch('https://api.cloudinary.com/v1_1/etgsaztr/auto/upload', { method: 'POST', body: formData });
                const data = await response.json();

                if (data.secure_url) {
                    document.getElementById('field-pdf-url').value = data.secure_url;
                    const testopdf = document.getElementById('pdf-upload-text');
                    if (testopdf) { testopdf.innerHTML = 'PDF CARICATO ✅'; testopdf.style.color = '#10b981'; }
                    aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile();
                } else { alert("Errore dal server Cloudinary. Riprova."); }
            } catch (error) { alert("Errore di connessione alla rete.");
            } finally { document.getElementById('pdf-loader').style.display = 'none'; event.target.value = ''; }
        }

        async function gestisciUploadCV(event) {
            const file = event.target.files[0];
            if (!file) return;

            if (file.type !== 'application/pdf') { alert("Seleziona un file PDF."); return; }

            document.getElementById('cv-loader').style.display = 'block';
            const formData = new FormData();
            formData.append('file', file);
            formData.append('upload_preset', 'myquicktag_upload'); 

            try {
                const response = await fetch('https://api.cloudinary.com/v1_1/etgsaztr/auto/upload', { method: 'POST', body: formData });
                const data = await response.json();

                if (data.secure_url) {
                    document.getElementById('field-cv').value = data.secure_url;
                    const testocv = document.getElementById('cv-upload-text');
                    if (testocv) { testocv.innerHTML = 'CV CARICATO ✅'; testocv.style.color = '#10b981'; }
                    aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile();
                } else { alert("Errore dal server Cloudinary. Riprova."); }
            } catch (error) { alert("Errore di connessione alla rete.");
            } finally { document.getElementById('cv-loader').style.display = 'none'; event.target.value = ''; }
        }

        function initReservationMonitor() {
            const badge = document.getElementById('reservation-badge');
            const nameUI = document.getElementById('badge-target-name');
            const timerTextUI = document.getElementById('badge-timer-text'); 

            if (!badge || !nameUI) return;

            // Pulizia della vecchia chiave locale (pre-refactoring): la scadenza ora arriva sempre dal server
            localStorage.removeItem('mqt_res_expiry_' + NOME_SISTEMA);

            if (statoUtente === 'attivo') {
                badge.style.display = 'none';
                return;
            }

            // FONTE UNICA DI VERITA': scadenza calcolata dal server in inizializzaPagina() (vedi datiPrenotazioneServer).
            // Se per qualche motivo non e' disponibile (es. risposta server incompleta), non inventiamo
            // una scadenza locale: mostriamo il badge senza countdown piuttosto che un timer inventato.
            if (!datiPrenotazioneServer) {
                nameUI.innerText = '@' + NOME_SISTEMA.toUpperCase();
                if (timerTextUI) timerTextUI.innerText = 'prenotazione attiva';
                badge.style.display = 'flex';
                return;
            }

            const expiry = datiPrenotazioneServer.scadenzaLocale;

            nameUI.innerText = '@' + NOME_SISTEMA.toUpperCase();
            badge.style.display = 'flex';

            function aggiornaTestoTimer() {
                const remaining = expiry - new Date().getTime();
                if (remaining <= 0) {
                    eseguiSfrattoScadenza();
                    return;
                }
                
                if (timerTextUI) {
                    const ore = Math.floor(remaining / (1000 * 60 * 60));
                    const minuti = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
                    const secondi = Math.floor((remaining % (1000 * 60)) / 1000);
                    
                    const minStr = minuti < 10 ? "0" + minuti : minuti;
                    const secStr = secondi < 10 ? "0" + secondi : secondi;
                    if (ore > 0) {
                        timerTextUI.innerText = `riservato per ${ore}h ${minStr}m`;
                    } else {
                        timerTextUI.innerText = `riservato per ${minStr}m ${secStr}s`;
                        timerTextUI.style.color = "#ff4444"; 
                     }
                }
            }
            aggiornaTestoTimer(); 
            setInterval(aggiornaTestoTimer, 1000);
        }  

      function eseguiSfrattoScadenza() {
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.98); z-index:99999; display:flex; flex-direction:column; justify-content:center; align-items:center; color:#fff; font-family:"Inter", sans-serif;';
            overlay.innerHTML = `
                <i class="fas fa-lock" style="font-size: 3rem; color: #ff4444; margin-bottom: 20px;"></i>
                <h2 style="font-size: 1.2rem; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 10px;">Tempo Scaduto</h2>
                <p style="font-size: 0.8rem; color: rgba(255,255,255,0.6); text-align: center; max-width: 250px; line-height: 1.6;">Le 24 ore riservate per configurare questa identità sono terminate. Il nome è stato rilasciato.</p>
                <!-- 🚀 Bottone aggiornato: ora chiama il reset distruttivo -->
                <button onclick="resetSessioneESci()" style="margin-top: 30px; background: #fff; color: #000; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 600; font-size: 0.8rem; letter-spacing: 1px; cursor: pointer;">TORNA ALLA HOME</button>
            `;
            document.body.appendChild(overlay);
            localStorage.removeItem('mqt_res_expiry_' + NOME_SISTEMA); localStorage.removeItem('mqt_cache_' + NOME_SISTEMA); localStorage.removeItem('mqt_theme_' + NOME_SISTEMA); localStorage.removeItem('mqt_layout_' + NOME_SISTEMA);
        }

        // ==========================================================
        // 🛑 DISTRUZIONE SESSIONE E USCITA DI SICUREZZA (Anti-Loop)
        // ==========================================================
        function resetSessioneESci() {
            const urlParams = new URLSearchParams(window.location.search);
            const tagCorrente = urlParams.get('u');
            
            if (tagCorrente) {
                // Rimuove la tag dal portachiavi del dispositivo (chiave, token, utente attivo)
                mqtSessione.rimuovi(tagCorrente);
            }
            
            // Rimuove il flag di prenotazione temporanea
            localStorage.removeItem('mqt_reserved');
            
            // Reindirizza pulito alla landing page
            window.location.href = '/';
        }
        function initDragAndDrop() {
            const trackSocial = document.getElementById('social-internal-track');
            if(trackSocial) {
                new Sortable(trackSocial, { 
                    handle: '.drag-handle', 
                    animation: 250, 
                    easing: "cubic-bezier(1, 0, 0, 1)", 
                    ghostClass: 'sortable-ghost', 
                    dragClass: 'sortable-drag',
                    // 🚀 FIX MOBILE: Costringe il telefono ad aspettare 100 millisecondi 
                    // per capire che vuoi trascinare e non scorrere la pagina
                    delay: 100, 
                    delayOnTouchOnly: true, 
                    onEnd: function () { 
                        // 🚀 FIX API: Avvisa il sistema che l'ordine è cambiato per far scattare il salvataggio
 formModificato = true; if (!isLoadingDati) modificheDaPubblicare = true;
                        aggiornaAnteprimaLive(); 
                        eseguiAutoSaveInvisibile(); 
                    }
                });
            }
        }

        function avviamyquicktag() {
            accendiIControlli(); 
            inizializzaPagina(); 
            initDragAndDrop();
            
            let conteggioTap = 0; let tempoUltimoTap = 0;
            const badgeDiv = document.getElementById('tag-username');

            if (badgeDiv) {
                badgeDiv.addEventListener('click', function(e) {
                    if(e.target.closest('.drawer-glass')) return;
                    const adesso = new Date().getTime();
                    if (adesso - tempoUltimoTap > 800) { conteggioTap = 0; }
                    conteggioTap++; tempoUltimoTap = adesso;

                    if (conteggioTap >= 3) {
                        conteggioTap = 0; window.onbeforeunload = null; 
                        const url = new URL(window.location.href); 
                        url.searchParams.set('ts', adesso); 
                        window.location.href = url.toString();
                    }
                });
            }
        }

        if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', avviamyquicktag); } else { avviamyquicktag(); } 
        // ==========================================
        // MOTORE UNIFICATO: INSIGHT E STRATEGIE
        // ==========================================
        // Testi rivisti il 28/10/2026 (audit di conversione): stessa struttura per tutte le funzioni
        // → perché serve, come usarla (esempi pronti da copiare), cosa ottieni. Tono professionale:
        // niente statistiche senza fonte, niente promesse che la funzione non mantiene, nessuna urgenza finta.
        const _boxStrategia = (titolo, corpo, stile = 'neutro') => {
            const fondo = { neutro: 'rgba(255, 255, 255, 0.03)', oro: 'rgba(229, 193, 88, 0.05)', verde: 'rgba(80, 200, 120, 0.06)' }[stile];
            const bordo = { neutro: 'rgba(255, 255, 255, 0.05)', oro: 'rgba(229, 193, 88, 0.2)', verde: 'rgba(80, 200, 120, 0.25)' }[stile];
            const colore = { neutro: '#ffffff', oro: '#e5c158', verde: '#50C878' }[stile];
            return `<div style="background: ${fondo}; border: 1px solid ${bordo}; border-radius: 12px; padding: 18px; margin-bottom: 15px;"><div style="font-size: 0.95rem; font-weight: 800; color: ${colore}; margin-bottom: 10px;">${titolo}</div>${corpo}</div>`;
        };
        const _testoStrategia = (t) => `<div style="font-size: 0.8rem; color: #d1d5db; line-height: 1.6;">${t}</div>`;
        const _elencoStrategia = (intro, voci) => (intro ? `<div style="font-size: 0.8rem; color: #d1d5db; line-height: 1.6; margin-bottom: 12px;">${intro}</div>` : '') +
            `<ul style="list-style: none; padding: 0; margin: 0; font-size: 0.75rem; color: #9ca3af; line-height: 1.6;">` +
            voci.map(([icona, etichetta, testo], i) => `<li style="margin-bottom: ${i < voci.length - 1 ? 12 : 0}px;"><i class="fas ${icona}" style="color: #e5c158; margin-right: 6px; width: 14px;"></i><strong style="color: #ffffff;">${etichetta}</strong> ${testo}</li>`).join('') + `</ul>`;
        const _strategia = (perche, come, risultato, extra = '') =>
            _boxStrategia(perche[0], _testoStrategia(perche[1]), 'oro') +
            _boxStrategia(come[0], _elencoStrategia(come[1], come[2])) +
            _boxStrategia(risultato[0], _testoStrategia(risultato[1]), 'oro') + extra;

        const databaseStrategie = {
            'quickpass': {
                titolo: "IL PASSAPAROLA CHE TI PORTA NUOVE PERSONE",
                testo: _strategia(
                    ['Come funziona', 'Chi ti apprezza (un cliente, un follower, un collega) ti porta un amico. L\'amico riceve l\'offerta che hai scelto e la usa con un codice personale. Quando la usa davvero e tu lo confermi, chi te l\'ha portato ottiene quello che hai deciso. Puoi regalare qualsiasi cosa: un prodotto, un servizio, un accesso, un\'esperienza, un vantaggio.'],
                    ['Passo per passo', 'Tu rispondi a quattro domande; il resto è automatico:', [
                        ['fa-share-nodes', 'Come si diffonde:', 'dalla tua tag chiunque crea il suo link personale e lo manda con un clic (WhatsApp, Telegram, SMS, email, QR…). Tu puoi pubblicare il tuo link dove vuoi: storia, bio, post, newsletter.'],
                        ['fa-gift', 'L\'amico che arriva:', 'apre il link, vede chi gli fa il regalo e riceve l\'offerta con un codice personale, diverso per ogni persona anche se il link lo aprono in migliaia.'],
                        ['fa-circle-check', 'Quando si conferma:', 'di persona inquadri il QR dell\'amico; online l\'amico ti indica il suo codice quando ordina, prenota o lo richiede, e tu lo scrivi nella cassa. Ogni codice vale una volta sola.'],
                        ['fa-trophy', 'Chi porta un amico:', 'ottiene quello che hai deciso solo a utilizzo confermato, ogni 1, 3 o 5 amici secondo la tua scelta. Paghi solo quando arriva davvero qualcuno.']
                    ]],
                    ['Cosa ottieni', 'Persone nuove già ben disposte, perché arrivano su consiglio di qualcuno di cui si fidano, e numeri chiari: link creati, offerte richieste, offerte usate. Per ottenere il massimo: un\'offerta concreta e facile da immaginare («una consulenza di 30 minuti» convince più di un generico vantaggio); quello che ottiene chi ti porta un amico in proporzione a quanto vale per te una persona nuova; «ogni amico» per partire, «ogni 3 o 5» per premi di valore più alto; numero massimo di offerte e fine campagna per tenere tutto sotto controllo.'],
                    _boxStrategia('Idee da adattare', _elencoStrategia('Ogni attività è diversa: prendi spunto e scrivi la tua.', [
                        ['fa-gift', 'Da offrire all\'amico:', 'un prodotto in omaggio · una consulenza introduttiva · accesso a un contenuto esclusivo · un\'esperienza riservata · una guida o una risorsa digitale · uno sconto sul primo acquisto · un bonus di benvenuto.'],
                        ['fa-trophy', 'Per chi ti porta un amico:', 'un servizio omaggio · un contenuto in anteprima · un accesso VIP · un buono · uno sconto sul prossimo acquisto · un regalo a sorpresa.']
                    ]))
                )
            },
            'review': {
                titolo: "LA REPUTAZIONE CHE CRESCE",
                testo: _strategia(
                    ['Le recensioni scelgono per te', 'Prima di contattarti, la maggior parte delle persone legge cosa scrivono gli altri su Google. Il momento migliore per chiedere una recensione è subito dopo un\'esperienza riuscita; ed è lo stesso momento in cui un cliente deluso ha bisogno di essere ascoltato.'],
                    ['Come funziona', 'Lo Scudo Reputazione chiede al cliente un voto da 1 a 5 stelle e lo accompagna nel modo giusto:', [
                        ['fa-star', '4 o 5 stelle:', 'lo invita a pubblicare la recensione su Google con un clic, quando l\'entusiasmo è al massimo.'],
                        ['fa-comment-dots', 'Da 1 a 3 stelle:', 'gli offre prima un canale diretto con te (WhatsApp o email) per risolvere il problema, lasciandogli sempre la libertà di recensire pubblicamente.'],
                        ['fa-qrcode', 'Dove proporlo:', 'QR sul tavolo o in cassa, nel messaggio di ringraziamento dopo il servizio, sullo scontrino.']
                    ]],
                    ['Cosa ottieni', 'Più recensioni positive, raccolte con costanza, e meno clienti persi in silenzio: un problema risolto in privato diventa spesso un cliente fedele. Nel rispetto delle regole di Google, ogni cliente può sempre lasciare la sua recensione pubblica.']
                )
            },
            'lead': {
                titolo: "LA MACCHINA DEI CONTATTI",
                testo: _strategia(
                    ['Chi ti visita, oggi se ne va', 'La maggior parte di chi apre la tua tag se ne va senza lasciare traccia. Il Vasetto trattiene chi è interessato: nome e recapito arrivano a te, in un elenco che appartiene solo a te.'],
                    ['Dai un motivo per lasciare il contatto', 'Le persone lasciano un recapito quando ricevono qualcosa in cambio. Scrivi nel titolo del Vasetto un vantaggio concreto:', [
                        ['fa-store', 'Locali e negozi:', '«Lascia il tuo numero: ti avvisiamo per primo di serate e novità.»'],
                        ['fa-briefcase', 'Professionisti:', '«Ricevi la guida gratuita» oppure «Prenota una prima consulenza senza impegno.»'],
                        ['fa-cog', 'La regola:', 'il vantaggio deve valere più del gesto di lasciare il proprio contatto.']
                    ]],
                    ['Cosa ottieni', 'Un elenco di persone interessate da ricontattare quando vuoi, senza pagare pubblicità per raggiungerle di nuovo. Il modulo chiede al visitatore, con una casella facoltativa, se accetta di ricevere offerte: in Contatti ricevuti vedi chi ha detto sì. A chi non ha spuntato la casella scrivi solo per ciò che hai promesso nel titolo.'],
                    _boxStrategia('<i class="fas fa-inbox" style="margin-right: 6px;"></i>Dove trovi i tuoi contatti', _testoStrategia('Ogni contatto arriva in <strong style="color: #ffffff;">Dashboard → Contatti ricevuti</strong>. Un numero verde accanto a Contatti ricevuti ti segnala i nuovi; da lì li chiami, scrivi su WhatsApp o via email con un clic e li segni come richiamati.'), 'verde')
                )
            },
            'status': {
                titolo: "LA TUA DISPONIBILITÀ, IN TEMPO REALE",
                testo: _strategia(
                    ['Posso contattarti adesso?', 'È la domanda di chiunque apra la tua tag. Il Live Status risponde al primo sguardo e indirizza il cliente verso il canale giusto, nel momento giusto.'],
                    ['Come usarlo', 'Aggiorna il semaforo quando cambia la tua giornata e aggiungi il pulsante d\'azione più adatto:', [
                        ['fa-circle', 'Verde, disponibile:', '«Online ora: scrivimi su WhatsApp.» I contatti arrivano quando puoi rispondere subito.'],
                        ['fa-circle-half-stroke', 'Giallo, occupato:', '«In appuntamento fino alle 16: lasciami un messaggio.» Il cliente sa cosa aspettarsi.'],
                        ['fa-circle-xmark', 'Rosso, non disponibile:', '«Agenda completa fino a lunedì.» Comunichi che il tuo tempo è richiesto, senza perdere il contatto.']
                    ]],
                    ['Cosa ottieni', 'Meno contatti persi per una risposta arrivata tardi, meno interruzioni nei momenti sbagliati e un\'immagine sempre aggiornata. Se anche i partner della tua Cerchia di Fiducia usano myquicktag, chi passa da te a loro trova subito anche la loro disponibilità.']
                )
            },
            'flash': {
                titolo: "L'ANNUNCIO IN PRIMO PIANO",
                testo: _strategia(
                    ['Le notizie importanti si perdono', 'Tra post e storie, un avviso importante passa inosservato. L\'annuncio flash mette un messaggio breve in evidenza sulla tua tag per 24 ore: lo vede chiunque la apra, poi scompare da solo.'],
                    ['Come usarlo', 'Brevi, concreti, con un\'informazione utile subito:', [
                        ['fa-clock', 'Disponibilità dell\'ultimo minuto:', '«Si è liberato un tavolo per 4 stasera alle 21.»'],
                        ['fa-bullhorn', 'Novità:', '«Il nuovo menu d\'autunno è online» oppure «Webinar gratuito oggi alle 18.»'],
                        ['fa-circle-info', 'Avvisi di servizio:', '«Oggi chiudiamo alle 18.» Eviti attese e malintesi.']
                    ]],
                    ['Cosa ottieni', 'Riempi i vuoti dell\'ultimo minuto e informi i clienti quando conta, senza pubblicità. Più è raro, più viene letto: usalo solo per notizie vere e tempestive. Per vendere con pagamento diretto usa l\'Acquisto Istantaneo.']
                )
            },
            'shop': {
                titolo: "LA VENDITA A TEMPO",
                testo: _strategia(
                    ['Da «ci penso» a «lo prendo»', 'Tra l\'interesse e l\'acquisto c\'è spesso un rinvio, e un rinvio è quasi sempre una vendita persa. L\'offerta a tempo presenta un\'offerta con una scadenza visibile e un pulsante che porta direttamente al pagamento.'],
                    ['Come costruire un\'offerta che converte', 'Il timer funziona solo con un\'offerta chiara e realmente limitata:', [
                        ['fa-gift', 'Prodotti:', '«Box degustazione per due a 39 €, solo fino a domenica.»'],
                        ['fa-briefcase', 'Servizi:', '«Pacchetto di 3 sessioni a prezzo di lancio, iscrizioni aperte fino al 30.»'],
                        ['fa-credit-card', 'Pagamento senza passaggi:', 'il link deve aprire direttamente il pagamento (Stripe, PayPal o il carrello del tuo negozio online).']
                    ]],
                    ['Cosa ottieni', 'Più acquisti conclusi subito e incassi tracciabili. La scadenza deve essere reale: un timer che riparte da capo o un\'offerta sempre «in scadenza» fa perdere fiducia ed è vietata dalle norme sulle pratiche commerciali.']
                )
            },
            'video': {
                titolo: "IL VIDEO CHE CONVINCE",
                testo: _strategia(
                    ['Un minuto vale più di mille parole', 'Un video racconta chi sei, come lavori e perché sceglierti meglio di qualsiasi testo. Lo Smart Video Vault lo presenta a tutto schermo dentro la tua tag, senza mandare il cliente su un social dove ogni distrazione è a un clic.'],
                    ['Cosa mostrare', 'Breve e autentico funziona meglio di lungo e patinato:', [
                        ['fa-user', 'Presentazione:', '60-90 secondi, tu che parli in camera o il tuo locale.'],
                        ['fa-play', 'In azione:', 'una dimostrazione, un prima e dopo, un piatto preparato.'],
                        ['fa-comments', 'Testimonianze:', 'un cliente soddisfatto convince più di qualsiasi slogan.']
                    ]],
                    ['Cosa ottieni', 'Fiducia e decisione nello stesso momento: sotto il video c\'è il tuo pulsante d\'azione, pronto quando il cliente è più convinto. Scrivi sul pulsante il verbo dell\'azione: «Prenota la tua prova», «Scopri il menu».']
                )
            },
            'action': {
                titolo: "L'AZIONE PRIORITARIA",
                testo: _strategia(
                    ['Una scelta chiara vende di più', 'Quando le opzioni sono tante, il cliente rimanda. L\'Azione Rapida mette in evidenza l\'unica azione che conta di più per te: chiamare, scrivere, prenotare, raggiungerti.'],
                    ['Dove posizionarla', 'Scegli in base a ciò che vuoi ottenere:', [
                        ['fa-thumbtack', 'In copertina:', 'visibile appena si apre la tag, sotto il tuo nome. Per le azioni immediate: «Chiama ora», «Prenota un tavolo», «Portami qui».'],
                        ['fa-layer-group', 'Nell\'Action Center:', 'dopo che il cliente ha scoperto i tuoi contenuti, per concludere: «Richiedi un preventivo», «Acquista».'],
                        ['fa-pen', 'Il testo del pulsante:', 'un verbo e un beneficio, in 3-4 parole.']
                    ]],
                    ['Cosa ottieni', 'Ogni passaggio in meno è un cliente in più che arriva fino in fondo. Collega il pulsante a un\'azione diretta (un messaggio WhatsApp già scritto, la tua agenda online, la chiamata): con un solo clic il cliente è in contatto con te.']
                )
            },
            'partners': {
                titolo: "LA CERCHIA DI FIDUCIA",
                testo: _strategia(
                    ['Il consiglio giusto, da te', 'Quando un cliente ha bisogno di un servizio che non offri, lo cercherà comunque altrove. Con la Cerchia di Fiducia sei tu a indicargli professionisti e attività di cui ti fidi, che a loro volta consigliano te.'],
                    ['Esempi di cerchie', 'Collega attività complementari, che servono gli stessi clienti senza farsi concorrenza:', [
                        ['fa-dumbbell', 'Benessere:', 'palestra, nutrizionista, fisioterapista.'],
                        ['fa-camera', 'Eventi e casa:', 'fotografo, fiorista, location, arredatore.'],
                        ['fa-scale-balanced', 'Professioni:', 'commercialista, avvocato, consulente del lavoro.']
                    ]],
                    ['Cosa ottieni', 'Ogni partner che ti inserisce nella sua tag ti presenta ai suoi clienti, con la sua fiducia come garanzia: contatti che arrivano già ben disposti, senza costi pubblicitari. Proponi lo scambio ai partner con cui collabori già: è la reciprocità che fa crescere la cerchia.']
                )
            }
        };

  // 1. Funzione per le INFO BASE
function mostraInsight(titolo, htmlContent, event) {
    if(event) { event.preventDefault(); event.stopPropagation(); }

    const titleEl = document.getElementById('insight-title');
    const contentEl = document.getElementById('insight-content');
    const insightDrawer = document.getElementById('drawer-insight');

    if (titleEl && contentEl && insightDrawer) {
        titleEl.innerHTML = '<i class="fas fa-info-circle" style="color: #e5c158; margin-right: 8px;"></i>' + titolo;
        contentEl.innerHTML = htmlContent;

        insightDrawer.style.zIndex = "10000"; 
        insightDrawer.style.pointerEvents = "auto";
        setTimeout(() => { insightDrawer.classList.add('open'); }, 10);

        if (window.location.hash !== '#insight') {
            history.pushState(null, "", "#insight");
        }
    }
}

// 2. Funzione per le STRATEGIE PREMIUM
function apriStrategia(idFeature, event) {
    if(event) { event.preventDefault(); event.stopPropagation(); }
    const dati = databaseStrategie[idFeature];
    
    if(dati) {
        const titleEl = document.getElementById('strategia-title');
        const contentEl = document.getElementById('strategia-content');
        const strategiaDrawer = document.getElementById('drawer-strategia');

        if (titleEl && contentEl && strategiaDrawer) {
            titleEl.innerHTML = '<i class="fas fa-bolt" style="color: #e5c158; margin-right: 8px;"></i>' + dati.titolo;
            contentEl.innerHTML = dati.testo;

            // FIX: Nasconde il tasto "Sblocca" se la funzione è gratis (Cerchia di Fiducia)
            const bannerSblocco = strategiaDrawer.lastElementChild;
            if(bannerSblocco) {
                // Niente invito a sbloccare per chi ha già tutto (piano Gold) o per le funzioni gratuite
                bannerSblocco.style.display = (idFeature === 'partners' || userPlan === 'GOLD') ? 'none' : 'block';
            }

            strategiaDrawer.style.zIndex = "10000"; 
            strategiaDrawer.style.pointerEvents = "auto";
            setTimeout(() => { strategiaDrawer.classList.add('open'); }, 10);

            if (window.location.hash !== '#strategia') {
                history.pushState(null, "", "#strategia");
            }
        } else {
             alert("ERRORE CRITICO: L'HTML del cassetto 'drawer-strategia' non è stato trovato.");
        }
    }
}
        function chiudiInsight() {
            const insightDrawer = document.getElementById('drawer-insight');
            if (insightDrawer) insightDrawer.classList.remove('open');
            
            // Torna indietro nella cronologia senza far chiudere l'editor
            if (window.location.hash === '#insight') {
                history.back();
            }
        }
        function chiudiStrategia() {
    const strategiaDrawer = document.getElementById('drawer-strategia');
    if (strategiaDrawer) strategiaDrawer.classList.remove('open');
    
    // Torna indietro nella cronologia per il nuovo cassetto marketing
    if (window.location.hash === '#strategia') {
        history.back();
    }
}
        // ==========================================
// FUNZIONI MANCANTI GALLERIA (Fix Errore Caricamento)
// ==========================================
function disegnaGrigliaGalleria() {
    const hiddenField = document.getElementById('field-gallery-data');
    const grid = document.getElementById('gallery-preview-grid');
    if (!hiddenField || !grid) return;
    
    let arrayAttuale = [];
    try { arrayAttuale = JSON.parse(hiddenField.value || '[]'); } catch(e) {}
    
    grid.innerHTML = '';
    arrayAttuale.forEach((url, i) => {
        grid.innerHTML += `
        <div style="position:relative; aspect-ratio:1/1; border-radius:8px; overflow:hidden; border: 1px solid rgba(255,255,255,0.1);">
            <img src="${url}" style="width:100%; height:100%; object-fit:cover;">
            <div style="position:absolute; top:4px; right:4px; background:rgba(0,0,0,0.7); width:24px; height:24px; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer;" onclick="rimuoviFotoGalleria(${i})">
                <i class="fas fa-trash" style="color:#ff4444; font-size:0.7rem;"></i>
            </div>
        </div>`;
    });
}

function rimuoviFotoGalleria(index) {
    const hiddenField = document.getElementById('field-gallery-data');
    let arrayAttuale = [];
    try { arrayAttuale = JSON.parse(hiddenField.value || '[]'); } catch(e) {}
    arrayAttuale.splice(index, 1);
    if(hiddenField) hiddenField.value = JSON.stringify(arrayAttuale);
    disegnaGrigliaGalleria();
    aggiornaAnteprimaLive(); 
    eseguiAutoSaveInvisibile();
}

// ==========================================
// MOTORE POPUP CUSTOM BLINDATO (Creato via JS)
// ==========================================
// ==========================================
// MOTORE POPUP CUSTOM BLINDATO (Dinamico per Premium e Gold)
// ==========================================
function mostraPopupPremium(titolo, messaggio, livello = 'GOLD') {
    let overlay = document.getElementById('premium-alert-overlay');
    
    // Scegliamo il colore in base al piano richiesto
    const coloreAccento = (livello === 'PREMIUM') ? '#10b981' : '#d4af37';
    const ombraAccento = (livello === 'PREMIUM') ? 'rgba(16, 185, 129, 0.4)' : 'rgba(212, 175, 55, 0.4)';

    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'premium-alert-overlay';
        document.body.appendChild(overlay);
    } else {
        document.body.appendChild(overlay); 
    }

    overlay.style.cssText = 'display: flex !important; position: fixed !important; top: 0 !important; left: 0 !important; width: 100vw !important; height: 100vh !important; background: rgba(0, 0, 0, 0.92) !important; backdrop-filter: blur(2px) !important; z-index: 2147483647 !important; justify-content: center !important; align-items: center !important; padding: 20px !important; box-sizing: border-box !important; opacity: 0; transition: opacity 0.3s ease; pointer-events: auto !important;';
    
    overlay.innerHTML = `
        <div style="background: #15151a !important; border: 2px solid ${coloreAccento} !important; border-radius: 24px !important; padding: 32px 24px !important; text-align: center !important; width: 100% !important; max-width: 340px !important; box-shadow: 0 25px 60px rgba(0,0,0,0.9) !important; transform: scale(0.95); transition: transform 0.3s ease; box-sizing: border-box !important; position: relative !important;">
            <button onclick="chiudiPremiumAlert()" style="position: absolute !important; top: 15px !important; right: 15px !important; background: rgba(255,255,255,0.1) !important; border: none !important; color: #fff !important; width: 32px !important; height: 32px !important; border-radius: 50% !important; font-size: 1.2rem !important; cursor: pointer !important; display: flex !important; align-items: center !important; justify-content: center !important; z-index: 10 !important; outline: none !important;">&times;</button>
            <i class="fas fa-lock" style="font-size: 2.5rem !important; color: ${coloreAccento} !important; margin-bottom: 20px !important; filter: drop-shadow(0 0 10px ${ombraAccento}) !important;"></i>
            <h3 style="color: #fff !important; font-size: 1.05rem !important; font-weight: 600 !important; margin-bottom: 12px !important; letter-spacing: 2px !important; text-transform: uppercase !important; font-family: 'Inter', sans-serif !important; margin-top:0 !important;">${titolo}</h3>
            <p style="color: #a0a0a5 !important; font-size: 0.9rem !important; font-weight: 300 !important; line-height: 1.6 !important; margin-bottom: 28px !important; font-family: 'Inter', sans-serif !important;">${messaggio}</p>
            <button onclick="confermaPremiumAlert()" style="width: 100% !important; padding: 16px !important; background: ${coloreAccento} !important; border: none !important; border-radius: 12px !important; color: #000 !important; font-size: 0.85rem !important; font-weight: 700 !important; letter-spacing: 2px !important; cursor: pointer !important; text-transform: uppercase !important; outline: none !important;">GESTIONE PIANI</button>
        </div>
    `;

    setTimeout(() => {
        overlay.style.setProperty('opacity', '1', 'important');
        overlay.children[0].style.setProperty('transform', 'scale(1)', 'important');
    }, 10);
}
function chiudiPremiumAlert() {
    const overlay = document.getElementById('premium-alert-overlay');
    if (overlay) {
        overlay.style.setProperty('opacity', '0', 'important');
        if (overlay.children[0]) {
            overlay.children[0].style.setProperty('transform', 'scale(0.95)', 'important');
        }
        setTimeout(() => { 
            overlay.style.setProperty('display', 'none', 'important');
            overlay.style.setProperty('pointer-events', 'none', 'important');
        }, 300);
    }
}

function confermaPremiumAlert() {
    chiudiPremiumAlert(); 
    setTimeout(() => { apriDrawer('drawer-piani'); }, 300); 
}

// ============================================================
// QUICKGIFT (ex Quick Pass): CASSA NELL'EDITOR (PIN per i dipendenti, link della cassa, primi numeri) → api/quickpass.js
// ============================================================
async function caricaCassaQuickPass() {
    const box = document.getElementById('qp-cassa-contenuto');
    if (!box) return;
    if (statoUtente !== 'attivo') { box.textContent = "Disponibile dopo l'attivazione della tag."; return; }
    box.textContent = 'Caricamento…';
    let r = {};
    try {
        const risposta = await fetch('/api/quickpass', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ u: NOME_SISTEMA, azione: 'riepilogo' }) });
        r = await risposta.json();
    } catch (e) { r = {}; }
    if (!r.success) { box.textContent = r.error || 'Numeri non disponibili in questo momento.'; return; }
    const n = r.numeri || {};
    const cifra = (v, etichetta) => `<div style="flex: 1; text-align: center;"><div style="font-size: 1.2rem; color: #fff; font-weight: 600;">${v || 0}</div><div style="font-size: 0.6rem; color: rgba(255,255,255,0.5); letter-spacing: 1px;">${etichetta}</div></div>`;
    box.innerHTML = `
        <div style="display: flex; gap: 6px; margin: 4px 0 14px;">${cifra(n.inviti, 'LINK CREATI')}${cifra(n.pass_ritirati, 'OFFERTE RICHIESTE')}${cifra(n.pass_usati, 'OFFERTE USATE')}${cifra(n.premi_maturati, 'PREMI DATI')}</div>
        <div style="margin-bottom: 6px;">Di persona: inquadra con la fotocamera il QR che ti mostrano. Online: apri la cassa e scrivi il codice che ti hanno indicato. Se sei collegato come titolare confermi subito; i tuoi dipendenti usano il <strong style="color: #fff;">PIN di cassa</strong>.</div>
        <div style="display: flex; gap: 8px; margin: 10px 0 6px;">
            <input type="password" id="qp-pin-nuovo" inputmode="numeric" maxlength="6" placeholder="${r.pin_impostato ? 'PIN impostato ••••' : 'Nuovo PIN (4-6 cifre)'}" style="flex: 1; min-width: 0; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #fff; padding: 12px 14px; border-radius: 10px; font-size: 16px; outline: none;">
            <button type="button" onclick="salvaPinQuickPass()" style="background: #e5c158; color: #111; border: none; border-radius: 10px; padding: 0 16px; font-weight: 800; font-size: 0.7rem; letter-spacing: 1px; cursor: pointer;">SALVA PIN</button>
        </div>
        <div id="qp-pin-esito" style="font-size: 0.72rem; min-height: 1em; color: #9ca3af;">${r.pin_impostato ? 'PIN attivo. Scrivine uno nuovo per cambiarlo.' : 'Nessun PIN: per ora confermi solo tu.'}</div>
        <div style="font-size: 0.75rem; color: #9ca3af; line-height: 1.5; margin-top: 8px;">Il PIN dillo a voce ai tuoi dipendenti. Sul telefono o tablet della cassa basta inserirlo una volta: viene ricordato.</div>
        <button type="button" onclick="mostraQrCassa()" style="width: 100%; margin-top: 10px; padding: 12px; background: transparent; border: 1px solid rgba(229,193,88,0.4); color: #e5c158; border-radius: 10px; font-size: 0.72rem; font-weight: 700; letter-spacing: 1px; cursor: pointer;"><i class="fas fa-qrcode" style="margin-right: 6px;"></i>QR DELLA CASSA</button>
        <div id="qp-qr-cassa" style="display: none; text-align: center; margin-top: 12px;">
            <div style="display: inline-block; padding: 10px; background: #fff; border-radius: 12px;"><div id="qp-qr-cassa-codice"></div></div>
            <div style="font-size: 0.72rem; color: #9ca3af; margin-top: 8px; line-height: 1.45;">Fallo inquadrare al telefono o al tablet della cassa: si apre la cassa di myquicktag.</div>
        </div>
        <button type="button" onclick="window.open('/u/' + NOME_SISTEMA + '?cassa=1', '_blank')" style="width: 100%; margin-top: 8px; padding: 12px; background: transparent; border: 1px solid rgba(255,255,255,0.15); color: #fff; border-radius: 10px; font-size: 0.72rem; letter-spacing: 1px; cursor: pointer;">APRI LA CASSA</button>
        <div style="margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(229,193,88,0.2);">
            <div style="font-size: 0.7rem; color: #e5c158; font-weight: 700; letter-spacing: 1.5px;">PUBBLICA LA TUA OFFERTA</div>
            <div style="margin: 6px 0 10px;">Vuoi far arrivare l'offerta direttamente a chi ti segue? Pubblica questo link in una storia, nella bio, in un post o in una newsletter: chi lo apre riceve l'offerta con un codice personale. Qui nessuno ottiene un premio, perché a portarli sei tu.</div>
            <button type="button" onclick="condividiLinkRegalo()" style="width: 100%; padding: 12px; background: #e5c158; color: #111; border: none; border-radius: 10px; font-size: 0.72rem; font-weight: 800; letter-spacing: 1px; cursor: pointer;"><i class="fas fa-share-nodes" style="margin-right: 6px;"></i>PUBBLICA L'OFFERTA</button>
            <div style="font-size: 0.68rem; color: #9ca3af; margin-top: 8px; word-break: break-all;">${window.location.origin}/@${NOME_SISTEMA}?regalo=1</div>
        </div>`;
}

async function salvaPinQuickPass() {
    const campo = document.getElementById('qp-pin-nuovo');
    const esito = document.getElementById('qp-pin-esito');
    const pin = (campo && campo.value || '').trim();
    if (!/^\d{4,6}$/.test(pin)) { esito.style.color = '#ef4444'; esito.textContent = 'Il PIN deve avere da 4 a 6 cifre.'; return; }
    let r = {};
    try {
        const risposta = await fetch('/api/quickpass', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ u: NOME_SISTEMA, azione: 'pin', pin }) });
        r = await risposta.json();
    } catch (e) { r = {}; }
    esito.style.color = r.success ? '#10b981' : '#ef4444';
    esito.textContent = r.success ? 'PIN salvato. Comunicalo solo ai tuoi dipendenti.' : (r.error || 'PIN non salvato, riprova.');
    if (r.success) campo.value = '';
}

// Pubblica la tua offerta (link del titolare: storia, bio, post): chi lo apre riceve l'offerta con un codice personale
function condividiLinkRegalo() {
    const link = `${window.location.origin}/@${NOME_SISTEMA}?regalo=1`;
    const testo = `Ho un'offerta per te: ${qpVal('field-qp-premio-b')}. La ricevi qui:`;
    if (navigator.share) navigator.share({ title: 'QuickGift', text: testo, url: link }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(`${testo} ${link}`).then(() => alert('Link copiato.'));
}

// QR della cassa: si mostra sullo schermo e lo inquadra il telefono o il tablet della cassa (nessun invio fuori da myquicktag)
function mostraQrCassa() {
    const box = document.getElementById('qp-qr-cassa'), el = document.getElementById('qp-qr-cassa-codice');
    if (!box || !el) return;
    const aperto = box.style.display !== 'none';
    box.style.display = aperto ? 'none' : 'block';
    if (!aperto && !el.dataset.fatto && typeof QRCode !== 'undefined') {
        el.dataset.fatto = '1';
        new QRCode(el, { text: `${window.location.origin}/u/${NOME_SISTEMA}?cassa=1`, width: 168, height: 168, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
    }
}


// ============================================================
// TORNA ALL'IDENTITY CONSOLE (dashboard dell'account) senza modificare la tag
// ============================================================
// Le modifiche non salvate restano solo su questo telefono (bozza locale): uscendo da qui si scartano,
// dopo una conferma, così al prossimo ingresso l'editor riparte dalla tag com'è davvero.
function tornaAMieTag() {
    if ((formModificato || modificheDaPubblicare) && !confirm('Uscire senza pubblicare?\n\nLe modifiche fatte adesso andranno perse. Per tenerle premi Annulla e poi Pubblica.')) return;
    try { localStorage.removeItem('mqt_draft_full_' + NOME_SISTEMA); } catch (e) {}
    window.onbeforeunload = null;
    window.location.href = '/dashboard.html';
}
function mostraPulsanteMieTag() {
    const conAccount = !!(window.mqtSessione && mqtSessione.haAccount());
    const pill = document.getElementById('btn-mie-tag');
    if (pill) pill.style.display = conAccount ? 'flex' : 'none';
    const freccia = document.getElementById('header-mie-tag');
    if (freccia) freccia.style.visibility = conAccount ? 'visible' : 'hidden';
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostraPulsanteMieTag); else mostraPulsanteMieTag();

// ============================================================
// QUICKGIFT IN QUATTRO DOMANDE (15/11/2026, wireframe del titolare; ex Quick Pass)
// ============================================================
// 1 cosa ottiene chi ti porta un amico (premio, field-qp-premio-a) · 2 cosa offri all'amico (regalo, field-qp-premio-b) ·
// 3 ogni quanti amici (field-qp-amici) · 4 dove si usa (field-qp-modo). Nessun esempio nei campi: le idee e le spiegazioni
// stanno nella STRATEGIA (databaseStrategie.quickpass). Riepilogo che si compila da solo; dopo l'attivazione in alto il
// riquadro "QuickGift è attivo" con cassa, numeri e link (caricaCassaQuickPass).
const qpVal = id => (document.getElementById(id)?.value || '').trim();
const qpEsc = t => String(t || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function qpAvvia() {
    qpAggiorna();
    const dichiarazione = document.getElementById('qp-dichiarazione'); if (dichiarazione) dichiarazione.checked = false; // mai già spuntata
    // Già attivo = tag attiva e QuickGift con le risposte salvate: si mostra il riquadro con cassa e link
    const attivo = statoUtente === 'attivo' && !!(qpVal('field-qp-premio-a') && qpVal('field-qp-premio-b'));
    const box = document.getElementById('qp-attivo'); if (box) box.style.display = attivo ? 'block' : 'none';
    if (attivo) caricaCassaQuickPass();
    const area = document.getElementById('qp-wizard'); if (area) area.scrollTop = 0;
    const avanti = document.getElementById('qp-avanti');
    if (avanti) avanti.textContent = statoUtente !== 'attivo' ? 'APPLICA' : (attivo ? 'SALVA LE MODIFICHE' : 'ATTIVA QUICKGIFT');
}
function qpAggiorna() { qpSoglie(); qpMostraModo(); qpFrase(); }

// Riepilogo: le quattro risposte in una frase. Le risposte mancanti restano come "spazi da compilare".
function qpFrase() {
    const box = document.getElementById('qp-frase'); if (!box) return;
    const vuoto = '<span style="color: rgba(255,255,255,0.35); border-bottom: 1px dashed rgba(255,255,255,0.3);">…</span>';
    const offerta = qpVal('field-qp-premio-b'), ottiene = qpVal('field-qp-premio-a');
    const n = parseInt(qpVal('field-qp-amici'), 10) || 1;
    const dove = { negozio: 'di persona', online: 'online', entrambi: 'di persona o online' }[qpVal('field-qp-modo') || 'negozio'];
    const cosa = ottiene ? `<strong style="color: #e5c158;">${qpEsc(ottiene)}</strong>` : vuoto;
    box.innerHTML = `<div style="font-size: 0.6rem; color: #e5c158; letter-spacing: 2px; font-weight: 700; margin-bottom: 4px;">RIEPILOGO</div>
        ${n > 1 ? `Chi ti porta ${n} amici ottiene ${cosa}, e così ogni ${n} amici.` : `Chi ti porta un amico ottiene ${cosa}.`}
        L'amico riceve ${offerta ? `<strong style="color: #fff;">${qpEsc(offerta)}</strong>` : vuoto} e lo usa ${dove}.`;
}

// Ogni quanti amici: 1 · 3 · 5, più il valore salvato se è un altro (es. 2)
function qpSoglie() {
    const box = document.getElementById('qp-soglie'); if (!box) return;
    const attuale = parseInt(qpVal('field-qp-amici'), 10) || 1;
    const valori = [...new Set([1, 3, 5, attuale])].sort((x, y) => x - y);
    box.innerHTML = valori.map(v => {
        const s = v === attuale;
        return `<button type="button" class="qp-soglia" data-amici="${v}" style="flex: 1; padding: 9px 4px; border-radius: 12px; cursor: pointer; border: 1px solid ${s ? '#e5c158' : 'rgba(255,255,255,0.15)'}; background: ${s ? 'rgba(229,193,88,0.1)' : 'transparent'}; color: ${s ? '#e5c158' : '#e5e7eb'}; line-height: 1.25;"><div style="font-size: 0.62rem; letter-spacing: 1px;">OGNI</div><div style="font-size: 1.05rem; font-weight: 700;">${v}</div><div style="font-size: 0.72rem;">${v === 1 ? 'amico' : 'amici'}</div></button>`;
    }).join('');
    const nota = document.getElementById('qp-soglia-nota');
    if (nota) nota.innerHTML = qpAvvisoSenzaTetto();
}

// Avviso (non un blocco), dentro "Altre impostazioni": premio a ogni amico e nessun numero massimo → nessun tetto
function qpAvvisoSenzaTetto() {
    if ((parseInt(qpVal('field-qp-amici'), 10) || 1) !== 1 || parseInt(qpVal('field-qp-limite'), 10) > 0) return '';
    return `<div class="qp-avviso-tetto" style="margin-top: 12px; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(245,158,11,0.4); background: rgba(245,158,11,0.08); color: #fcd34d; font-size: 0.72rem; line-height: 1.45;"><i class="fas fa-triangle-exclamation" style="margin-right: 6px;"></i>Con «ogni amico» e senza numero massimo, chi ti porta amici ottiene qualcosa per ognuno, senza un tetto.</div>`;
}

// Dove si usa il regalo: evidenzia la scelta e mostra il recapito per l'uso online (precompilato con quelli della tag)
function qpMostraModo() {
    const modo = qpVal('field-qp-modo') || 'negozio';
    document.querySelectorAll('#qp-modi .qp-modo').forEach(b => {
        const s = b.dataset.modo === modo;
        b.style.borderColor = s ? '#e5c158' : 'rgba(255,255,255,0.15)';
        b.style.background = s ? 'rgba(229,193,88,0.1)' : 'transparent';
        b.style.color = s ? '#e5c158' : '#e5e7eb';
    });
    const box = document.getElementById('qp-contatto-box');
    if (box) box.style.display = modo === 'negozio' ? 'none' : 'block';
}
function qpImpostaModo(modo) {
    const campo = document.getElementById('field-qp-modo');
    if (campo) { campo.value = modo; campo.dispatchEvent(new Event('change', { bubbles: true })); }
    qpMostraModo(); qpFrase();
}

// Salva: controlla che ci sia tutto e porta al campo mancante
function qpAvanti() {
    const manca = (id, testo) => { alert(testo); const c = document.getElementById(id); if (c) { c.scrollIntoView({ block: 'center' }); c.focus(); } };
    if (!qpVal('field-qp-premio-a')) return manca('field-qp-premio-a', 'Rispondi alla domanda 1: cosa ottiene chi ti porta un amico? Ti servono idee? Guarda la STRATEGIA.');
    if (!qpVal('field-qp-premio-b')) return manca('field-qp-premio-b', 'Rispondi alla domanda 2: cosa offri all\'amico che arriva? Ti servono idee? Guarda la STRATEGIA.');
    const link = qpVal('field-qp-contatto');
    if (qpVal('field-qp-modo') !== 'negozio' && link && (link.includes('@') || /\s/.test(link) || !/[a-z]{2,}\.[a-z]{2,}/i.test(link))) return manca('field-qp-contatto', 'Il link dove si usa l\'offerta non sembra un indirizzo web (es. www.tuosito.it). Correggilo o lascialo vuoto.');
    // Dichiarazione del titolare (termini, punto 6): QuickGift si salva solo se il titolare conferma di essere il promotore
    if (!document.getElementById('qp-dichiarazione')?.checked) return manca('qp-dichiarazione', 'Per attivare QuickGift conferma che offerta e premio sono decisi e garantiti da te e rispettano le norme sulle promozioni.');
    // Tag attiva → si pubblica subito (un solo clic); tag in prenotazione → resta nella bozza fino all'attivazione
    if (statoUtente === 'attivo') salvaEDirigi('pubblica'); else chiudiSenzaSalvare();
}

// La frase e l'avviso si aggiornano mentre si scrive
document.addEventListener('input', e => {
    const id = e.target && e.target.id;
    if (id === 'field-qp-premio-a' || id === 'field-qp-premio-b') qpFrase();
    if (id === 'field-qp-limite') qpSoglie();
    if (['field-sottotitolo', 'field-qa-label', 'field-qa-url', 'field-tel1', 'field-tel2', 'field-email'].includes(id)) aggiornaCopertinaAnteprima();
    if (['field-bio', 'field-sottotitolo', 'field-tel1', 'field-tel2', 'field-email', 'field-avatar-url'].includes(id)) aggiornaGuida();
});
document.addEventListener('change', e => { if (e.target && e.target.id === 'field-qa-tipo') aggiornaCopertinaAnteprima(); });
// Musicisti: sotto il link, quali piattaforme suonano dentro la tag
function aggiornaAiutoBrano() { const a = document.getElementById('qa-aiuto-brano'); if (a) a.hidden = document.getElementById('field-qa-tipo')?.value !== 'demo'; }
document.addEventListener('change', e => { if (e.target && e.target.id === 'field-qa-tipo') aggiornaAiutoBrano(); });

document.addEventListener('click', e => {
    const modo = e.target.closest && e.target.closest('#qp-modi .qp-modo');
    if (modo) { qpImpostaModo(modo.dataset.modo); return; }
    const soglia = e.target.closest && e.target.closest('#qp-soglie .qp-soglia');
    if (soglia) {
        const campo = document.getElementById('field-qp-amici');
        if (campo) { campo.value = soglia.dataset.amici; campo.dispatchEvent(new Event('change', { bubbles: true })); }
        qpSoglie(); qpFrase();
    }
});

// AVVISO SUL NUMERO DI TELEFONO (21/11/2026): al clic su un campo del telefono si ricorda che il numero è pubblico
document.addEventListener('focusin', e => {
    const id = e.target && e.target.id;
    if (id !== 'field-tel1' && id !== 'field-tel2') return;
    const avviso = document.getElementById('avviso-telefono');
    if (avviso) avviso.style.display = 'block';
});


// ============================================================
// LISTINO PREZZI E PAGAMENTI NELL'EDITOR (10/12/2026, piano PREMIUM e GOLD)
// ============================================================
// Il server rimette in ordine tutto (lib/pagamenti.js); qui le stesse regole servono per l'anteprima.
const MAX_VOCI_LISTINO = 40;
function rigaListinoEditor(v = {}) {
    const riga = document.createElement('div');
    riga.className = 'pl-voce';
    const campo = (cls, ph, max, val, etichetta) => {
        const i = document.createElement('input');
        i.type = 'text'; i.className = 'pl-input ' + cls; i.placeholder = ph; i.maxLength = max; i.value = val || '';
        i.setAttribute('aria-label', etichetta);
        i.addEventListener('input', () => aggiornaAnteprimaLive());
        return i;
    };
    riga.appendChild(campo('pl-nome', 'Servizio o prodotto (es. Taglio uomo)', 60, v.nome, 'Nome della voce'));
    const sotto = document.createElement('div');
    sotto.className = 'pl-voce-sotto';
    sotto.appendChild(campo('pl-durata', 'Durata', 20, v.durata, 'Durata'));
    sotto.appendChild(campo('pl-prezzo', 'Prezzo', 20, v.prezzo, 'Prezzo'));
    const via = document.createElement('button');
    via.type = 'button'; via.className = 'pl-togli'; via.setAttribute('aria-label', 'Togli questa voce');
    via.innerHTML = '<i class="fas fa-times"></i>';
    via.onclick = () => {
        riga.remove();
        if (!document.querySelector('#listino-righe .pl-voce')) disegnaListinoEditor([]);
        aggiornaBottoneListino(); aggiornaAnteprimaLive(); eseguiAutoSaveInvisibile();
    };
    sotto.appendChild(via);
    riga.appendChild(sotto);
    if (v.nota) riga.dataset.nota = String(v.nota).slice(0, 80); // la nota (facoltativa) si conserva
    return riga;
}
function aggiornaBottoneListino() {
    const n = document.querySelectorAll('#listino-righe .pl-voce').length;
    const b = document.getElementById('listino-aggiungi');
    if (b) b.hidden = n >= MAX_VOCI_LISTINO;
}
function disegnaListinoEditor(voci) {
    const box = document.getElementById('listino-righe');
    if (!box) return;
    box.querySelectorAll('.pl-voce').forEach(r => r.remove());
    const lucchetto = box.querySelector('.premium-lock-overlay');
    const lista = Array.isArray(voci) && voci.length ? voci.slice(0, MAX_VOCI_LISTINO) : [{}];
    lista.forEach(v => box.insertBefore(rigaListinoEditor(v), lucchetto));
    aggiornaBottoneListino();
}
function aggiungiVoceListino() {
    const box = document.getElementById('listino-righe');
    if (!box || box.querySelectorAll('.pl-voce').length >= MAX_VOCI_LISTINO) return;
    const riga = rigaListinoEditor();
    box.insertBefore(riga, box.querySelector('.premium-lock-overlay'));
    aggiornaBottoneListino();
    riga.querySelector('.pl-nome')?.focus();
}
function escListino(t) { return String(t || '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }
function leggiListinoEditor() {
    const titolo = document.getElementById('field-listino-titolo')?.value.trim() || '';
    const voci = Array.from(document.querySelectorAll('#listino-righe .pl-voce')).map(r => {
        const v = { nome: r.querySelector('.pl-nome')?.value.trim() || '', durata: r.querySelector('.pl-durata')?.value.trim() || '', prezzo: r.querySelector('.pl-prezzo')?.value.trim() || '' };
        if (r.dataset.nota) v.nota = r.dataset.nota;
        if (!v.durata) delete v.durata;
        return v;
    }).filter(v => v.nome);
    return titolo && voci.length ? { titolo, voci } : voci;
}
function caricaListinoEditor(valore) {
    let voci = [];
    try { voci = typeof valore === 'string' ? JSON.parse(valore || '[]') : (valore || []); } catch (e) {}
    const t = document.getElementById('field-listino-titolo');
    if (t) t.value = (!Array.isArray(voci) && voci && voci.titolo) || '';
    if (voci && !Array.isArray(voci)) voci = voci.voci;
    disegnaListinoEditor(Array.isArray(voci) ? voci : []);
}
function ibanPulito(v) { return String(v || '').replace(/[\s-]+/g, '').toUpperCase(); }
function ibanValido(v) { return /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(ibanPulito(v)); }
function controllaIbanEditor() {
    const c = document.getElementById('field-pag-iban'), a = document.getElementById('pag-iban-avviso');
    if (c && a) a.hidden = !c.value.trim() || ibanValido(c.value);
}
function leggiPagamentiEditor() {
    const val = k => document.getElementById('field-pag-' + k)?.value.trim() || '';
    const out = {};
    ['intestatario', 'iban', 'paypal', 'satispay', 'revolut'].forEach(k => { if (val(k)) out[k] = val(k); });
    return out;
}
// Per l'anteprima: come la salverà il server (IBAN in ordine, link con https://)
function pagamentiPerAnteprima() {
    const p = leggiPagamentiEditor(), out = {};
    if (ibanValido(p.iban)) { out.iban = ibanPulito(p.iban); out.intestatario = p.intestatario || ''; }
    const domini = { paypal: /(^|\.)paypal\.(me|com)$/, satispay: /(^|\.)satispay\.com$/, revolut: /(^|\.)revolut\.(me|com)$/ };
    Object.keys(domini).forEach(k => {
        if (!p[k]) return;
        try {
            const u = new URL(/^https?:\/\//i.test(p[k]) ? p[k] : 'https://' + p[k]);
            if (domini[k].test(u.hostname.toLowerCase().replace(/^www\./, ''))) { u.protocol = 'https:'; out[k] = u.toString(); }
        } catch (e) {}
    });
    return out;
}
function caricaPagamentiEditor(valore) {
    let p = {};
    try { p = typeof valore === 'string' ? JSON.parse(valore || '{}') : (valore || {}); } catch (e) {}
    if (!p || typeof p !== 'object' || Array.isArray(p)) p = {};
    ['intestatario', 'iban', 'paypal', 'satispay', 'revolut'].forEach(k => {
        const c = document.getElementById('field-pag-' + k);
        if (!c) return;
        c.value = k === 'iban' && p.iban && ibanValido(p.iban) ? ibanPulito(p.iban).replace(/(.{4})/g, '$1 ').trim() : (p[k] || '');
    });
    controllaIbanEditor();
}
document.addEventListener('input', e => {
    if (e.target && e.target.id === 'field-listino-titolo') aggiornaAnteprimaLive();
    if (e.target && e.target.id === 'field-pag-iban') controllaIbanEditor();
    if (e.target && /^field-pag-/.test(e.target.id || '')) aggiornaAnteprimaLive();
});
document.addEventListener('DOMContentLoaded', () => { if (!document.querySelector('#listino-righe .pl-voce')) disegnaListinoEditor([]); });

// Messaggio breve nell'anteprima (es. «IBAN copiato»): usa la pillola di toast-applica e poi ne rimette il testo
function avvisoAnteprima(testo) {
    const t = document.getElementById('toast-applica');
    if (!t) return;
    if (t.dataset.testoOriginale === undefined) t.dataset.testoOriginale = t.innerHTML;
    t.textContent = testo;
    t.style.opacity = '1'; t.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(window._toastApplicaTimer);
    window._toastApplicaTimer = setTimeout(() => {
        t.style.opacity = '0'; t.style.transform = 'translateX(-50%) translateY(20px)';
        setTimeout(() => { t.innerHTML = t.dataset.testoOriginale; }, 350);
    }, 1800);
}
