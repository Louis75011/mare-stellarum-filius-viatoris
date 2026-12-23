"use strict";

/* The battle scene: arena in perspective, HUD, battle menu (items, orders, flee), results screen. */

function arenaPoly(c, pts, fill, stroke, lw) {
    const out = [];
    pts.forEach(p => { P(p[0], p[1], p[2] || 0); out.push(_x, _y); });
    c.beginPath(); c.moveTo(out[0], out[1]); for (let i = 2; i < out.length; i += 2) c.lineTo(out[i], out[i + 1]); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
function circlePts(x, y, r, n) { const a = []; for (let i = 0; i < (n || 28); i++) { const t = i / (n || 28) * Math.PI * 2; a.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } return a; }

function drawArena(c, A, t, seed) {
    drawSky(c, { ciel: A.ciel, etoiles: A === ARENES.espace || A === ARENES.epave }, t);
    const S = 80;
    for (let j = -1; j * S < AH + 40; j++) for (let i = 0; i * S < AW; i++) {
        const col = A.sol[(i + j + 2) % 2];
        arenaPoly(c, [[i * S, j * S], [(i + 1) * S, j * S], [(i + 1) * S, (j + 1) * S], [i * S, (j + 1) * S]], col);
    }
    // border: back wall and side walls
    groundBox(c, -70, -90, AW + 70, -12, 30, shade(A.bord, 1.25), shade(A.bord, 1.0), shade(A.bord, 0.7));
    groundBox(c, -70, -12, -14, AH + 20, 20, shade(A.bord, 1.3), shade(A.bord, 0.9), shade(A.bord, 0.7));
    groundBox(c, AW + 14, -12, AW + 70, AH + 20, 20, shade(A.bord, 1.3), shade(A.bord, 0.9), shade(A.bord, 0.7));
}
function arenaDeco(A, seed) {
    const out = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
        const x = 30 + (i + hash2(i, seed)) * (AW - 60) / n, y = -30 - hash2(i, seed + 7) * 24;
        out.push({ y, x, kind: A.deco, i });
    }
    [-1, 1].forEach((s, k) => { for (let j = 0; j < 2; j++) out.push({ y: 80 + j * 260 + hash2(j, k) * 40, x: s < 0 ? -34 : AW + 34, kind: A.deco, i: j + k * 3 }); });
    return out;
}
function drawDeco(c, d, t) {
    P(d.x, d.y, 0); const x = _x, y = _y, k = _k;
    c.save(); c.translate(x, y);
    ellShadow(c, 0, 0, 18 * k, 6 * k, 0.25);
    if (d.kind === 'arbres') { c.fillStyle = '#5a3a1e'; c.fillRect(-4 * k, -34 * k, 8 * k, 34 * k); c.fillStyle = shade('#2f7a34', 0.9 + 0.2 * hash2(d.i, 3)); c.beginPath(); c.arc(0, -46 * k, 20 * k, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.arc(-6 * k, -52 * k, 9 * k, 0, 7); c.fill(); }
    else if (d.kind === 'roches') { c.fillStyle = '#5a5058'; c.beginPath(); c.moveTo(-18 * k, 0); c.lineTo(-10 * k, -26 * k); c.lineTo(6 * k, -32 * k); c.lineTo(18 * k, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(-10 * k, -26 * k); c.lineTo(6 * k, -32 * k); c.lineTo(0, -8 * k); c.fill(); }
    else if (d.kind === 'briques') { c.fillStyle = '#4a5a4e'; c.fillRect(-16 * k, -34 * k, 32 * k, 34 * k); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; for (let r = 0; r < 4; r++) { c.beginPath(); c.moveTo(-16 * k, -r * 9 * k); c.lineTo(16 * k, -r * 9 * k); c.stroke(); } c.fillStyle = 'rgba(80,160,100,.3)'; c.fillRect(-16 * k, -34 * k, 32 * k, 4 * k); }
    else if (d.kind === 'colonnes') { c.fillStyle = '#d8ceb0'; c.fillRect(-9 * k, -52 * k, 18 * k, 52 * k); c.fillStyle = '#b8ae90'; c.fillRect(-13 * k, -56 * k, 26 * k, 6 * k); c.fillRect(-13 * k, -4 * k, 26 * k, 4 * k); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(2 * k, -50 * k, 4 * k, 46 * k); }
    else if (d.kind === 'machines') { c.fillStyle = '#5a6a88'; c.fillRect(-14 * k, -40 * k, 28 * k, 40 * k); c.fillStyle = '#2a3244'; c.fillRect(-10 * k, -34 * k, 20 * k, 12 * k); const on = (Math.floor(t * 2 + d.i) % 2) === 0; c.fillStyle = on ? '#6af0a0' : '#2a5a40'; c.fillRect(-8 * k, -16 * k, 5 * k, 5 * k); c.fillStyle = on ? '#f0d860' : '#5a5030'; c.fillRect(2 * k, -16 * k, 5 * k, 5 * k); }
    else { c.fillStyle = 'rgba(255,255,255,.65)'; const tw = 0.5 + 0.5 * Math.sin(t * 3 + d.i * 2); c.beginPath(); c.arc(0, -30 * k - (d.i % 3) * 8 * k, (1.5 + tw) * k, 0, 7); c.fill(); }
    c.restore();
}

function CombatScene(B) {
    const cfg = B.cfg;
    const A = ARENES[cfg.boss === 'cor_siderum' ? 'espace' : (cfg.arena in ARENES ? cfg.arena : 'prairie')];
    const isFinal = cfg.boss === 'cor_siderum';
    const decos = arenaDeco(A, 3 + (cfg.carte || '').length);
    let phase = 'fight', res = null, slow = 0, openedMenu = false, keyHandler = null, intro = 1.0, ringT = 0;
    const s = {
        B,
        enter() {
            audio.music(cfg.boss ? (isFinal ? 'finale' : 'boss') : 'combat');
            B.foes.forEach(f => { G.seen[f.sp] = 1; });
            keyHandler = (e) => {
                if (typeof SalleIntro !== 'undefined' && SalleIntro.active()) return;
                if (Game.top !== s || phase !== 'fight') return;
                const m = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
                if (m !== undefined) { const h = B.heroes[B.ctrl[0]]; if (h && techsOf(h.id)[m]) { h.sel = m; audio.sfx('curseur'); } }
                if (e.code === 'KeyB' || e.code === 'KeyM' || e.code === 'KeyI') s.openMenu();
            };
            window.addEventListener('keydown', keyHandler);
            Salle.firstGuide('combat');
        },
        leave() { if (keyHandler) window.removeEventListener('keydown', keyHandler); },
        resume() { audio.music(cfg.boss ? (isFinal ? 'finale' : 'boss') : 'combat'); },
        openMenu() {
            if (phase !== 'fight' || Game.top !== s) return;
            const opts_ = [{ label: 'Reprendre' }];
            opts_.push({ label: 'Objets', fn: () => s.itemMenu() });
            if (B.heroes.length > 1) opts_.push({ label: 'Ordres des compagnons', fn: () => s.orderMenu() });
            if (!cfg.boss) opts_.push({ label: 'Fuir le combat', fn: () => s.flee() });
            Game.push(Choice('Bataille', opts_, { w: 420 }));
        },
        itemMenu() {
            const ids = Object.keys(G.inv).filter(k => OBJETS[k] && OBJETS[k].type === 'conso' && invCount(k) > 0);
            if (!ids.length) { UI.toast('Aucun objet utilisable.'); return; }
            Game.push(Choice('Objets', ids.map(k => ({
                label: OBJETS[k].nom, sub: 'x' + invCount(k), fn: () => {
                    const o = OBJETS[k];
                    if (o.bataille || o.groupe) { const m = Combat.useItem(B, k, B.ctrl[0]); if (m) UI.toast(m); else audio.sfx('erreur'); return; }
                    Game.push(Choice('Sur qui ?', B.heroes.map((h, i) => ({ label: HEROES[h.id].nom + (h.ko ? ' (tombé)' : ''), sub: Math.round(h.hp) + '/' + h.hpMax, fn: () => { const m = Combat.useItem(B, k, i); if (m) UI.toast(m); else audio.sfx('erreur'); } })), { w: 420 }));
                }
            })), { w: 460 }));
        },
        orderMenu() {
            const allies = B.heroes.filter((h, i) => i !== B.ctrl[0] && i !== B.ctrl[1]);
            if (!allies.length) { UI.toast('Aucun compagnon à commander.'); return; }
            const TACT = { attaquer: 'Attaquer', defendre: 'Rester près du chef', soutien: 'Soutenir de loin' };
            Game.push(Choice('Ordres', allies.map(h => ({ label: HEROES[h.id].nom, sub: TACT[h.tact] || 'Attaquer', fn: () => { const ks = Object.keys(TACT); h.tact = ks[(ks.indexOf(h.tact) + 1) % ks.length]; G.H[h.id].tact = h.tact; UI.toast(HEROES[h.id].nom + ' : ' + TACT[h.tact]); } })), { w: 480 }));
        },
        flee() {
            if (cfg.boss) { UI.toast('On ne fuit pas devant un gardien.'); return; }
            B.heroes.forEach(h => { G.H[h.id].pv = Math.max(1, Math.round(h.hp)); G.H[h.id].ard = 0; });
            audio.sfx('esquive');
            cfg.done({ win: false, fled: true });
        },
        update(dt) {
            if (phase === 'fight') {
                intro = Math.max(0, intro - dt);
                // pad: Select opens the battle menu (Y is the swap button here)
                let sel = false; try { sel = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).some(gp => gp && gp.connected && gp.buttons[8] && gp.buttons[8].pressed); } catch (e) { sel = false; }
                if (sel && !s._selPrev) s.openMenu(); s._selPrev = sel;
                const inputs = [Inp.player(0), opts.coop ? Inp.player(1) : null];
                if (intro <= 0) Combat.step(B, dt * (slow > 0 ? 0.4 : 1), inputs);
                slow = Math.max(0, slow - dt);
                if (B.over) {
                    res = Combat.reward(B); phase = 'result';
                    audio.music(res.win ? 'victoire' : 'fin'); audio.sfx(res.win ? 'victoire' : 'defaite');
                    if (res.win) { G.stats.victoires = (G.stats.victoires || 0) + 1; }
                    persist();
                }
                Cam.shake = Math.max(0, Cam.shake - dt * 3);
            }
        },
        act(a) {
            if (phase === 'result') {
                if (a === 'ok') { audio.sfx('valide'); cfg.done(res); }
                return;
            }
        },
        click(p) { },
        draw(c) {
            const sh = Cam.shake > 0;
            c.save();
            if (sh) c.translate((Math.random() - 0.5) * Cam.shake * 12, (Math.random() - 0.5) * Cam.shake * 12);
            Cam.x = AW / 2; Cam.y = AH / 2 + 40; Cam.zoom = 1.05;
            drawArena(c, A, UI.t);
            // telegraphs on the ground
            B.tels.forEach(tl => {
                const f = 1 - Math.max(0, tl.t) / tl.T, col = tl.col || '#ff5a3a';
                const rgba = (a) => col.startsWith('#') ? 'rgba(' + parseInt(col.slice(1, 3), 16) + ',' + parseInt(col.slice(3, 5), 16) + ',' + parseInt(col.slice(5, 7), 16) + ',' + a + ')' : col;
                if (tl.type === 'circle') arenaPoly(c, circlePts(tl.x, tl.y, tl.r), rgba(0.12 + 0.35 * f), rgba(0.9), 2);
                else {
                    const nx = -Math.sin(tl.ang) * tl.r, ny = Math.cos(tl.ang) * tl.r, ex = Math.cos(tl.ang) * tl.len, ey = Math.sin(tl.ang) * tl.len;
                    arenaPoly(c, [[tl.x + nx, tl.y + ny], [tl.x + nx + ex, tl.y + ny + ey], [tl.x - nx + ex, tl.y - ny + ey], [tl.x - nx, tl.y - ny]], rgba(0.12 + 0.35 * f), rgba(0.9), 2);
                }
            });
            // effects on the ground
            B.fx.forEach(e => {
                if (e.k === 'ring') { const f = e.t / e.T; arenaPoly(c, circlePts(e.x, e.y, e.r * (1.2 - 0.4 * f), 32), null, e.col, 3 + 4 * f); }
                else if (e.k === 'beam') { const f = e.t / e.T; const nx = -Math.sin(e.ang) * e.w / 2, ny = Math.cos(e.ang) * e.w / 2, ex = Math.cos(e.ang) * e.len, ey = Math.sin(e.ang) * e.len; c.globalAlpha = Math.min(1, f * 1.5); arenaPoly(c, [[e.x + nx, e.y + ny, 14], [e.x + nx + ex, e.y + ny + ey, 14], [e.x - nx + ex, e.y - ny + ey, 14], [e.x - nx, e.y - ny, 14]], e.col); c.globalAlpha = 1; }
            });
            // entities sorted by depth
            const ents = [];
            decos.forEach(d => ents.push({ y: d.y, draw: (cc) => drawDeco(cc, d, UI.t) }));
            B.heroes.forEach((h, i) => ents.push({
                y: h.y, draw: (cc) => {
                    P(h.x, h.y, 0);
                    const hd = h.hd, sw = h.swing >= 0 ? Math.min(1, h.swing) : undefined;
                    drawFigure(cc, _x, _y, _k, { pal: HERO_PAL(h.id), ang: h.ang, walk: h.walk, swing: sw, wep: hd.arme === 'epee' ? 'epee' : hd.arme === 'arc' ? 'arc' : 'hache', col2: hd.col2, hurt: h.hurt > 0 && !h.ko, ko: h.ko, glow: h.state === 'tech' ? 'rgba(255,240,150,.35)' : (h.guard ? 'rgba(130,190,255,.3)' : (h.taunt > 0 ? 'rgba(255,170,90,.3)' : undefined)) });
                    if (!h.ko) {
                        const pn = B.ctrl[0] === i ? 'P1' : (B.ctrl[1] === i ? 'P2' : null);
                        if (pn) UI.text(cc, opts.coop ? pn : '▼', _x, _y - 68 * _k, { size: 14 * _k, bold: true, align: 'center', col: pn === 'P2' ? '#ffa0a0' : '#f1d37a' });
                        UI.bar(cc, _x - 18 * _k, _y + 6 * _k, 36 * _k, 4 * _k, h.hp / h.hpMax, UI.hpColor(h.hp / h.hpMax));
                    }
                }
            }));
            B.foes.forEach(f => {
                if (f.dead && f.deadT > 1.2) return;
                ents.push({
                    y: f.y, draw: (cc) => {
                        P(f.x, f.y, 0);
                        if (f.dead) cc.globalAlpha = Math.max(0, 1 - f.deadT / 1.2);
                        drawMonster(cc, _x, _y, _k, f.m, { t: B.t, ang: f.ang, flash: f.flash > 0, windup: f.st === 'wind' || f.st === 'dash', ko: f.dead, moving: f.moving, seed: f.seed, tint: f.stun > 0 ? 'rgba(160,210,255,.45)' : undefined });
                        cc.globalAlpha = 1;
                        if (!f.dead && !f.m.boss) UI.bar(cc, _x - 18 * _k * f.m.taille, _y + 8 * _k, 36 * _k * f.m.taille, 4 * _k, f.hp / f.hpMax, '#d9473a');
                        if (f.stun > 0 && !f.dead) UI.text(cc, '✦', _x, _y - 60 * _k * f.m.taille, { size: 16 * _k, align: 'center', col: '#bfe4ff' });
                    }
                });
            });
            B.projs.forEach(p => ents.push({
                y: p.y, draw: (cc) => {
                    P(p.x, p.y, 16); const x = _x, y = _y, k = _k;
                    cc.save(); cc.translate(x, y);
                    if (p.arrow) { cc.rotate(Math.atan2(p.vy * PA, p.vx)); cc.fillStyle = '#f0e0b0'; cc.fillRect(-10 * k, -1.5 * k, 20 * k, 3 * k); cc.fillStyle = '#c8c0a0'; cc.beginPath(); cc.moveTo(10 * k, -4 * k); cc.lineTo(16 * k, 0); cc.lineTo(10 * k, 4 * k); cc.fill(); }
                    else if (p.axe) { cc.rotate(B.t * 18); cc.fillStyle = '#c8ccd8'; cc.fillRect(-4 * k, -14 * k, 8 * k, 28 * k); cc.fillStyle = '#8a5a2a'; cc.fillRect(-12 * k, -2 * k, 24 * k, 4 * k); }
                    else { cc.fillStyle = p.col || '#ff8a5a'; cc.shadowColor = p.col || '#ff8a5a'; cc.shadowBlur = 10; cc.beginPath(); cc.arc(0, 0, p.r * k, 0, 7); cc.fill(); cc.shadowBlur = 0; cc.fillStyle = '#fff'; cc.globalAlpha = 0.6; cc.beginPath(); cc.arc(0, 0, p.r * 0.45 * k, 0, 7); cc.fill(); }
                    cc.restore();
                }
            }));
            ents.sort((a, b) => a.y - b.y).forEach(e => e.draw(c));
            B.fx.forEach(e => { if (e.k === 'num') { P(e.x, e.y, 40 + e.z); UI.text(c, e.s, _x, _y, { size: (e.big ? 22 : 16) * _k, bold: true, align: 'center', col: e.col }); } });
            c.restore();
            this.drawHud(c);
            if (intro > 0.4) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, (intro - 0.4) * 1.6) + ')'; c.fillRect(0, 0, VW, VH); }
            if (phase === 'result') this.drawResult(c);
        },
        drawHud(c) {
            // top: foes
            const boss = B.foes.find(f => f.m.boss);
            if (boss) {
                const w = 460, x = (VW - w) / 2;
                UI.panel(c, x, 10, w, 46, { top: 'rgba(40,16,16,.9)', bot: 'rgba(20,8,8,.92)', stroke: '#d9a45a' });
                UI.text(c, boss.m.nom, VW / 2, 30, { size: 16, bold: true, align: 'center', col: '#f1d37a' });
                UI.bar(c, x + 16, 36, w - 32, 10, boss.hp / boss.hpMax, boss.phase >= 2 ? '#e0452f' : boss.phase >= 1 ? '#e08a2f' : '#c9a22f');
            } else UI.text(c, Combat.foesAlive(B).map(f => f.m.nom).filter((v, i, a) => a.indexOf(v) === i).join(', '), VW / 2, 28, { size: 15, align: 'center', col: '#e8d8a0' });
            UI.button(c, 'Menu', VW - 100, 10, 90, 28, { size: 13, fn: () => s.openMenu() });
            // bottom: party
            const n = B.heroes.length, bw = 300, gap = 10, x0 = (VW - (n * bw + (n - 1) * gap)) / 2, y0 = VH - 78;
            B.heroes.forEach((h, i) => {
                const x = x0 + i * (bw + gap), act = B.ctrl[0] === i || B.ctrl[1] === i;
                UI.panel(c, x, y0, bw, 68, { stroke: act ? '#f1d37a' : '#6a5a36' });
                UI.text(c, HEROES[h.id].nom + (act && opts.coop ? (B.ctrl[0] === i ? '  (J1)' : '  (J2)') : ''), x + 12, y0 + 20, { size: 15, bold: true, col: h.ko ? '#a88' : '#fff' });
                UI.text(c, Math.round(h.hp) + '/' + h.hpMax, x + bw - 12, y0 + 20, { size: 13, align: 'right', col: '#e8d8a0' });
                UI.bar(c, x + 12, y0 + 26, bw - 24, 8, h.hp / h.hpMax, UI.hpColor(h.hp / h.hpMax));
                UI.bar(c, x + 12, y0 + 38, bw - 24, 6, h.ard / 100, h.ard >= 99 ? '#f1d37a' : '#6a9ae0');
                const ts = techsOf(h.id);
                ts.forEach((t, k) => {
                    const ok = h.ard >= t.cout, sel = (h.sel < 0 ? ts.length - 1 : h.sel) === k;
                    const bx = x + 12 + k * 92;
                    c.fillStyle = sel ? 'rgba(80,100,170,.9)' : 'rgba(20,26,50,.8)'; c.fillRect(bx, y0 + 48, 88, 16);
                    c.strokeStyle = ok ? '#f1d37a' : '#4a4a5a'; c.lineWidth = sel ? 2 : 1; c.strokeRect(bx, y0 + 48, 88, 16);
                    UI.text(c, (k + 1) + ' ' + t.nom.split(' ')[0], bx + 4, y0 + 60, { size: 11, col: ok ? '#fff' : '#7d7d8a', shadow: false });
                    if (act) UI.hit(bx, y0 + 48, 88, 16, () => { h.sel = k; if (ok) Combat.doTech(B, h, t); });
                });
            });
            if (opts.coop) UI.text(c, 'J1 : ZQSD, Espace, K, L   J2 : flèches, Entrée, Maj droite, Ctrl droit', VW / 2, VH - 84, { size: 11, align: 'center', col: '#b8b090' });
        },
        drawResult(c) {
            c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, VW, VH);
            const w = 560, lines = [];
            if (res.win) {
                lines.push('Expérience : +' + res.xp + '     Deniers : +' + res.den);
                const dk = Object.keys(res.drops).map(k => OBJETS[k].nom + (res.drops[k] > 1 ? ' x' + res.drops[k] : ''));
                if (dk.length) lines.push('Butin : ' + dk.join(', '));
                res.levels.forEach(l => lines.push(l)); res.techs.forEach(l => lines.push(l));
            } else lines.push('La compagnie est à terre. Le village saura vous retrouver.');
            const h = 110 + lines.length * 26, x = (VW - w) / 2, y = (VH - h) / 2;
            UI.panel(c, x, y, w, h, { stroke: res.win ? '#f1d37a' : '#a05a5a' });
            UI.text(c, res.win ? (cfg.boss ? 'Gardien vaincu !' : 'Victoire !') : 'Défaite', VW / 2, y + 40, { size: 26, bold: true, align: 'center', col: res.win ? '#f1d37a' : '#e08a8a' });
            let yy = y + 76;
            lines.forEach(l => { yy += UI.para(c, l, VW / 2 - w / 2 + 30, yy, w - 60, { size: 15 }); yy += 4; });
            UI.text(c, (Inp.padActive ? 'A' : 'Espace') + ' : continuer', VW / 2, y + h - 16, { size: 13, align: 'center', col: '#b8b090' });
            UI.hit(0, 0, VW, VH, () => { audio.sfx('valide'); cfg.done(res); });
        }
    };
    return s;
}
