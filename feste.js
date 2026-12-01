// ============================================================
// TOCCO DELLE FESTE (01/12/2026, idea del titolare) — BOZZA DA SCEGLIERE, NON ANCORA COLLEGATA ALLA TAG
// ============================================================
// Uno sfondo discreto e animato DENTRO la cornice della tag, sotto i contenuti: colori, nome, testi e pulsanti
// restano quelli dello stile scelto (black luxury). Solo una tela (canvas) leggera, niente immagini da scaricare.
// - Si ferma quando la pagina non è visibile e, per chi ha chiesto al telefono di ridurre le animazioni, resta ferma.
// - Uso: mqtFeste.avvia(document.getElementById('profile-content'), 'neve' | 'luci' | 'bokeh')
//        mqtFeste.ferma()
(function () {
    const ORO = [229, 193, 88], AMBRA = [255, 176, 92], CALDO = [255, 236, 200];
    const ridotte = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tela = null, ctx = null, giro = 0, tema = '', W = 0, H = 0, dpr = 1, cose = [], t0 = 0;
    const caso = (a, b) => a + Math.random() * (b - a);
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    function misura() {
        if (!tela) return;
        const r = tela.parentElement.getBoundingClientRect();
        dpr = Math.min(2, window.devicePixelRatio || 1);
        W = r.width; H = r.height;
        tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        prepara();
    }

    // ---------- 1. NEVE DORATA: fiocchi minuscoli che scendono piano, oro e bianco caldo ----------
    function nuovoFiocco(inizio) {
        return { x: caso(0, W), y: inizio ? caso(0, H) : caso(-20, -4), r: caso(0.6, 2.1), v: caso(9, 22), o: caso(0.25, 0.75),
                 f: caso(0, 6.28), d: caso(6, 16), c: Math.random() < 0.6 ? ORO : CALDO };
    }
    // ---------- 2. FILO DI LUCI: un filo sottile lungo il bordo alto con lucine calde che brillano a turno ----------
    function preparaLuci() {
        const n = Math.max(9, Math.round(W / 34)), out = [];
        for (let i = 0; i < n; i++) {
            const x = 18 + (W - 36) * (i / (n - 1));
            out.push({ x, y: filo(x), c: [ORO, AMBRA, CALDO][i % 3], f: caso(0, 6.28), v: caso(0.8, 1.6) });
        }
        return out;
    }
    function filo(x) { // due festoni leggeri appesi al bordo
        const meta = W / 2, u = x < meta ? x / meta : (x - meta) / meta;
        return 74 + Math.sin(u * Math.PI) * 24; // sotto i pulsanti in alto (CONDIVIDI, ⋯), sopra la foto
    }
    // ---------- 3. BOKEH DORATO: grandi luci sfocate che salgono lentissime ----------
    function nuovaBolla(inizio) {
        return { x: caso(0, W), y: inizio ? caso(0, H) : H + caso(20, 80), r: caso(24, 70), v: caso(4, 10), o: caso(0.05, 0.14),
                 f: caso(0, 6.28), c: Math.random() < 0.7 ? ORO : AMBRA };
    }

    function prepara() {
        cose = [];
        if (tema === 'neve') for (let i = 0; i < Math.round(W * H / 5200); i++) cose.push(nuovoFiocco(true));
        if (tema === 'luci') cose = preparaLuci();
        if (tema === 'bokeh') { for (let i = 0; i < 12; i++) cose.push(nuovaBolla(true)); for (let i = 0; i < 14; i++) cose.push({ s: 1, ...nuovoFiocco(true), r: caso(0.5, 1.2), v: caso(3, 8) }); }
    }

    function disegna(dt, t) {
        ctx.clearRect(0, 0, W, H);
        if (tema === 'neve') {
            const alone = ctx.createLinearGradient(0, 0, 0, H * 0.35);
            alone.addColorStop(0, rgba(ORO, 0.06)); alone.addColorStop(1, rgba(ORO, 0));
            ctx.fillStyle = alone; ctx.fillRect(0, 0, W, H * 0.35);
            for (const p of cose) {
                p.y += p.v * dt; p.f += dt * 0.7;
                const x = p.x + Math.sin(p.f) * p.d;
                if (p.y > H + 6) Object.assign(p, nuovoFiocco(false));
                ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.fillStyle = rgba(p.c, p.o); ctx.fill();
            }
        }
        if (tema === 'luci') {
            ctx.beginPath(); ctx.moveTo(10, filo(10) - 2);
            for (let x = 10; x <= W - 10; x += 4) ctx.lineTo(x, filo(x) - 2);
            ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1; ctx.stroke();
            for (const l of cose) {
                const b = 0.55 + 0.45 * Math.sin(t * l.v + l.f);
                const g = ctx.createRadialGradient(l.x, l.y + 4, 0, l.x, l.y + 4, 22);
                g.addColorStop(0, rgba(l.c, 0.30 * b)); g.addColorStop(1, rgba(l.c, 0));
                ctx.fillStyle = g; ctx.fillRect(l.x - 22, l.y - 18, 44, 44);
                ctx.beginPath(); ctx.ellipse(l.x, l.y + 4, 2.6, 3.6, 0, 0, 6.283); ctx.fillStyle = rgba(l.c, 0.55 + 0.45 * b); ctx.fill();
            }
            // riflesso caldo che scende dal filo
            const alone = ctx.createLinearGradient(0, 60, 0, H * 0.35);
            alone.addColorStop(0, rgba(AMBRA, 0.05)); alone.addColorStop(1, rgba(AMBRA, 0));
            ctx.fillStyle = alone; ctx.fillRect(0, 0, W, H * 0.3);
        }
        if (tema === 'bokeh') {
            for (const p of cose) {
                if (p.s) { // scintille minuscole
                    p.y += p.v * dt; p.f += dt;
                    if (p.y > H + 4) Object.assign(p, { y: -4, x: caso(0, W) });
                    ctx.beginPath(); ctx.arc(p.x + Math.sin(p.f) * 6, p.y, p.r, 0, 6.283); ctx.fillStyle = rgba(CALDO, 0.35 + 0.25 * Math.sin(t * 2 + p.f)); ctx.fill();
                    continue;
                }
                p.y -= p.v * dt; p.f += dt * 0.25;
                if (p.y < -p.r - 10) Object.assign(p, nuovaBolla(false));
                const x = p.x + Math.sin(p.f) * 14;
                const g = ctx.createRadialGradient(x, p.y, p.r * 0.15, x, p.y, p.r);
                g.addColorStop(0, rgba(p.c, p.o)); g.addColorStop(0.7, rgba(p.c, p.o * 0.6)); g.addColorStop(1, rgba(p.c, 0));
                ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.fill();
            }
        }
    }

    function anima(ora) {
        const dt = Math.min(0.05, (ora - (t0 || ora)) / 1000); t0 = ora;
        if (!document.hidden) disegna(dt, ora / 1000);
        giro = requestAnimationFrame(anima);
    }

    window.mqtFeste = {
        TEMI: { neve: 'Neve dorata', luci: 'Filo di luci', bokeh: 'Luci dorate' },
        avvia: function (contenitore, nuovoTema) {
            this.ferma();
            if (!contenitore || !this.TEMI[nuovoTema]) return;
            tema = nuovoTema;
            tela = document.createElement('canvas');
            tela.id = 'mqt-feste'; tela.setAttribute('aria-hidden', 'true');
            // Dentro la cornice (che è un contesto di sovrapposizione): sopra lo sfondo, sotto tutti i contenuti
            tela.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; z-index:-1; pointer-events:none;';
            contenitore.insertBefore(tela, contenitore.firstChild);
            ctx = tela.getContext('2d');
            misura();
            window.addEventListener('resize', misura);
            if (ridotte) { disegna(0, 1); return; } // immagine ferma per chi riduce le animazioni
            t0 = 0; giro = requestAnimationFrame(anima);
        },
        ferma: function () {
            cancelAnimationFrame(giro); window.removeEventListener('resize', misura);
            if (tela) tela.remove(); tela = null; ctx = null; cose = []; tema = '';
        }
    };
})();
