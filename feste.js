// ============================================================
// TOCCO DELLE FESTE (01/12/2026, idea del titolare): Broccato di luce, Filigrana, Notte d'inverno
// ============================================================
// Sfondo animato DENTRO la cornice della tag, sotto i contenuti, nel colore dello stile scelto (oro, rosa, smeraldo,
// titanio…). Con la forma "divider" il rombo del nome diventa un ornamento che pulsa e sulla linea passa una scia di luce.
// Solo grafica vettoriale disegnata al momento (canvas + SVG): niente immagini da scaricare.
// Si ferma quando la pagina non è visibile; per chi riduce le animazioni resta un'immagine ferma.
// Il titolare lo sceglie in Modifica la tag → Colori e stile (campo tocco_feste); si vede solo nel periodo (PERIODI),
// poi si spegne da solo. Uso: mqtFeste.applica(contenitore, tocco) — avvia se il tocco è del periodo, altrimenti ferma.
// (Nel file restano i disegni delle proposte scartate il 01/12 — cristalli, boutique, inciso — non selezionabili.)
(function () {
    const ridotte = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tela = null, ctx = null, giro = 0, tema = '', W = 0, H = 0, dpr = 1, cose = [], t0 = 0, cont = null;
    let colore = [229, 193, 88], chiaro = [255, 244, 214], sprite = {}, trama = null;
    const caso = (a, b) => a + Math.random() * (b - a);
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`;
    const mescola = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

    // Colore dello stile: --core-border della cornice (oro, rosa, smeraldo, titanio, bianco)
    function leggiColore() {
        const v = getComputedStyle(cont).getPropertyValue('--core-border').trim();
        const m = v.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
        colore = m ? [+m[1], +m[2], +m[3]] : [229, 193, 88];
        chiaro = mescola(colore, [255, 255, 255], 0.72);
    }

    // ---------- Disegni vettoriali ----------
    function cristallo(c, r, spessore) { // fiocco di ghiaccio geometrico a 6 bracci
        c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = spessore;
        for (let i = 0; i < 6; i++) {
            c.save(); c.rotate(i * Math.PI / 3);
            c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r);
            for (const [k, l] of [[0.32, 0.26], [0.55, 0.22], [0.76, 0.14]]) {
                c.moveTo(0, -r * k); c.lineTo(-r * l, -r * k - r * l * 0.9);
                c.moveTo(0, -r * k); c.lineTo(r * l, -r * k - r * l * 0.9);
            }
            c.moveTo(0, -r); c.lineTo(-r * 0.05, -r * 0.93); c.moveTo(0, -r); c.lineTo(r * 0.05, -r * 0.93);
            c.stroke(); c.restore();
        }
        c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; c.lineTo(Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16); } c.closePath(); c.stroke();
    }
    function spriteCristallo(r) { // pre-disegnato una volta, nitido e con un alone del colore dello stile
        const s = Math.ceil(r * 2 + 30), o = document.createElement('canvas'); o.width = o.height = s * dpr;
        const c = o.getContext('2d'); c.scale(dpr, dpr); c.translate(s / 2, s / 2);
        const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, rgba(chiaro, 1)); g.addColorStop(0.5, rgba(colore, 1)); g.addColorStop(1, rgba(chiaro, 0.9));
        c.strokeStyle = g; c.shadowColor = rgba(colore, 0.9); c.shadowBlur = 8; cristallo(c, r, 1.3);
        c.shadowBlur = 0; c.strokeStyle = rgba([255, 255, 255], 0.55); cristallo(c, r, 0.5);
        return { img: o, s };
    }
    function scintilla(x, y, r, a) { // stella a 4 punte con alone
        ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); g.addColorStop(0, rgba([255, 255, 255], 0.55 * a)); g.addColorStop(0.3, rgba(colore, 0.25 * a)); g.addColorStop(1, rgba(colore, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, 6.283); ctx.fill();
        ctx.fillStyle = rgba([255, 255, 255], 0.95 * a);
        for (const rot of [0, Math.PI / 2]) { ctx.save(); ctx.rotate(rot); ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.08, 0, 0, r); ctx.quadraticCurveTo(-r * 0.08, 0, 0, -r); ctx.fill(); ctx.restore(); }
        ctx.restore();
    }
    function pallina(x, y, r, t, fase) { // pallina metallica nel colore dello stile, con riflesso che si muove
        const scuro = mescola(colore, [0, 0, 0], 0.72);
        const dx = Math.sin(t * 0.6 + fase) * r * 0.12;
        const g = ctx.createRadialGradient(x - r * 0.35 + dx, y - r * 0.4, r * 0.05, x, y, r);
        g.addColorStop(0, rgba([255, 255, 255], 0.95)); g.addColorStop(0.12, rgba(chiaro, 1)); g.addColorStop(0.45, rgba(colore, 1)); g.addColorStop(1, rgba(scuro, 1));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
        // bordo di luce e fascia decorativa incisa
        ctx.strokeStyle = rgba(chiaro, 0.35); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r - 0.5, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.clip();
        ctx.strokeStyle = rgba(chiaro, 0.45); ctx.lineWidth = 0.8;
        for (const k of [-0.08, 0.08]) { ctx.beginPath(); ctx.ellipse(x, y + r * k, r, r * 0.16, 0, 0, Math.PI); ctx.stroke(); }
        for (let i = -3; i <= 3; i++) { ctx.fillStyle = rgba(chiaro, 0.6); ctx.beginPath(); ctx.arc(x + i * r * 0.26, y + r * 0.13 * Math.cos(i * 0.45), 1.1, 0, 6.283); ctx.fill(); }
        ctx.restore();
        // cappuccio
        const cg = ctx.createLinearGradient(x - r * 0.18, 0, x + r * 0.18, 0); cg.addColorStop(0, rgba(scuro, 1)); cg.addColorStop(0.5, rgba(chiaro, 1)); cg.addColorStop(1, rgba(scuro, 1));
        ctx.fillStyle = cg; ctx.fillRect(x - r * 0.17, y - r - r * 0.16, r * 0.34, r * 0.2);
        ctx.strokeStyle = rgba(chiaro, 0.8); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y - r - r * 0.2, r * 0.07, 0, 6.283); ctx.stroke();
    }
    function preparaTrama() { // motivo goffrato a piccoli fiocchi, ripetuto
        const p = 92, o = document.createElement('canvas'); o.width = o.height = p * dpr;
        const c = o.getContext('2d'); c.scale(dpr, dpr); c.strokeStyle = rgba(chiaro, 1);
        c.save(); c.translate(p / 2, p / 2); cristallo(c, 11, 0.7); c.restore();
        for (const [x, y] of [[0, 0], [p, 0], [0, p], [p, p]]) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = rgba(chiaro, 1); c.fillRect(-1.1, -1.1, 2.2, 2.2); c.restore(); }
        trama = ctx.createPattern(o, 'repeat'); if (trama.setTransform) trama.setTransform(new DOMMatrix().scale(1 / dpr));
    }

    // ---------- CRISTALLO INCISO: un solo grande fiocco molato dietro la foto ----------
    function spriteInciso(r) {
        const s = Math.ceil(r * 2 + 20), o = document.createElement('canvas'); o.width = o.height = s * dpr;
        const c = o.getContext('2d'); c.scale(dpr, dpr); c.translate(s / 2, s / 2);
        const disegno = (sp) => { cristallo(c, r, sp); c.save(); c.rotate(Math.PI / 6); cristallo(c, r * 0.5, sp * 0.8); c.restore();
            for (const k of [0.28, 0.62]) { c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3; c.lineTo(Math.sin(a) * r * k, -Math.cos(a) * r * k); } c.stroke(); } };
        c.save(); c.translate(0.9, 0.9); c.strokeStyle = 'rgba(0,0,0,0.85)'; disegno(1.4); c.restore(); // ombra dell'incisione
        const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, rgba(chiaro, 1)); g.addColorStop(0.5, rgba(colore, 1)); g.addColorStop(1, rgba(chiaro, 1));
        c.strokeStyle = g; disegno(1.1);
        return { img: o, s };
    }
    // ---------- FILIGRANA: volute sottili agli angoli che si disegnano e poi brillano ----------
    function bezier(p0, p1, p2, p3, n) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t;
        out.push([u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0], u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]]); } return out; }
    function tracciato(seg) { let pts = []; for (let i = 0; i < seg.length; i++) { const b = bezier(...seg[i], 26); pts = pts.concat(i ? b.slice(1) : b); } return pts; }
    function preparaFiligrana() {
        const base = [ // un angolo (in alto a sinistra), in unità della sua misura; la metà speculare si ottiene scambiando x e y
            [[[0.05, 0.05], [0.30, 0.03], [0.55, 0.07], [0.80, 0.035]], [[0.80, 0.035], [0.90, 0.02], [0.92, 0.11], [0.85, 0.12]], [[0.85, 0.12], [0.80, 0.125], [0.80, 0.075], [0.835, 0.08]]],
            [[[0.07, 0.07], [0.27, 0.12], [0.34, 0.31], [0.23, 0.37]], [[0.23, 0.37], [0.14, 0.42], [0.10, 0.30], [0.18, 0.275]], [[0.18, 0.275], [0.23, 0.26], [0.26, 0.32], [0.215, 0.335]]],
            [[[0.30, 0.10], [0.40, 0.04], [0.49, 0.12], [0.43, 0.185]], [[0.43, 0.185], [0.37, 0.21], [0.32, 0.16], [0.30, 0.10]]]
        ];
        const linee = [];
        // angolare classico: lati con ricciolo (e speculare), una foglia per lato, un piccolo rombo nell'angolo
        for (const seg of [base[0], base[2]]) { const pts = tracciato(seg); linee.push(pts); linee.push(pts.map(([x, y]) => [y, x])); }
        linee.push([[0.10, 0.155], [0.155, 0.10], [0.21, 0.155], [0.155, 0.21], [0.10, 0.155]]);
        let tot = 0; const conLunghezza = linee.map(pts => { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]); tot += l; return { pts, l }; });
        return { linee: conLunghezza, tot, punti: [[0.155, 0.155], [0.55, 0.095], [0.095, 0.55], [0.24, 0.24]] };
    }
    function disegnaAngolo(fl, S, quota, luce) { // quota: quanta parte del disegno è già tracciata (0-1); luce: posizione del punto luminoso o -1
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, rgba(chiaro, 0.95)); g.addColorStop(0.6, rgba(colore, 0.9)); g.addColorStop(1, rgba(colore, 0.4));
        ctx.strokeStyle = g; ctx.lineWidth = 1.1; ctx.shadowColor = rgba(colore, 0.8); ctx.shadowBlur = 5;
        let budget = quota * fl.tot, fatto = 0, pLuce = null;
        for (const { pts, l } of fl.linee) {
            if (budget <= 0) break;
            ctx.beginPath(); ctx.moveTo(pts[0][0] * S, pts[0][1] * S); let usato = 0;
            for (let i = 1; i < pts.length; i++) {
                const d = Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]);
                if (luce >= 0 && !pLuce && fatto + usato + d >= luce * fl.tot) pLuce = [pts[i][0] * S, pts[i][1] * S];
                if (usato + d > budget) break; usato += d; ctx.lineTo(pts[i][0] * S, pts[i][1] * S);
            }
            ctx.stroke(); budget -= l; fatto += l;
        }
        ctx.shadowBlur = 0;
        if (quota >= 1) for (const [x, y] of fl.punti) { ctx.fillStyle = rgba(chiaro, 0.9); ctx.beginPath(); ctx.arc(x * S, y * S, 1.5, 0, 6.283); ctx.fill(); }
        ctx.restore();
        return pLuce;
    }

    // ---------- NOTTE D'INVERNO: pini a linee sottili, stelle e una slitta che passa ----------
    function pino(c, x, base, h, w) { // abete stilizzato a tre balze, solo contorno
        c.beginPath();
        const balze = [[1, 0.42], [0.72, 0.62], [0.46, 0.82]];
        for (const [k, lw] of balze) { const top = base - h * k, low = base - h * (k - 0.42); c.moveTo(x - w * lw / 2, low); c.lineTo(x, top); c.lineTo(x + w * lw / 2, low); }
        c.moveTo(x, base); c.lineTo(x, base - h * 0.12); c.stroke();
    }
    function spritePini() {
        const o = document.createElement('canvas'); o.width = Math.round(W * dpr); o.height = Math.round(H * dpr);
        const c = o.getContext('2d'); c.scale(dpr, dpr); c.lineJoin = 'round'; c.lineCap = 'round';
        // Pini bianchi (01/12/2026, scelta del titolare): neve sui rami; solo l'alone leggero prende il colore dello stile
        const BIANCO = [255, 255, 255];
        const g = c.createLinearGradient(0, H * 0.75, 0, H); g.addColorStop(0, rgba(BIANCO, 0.95)); g.addColorStop(1, rgba(BIANCO, 0.45));
        // fila dietro, più bassa e tenue (centro libero: lì c'è ESPLORA TAG)
        c.strokeStyle = rgba(BIANCO, 0.3); c.lineWidth = 0.8;
        for (const [x, h] of [[0.08, 0.08], [0.22, 0.1], [0.8, 0.085], [0.93, 0.095]]) pino(c, x * W, H - 14, h * H, h * H * 0.62);
        // fila davanti
        c.strokeStyle = g; c.lineWidth = 1.15; c.shadowColor = rgba(colore, 0.55); c.shadowBlur = 5;
        for (const [x, h] of [[0.0, 0.12], [0.15, 0.17], [0.28, 0.1], [0.86, 0.14], [0.99, 0.11]]) pino(c, x * W, H - 8, h * H, h * H * 0.62);
        // linea di neve
        c.shadowBlur = 0; c.strokeStyle = rgba(BIANCO, 0.4); c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, H - 8); c.quadraticCurveTo(W / 2, H - 16, W, H - 8); c.stroke();
        return o;
    }
    function slitta(x, y, k, a) { // renne e slitta in silhouette, a linee
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = a; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = rgba(chiaro, 1); ctx.fillStyle = rgba(chiaro, 1); ctx.lineWidth = 1.4; ctx.shadowColor = rgba(colore, 0.9); ctx.shadowBlur = 6;
        const renna = (dx) => { ctx.beginPath(); ctx.ellipse(dx, 0, 6, 2.6, -0.1, 0, 6.283); ctx.fill();
            ctx.beginPath(); ctx.moveTo(dx + 5, -1.5); ctx.lineTo(dx + 8.5, -5); ctx.stroke(); // collo
            ctx.beginPath(); ctx.arc(dx + 9.5, -5.8, 1.6, 0, 6.283); ctx.fill(); // testa
            ctx.beginPath(); ctx.moveTo(dx + 9, -7); ctx.lineTo(dx + 8, -11); ctx.moveTo(dx + 8.5, -9); ctx.lineTo(dx + 6.5, -10.5); ctx.moveTo(dx + 10, -7); ctx.lineTo(dx + 11.5, -10.5); ctx.stroke(); // corna
            ctx.beginPath(); ctx.moveTo(dx - 4, 2); ctx.lineTo(dx - 7, 6); ctx.moveTo(dx - 2, 2); ctx.lineTo(dx - 1, 6.5); ctx.moveTo(dx + 3, 2); ctx.lineTo(dx + 6, 5.5); ctx.moveTo(dx + 4.5, 1.5); ctx.lineTo(dx + 8, 4); ctx.stroke(); }; // zampe al galoppo
        renna(28); renna(12);
        ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-6, 1); ctx.lineTo(18, -1); ctx.stroke(); // redini
        ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-20, 4, -8, 4); ctx.lineTo(-4, 1); ctx.lineTo(-8, -3); ctx.closePath(); ctx.fill(); // slitta
        ctx.beginPath(); ctx.moveTo(-25, 7); ctx.quadraticCurveTo(-14, 9, -3, 6); ctx.quadraticCurveTo(0, 5, -1, 2); ctx.stroke(); // pattino
        ctx.restore();
    }

    // I cristalli grandi stanno sui lati (la colonna centrale è di nome, testi e pulsanti), i piccoli ovunque
    function latoCristallo(r, i) {
        if (r < 30) return caso(0.1, 0.9) * W;
        return (i % 2 ? caso(0.72, 0.98) : caso(0.02, 0.28)) * W;
    }
    // ---------- Scene ----------
    function prepara() {
        cose = []; sprite = {};
        if (tema === 'cristalli') {
            const misure = [74, 56, 46, 38, 30, 24, 20];
            misure.forEach((r, i) => { sprite[r] = spriteCristallo(r); cose.push({ r, x: latoCristallo(r, i), y: caso(0, 1) * H, v: 3 + (80 - r) * 0.06, rot: caso(0, 6.28), vr: caso(-0.05, 0.05), o: 0.12 + (r / 74) * 0.22, f: caso(0, 20), per: caso(6, 11) }); });
        }
        if (tema === 'boutique') {
            cose = [{ x: 0.2, l: 0.13, r: 25, f: 0 }, { x: 0.8, l: 0.21, r: 31, f: 2.1 }, { x: 0.58, l: 0.07, r: 17, f: 4.2 }].map(b => ({ ...b, x: b.x * W, l: b.l * H, sc: caso(0, 9) }));
            for (let i = 0; i < 22; i++) cose.push({ p: 1, x: caso(0, W), y: caso(0, H), r: caso(0.4, 1.1), f: caso(0, 6.28), v: caso(2, 5) });
        }
        if (tema === 'broccato') preparaTrama();
        if (tema === 'inciso') { const r = Math.min(W * 0.46, H * 0.3); sprite.inciso = spriteInciso(r); }
        if (tema === 'filigrana') { sprite.fil = preparaFiligrana(); sprite.inizio = -1; }
        if (tema === 'notte') { sprite.pini = spritePini(); sprite.scia = [];
            for (let i = 0; i < 26; i++) cose.push({ x: caso(0.04, 0.96) * W, y: caso(0.04, 0.55) * H, r: caso(0.4, 1.2), f: caso(0, 6.28), v: caso(0.6, 1.6) }); }
    }

    function disegna(dt, t) {
        ctx.clearRect(0, 0, W, H);
        disegnaNuovi(dt, t);
        if (tema === 'cristalli') {
            const alone = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, H * 0.6);
            alone.addColorStop(0, rgba(colore, 0.07)); alone.addColorStop(1, rgba(colore, 0)); ctx.fillStyle = alone; ctx.fillRect(0, 0, W, H);
            for (const c of cose) {
                c.y += c.v * dt; c.rot += c.vr * dt; if (c.y - c.r > H + 20) { c.y = -c.r - 20; c.x = latoCristallo(c.r, Math.round(caso(0, 6))); }
                const ciclo = ((t + c.f) % c.per) / c.per, impulso = Math.pow(Math.max(0, Math.sin(ciclo * Math.PI)), 14);
                const sp = sprite[c.r];
                ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.globalAlpha = Math.min(1, c.o + impulso * 0.55);
                ctx.drawImage(sp.img, -sp.s / 2, -sp.s / 2, sp.s, sp.s); ctx.restore();
                if (impulso > 0.02) scintilla(c.x, c.y, c.r * 0.38, impulso);
            }
        }
        if (tema === 'boutique') {
            const alone = ctx.createLinearGradient(0, 0, 0, H * 0.45); alone.addColorStop(0, rgba(colore, 0.08)); alone.addColorStop(1, rgba(colore, 0));
            ctx.fillStyle = alone; ctx.fillRect(0, 0, W, H * 0.45);
            for (const b of cose) {
                if (b.p) { b.y -= b.v * dt; if (b.y < -4) { b.y = H + 4; b.x = caso(0, W); } ctx.fillStyle = rgba(chiaro, 0.25 + 0.25 * Math.sin(t * 1.5 + b.f)); ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fill(); continue; }
                const ang = Math.sin(t * 0.7 + b.f) * 0.06, px = b.x, len = b.l, x = px + Math.sin(ang) * len, y = Math.cos(ang) * len;
                ctx.strokeStyle = rgba(chiaro, 0.35); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(x, y - b.r * 1.15); ctx.stroke();
                ctx.save(); ctx.translate(x, y); ctx.rotate(-ang); ctx.translate(-x, -y); pallina(x, y, b.r, t, b.f); ctx.restore();
                const ciclo = ((t + b.sc) % 7) / 7, imp = Math.pow(Math.max(0, Math.sin(ciclo * Math.PI)), 18);
                if (imp > 0.02) scintilla(x - b.r * 0.35, y - b.r * 0.4, b.r * 0.55, imp);
            }
        }
        if (tema === 'broccato') {
            ctx.save(); ctx.globalAlpha = 0.06; ctx.fillStyle = trama; ctx.fillRect(0, 0, W, H); ctx.restore();
            // lama di luce in diagonale che rivela il motivo, ogni 8 secondi
            const ciclo = (t % 9) / 9, pos = -0.3 + ciclo * 1.6, cx = pos * (W + H) * 0.6;
            const g = ctx.createLinearGradient(cx - 70, cx - 70, cx + 70, cx + 70);
            g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.save(); ctx.globalAlpha = 0.75; ctx.fillStyle = trama; ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'destination-in'; ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g2 = ctx.createLinearGradient(cx - 110, cx - 110, cx + 110, cx + 110);
            g2.addColorStop(0, rgba(colore, 0)); g2.addColorStop(0.5, rgba(colore, 0.09)); g2.addColorStop(1, rgba(colore, 0));
            ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H); ctx.restore();
        }
    }

    function disegnaNuovi(dt, t) {
        if (tema === 'inciso') {
            const sp = sprite.inciso, cx = W / 2, cy = H * 0.4, rot = t * 0.012;
            const ciclo = (t % 8) / 8, pos = -0.35 + ciclo * 1.7, bx = cx - W + pos * W * 2;
            const disegnaCristallo = (a) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.globalAlpha = a; ctx.drawImage(sp.img, -sp.s / 2, -sp.s / 2, sp.s, sp.s); ctx.restore(); };
            disegnaCristallo(0.075); // inciso, quasi invisibile
            const g = ctx.createLinearGradient(bx - 80, cy - 80, bx + 80, cy + 80);
            g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            const tmp = sprite.tmp || (sprite.tmp = document.createElement('canvas')); tmp.width = tela.width; tmp.height = tela.height;
            const c2 = tmp.getContext('2d'); c2.setTransform(dpr, 0, 0, dpr, 0, 0);
            c2.save(); c2.translate(cx, cy); c2.rotate(rot); c2.drawImage(sp.img, -sp.s / 2, -sp.s / 2, sp.s, sp.s); c2.restore();
            c2.globalCompositeOperation = 'destination-in'; c2.fillStyle = g; c2.fillRect(0, 0, W, H);
            ctx.save(); ctx.globalAlpha = 0.9; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(tmp, 0, 0); ctx.restore(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            // riflessi a stella sulle punte toccate dalla luce
            const r = (sp.s - 20) / 2;
            for (let i = 0; i < 6; i++) { const a = rot + i * Math.PI / 3, px = cx + Math.sin(a) * r, py = cy - Math.cos(a) * r;
                const d = Math.abs((px - bx) + (py - cy)) / Math.SQRT2; if (d < 60) scintilla(px, py, 9, 1 - d / 60); }
            const d0 = Math.abs((cx - bx)) / Math.SQRT2; if (d0 < 70) scintilla(cx, cy, 14, (1 - d0 / 70) * 0.8);
        }
        if (tema === 'notte') {
            const alone = ctx.createLinearGradient(0, H * 0.7, 0, H); alone.addColorStop(0, rgba(colore, 0)); alone.addColorStop(1, rgba(colore, 0.08));
            ctx.fillStyle = alone; ctx.fillRect(0, H * 0.7, W, H * 0.3);
            for (const st of cose) { ctx.fillStyle = rgba(chiaro, 0.25 + 0.4 * Math.pow(Math.max(0, Math.sin(t * st.v + st.f)), 3)); ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 6.283); ctx.fill(); }
            ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sprite.pini, 0, 0); ctx.restore(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const cima = [0.15 * W, H - 8 - 0.17 * H], b = 0.5 + 0.5 * Math.sin(t * 1.6); scintilla(cima[0], cima[1] - 3, 7 + 3 * b, 0.55 + 0.45 * b);
            // la slitta: un passaggio ogni 15 secondi, da sinistra a destra, lungo un arco alto
            const ciclo = (t % 15) / 15;
            if (ciclo < 0.45) { const u = ciclo / 0.45, x = -60 + u * (W + 120), y = H * 0.2 - Math.sin(u * Math.PI) * H * 0.06;
                if (Math.random() < 0.7) sprite.scia.push({ x: x - 26, y: y + 6, v: 1 });
                slitta(x, y, 1.05, Math.min(1, Math.sin(u * Math.PI) * 3)); }
            for (const p of sprite.scia) { p.v -= dt * 0.7; p.y += dt * 6; if (p.v > 0) { ctx.fillStyle = rgba(chiaro, p.v * 0.8); ctx.beginPath(); ctx.arc(p.x, p.y, 0.6 + p.v, 0, 6.283); ctx.fill(); } }
            sprite.scia = sprite.scia.filter(p => p.v > 0);
        }
        if (tema === 'filigrana') {
            if (sprite.inizio < 0) sprite.inizio = t;
            const tt = t - sprite.inizio, quota = Math.min(1, tt / 3.2), S = Math.min(W * 0.36, 150);
            const ciclo = tt > 3.6 ? ((tt - 3.6) % 6) / 6 : -1, luce = ciclo >= 0 && ciclo < 0.55 ? ciclo / 0.55 : -1;
            const angoli = [[12, 12, 1, 1, 0.7], [W - 12, 12, -1, 1, 0.7], [12, H - 12, 1, -1, 1], [W - 12, H - 12, -1, -1, 1]]; // in alto più piccoli: lì ci sono i pulsanti
            for (const [x, y, sx, sy, k] of angoli) {
                ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
                const p = disegnaAngolo(sprite.fil, S * k, quota, luce);
                ctx.restore();
                if (p) scintilla(x + p[0] * sx, y + p[1] * sy, 7, Math.sin(luce * Math.PI));
            }
            const alone = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, H * 0.55);
            alone.addColorStop(0, rgba(colore, 0.05)); alone.addColorStop(1, rgba(colore, 0)); ctx.fillStyle = alone; ctx.fillRect(0, 0, W, H);
        }
    }

    // ---------- Ornamento del divider: il rombo diventa un cristallo che pulsa, sulla linea passa la luce ----------
    const ORNAMENTO = '<svg viewBox="-12 -12 24 24" width="24" height="24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round">' +
        [0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})"><path d="M0 0V-10M0-4l-3-3M0-4l3-3M0-7l-2-2M0-7l2-2"/></g>`).join('') + '</g><circle r="1.6" fill="currentColor"/></svg>';
    function stile() {
        if (document.getElementById('mqt-feste-stile')) return;
        const s = document.createElement('style'); s.id = 'mqt-feste-stile';
        s.textContent = `
#profile-content.feste-on[data-layout="divider"] .username-capsule-wrapper::before { content: '' !important; }
.feste-ornamento { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 4; color: var(--core-border, #e5c158); line-height: 0; pointer-events: none; animation: festeOrn 3.2s ease-in-out infinite; }
.nome-corto > .feste-ornamento { top: auto; bottom: -5px; transform: translateX(-50%); }
@keyframes festeOrn { 0%,100% { filter: drop-shadow(0 0 1px currentColor); opacity: .85; } 50% { filter: drop-shadow(0 0 7px currentColor) drop-shadow(0 0 2px #fff); opacity: 1; } }
.feste-ornamento svg { animation: festeGira 24s linear infinite; } @keyframes festeGira { to { transform: rotate(360deg); } }
.feste-scia { position: absolute; left: 0; width: 100%; height: 3px; top: 50%; transform: translateY(-50%); z-index: 2; pointer-events: none; overflow: hidden; }
.nome-corto > .feste-scia { top: auto; bottom: 5px; transform: none; }
.feste-scia::before { content: ''; position: absolute; top: 0; left: -30%; width: 30%; height: 100%; background: radial-gradient(ellipse at center, #fff 0%, var(--core-border, #e5c158) 35%, transparent 70%); animation: festeScia 5s ease-in-out infinite; }
@keyframes festeScia { 0% { left: -30%; } 45%,100% { left: 100%; } }
@media (prefers-reduced-motion: reduce) { .feste-ornamento, .feste-ornamento svg, .feste-scia::before { animation: none; } }`;
        document.head.appendChild(s);
    }
    function decoraDivider() {
        const w = cont.querySelector('.username-capsule-wrapper'); if (!w) return;
        stile(); cont.classList.add('feste-on');
        const o = document.createElement('span'); o.className = 'feste-ornamento'; o.innerHTML = ORNAMENTO; w.appendChild(o);
        const s = document.createElement('span'); s.className = 'feste-scia'; w.appendChild(s);
    }

    function misura() {
        if (!tela) return;
        const r = cont.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
        tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        leggiColore(); prepara();
    }
    let avvioMs = 0; // il tempo delle animazioni parte dall'apertura (02/12/2026): riflesso e slitta arrivano nei primi secondi
    function anima(ora) {
        if (!avvioMs) avvioMs = ora;
        const dt = Math.min(0.05, (ora - (t0 || ora)) / 1000); t0 = ora;
        if (!document.hidden) disegna(dt, (ora - avvioMs) / 1000 + 0.5);
        giro = requestAnimationFrame(anima);
    }

    window.mqtFeste = {
        TEMI: { broccato: 'Broccato di luce', filigrana: 'Filigrana', notte: 'Notte d\'inverno' },
        // Periodi (mese-giorno, ora italiana). Capodanno ed Epifania si aggiungeranno qui con i loro temi.
        PERIODI: [{ nome: 'Natale', dal: '12-01', al: '12-26', temi: ['broccato', 'filigrana', 'notte'] }],
        oggi: function () { return window.__mqtOggi || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); },
        periodo: function () { const md = this.oggi().slice(5); return this.PERIODI.find(p => md >= p.dal && md <= p.al) || null; },
        attivo: function (tocco) { const p = this.periodo(); return !!(p && p.temi.includes(tocco)); },
        applica: function (contenitore, tocco) { if (this.attivo(tocco)) this.avvia(contenitore, tocco); else this.ferma(); },
        avvia: function (contenitore, nuovoTema) {
            this.ferma();
            if (!contenitore || !this.TEMI[nuovoTema]) return;
            cont = contenitore; tema = nuovoTema;
            tela = document.createElement('canvas'); tela.id = 'mqt-feste'; tela.setAttribute('aria-hidden', 'true');
            tela.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; z-index:-1; pointer-events:none;';
            cont.insertBefore(tela, cont.firstChild); ctx = tela.getContext('2d');
            misura(); window.addEventListener('resize', misura);
            if (cont.getAttribute('data-layout') === 'divider') decoraDivider();
            if (ridotte) { disegna(0, 3); return; }
            t0 = 0; avvioMs = 0; giro = requestAnimationFrame(anima);
        },
        ferma: function () {
            cancelAnimationFrame(giro); window.removeEventListener('resize', misura);
            if (tela) tela.remove(); tela = null; ctx = null; cose = []; tema = '';
            if (cont) { cont.classList.remove('feste-on'); cont.querySelectorAll('.feste-ornamento, .feste-scia').forEach(e => e.remove()); }
        }
    };
})();
