"use strict";

/*
 * Real-time combat in a separate arena (second time of the game, after the map).
 * Heroes: one or two controlled, the others by simple orders. Foes: patterns with floor telegraphs.
 * The logic (Combat.make / Combat.step) has no DOM access, so tests can run whole fights without drawing.
 */
const AW = 760, AH = 480;
const BATTLE_ITEMS = ['bataille'];

const Combat = {
    make(cfg) {
        const diff = DIFFICULTES[(window.Salle && Salle.difficulty && Salle.difficulty()) || 'normal'] || DIFFICULTES.normal;
        const B = { t: 0, over: null, fx: [], projs: [], tels: [], heroes: [], foes: [], ctrl: [0, null], sel: {}, diff, cfg, boss: cfg.boss || null, msg: null, feu: 0, end: 0, speed: 1, buffsT: 0, hint: 0, kills: {} };
        const ids = party();
        ids.forEach((id, i) => {
            const st = heroStats(id), H = G.H[id], hd = HEROES[id];
            const hp = heroHp(id);
            B.heroes.push({
                kind: 'hero', id, hd, x: 150 + (i % 2) * 40, y: AH / 2 + (i - (ids.length - 1) / 2) * 90, ang: 0, hp, hpMax: st.pv, atk: st.atk, def: st.def, spd: st.vit, ardMul: st.ard,
                ard: H.ard || 0, cd: 0, combo: 0, comboT: 0, swing: -1, state: 'idle', stT: 0, inv: 0, guard: false, dodgeCd: 0, buffs: {}, hurt: 0, taunt: 0, ko: hp <= 0, r: 13, walk: 0, tact: H.tact || 'attaquer', sel: -1, vx: 0, vy: 0, held: 0, tg: null, moving: false
            });
            if (hp <= 0) { B.heroes[B.heroes.length - 1].state = 'ko'; }
        });
        B.ctrl[0] = Math.max(0, B.heroes.findIndex(h => h.id === G.actif && !h.ko));
        if (opts.coop && B.heroes.length > 1) { B.ctrl[1] = B.heroes.findIndex((h, i) => i !== B.ctrl[0] && !h.ko); if (B.ctrl[1] < 0) B.ctrl[1] = null; }
        const n = cfg.foes.length;
        cfg.foes.forEach((f, i) => B.foes.push(Combat.spawnFoe(B, f.sp, AW - 150 - (i % 2) * 50, AH / 2 + (i - (n - 1) / 2) * 100)));
        if (B.boss) { const bf = B.foes[0]; bf.x = AW - 190; bf.y = AH / 2; }
        return B;
    },
    spawnFoe(B, sp, x, y, minion) {
        const m = MONSTRES[sp], d = B.diff;
        const hpMax = Math.round(m.pv * d.pv);
        return { kind: 'foe', sp, m, x, y, ang: Math.PI, hp: hpMax, hpMax, atk: m.atk * d.deg, def: m.def, spd: m.vit, r: (m.boss ? 30 : 14) * (m.taille || 1) * (m.boss ? 0.75 : 1), st: 'move', stT: 0.6 + Math.random() * 0.6, cd: 1 + Math.random(), flash: 0, stun: 0, pi: 0, tg: null, dead: false, deadT: 0, knock: [0, 0], minion: !!minion, phase: 0, seed: Math.random() * 9, wind: 0, dashV: null, tickT: 0, spinT: 0 };
    },
    start(cfg) {
        const B = Combat.make(cfg);
        Game.push(CombatScene(B));
    },
    alive(B) { return B.heroes.filter(h => !h.ko); },
    foesAlive(B) { return B.foes.filter(f => !f.dead); },
    num(B, x, y, s, col, big) { B.fx.push({ k: 'num', x, y, z: 30, s, col, t: 0.9, big }); },
    ring(B, x, y, r, col, t) { B.fx.push({ k: 'ring', x, y, r, col, t: t || 0.35, T: t || 0.35 }); },
    beam(B, x, y, ang, len, w, col, t) { B.fx.push({ k: 'beam', x, y, ang, len, w, col, t: t || 0.3, T: t || 0.3 }); },

    /* damage to a foe: returns the damage dealt */
    hitFoe(B, f, h, mult, knock, opt) {
        if (f.dead) return 0;
        opt = opt || {};
        const buff = 1 + ((h.buffs.atk && h.buffs.atk.t > 0) ? h.buffs.atk.v : 0);
        let d = Math.max(1, h.atk * mult * buff - f.def * 0.5) * (0.92 + Math.random() * 0.16);
        const crit = Math.random() < 0.08;
        if (crit) d *= 1.5;
        d = Math.round(d);
        f.hp -= d; f.flash = 0.14;
        if (!f.m.boss && f.stun <= 0 && f.st !== 'dash') { f.st = 'stagger'; f.stT = 0.22; }
        if (knock && !f.m.boss) { const a = Math.atan2(f.y - h.y, f.x - h.x); f.knock = [Math.cos(a) * knock, Math.sin(a) * knock]; }
        h.ard = Math.min(100, h.ard + (opt.tech ? 3 : 7) * h.ardMul);
        Combat.num(B, f.x, f.y, String(d), crit ? '#ffd24a' : '#fff', crit);
        audio.sfx(crit ? 'crit' : 'coup');
        if (f.hp <= 0) Combat.killFoe(B, f);
        return d;
    },
    killFoe(B, f) {
        f.dead = true; f.hp = 0; f.deadT = 0;
        B.kills[f.sp] = (B.kills[f.sp] || 0) + (f.minion ? 0 : 1);
        if (f.m.boss) { B.foes.forEach(o => { if (o !== f && !o.dead) { o.dead = true; o.hp = 0; } }); B.tels = []; B.projs = []; Combat.ring(B, f.x, f.y, 200, '#ffffff', 0.8); audio.sfx('boom'); }
    },
    /* damage to a hero */
    hitHero(B, h, f, mult, knock) {
        if (h.ko || h.inv > 0) return 0;
        const buff = 1 - ((h.buffs.def && h.buffs.def.t > 0) ? Math.min(0.6, h.buffs.def.v) : 0);
        let d = Math.max(1, (f.atk * mult * (f.phase >= 2 ? 1.15 : 1) - h.def * 0.5)) * (0.92 + Math.random() * 0.16) * buff;
        if (h.guard && h.state !== 'ko') { d *= 0.3; audio.sfx('garde'); h.ard = Math.min(100, h.ard + 4 * h.ardMul); Combat.num(B, h.x, h.y, 'garde', '#9fd0ff'); }
        else { audio.sfx('degat'); h.hurt = 0.35; h.ard = Math.min(100, h.ard + 3 * h.ardMul); }
        d = Math.max(1, Math.round(d));
        h.hp -= d; h.inv = 0.25;
        Combat.num(B, h.x, h.y, String(d), '#ff6a5a');
        if (knock && !h.guard) { const a = Math.atan2(h.y - f.y, h.x - f.x); h.vx = Math.cos(a) * knock; h.vy = Math.sin(a) * knock; }
        if (h.hp <= 0) { h.hp = 0; h.ko = true; h.state = 'ko'; h.guard = false; audio.sfx('ko'); Combat.num(B, h.x, h.y, 'K.O.', '#ff9a8a', true); Combat.fixCtrl(B); }
        return d;
    },
    fixCtrl(B) {
        [0, 1].forEach(p => { const i = B.ctrl[p]; if (i !== null && (B.heroes[i] === undefined || B.heroes[i].ko)) { const j = B.heroes.findIndex((h, k) => !h.ko && k !== B.ctrl[1 - p]); B.ctrl[p] = j < 0 ? null : j; } });
        if (B.ctrl[0] === null) { B.ctrl[0] = B.heroes.findIndex(h => !h.ko); if (B.ctrl[0] < 0) B.ctrl[0] = 0; }
    },
    inCone(h, f, reach, arc) {
        const dx = f.x - h.x, dy = f.y - h.y, d = Math.hypot(dx, dy);
        if (d > reach + f.r) return false;
        let da = Math.abs(Math.atan2(dy, dx) - h.ang); if (da > Math.PI) da = 2 * Math.PI - da;
        return da <= arc / 2 || d < f.r + 12;
    },
    nearestFoe(B, x, y, maxd) {
        let best = null, bd = maxd || 1e9;
        B.foes.forEach(f => { if (f.dead) return; const d = Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; best = f; } });
        return best;
    },
    segDist(px, py, x0, y0, x1, y1) {
        const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1; let t = ((px - x0) * dx + (py - y0) * dy) / l2; t = Math.max(0, Math.min(1, t));
        return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
    },
    /* ----- hero actions ----- */
    doAttack(B, h) {
        const hd = h.hd;
        if (h.cd > 0 || h.ko || h.state === 'dodge' || h.state === 'tech') return;
        const foe = Combat.nearestFoe(B, h.x, h.y, hd.ranged ? 700 : 160);
        if (foe && opts.auto) h.ang = Math.atan2(foe.y - h.y, foe.x - h.x);
        h.guard = false;
        if (hd.ranged) {
            h.state = 'atk'; h.stT = 0.18; h.swing = 0; h.cd = hd.cd;
            B.projs.push({ team: 'hero', x: h.x + Math.cos(h.ang) * 16, y: h.y + Math.sin(h.ang) * 16, vx: Math.cos(h.ang) * 540, vy: Math.sin(h.ang) * 540, r: 7, mult: hd.mult, owner: h, life: 1.2, col: '#ffe9a0', arrow: true });
            audio.sfx('fleche'); h.ard = Math.min(100, h.ard + 1.2 * h.ardMul);
            return;
        }
        h.combo = h.comboT > 0 ? Math.min(hd.combo, h.combo + 1) : 1;
        if (h.combo > hd.combo) h.combo = 1;
        h.comboT = 0.55; h.state = 'atk'; h.stT = 0.24; h.swing = 0; h.cd = hd.cd * (h.combo === hd.combo && hd.combo > 1 ? 1.5 : 1);
        h.hitDone = false; h.hitMult = hd.mult * (h.combo === 3 ? 1.5 : 1); h.hitKnock = h.combo === 3 ? 160 : 60;
        audio.sfx(hd.arme === 'hache' ? 'hache' : 'epee');
        // a little step forward
        h.vx += Math.cos(h.ang) * 90; h.vy += Math.sin(h.ang) * 90;
    },
    doDodge(B, h, dx, dy) {
        if (h.dodgeCd > 0 || h.ko || h.state === 'tech') return;
        h.state = 'dodge'; h.stT = 0.28; h.inv = 0.32; h.dodgeCd = 0.8;
        const l = Math.hypot(dx, dy);
        const a = l > 0.2 ? Math.atan2(dy, dx) : h.ang + Math.PI;
        h.vx = Math.cos(a) * 430; h.vy = Math.sin(a) * 430; h.guard = false;
        audio.sfx('esquive');
    },
    selTech(h) { const ts = techsOf(h.id); if (!ts.length) return null; if (h.sel < 0 || h.sel >= ts.length) h.sel = 0; return ts[h.sel]; },
    bestAffordable(h) { const ts = techsOf(h.id).filter(t => h.ard >= t.cout); return ts.length ? ts.length - 1 && ts[ts.length - 1] || ts[0] : null; },
    doTech(B, h, tech) {
        tech = tech || Combat.selTech(h);
        if (tech && h.ard < tech.cout) { const aff = techsOf(h.id).filter(t => h.ard >= t.cout); tech = aff.length ? aff[aff.length - 1] : null; }
        if (!tech || h.ko || h.ard < tech.cout || h.state === 'dodge' || h.state === 'tech') return false;
        const foe = Combat.nearestFoe(B, h.x, h.y, 600);
        if (foe && opts.auto && !['heal', 'spin', 'slam', 'stun', 'taunt'].includes(tech.kind)) h.ang = Math.atan2(foe.y - h.y, foe.x - h.x);
        h.ard -= tech.cout; h.state = 'tech'; h.stT = 0.4; h.swing = 0; h.inv = Math.max(h.inv, 0.25); h.guard = false;
        audio.sfx('tech'); G.stats.techniques = (G.stats.techniques || 0) + 1;
        const k = tech.kind, hit = (f, m, kb, o) => Combat.hitFoe(B, f, h, m, kb, Object.assign({ tech: true }, o));
        if (k === 'dash') {
            const x0 = h.x, y0 = h.y, L = 240, x1 = Math.max(30, Math.min(AW - 30, x0 + Math.cos(h.ang) * L)), y1 = Math.max(30, Math.min(AH - 30, y0 + Math.sin(h.ang) * L));
            B.foes.forEach(f => { if (!f.dead && Combat.segDist(f.x, f.y, x0, y0, x1, y1) < f.r + 30) hit(f, tech.mult, 80); });
            h.x = x1; h.y = y1; Combat.beam(B, x0, y0, h.ang, L, 22, '#bfe4ff', 0.25);
        } else if (k === 'spin') { Combat.ring(B, h.x, h.y, tech.rayon, '#bfe4ff', 0.4); B.foes.forEach(f => { if (!f.dead && Math.hypot(f.x - h.x, f.y - h.y) < tech.rayon + f.r) hit(f, tech.mult, 120); }); }
        else if (k === 'beam') { Combat.beam(B, h.x, h.y, h.ang, 560, 60, '#fff2a0', 0.45); B.foes.forEach(f => { if (!f.dead && Combat.segDist(f.x, f.y, h.x, h.y, h.x + Math.cos(h.ang) * 560, h.y + Math.sin(h.ang) * 560) < f.r + 38) hit(f, tech.mult, 100); }); Cam.shake = 0.5; audio.sfx('rayon'); }
        else if (k === 'heal') { Combat.alive(B).forEach(a => { const v = Math.round(a.hpMax * tech.mult * (1 + 0.1 * (G.H[h.id].lvl / 10))); a.hp = Math.min(a.hpMax, a.hp + v); Combat.num(B, a.x, a.y, '+' + v, '#7ae07a'); Combat.ring(B, a.x, a.y, 40, '#7ae07a', 0.5); }); audio.sfx('soin'); }
        else if (k === 'volley') { [-0.3, 0, 0.3].forEach(o => B.projs.push({ team: 'hero', x: h.x, y: h.y, vx: Math.cos(h.ang + o) * 560, vy: Math.sin(h.ang + o) * 560, r: 8, mult: tech.mult, owner: h, life: 1.2, col: '#ffe9a0', arrow: true, tech: true })); }
        else if (k === 'stun') { Combat.ring(B, h.x, h.y, tech.rayon, '#cfe8ff', 0.6); B.foes.forEach(f => { if (!f.dead && Math.hypot(f.x - h.x, f.y - h.y) < tech.rayon + f.r) { hit(f, tech.mult, 30); if (!f.m.boss) f.stun = 2.6; else f.stun = 0.9; } }); Combat.alive(B).forEach(a => { a.buffs.def = { v: 0.25, t: 20 }; }); }
        else if (k === 'slam') { Combat.ring(B, h.x + Math.cos(h.ang) * 30, h.y + Math.sin(h.ang) * 30, tech.rayon, '#e8c88a', 0.45); Cam.shake = 0.4; audio.sfx('boom'); B.foes.forEach(f => { if (!f.dead && Math.hypot(f.x - h.x - Math.cos(h.ang) * 30, f.y - h.y - Math.sin(h.ang) * 30) < tech.rayon + f.r) hit(f, tech.mult, 220); }); }
        else if (k === 'taunt') { Combat.ring(B, h.x, h.y, tech.rayon, '#ffb070', 0.6); h.taunt = 5; h.buffs.def = { v: 0.4, t: 8 }; Combat.num(B, h.x, h.y, 'Défi !', '#ffb070', true); }
        else if (k === 'throw') { B.projs.push({ team: 'hero', x: h.x, y: h.y, vx: Math.cos(h.ang) * 480, vy: Math.sin(h.ang) * 480, r: 16, mult: tech.mult, owner: h, life: 1.1, col: '#c8ccd8', axe: true, pierce: true, hitIds: new Set(), tech: true }); }
        return true;
    },

    /* ----- one step of the simulation ----- */
    step(B, dt, inputs) {
        if (B.over) return;
        B.t += dt;
        if (B.regenT > 0) { B.regenT -= dt; Combat.alive(B).forEach(h => { h.hp = Math.min(h.hpMax, h.hp + h.hpMax * 0.025 * dt); }); }
        if (B.courT > 0) { B.courT -= dt; Combat.alive(B).forEach(h => { h.ard = Math.min(100, h.ard + 14 * dt); }); }
        const alive = Combat.alive(B);
        // heroes
        B.heroes.forEach((h, i) => {
            h.cd = Math.max(0, h.cd - dt); h.comboT = Math.max(0, h.comboT - dt); h.inv = Math.max(0, h.inv - dt); h.hurt = Math.max(0, h.hurt - dt); h.dodgeCd = Math.max(0, h.dodgeCd - dt); h.taunt = Math.max(0, h.taunt - dt);
            ['atk', 'def'].forEach(k => { if (h.buffs[k]) { h.buffs[k].t -= dt; if (h.buffs[k].t <= 0) delete h.buffs[k]; } });
            if (h.ko) return;
            if (h.ard >= 100) h.ard = 100;
            const pn = B.ctrl[0] === i ? 0 : (B.ctrl[1] === i ? 1 : -1);
            const inp = pn >= 0 && inputs ? inputs[pn] || {} : null;
            let mx = 0, my = 0;
            if (h.state === 'atk' || h.state === 'tech' || h.state === 'dodge') { h.stT -= dt; h.swing = Math.max(h.swing, 1 - Math.max(0, h.stT) / (h.state === 'atk' ? 0.24 : 0.4)); if (h.stT <= 0) { h.state = 'idle'; h.swing = -1; } }
            if (h.state === 'atk' && !h.hitDone && !h.hd.ranged && h.stT < 0.15) {
                h.hitDone = true;
                B.foes.forEach(f => { if (!f.dead && Combat.inCone(h, f, h.hd.reach, h.hd.arc)) Combat.hitFoe(B, f, h, h.hitMult, h.hitKnock); });
            }
            if (inp) {
                // player control
                mx = inp.mx || 0; my = inp.my || 0;
                if (inp.swapP && pn === 0) Combat.swap(B, pn);
                if (inp.cycleP) { const ts = techsOf(h.id); if (ts.length) h.sel = ((h.sel < 0 ? 0 : h.sel) + 1) % ts.length; audio.sfx('curseur'); }
                if (inp.selTech !== undefined && inp.selTech >= 0) h.sel = inp.selTech;
                if (inp.techP) { if (!Combat.doTech(B, h)) { audio.sfx('erreur'); } }
                if (inp.guardP) Combat.doDodge(B, h, mx, my);
                h.guard = !!inp.guard && h.state !== 'dodge' && h.state !== 'atk' && h.state !== 'tech' && h.dodgeCd < 0.55;
                if (inp.atkP || (inp.atk && h.cd <= 0 && !h.hd.ranged && h.state === 'idle' && h.held > 0.12)) Combat.doAttack(B, h);
                if (inp.atk) h.held += dt; else h.held = 0;
                if (inp.atk && h.hd.ranged && h.cd <= 0 && h.state === 'idle') Combat.doAttack(B, h);
                if (Math.abs(mx) + Math.abs(my) > 0.15 && h.state !== 'atk') h.ang = Math.atan2(my, mx);
                // auto selection of the best affordable technique when none was picked
                if (h.sel < 0) { const ts = techsOf(h.id); h.sel = 0; }
            } else Combat.allyAI(B, h, dt, mx, my);
            if (!inp) { mx = h.aiMx || 0; my = h.aiMy || 0; }
            // movement
            const slow = h.guard ? 0.25 : (h.state === 'atk' ? 0.55 : h.state === 'tech' ? 0.2 : 1);
            if (h.state !== 'dodge') { h.vx *= Math.pow(0.0001, dt); h.vy *= Math.pow(0.0001, dt); } else { h.vx *= Math.pow(0.05, dt); h.vy *= Math.pow(0.05, dt); }
            h.x += (mx * h.spd * slow + h.vx) * dt; h.y += (my * h.spd * slow + h.vy) * dt;
            h.moving = Math.abs(mx) + Math.abs(my) > 0.15; if (h.moving) h.walk += dt * 11;
            h.x = Math.max(28, Math.min(AW - 28, h.x)); h.y = Math.max(34, Math.min(AH - 22, h.y));
        });
        // foes
        B.foes.forEach(f => { if (f.dead) { f.deadT += dt; return; } Combat.foeAI(B, f, dt); });
        // separation
        const all = B.heroes.filter(h => !h.ko).concat(B.foes.filter(f => !f.dead));
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
            const a = all[i], b = all[j]; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), md = a.r + b.r;
            if (d < md && d > 0.01) { const p = (md - d) / 2 * 0.5; const ux = dx / d, uy = dy / d; const ma = a.kind === 'foe' && a.m.boss ? 0 : 1, mb = b.kind === 'foe' && b.m.boss ? 0 : 1; if (a.state !== 'dodge') { a.x -= ux * p * (mb ? 1 : 2) * ma; a.y -= uy * p * (mb ? 1 : 2) * ma; } if (b.state !== 'dodge') { b.x += ux * p * (ma ? 1 : 2) * mb; b.y += uy * p * (ma ? 1 : 2) * mb; } }
        }
        // projectiles
        B.projs.forEach(p => {
            p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
            if (p.x < 0 || p.x > AW || p.y < 0 || p.y > AH) p.life = 0;
            if (p.team === 'hero') {
                B.foes.forEach(f => { if (p.life > 0 && !f.dead && Math.hypot(f.x - p.x, f.y - p.y) < f.r + p.r) { if (p.pierce) { if (p.hitIds.has(f)) return; p.hitIds.add(f); } else p.life = 0; Combat.hitFoe(B, f, p.owner, p.mult, p.tech ? 110 : 40, { tech: !!p.tech }); } });
            } else {
                B.heroes.forEach(h => { if (p.life > 0 && !h.ko && Math.hypot(h.x - p.x, h.y - p.y) < h.r + p.r) { p.life = 0; Combat.hitHero(B, h, p.src, p.mult, 80); } });
            }
        });
        B.projs = B.projs.filter(p => p.life > 0);
        // telegraphs
        B.tels.forEach(tl => {
            tl.t -= dt;
            if (tl.t <= 0 && !tl.done) {
                tl.done = true;
                const src = tl.src;
                B.heroes.forEach(h => {
                    if (h.ko) return;
                    let hit = false;
                    if (tl.type === 'circle') hit = Math.hypot(h.x - tl.x, h.y - tl.y) < tl.r + h.r * 0.6;
                    else if (tl.type === 'line') hit = Combat.segDist(h.x, h.y, tl.x, tl.y, tl.x + Math.cos(tl.ang) * tl.len, tl.y + Math.sin(tl.ang) * tl.len) < tl.r + h.r * 0.6;
                    if (hit) Combat.hitHero(B, h, src, tl.mult, tl.knock || 140);
                });
                if (tl.type === 'circle') { Combat.ring(B, tl.x, tl.y, tl.r, tl.col || '#ff7a4a', 0.3); if (tl.r > 70) { audio.sfx('boom'); Cam.shake = Math.max(Cam.shake, 0.25); } }
                else if (tl.type === 'line') { Combat.beam(B, tl.x, tl.y, tl.ang, tl.len, tl.r * 2, tl.col || '#ffb0a0', 0.3); audio.sfx('rayon'); }
            }
        });
        B.tels = B.tels.filter(t => t.t > -0.01 && !t.done);
        B.fx.forEach(e => { e.t -= dt; if (e.k === 'num') e.z += dt * 40; });
        B.fx = B.fx.filter(e => e.t > 0);
        // end
        if (!Combat.foesAlive(B).length) { B.end += dt; if (B.end > 0.9) B.over = 'win'; }
        else if (!Combat.alive(B).length) { B.end += dt; if (B.end > 1.2) B.over = 'lose'; }
    },
    swap(B, pn) {
        const cur = B.ctrl[pn], other = B.ctrl[1 - pn];
        for (let k = 1; k <= B.heroes.length; k++) { const j = (cur + k) % B.heroes.length; if (!B.heroes[j].ko && j !== other) { B.ctrl[pn] = j; audio.sfx('permute'); G.actif = B.heroes[j].id; return; } }
    },
    allyAI(B, h, dt) {
        h.aiMx = 0; h.aiMy = 0; h.guard = false;
        const foes = Combat.foesAlive(B); if (!foes.length || h.state === 'dodge') return;
        const hd = h.hd, tact = h.tact || 'attaquer';
        const lead = (B.ctrl[0] !== null && B.heroes[B.ctrl[0]]) || h;
        let tg = Combat.nearestFoe(B, h.x, h.y);
        if (!tg) return;
        const d = Math.hypot(tg.x - h.x, tg.y - h.y);
        let want = null;
        // danger: leave telegraphed circles
        let flee = null;
        B.tels.forEach(tl => { if (tl.type === 'circle' && tl.t < 0.9 && Math.hypot(h.x - tl.x, h.y - tl.y) < tl.r + 24) flee = tl; else if (tl.type === 'line' && tl.t < 0.9 && Combat.segDist(h.x, h.y, tl.x, tl.y, tl.x + Math.cos(tl.ang) * tl.len, tl.y + Math.sin(tl.ang) * tl.len) < tl.r + 30) flee = { x: Combat.nearestOnSeg ? h.x : tl.x, y: tl.y, line: tl }; });
        if (flee) {
            let ax = h.x - flee.x, ay = h.y - flee.y;
            if (flee.line) { const l = flee.line; const nx = -Math.sin(l.ang), ny = Math.cos(l.ang); const s = Math.sign((h.x - l.x) * nx + (h.y - l.y) * ny) || 1; ax = nx * s; ay = ny * s; }
            const l = Math.hypot(ax, ay) || 1; h.aiMx = ax / l; h.aiMy = ay / l;
            if (h.dodgeCd <= 0 && Math.random() < 0.02) Combat.doDodge(B, h, h.aiMx, h.aiMy);
            return;
        }
        if (hd.ranged) {
            const pref = tact === 'soutien' ? 330 : 270;
            if (d < pref - 60) { h.aiMx = -(tg.x - h.x) / d; h.aiMy = -(tg.y - h.y) / d; }
            else if (d > pref + 80) { h.aiMx = (tg.x - h.x) / d; h.aiMy = (tg.y - h.y) / d; }
            else if (Math.abs(h.y - tg.y) > 40) h.aiMy = Math.sign(tg.y - h.y) * 0.4;
            h.ang = Math.atan2(tg.y - h.y, tg.x - h.x);
            if (h.cd <= 0 && d < 640) Combat.doAttack(B, h);
        } else {
            const stay = tact === 'defendre' ? 170 : 1e9;
            const dl = Math.hypot(lead.x - h.x, lead.y - h.y);
            if (tact === 'defendre' && dl > stay && d > hd.reach + 30) { h.aiMx = (lead.x - h.x) / dl; h.aiMy = (lead.y - h.y) / dl; }
            else if (d > hd.reach * 0.75 + tg.r) { h.aiMx = (tg.x - h.x) / d; h.aiMy = (tg.y - h.y) / d; }
            h.ang = Math.atan2(tg.y - h.y, tg.x - h.x);
            if (d < hd.reach + tg.r + 6 && h.cd <= 0) Combat.doAttack(B, h);
        }
        // techniques
        const ts = techsOf(h.id).filter(t => h.ard >= t.cout);
        if (ts.length && h.state === 'idle') {
            const wounded = Combat.alive(B).filter(a => a.hp < a.hpMax * 0.5).length;
            const near = foes.filter(f => Math.hypot(f.x - h.x, f.y - h.y) < 180).length;
            for (let k = ts.length - 1; k >= 0; k--) {
                const t = ts[k];
                if (t.kind === 'heal' && wounded) { Combat.doTech(B, h, t); break; }
                if (t.kind === 'heal') continue;
                if (t.kind === 'taunt' && near >= 2) { Combat.doTech(B, h, t); break; }
                if (t.kind === 'taunt') continue;
                if (['spin', 'slam', 'stun'].includes(t.kind) && !near) continue;
                if (h.ard >= Math.min(100, t.cout + 10)) { Combat.doTech(B, h, t); break; }
            }
        }
    },
    /* ----- foes ----- */
    heroTarget(B, f) {
        const hs = B.heroes.filter(h => !h.ko); if (!hs.length) return null;
        const t = hs.find(h => h.taunt > 0); if (t) return t;
        let best = null, bd = 1e9; hs.forEach(h => { const d = Math.hypot(h.x - f.x, h.y - f.y); if (d < bd) { bd = d; best = h; } });
        return best;
    },
    tel(B, o) { B.tels.push(Object.assign({ t: 0.5, T: 0.5, done: false, mult: 1 }, o)); },
    foeAI(B, f, dt) {
        const m = f.m, ia = m.ia;
        f.flash = Math.max(0, f.flash - dt); f.stun = Math.max(0, f.stun - dt);
        if (f.hp / f.hpMax < 0.66 && f.phase < 1) { f.phase = 1; if (m.boss) { Combat.num(B, f.x, f.y, 'Il s’agite !', '#ffb070', true); audio.sfx('alerte'); } }
        if (f.hp / f.hpMax < 0.33 && f.phase < 2) { f.phase = 2; if (m.boss) { Combat.num(B, f.x, f.y, 'Il enrage !', '#ff6a5a', true); audio.sfx('alerte'); } }
        // knockback
        f.x += f.knock[0] * dt; f.y += f.knock[1] * dt; f.knock[0] *= Math.pow(0.002, dt); f.knock[1] *= Math.pow(0.002, dt);
        f.x = Math.max(24, Math.min(AW - 24, f.x)); f.y = Math.max(34, Math.min(AH - 20, f.y));
        if (f.stun > 0) return;
        f.stT -= dt;
        const tg = Combat.heroTarget(B, f); if (!tg) return;
        const dx = tg.x - f.x, dy = tg.y - f.y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx);
        const spd = f.spd * (f.phase >= 1 && m.boss ? 1.15 : 1);
        const reach = 30 + f.r;
        const move = (dir, s) => { f.x += Math.cos(dir) * s * dt; f.y += Math.sin(dir) * s * dt; f.moving = true; };
        f.moving = false;
        if (f.st === 'stagger') { if (f.stT <= 0) { f.st = 'move'; f.stT = 0.3; } return; }
        if (m.boss) return Combat.bossAI(B, f, dt, tg, a, d);
        if (f.st === 'move') {
            f.ang = a;
            if (ia === 'chase' || ia === 'swarm' || ia === 'tank') {
                if (d > reach) move(a, spd);
                if (d <= reach + 6 && f.stT <= 0) { f.st = 'wind'; f.stT = ia === 'swarm' ? 0.28 : ia === 'tank' ? 0.85 : 0.45; f.wind = f.stT; Combat.tel(B, ia === 'tank' ? { type: 'circle', x: f.x, y: f.y, r: 86, t: f.stT, src: f, mult: 1.5, col: '#ff9a5a' } : { type: 'circle', x: f.x + Math.cos(a) * 34, y: f.y + Math.sin(a) * 34, r: 36, t: f.stT, src: f, mult: ia === 'swarm' ? 0.75 : 1, knock: 120 }); }
            } else if (ia === 'charge') {
                if (d > 230) move(a, spd); else if (d < 140) move(a + Math.PI, spd * 0.6);
                else if (f.stT <= 0) { f.st = 'wind'; f.stT = 0.7; f.wind = 0.7; f.dashA = a; Combat.tel(B, { type: 'line', x: f.x, y: f.y, ang: a, len: 330, r: 26, t: 0.7, src: f, mult: 0, col: '#ff8a6a' }); }
                if (d <= reach && f.stT <= 0) { f.st = 'wind'; f.stT = 0.5; f.wind = 0.5; f.dashA = a; Combat.tel(B, { type: 'circle', x: f.x + Math.cos(a) * 34, y: f.y + Math.sin(a) * 34, r: 36, t: 0.5, src: f, mult: 1 }); f.nodash = true; }
            } else if (ia === 'ranged' || ia === 'caster') {
                const pref = ia === 'caster' ? 280 : 240;
                if (d < pref - 70) move(a + Math.PI, spd); else if (d > pref + 90) move(a, spd);
                else move(a + Math.PI / 2 * (Math.sin(f.seed + B.t * 0.5) > 0 ? 1 : -1), spd * 0.4);
                if (f.stT <= 0 && d < 520) { f.st = 'wind'; f.stT = ia === 'caster' ? 0.75 : 0.5; f.wind = f.stT; f.shotA = a; }
            }
            f.x = Math.max(24, Math.min(AW - 24, f.x)); f.y = Math.max(34, Math.min(AH - 20, f.y));
        } else if (f.st === 'wind') {
            f.ang = f.dashA !== undefined && ia === 'charge' ? f.dashA : a;
            if (f.stT <= 0) {
                if (ia === 'charge' && !f.nodash) { f.st = 'dash'; f.stT = 0.45; f.dashHit = false; audio.sfx('esquive'); }
                else if (ia === 'ranged' || ia === 'caster') {
                    const n = ia === 'caster' ? 3 : 1;
                    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.3; B.projs.push({ team: 'foe', src: f, x: f.x, y: f.y, vx: Math.cos(f.shotA + o) * (ia === 'caster' ? 190 : 270), vy: Math.sin(f.shotA + o) * (ia === 'caster' ? 190 : 270), r: 9, mult: ia === 'caster' ? 0.85 : 0.9, life: 3, col: m.col2 }); }
                    audio.sfx('fleche'); f.st = 'recover'; f.stT = ia === 'caster' ? 1.5 : 1.4;
                } else { f.st = 'recover'; f.stT = ia === 'swarm' ? 0.35 : ia === 'tank' ? 1.1 : 0.6; }
                f.nodash = false;
            }
        } else if (f.st === 'dash') {
            move(f.dashA, 420);
            f.x = Math.max(24, Math.min(AW - 24, f.x)); f.y = Math.max(34, Math.min(AH - 20, f.y));
            B.heroes.forEach(h => { if (!h.ko && !f.dashHit && Math.hypot(h.x - f.x, h.y - f.y) < h.r + f.r + 4) { f.dashHit = true; Combat.hitHero(B, h, f, 1.1, 200); } });
            if (f.stT <= 0) { f.st = 'recover'; f.stT = 0.9; }
        } else if (f.st === 'recover') { if (f.stT <= 0) { f.st = 'move'; f.stT = 0.4 + Math.random() * 0.6; } }
    },
    bossAI(B, f, dt, tg, a, d) {
        const m = f.m, pats = m.patterns;
        const move = (dir, s) => { f.x += Math.cos(dir) * s * dt; f.y += Math.sin(dir) * s * dt; f.moving = true; };
        const gap = f.phase >= 2 ? 0.45 : f.phase >= 1 ? 0.7 : 1.0;
        f.ang = a;
        if (f.st === 'move' || f.st === 'recover') {
            if (d > f.r + 70) move(a, f.spd * (f.phase >= 1 ? 1.2 : 1)); else if (d < f.r + 30) move(a + Math.PI, f.spd * 0.5);
            if (f.stT <= 0) {
                const id = pats[f.pi % pats.length]; f.pi++; f.pat = id; f.st = 'wind'; f.shotA = a;
                const sc = f.r / 22;
                if (id === 'slam') { f.stT = 0.95 * (f.phase >= 2 ? 0.8 : 1); Combat.tel(B, { type: 'circle', x: f.x, y: f.y, r: 120 + sc * 16, t: f.stT, src: f, mult: 1.7, knock: 260 }); }
                else if (id === 'charge') { f.stT = 0.85; f.dashA = a; Combat.tel(B, { type: 'line', x: f.x, y: f.y, ang: a, len: 560, r: 34, t: f.stT, src: f, mult: 0, col: '#ff8a6a' }); }
                else if (id === 'rain') { f.stT = 0.6; const n = 5 + f.phase * 2; for (let i = 0; i < n; i++) { const t = B.heroes.filter(h => !h.ko)[i % Math.max(1, Combat.alive(B).length)] || tg; Combat.tel(B, { type: 'circle', x: Math.max(40, Math.min(AW - 40, (i < Combat.alive(B).length ? t.x : Math.random() * AW) + (Math.random() - 0.5) * 60)), y: Math.max(50, Math.min(AH - 30, (i < Combat.alive(B).length ? t.y : Math.random() * AH) + (Math.random() - 0.5) * 60)), r: 56, t: 1.0 + i * 0.12, src: f, mult: 1.2, col: '#ffb070' }); } audio.sfx('alerte'); }
                else if (id === 'fan') { f.stT = 0.7; }
                else if (id === 'summon') { f.stT = 0.9; audio.sfx('invoque'); }
                else if (id === 'beam') { f.stT = 1.2; Combat.tel(B, { type: 'line', x: f.x, y: f.y, ang: a, len: 700, r: 34, t: 1.2, src: f, mult: 2.0, knock: 200, col: '#ffe08a' }); }
                else if (id === 'spin') { f.stT = 1.7; f.tickT = 0; }
                else if (id === 'orbs') { f.stT = 0.8; }
                if (id !== 'rain' && id !== 'spin') audio.sfx('alerte');
            }
        } else if (f.st === 'wind') {
            const id = f.pat;
            if (id === 'beam' || id === 'charge') f.ang = f.dashA !== undefined && id === 'charge' ? f.dashA : f.ang;
            if (id === 'spin') {
                move(a, f.spd * 0.9); f.spinT += dt; f.tickT -= dt;
                if (f.tickT <= 0) { f.tickT = 0.4; Combat.ring(B, f.x, f.y, f.r + 60, '#ffb070', 0.25); B.heroes.forEach(h => { if (!h.ko && Math.hypot(h.x - f.x, h.y - f.y) < f.r + 66) Combat.hitHero(B, h, f, 0.9, 150); }); }
            }
            if (f.stT <= 0) {
                if (id === 'charge') { f.st = 'dash'; f.stT = 0.6; f.dashHit = false; audio.sfx('esquive'); }
                else {
                    if (id === 'fan') { const n = 5 + f.phase * 2; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.28; B.projs.push({ team: 'foe', src: f, x: f.x, y: f.y, vx: Math.cos(f.shotA + o) * 230, vy: Math.sin(f.shotA + o) * 230, r: 10, mult: 0.9, life: 3.2, col: m.col2 }); } audio.sfx('fleche'); }
                    else if (id === 'summon') { const adds = B.foes.filter(o => !o.dead && o.minion).length; if (adds < 3 && m.adds.length) { for (let i = 0; i < 2; i++) { const nf = Combat.spawnFoe(B, m.adds[0], Math.max(40, Math.min(AW - 40, f.x + (Math.random() - 0.5) * 200)), Math.max(60, Math.min(AH - 40, f.y + (Math.random() - 0.5) * 200)), true); nf.m = Object.assign({}, nf.m, { xp: 0, den: 0, drops: [] }); B.foes.push(nf); Combat.ring(B, nf.x, nf.y, 34, '#d0a0ff', 0.4); } } }
                    else if (id === 'orbs') { const n = 8 + f.phase * 2; for (let i = 0; i < n; i++) { const o = i / n * Math.PI * 2 + f.spinT; B.projs.push({ team: 'foe', src: f, x: f.x, y: f.y, vx: Math.cos(o) * 170, vy: Math.sin(o) * 170, r: 10, mult: 0.9, life: 3.6, col: m.col2 }); } f.spinT += 0.2; audio.sfx('rayon'); }
                    f.st = 'recover'; f.stT = gap * (id === 'spin' ? 1.0 : 0.9) + 0.4;
                }
            }
        } else if (f.st === 'dash') {
            move(f.dashA, 520);
            f.x = Math.max(30, Math.min(AW - 30, f.x)); f.y = Math.max(40, Math.min(AH - 24, f.y));
            B.heroes.forEach(h => { if (!h.ko && !f.dashHit && Math.hypot(h.x - f.x, h.y - f.y) < h.r + f.r) { f.dashHit = true; Combat.hitHero(B, h, f, 1.5, 260); } });
            if (f.stT <= 0) { f.st = 'recover'; f.stT = 1.1 * gap + 0.3; }
        }
    },
    /* ----- items in battle: returns a message, or null when nothing was done ----- */
    useItem(B, itemId, ti) {
        const o = OBJETS[itemId]; if (!o || invCount(itemId) < 1) return null;
        const h = B.heroes[ti] || B.heroes[0];
        if (o.bataille) {
            takeItem(itemId, 1);
            if (o.bataille === 'feu') { const d = Math.round(40 + 7 * Math.max(...B.heroes.map(x => G.H[x.id].lvl))); B.foes.forEach(f => { if (!f.dead) { f.hp -= d; f.flash = 0.2; Combat.num(B, f.x, f.y, String(d), '#ff9a4a', true); if (f.hp <= 0) Combat.killFoe(B, f); } }); audio.sfx('boom'); return 'Le parchemin brûle tout.'; }
            if (o.bataille === 'givre') { B.foes.forEach(f => { if (!f.dead) f.stun = f.m.boss ? 1.2 : 3.5; }); audio.sfx('rayon'); return 'Les ennemis sont figés.'; }
            if (o.bataille === 'vigueur') { B.regenT = 20; audio.sfx('soin'); return 'La compagnie reprend des forces.'; }
            if (o.bataille === 'courage') { B.courT = 12; audio.sfx('soin'); return 'Le courage monte.'; }
            return null;
        }
        if (o.type !== 'conso') return null;
        if (o.revive) { if (!h.ko) return null; takeItem(itemId, 1); h.ko = false; h.state = 'idle'; h.hp = Math.round(h.hpMax * (o.pvp || 0.5)); audio.sfx('soin'); Combat.num(B, h.x, h.y, '+' + Math.round(h.hp), '#7ae07a'); return HEROES[h.id].nom + ' se relève.'; }
        const targets = o.groupe ? Combat.alive(B) : (h.ko ? [] : [h]);
        if (!targets.length) return null;
        takeItem(itemId, 1);
        targets.forEach(t => {
            let v = (o.pv || 0) + (o.pvp ? Math.round(t.hpMax * o.pvp) : 0);
            if (v) { t.hp = Math.min(t.hpMax, t.hp + v); Combat.num(B, t.x, t.y, '+' + v, '#7ae07a'); }
            if (o.ard) t.ard = Math.min(100, t.ard + o.ard);
            if (o.buff) { if (o.buff.atk) t.buffs.atk = { v: o.buff.atk, t: o.buff.t }; if (o.buff.def) t.buffs.def = { v: o.buff.def, t: o.buff.t }; }
        });
        audio.sfx('soin'); return o.nom + ' utilisé.';
    },
    /* ----- end of fight: rewards ----- */
    reward(B) {
        const res = { win: B.over === 'win', fled: false, xp: 0, den: 0, drops: {}, levels: [], techs: [] };
        // write back the state of the heroes
        B.heroes.forEach(h => { G.H[h.id].pv = Math.max(0, Math.round(h.hp)); G.H[h.id].ard = 0; });
        G.stats.combats++;
        if (!res.win) { G.stats.defaites++; return res; }
        const pist = bestComp('pistage');
        B.cfg.foes.forEach(fo => {
            const m = MONSTRES[fo.sp]; res.xp += m.xp; res.den += Math.round(m.den * B.diff.den);
            G.kills[fo.sp] = (G.kills[fo.sp] || 0) + 1; G.seen[fo.sp] = 1;
            (m.drops || []).forEach(dr => { const prob = Math.min(1, dr[1] * (1 + 0.12 * pist)); if (Math.random() < prob) { const q = dr[2] || 1; res.drops[dr[0]] = (res.drops[dr[0]] || 0) + q; } });
        });
        B.foes.filter(f => f.minion).forEach(() => { });
        res.den = Math.round(res.den * (1 + 0.12 * pist));
        G.deniers += res.den;
        Object.keys(res.drops).forEach(k => giveItem(k, res.drops[k]));
        B.heroes.forEach(h => {
            if (h.ko) return;
            const before = techsOf(h.id).length;
            addXp(h.id, res.xp).forEach(l => res.levels.push(HEROES[h.id].nom + ' passe niveau ' + l));
            if (techsOf(h.id).length > before) res.techs.push(HEROES[h.id].nom + ' apprend : ' + techsOf(h.id)[before].nom);
        });
        return res;
    },
    /* Whole fight without drawing, for tests: all heroes under the allied AI. */
    sim(cfg, limit) {
        const B = Combat.make(cfg); B.ctrl = [null, null];
        let guard = 0;
        while (!B.over && guard < (limit || 60 * 30)) { Combat.step(B, 1 / 30, null); guard += 1 / 30; }
        return { B, win: B.over === 'win', t: B.t, hp: B.heroes.map(h => Math.round(h.hp)) };
    }
};
