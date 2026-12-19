"use strict";

/* The map: exploration of towns and dungeons seen in perspective, dialogues, chests, doors, altars, visible monsters. */

const HERO_PAL = (id) => { const h = HEROES[id]; return [h.col, h.hair, h.skin]; };
const solidChar = (ch) => SOLID_TILES.has(ch);

const World = {
    M: null, id: null, px: 0, py: 0, ang: Math.PI / 2, walk: 0, trail: [], mons: [], npcs: [], boss: null, grace: 0, t: 0,
    bumpT: 0, bumpCh: null, fade: 0, fadeTo: null, openGate: {}, cache: {},
    load(id, at, pos) {
        const M = CARTES[id];
        this.M = M; this.id = id; G.carte = id;
        let p;
        if (pos) p = pos; else {
            const sp = M.spawns && (M.spawns[at] || M.spawns.depart || M.spawns.monde);
            p = sp ? { x: sp[0], y: sp[1] } : { x: 2, y: 2 };
        }
        this.px = (p.x + 0.5) * TILE; this.py = (p.y + 0.5) * TILE; this.trail = [];
        for (let i = 0; i < 40; i++) this.trail.push([this.px, this.py]);
        this.mons = (M.monstres || []).map((m, i) => ({ sp: m.sp, x: (m.x + 0.5) * TILE, y: (m.y + 0.5) * TILE, hx: (m.x + 0.5) * TILE, hy: (m.y + 0.5) * TILE, st: 'idle', t: Math.random() * 3, ang: Math.PI / 2, seed: i, dead: false }));
        this.npcs = (M.npcs || []).map(n => Object.assign({}, n, { fx: (n.x + 0.5) * TILE, fy: (n.y + 0.5) * TILE, ang: Math.PI / 2 }));
        this.boss = (M.boss && !G.boss[M.boss.id]) ? { id: M.boss.id, x: (M.boss.x + 0.5) * TILE, y: (M.boss.y + 0.5) * TILE, t: 0 } : null;
        this.grace = 1.5; this.bumpT = 0;
        if (M.type === 'ville') G.last = { carte: id, x: Math.round(p.x), y: Math.round(p.y) };
        Cam.x = this.px; Cam.y = this.py;
        G.carte = id; G.px = this.px; G.py = this.py;
        audio.music(M.musique);
    },
    tile(tx, ty) { const M = this.M; if (ty < 0 || tx < 0 || ty >= M.h || tx >= M.w) return '#'; return M.g[ty][tx]; },
    solidAt(x, y) {
        const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), ch = this.tile(tx, ty);
        if (ch === 'X' && this.openGate[this.id]) return false;
        return solidChar(ch);
    },
    blocked(x, y) {
        const rx = 13, ry = 8;
        for (const [ox, oy] of [[-rx, -ry], [rx, -ry], [-rx, ry], [rx, ry]]) if (this.solidAt(x + ox, y + oy)) return true;
        for (const n of this.npcs) if (Math.abs(n.fx - x) < 22 && Math.abs(n.fy - y) < 16) return true;
        for (const c of this.M.coffres || []) { const cx = (c.x + 0.5) * TILE, cy = (c.y + 0.5) * TILE; if (Math.abs(cx - x) < 22 && Math.abs(cy - y) < 14) return true; }
        return false;
    },
    leader() { return G.actif; },
    cycleLeader(d) {
        const p = party(); if (p.length < 2) return;
        const i = p.indexOf(G.actif); G.actif = p[(i + d + p.length) % p.length]; audio.sfx('permute'); UI.toast('Au premier rang : ' + HEROES[G.actif].nom, 1400);
    },
    go(id, at) { this.fadeTo = { id, at }; this.fade = 0.001; audio.sfx('warp'); },
    chestOpen(c) {
        const key = this.id + ':' + c.id;
        if (G.coffres[key]) return;
        G.coffres[key] = true;
        const lines = [];
        const pist = bestComp('pistage');
        Object.keys(c.loot || {}).forEach(k => { giveItem(k, c.loot[k]); lines.push(OBJETS[k].nom + (c.loot[k] > 1 ? ' x' + c.loot[k] : '')); });
        if (c.den) { const d = Math.round(c.den * (0.85 + Math.random() * 0.3) * (1 + 0.12 * pist)); G.deniers += d; lines.push(d + ' deniers'); }
        audio.sfx(c.cle ? 'clef' : 'coffre');
        persist();
        speak('', ['Vous ouvrez le coffre : ' + lines.join(', ') + '.']);
    },
    interact() {
        const fx = Math.cos(this.ang), fy = Math.sin(this.ang);
        let best = null, bd = 1e9;
        const cand = (d, what) => { if (d < bd) { bd = d; best = what; } };
        this.npcs.forEach(n => { const d = Math.hypot(n.fx - this.px, n.fy - this.py); if (d < 62) cand(d, { npc: n }); });
        (this.M.coffres || []).forEach(c => { const d = Math.hypot((c.x + 0.5) * TILE - this.px, (c.y + 0.5) * TILE - this.py); if (d < 62 && !G.coffres[this.id + ':' + c.id]) cand(d, { coffre: c }); });
        if (best) return best;
        for (const dist of [22, 36, 52]) {
            const x = this.px + fx * dist, y = this.py + fy * dist, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), ch = this.tile(tx, ty);
            if ('ifascmX+G'.includes(ch)) return { tile: ch, tx, ty };
        }
        // around the player (any adjacent altar)
        const ptx = Math.floor(this.px / TILE), pty = Math.floor(this.py / TILE);
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const ch = this.tile(ptx + i, pty + j); if (ch === '+' || ('ifascm'.includes(ch) && j === -1 && i === 0)) return { tile: ch, tx: ptx + i, ty: pty + j }; }
        return null;
    },
    act(target) {
        if (!target) return;
        if (target.npc) { const n = target.npc; n.ang = Math.atan2(this.py - n.fy, this.px - n.fx); npcTalk(n); return; }
        if (target.coffre) { this.chestOpen(target.coffre); return; }
        const ch = target.tile;
        if (ch === '+') { Game.push(AltarScene({ tx: target.tx, ty: target.ty })); return; }
        if (ch === 'G') { speak('', ['La tombe de Cassius Viator, sous le grand chêne. Les villageois y déposent des fleurs depuis seize ans.', 'Sur la pierre, une étoile gravée à la main et ces mots : « Per aspera ad astra. »']); return; }
        if (ch === 'X') {
            const g = this.M.gate;
            if (g && invCount(g.cle) > 0) { takeItem(g.cle, 1); this.openGate[this.id] = true; audio.sfx('porte'); UI.toast('La porte s’ouvre.'); }
            else { audio.sfx('erreur'); speak('', ['Une porte scellée. Il faut une clé, cachée quelque part dans ce lieu : cherchez les coffres des salles latérales.']); }
            return;
        }
        if ('ifascm'.includes(ch)) { const lieu = this.M.lieux[ch]; if (lieu) openLieu(lieu); }
    },
    warpAt(tx, ty) { return (this.M.warps || {})[tx + ',' + ty]; },
    warpOff(q, r) { const w = this.warpAt(q, r); return !!(w && w.needBoss && !G.boss[w.needBoss]); },
    startBattle(group, boss) {
        const foes = group.map(m => ({ sp: m.sp }));
        audio.sfx('rencontre');
        Combat.start({
            foes, boss: boss || null, arena: ARENE_OF[this.M.theme] || 'prairie', carte: this.id,
            done: (res) => { World.afterBattle(res, group, boss); }
        });
    },
    afterBattle(res, group, boss) {
        Game.pop();               // the combat scene
        audio.music(this.M.musique);
        this.grace = 2.5;
        if (res.win) {
            group.forEach(m => { m.dead = true; });
            if (boss) { this.boss = null; Story.bossOutro(boss); }
        } else if (!res.fled) { Story.defeat(); } else { this.grace = 4; }
        persist();
    },
    rescue() {
        const l = G.last || { carte: 'vicus', x: 2, y: 13 };
        healAll(); HERO_IDS.forEach(id => { G.H[id].pv = Math.round(heroStats(id).pv * 0.5); });
        this.load(l.carte, null, { x: l.x, y: l.y });
    },
    update(dt) {
        const M = this.M; this.t += dt; G.play += dt;
        Cam.shake = Math.max(0, Cam.shake - dt * 4);
        if (this.fadeTo) {
            this.fade += dt * 3;
            if (this.fade >= 1) {
                const f = this.fadeTo; this.fadeTo = null;
                if (f.id === '@monde') { Game.push(WorldMapScene()); this.fade = 0; }
                else { this.load(f.id, f.at); this.fade = -1; persist(); Salle.firstGuide('monde'); }
            }
            return;
        }
        if (this.fade < 0) { this.fade = Math.min(0, this.fade + dt * 3); }
        if (Inp.pressed('menu')) { audio.sfx('valide'); Game.push(MenuScene()); return; }
        if (Inp.pressed('tabR')) this.cycleLeader(1);
        if (Inp.pressed('tabL')) this.cycleLeader(-1);
        // movement
        let mx = (Inp.held('right') ? 1 : 0) - (Inp.held('left') ? 1 : 0), my = (Inp.held('down') ? 1 : 0) - (Inp.held('up') ? 1 : 0);
        if (Inp.padActive) { const p = Inp.player(0); if (Math.abs(p.mx) + Math.abs(p.my) > 0.2) { mx = p.mx; my = p.my; } }
        const len = Math.hypot(mx, my);
        const sp = 150 * (1 + (eqItem(G.actif, 'acc') ? eqItem(G.actif, 'acc').vitp || 0 : 0));
        let moved = false;
        if (len > 0.1) {
            if (len > 1) { mx /= len; my /= len; }
            const vx = mx * sp * dt, vy = my * sp * dt;
            let bl = false;
            if (!this.blocked(this.px + vx, this.py)) this.px += vx; else if (vx) bl = this.bumpCheck(this.px + Math.sign(vx) * 16, this.py);
            if (!this.blocked(this.px, this.py + vy)) this.py += vy; else if (vy) bl = this.bumpCheck(this.px, this.py + Math.sign(vy) * 12) || bl;
            if (!bl) { this.bumpT = 0; this.bumpCh = null; }
            this.ang = Math.atan2(my, mx); this.walk += dt * 11; moved = true;
            const last = this.trail[0];
            if (Math.hypot(last[0] - this.px, last[1] - this.py) > 6) { this.trail.unshift([this.px, this.py]); if (this.trail.length > 60) this.trail.pop(); }
        } else { this.bumpT = 0; this.bumpCh = null; }
        if (Inp.pressed('ok')) this.act(this.interact());
        // door bump
        if (this.bumpCh && this.bumpT > 0.22) { const ch = this.bumpCh; this.bumpT = 0; this.bumpCh = null; if ('ifascm'.includes(ch)) { const l = M.lieux[ch]; if (l) openLieu(l); } else if (ch === 'X') this.act({ tile: 'X' }); }
        // warps
        const tx = Math.floor(this.px / TILE), ty = Math.floor(this.py / TILE), w = this.warpAt(tx, ty);
        if (w && !this.fadeTo) {
            if (w.needBoss && !G.boss[w.needBoss]) { if (!this._wmsg || this.t - this._wmsg > 3) { this._wmsg = this.t; UI.toast('Le portail est scellé : le gardien veille encore.'); } }
            else { this.go(w.to, w.at); }
        }
        // monsters
        this.grace = Math.max(0, this.grace - dt);
        const lead = HEROES[G.actif];
        for (const m of this.mons) {
            if (m.dead) continue;
            const md = Math.hypot(m.x - this.px, m.y - this.py);
            m.t += dt;
            if (md < 230 && this.grace <= 0) { m.st = 'chase'; } else if (md > 340) m.st = 'idle';
            let vx = 0, vy = 0;
            const spd = (m.st === 'chase' ? 62 : 22) * (MONSTRES[m.sp].ia === 'swarm' ? 1.3 : 1);
            if (m.st === 'chase') { vx = (this.px - m.x) / md; vy = (this.py - m.y) / md; }
            else { const a = m.t * 0.7 + m.seed; vx = Math.cos(a) * 0.6; vy = Math.sin(a * 1.3) * 0.6; if (Math.hypot(m.x - m.hx, m.y - m.hy) > 90) { vx = (m.hx - m.x) / 90; vy = (m.hy - m.y) / 90; } }
            const nx = m.x + vx * spd * dt, ny = m.y + vy * spd * dt;
            if (!this.solidAt(nx, m.y)) m.x = nx; if (!this.solidAt(m.x, ny)) m.y = ny;
            if (vx || vy) m.ang = Math.atan2(vy, vx);
            if (md < 30 && this.grace <= 0 && !this.fadeTo) {
                const group = this.mons.filter(o => !o.dead && Math.hypot(o.x - m.x, o.y - m.y) < 150).slice(0, 3);
                this.startBattle(group, null);
                return;
            }
        }
        if (this.boss) {
            this.boss.t += dt;
            const bd = Math.hypot(this.boss.x - this.px, this.boss.y - this.py);
            if (bd < 110 && this.grace <= 0 && !this.fadeTo) { const id = this.boss.id; this.grace = 3; Story.bossIntro(id, () => this.startBattle([{ sp: id }], id)); }
        }
        // NPC idle gaze
        this.npcs.forEach(n => { const d = Math.hypot(n.fx - this.px, n.fy - this.py); if (d < 110) n.ang = Math.atan2(this.py - n.fy, this.px - n.fx); });
        // camera
        const T = TILE;
        const tx0 = this.px, ty0 = this.py + 20;
        Cam.x += (tx0 - Cam.x) * Math.min(1, dt * 6); Cam.y += (ty0 - Cam.y) * Math.min(1, dt * 6);
        Cam.x = Math.max(Math.min(M.w * T / 2, 440), Math.min(Math.max(M.w * T / 2, M.w * T - 440), Cam.x));
        Cam.y = Math.max(Math.min(M.h * T / 2, 250), Math.min(Math.max(M.h * T / 2, M.h * T - 150), Cam.y));
        G.px = this.px; G.py = this.py;
    },
    bumpCheck(x, y) {
        const ch = this.tile(Math.floor(x / TILE), Math.floor(y / TILE));
        if ('ifascmX'.includes(ch) && !(ch === 'X' && this.openGate[this.id])) { if (this.bumpCh === ch) this.bumpT += 1 / 60; else { this.bumpCh = ch; this.bumpT = 0; } return true; }
        return false;
    },
    draw(c) {
        const M = this.M, ents = [];
        const p = party();
        // followers
        p.forEach((id, i) => {
            const lead = id === G.actif;
            let x = this.px, y = this.py;
            if (!lead) { const order = p.filter(h => h !== G.actif).indexOf(id) + 1; const tr = this.trail[Math.min(this.trail.length - 1, order * 9)]; x = tr[0]; y = tr[1]; }
            ents.push({ y, draw: (cc) => { P(x, y, 0); const hd = HEROES[id]; drawFigure(cc, _x, _y, _k, { pal: HERO_PAL(id), ang: lead ? this.ang : this.ang, walk: this.walk + i, wep: hd.arme === 'epee' ? 'epee' : hd.arme === 'arc' ? 'arc' : 'hache', col2: hd.col2 }); } });
        });
        this.npcs.forEach(n => ents.push({ y: n.fy, draw: (cc) => { P(n.fx, n.fy, 0); drawFigure(cc, _x, _y, _k, { pal: n.pal, ang: n.ang, robe: n.abbe || n.id === 'agathe' || n.id === 'moine' || n.id === 'ermite', walk: 0, col2: n.abbe ? '#e8d8a0' : undefined }); const near = Math.hypot(n.fx - this.px, n.fy - this.py) < 70; const mark = n.quete ? (questState(n.quete) === 0 ? '!' : (questState(n.quete) === 1 && questDone(QUETES[n.quete], n.quete) ? '?' : '')) : ''; if (mark || near) UI.text(cc, mark || '…', _x, _y - 62 * _k + Math.sin(UI.t * 5) * 2, { size: 18 * _k, bold: true, align: 'center', col: mark === '?' ? '#7ae07a' : '#ffe27a' }); } }));
        (M.coffres || []).forEach(ch => { const open = !!G.coffres[this.id + ':' + ch.id]; ents.push({ y: (ch.y + 0.5) * TILE, draw: (cc) => { P((ch.x + 0.5) * TILE, (ch.y + 0.5) * TILE, 0); drawChest(cc, _x, _y, _k, open); } }); });
        this.mons.forEach(m => { if (!m.dead) ents.push({ y: m.y, draw: (cc) => { P(m.x, m.y, 0); drawMonster(cc, _x, _y, _k * 0.9, MONSTRES[m.sp], { t: this.t, ang: m.ang, moving: true, seed: m.seed }); if (m.st === 'chase') UI.text(cc, '!', _x, _y - 56 * _k, { size: 20 * _k, bold: true, align: 'center', col: '#ff6a5a' }); } }); });
        if (this.boss) { const b = this.boss; ents.push({ y: b.y, draw: (cc) => { P(b.x, b.y, 0); drawMonster(cc, _x, _y, _k, MONSTRES[b.id], { t: b.t, ang: Math.PI / 2 }); } }); }
        c.save();
        if (Cam.shake > 0) c.translate((Math.random() - 0.5) * Cam.shake * 12, (Math.random() - 0.5) * Cam.shake * 12);
        drawMapView(c, M, ents, UI.t, { warpOff: (q, r) => this.warpOff(q, r) });
        c.restore();
        this.drawHud(c);
        if (this.fade) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, Math.abs(this.fade)) + ')'; c.fillRect(0, 0, VW, VH); }
        const tg = this.interact();
        if (tg && !this.fadeTo) {
            let label = null;
            if (tg.npc) label = 'Parler à ' + tg.npc.nom; else if (tg.coffre) label = 'Ouvrir le coffre'; else if (tg.tile === '+') label = 'Autel'; else if (tg.tile === 'X') label = 'Porte scellée'; else if (tg.tile === 'G') label = 'Lire l’inscription'; else if (M.lieux && M.lieux[tg.tile]) label = M.lieux[tg.tile].nom;
            if (label) { UI.panel(c, VW / 2 - 170, VH - 56, 340, 34, { stroke: '#f1d37a' }); UI.text(c, (Inp.padActive ? 'A' : 'Espace') + ' : ' + label, VW / 2, VH - 33, { size: 15, align: 'center' }); UI.hit(VW / 2 - 170, VH - 56, 340, 34, () => this.act(tg)); }
        }
    },
    drawHud(c) {
        const M = this.M;
        UI.panel(c, 52, 10, 290, 62, { top: 'rgba(20,28,52,.8)', bot: 'rgba(10,14,30,.8)' });
        UI.text(c, M.nom, 64, 32, { size: 15, bold: true, col: '#f1d37a' });
        UI.text(c, G.deniers + ' deniers', 330, 32, { size: 13, align: 'right', col: '#e8d8a0' });
        party().forEach((id, i) => { const st = heroStats(id), hp = heroHp(id); UI.text(c, HEROES[id].nom.slice(0, 3), 64 + i * 90, 52, { size: 11, col: id === G.actif ? '#fff' : '#9aa' }); UI.bar(c, 64 + i * 90, 56, 80, 7, hp / st.pv, UI.hpColor(hp / st.pv)); });
        const mb = UI.hit; // menu button
        UI.button(c, Inp.padActive ? 'Menu (Sel.)' : 'Menu (Tab)', VW - 150, 10, 140, 30, { size: 13, fn: () => { audio.sfx('valide'); Game.push(MenuScene()); } });
        if (party().length > 1) UI.button(c, 'Chef : ' + HEROES[G.actif].nom, VW - 150, 46, 140, 26, { size: 12, fn: () => this.cycleLeader(1) });
    },
    act2() { }
};
const ARENE_OF = { vicus: 'prairie', civitas: 'cloaque', statio: 'foret', castra: 'ruines', atrium: 'epave', cratere: 'cratere', cloaque: 'cloaque', antre: 'antre', hypogee: 'hypogee', epave: 'epave' };

const WorldScene = {
    enter() { },
    resume() { audio.music(World.M.musique); },
    update(dt) { World.update(dt); },
    act(a) { },
    draw(c) { World.draw(c); }
};
/* the keyboard action of the map: handled here to keep one press = one action */
WorldScene.act = function () { };

/* ---------- Talking to people ---------- */
function questProgress(q, id) {
    if (q.need) return Object.keys(q.need).map(k => OBJETS[k].nom + ' : ' + Math.min(invCount(k), q.need[k]) + '/' + q.need[k]).join(', ');
    if (q.kill) return Object.keys(q.kill).map(k => MONSTRES[k].nom + ' : ' + Math.min(q.kill[k], (G.kills[k] || 0) - ((G.qbase[id] || {})[k] || 0)) + '/' + q.kill[k]).join(', ');
    if (q.craft) return 'À fabriquer : ' + OBJETS[q.craft].nom;
    return '';
}
function npcTalk(n) {
    audio.sfx('curseur');
    if (n.abbe) { Story.abbe(n); return; }
    if (n.quete) {
        const id = n.quete, q = QUETES[id], st = questState(id);
        if (st === 0) {
            Game.push(Dialogue(n.nom, q.offre, { choices: [{ label: 'J’accepte : ' + q.nom, fn: () => { questAccept(id); audio.sfx('clef'); UI.toast('Quête : ' + q.nom, 2800); persist(); } }, { label: 'Plus tard' }] }));
        } else if (st === 1) {
            if (questDone(q, id)) {
                speak(n.nom, q.merci, () => {
                    const lv = questReward(id); audio.sfx('victoire'); persist();
                    const items = Object.keys(q.rec.items || {}).map(k => OBJETS[k].nom + (q.rec.items[k] > 1 ? ' x' + q.rec.items[k] : ''));
                    UI.toast('Quête accomplie : ' + q.nom, 3200);
                    speak('', ['Récompense : ' + [q.rec.den + ' deniers'].concat(items).join(', ') + '.'].concat(lv.length ? ['Niveaux gagnés : ' + lv.join(', ') + '.'] : []));
                });
            } else speak(n.nom, ['Alors, ça avance ? ' + questProgress(q, id) + '.']);
        } else speak(n.nom, ['Merci encore pour « ' + q.nom + ' ». Vous êtes quelqu’un de bien.']);
        return;
    }
    speak(n.nom, n.t());
}
