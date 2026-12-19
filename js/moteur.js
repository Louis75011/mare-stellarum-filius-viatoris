"use strict";

/*
 * Engine: input (keyboard, gamepads, pointer), canvas interface toolkit, scene stack, dialogues.
 * Abstract actions for menus and the map: left right up down ok back menu tabL tabR act
 * Battle: Inp.player(0 or 1) gives movement, attack, technique, guard and swap, with one pad per player.
 */
const FONT = 'Georgia, "Times New Roman", serif';
const opts = { coop: false, auto: true };      // coop: two players in battle (second takes the first ally)

const KEYMAP = {
    ArrowLeft: ['left'], KeyA: ['left'], KeyQ: ['left'], ArrowRight: ['right'], KeyD: ['right'],
    ArrowUp: ['up'], KeyW: ['up'], KeyZ: ['up'], ArrowDown: ['down'], KeyS: ['down'],
    Space: ['ok'], Enter: ['ok'], NumpadEnter: ['ok'], KeyE: ['ok'],
    Backspace: ['back'], KeyX: ['back'],
    Tab: ['menu'], KeyM: ['menu'], KeyI: ['menu'],
    BracketLeft: ['tabL'], BracketRight: ['tabR'], PageUp: ['tabL'], PageDown: ['tabR']
};
const ACTIONS = ['left', 'right', 'up', 'down', 'ok', 'back', 'menu', 'tabL', 'tabR'];
const PADMAP = { 0: ['ok'], 1: ['back'], 2: ['ok'], 3: ['menu'], 4: ['tabL'], 5: ['tabR'], 8: ['menu'], 12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'] };
/* Battle keys */
const BK1 = { l: ['KeyA', 'KeyQ'], r: ['KeyD'], u: ['KeyW', 'KeyZ'], d: ['KeyS'], atk: ['Space', 'KeyJ'], tech: ['KeyK', 'KeyE'], guard: ['KeyL', 'ShiftLeft'], swap: ['Tab', 'KeyR'] };
const BK1_SOLO = { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], atk: ['Enter'], tech: [], guard: [], swap: [] };
const BK2 = { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], atk: ['Enter', 'NumpadEnter'], tech: ['ShiftRight'], guard: ['ControlRight', 'Slash'], swap: [] };

const Inp = (() => {
    const keys = new Set(), taps = new Set();
    let cur = {}, prev = {}, rep = {}, queue = [], clicks = [], wheel = 0;
    let padOn = false, padUsed = 0, padCount = 0;
    const hover = { x: -1, y: -1, active: false };
    let blocked = false;
    const bs = [{ atk: 0, tech: 0, guard: 0, swap: 0 }, { atk: 0, tech: 0, guard: 0, swap: 0 }];
    const bout = [{}, {}];

    window.addEventListener('keydown', (e) => {
        if (typeof SalleIntro !== 'undefined' && SalleIntro.active()) return;
        if (e.ctrlKey && e.code !== 'ControlRight' || e.metaKey || e.altKey) return;
        const known = KEYMAP[e.code] || e.code.startsWith('Shift') || e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'KeyL' || e.code === 'KeyR' || e.code === 'Slash' || e.code === 'ControlRight';
        if (e.repeat) { if (known && (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab')) e.preventDefault(); return; }
        if (known) {
            keys.add(e.code); taps.add(e.code); padUsed = 0;
            if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab' || e.code === 'Slash') e.preventDefault();
        }
        audio.unlock();
    });
    window.addEventListener('keyup', (e) => { keys.delete(e.code); });
    window.addEventListener('blur', () => { keys.clear(); });
    function toLogical(canvas, e) {
        const r = canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height };
    }
    function bind(canvas) {
        canvas.addEventListener('pointerdown', (e) => {
            audio.unlock();
            const p = toLogical(canvas, e);
            hover.x = p.x; hover.y = p.y; hover.active = true;
            clicks.push(p);
            e.preventDefault();
        });
        canvas.addEventListener('pointermove', (e) => { const p = toLogical(canvas, e); hover.x = p.x; hover.y = p.y; hover.active = e.pointerType !== 'touch'; });
        canvas.addEventListener('pointerleave', () => { hover.active = false; });
        canvas.addEventListener('wheel', (e) => { wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    function pads() {
        let list = [];
        try { list = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(p => p && p.connected); } catch (e) { list = []; }
        padCount = list.length; padOn = list.length > 0;
        return list;
    }
    const heldAny = (codes) => codes.some(c => keys.has(c));
    function battleFor(n, list) {
        const map = n === 1 ? BK2 : (opts.coop ? BK1 : BK1);
        const b = bs[n];
        const o = { mx: 0, my: 0, atk: false, tech: false, guard: false, swap: false };
        const mv = (m) => {
            if (heldAny(m.l)) o.mx -= 1; if (heldAny(m.r)) o.mx += 1; if (heldAny(m.u)) o.my -= 1; if (heldAny(m.d)) o.my += 1;
        };
        if (n === 0 || opts.coop) mv(map);
        if (n === 0 && !opts.coop) mv(BK1_SOLO);
        o.atk = heldAny(map.atk) || (n === 0 && !opts.coop && heldAny(BK1_SOLO.atk));
        o.tech = heldAny(map.tech); o.guard = heldAny(map.guard); o.swap = heldAny(map.swap);
        const p = list[opts.coop ? n : 0];
        if (p && (n === 0 || opts.coop)) {
            const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
            if (Math.abs(ax) > 0.25) o.mx += ax; if (Math.abs(ay) > 0.25) o.my += ay;
            if (p.buttons[14] && p.buttons[14].pressed) o.mx -= 1; if (p.buttons[15] && p.buttons[15].pressed) o.mx += 1;
            if (p.buttons[12] && p.buttons[12].pressed) o.my -= 1; if (p.buttons[13] && p.buttons[13].pressed) o.my += 1;
            const bp = (i) => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.6);
            if (bp(0) || bp(7)) o.atk = true; if (bp(2)) o.tech = true; if (bp(1) || bp(6)) o.guard = true; if (bp(3) || bp(5) || bp(4)) o.swap = true;
            if (o.atk || o.tech || o.guard || Math.abs(o.mx) + Math.abs(o.my) > 0.3) padUsed = 1;
        }
        const len = Math.hypot(o.mx, o.my); if (len > 1) { o.mx /= len; o.my /= len; }
        ['atk', 'tech', 'guard', 'swap'].forEach(k => { o[k + 'P'] = o[k] && !b[k]; b[k] = o[k] ? 1 : 0; });
        bout[n] = o;
    }
    /* Called once per frame before the scenes. */
    function update(dt) {
        prev = cur; cur = {};
        keys.forEach(code => { (KEYMAP[code] || []).forEach(a => { cur[a] = true; }); });
        taps.forEach(code => { (KEYMAP[code] || []).forEach(a => { cur[a] = true; }); }); taps.clear();
        const list = pads();
        const p = list[0];
        if (p) {
            Object.keys(PADMAP).forEach(b => { const btn = p.buttons[b]; if (btn && (btn.pressed || btn.value > 0.6)) PADMAP[b].forEach(a => { cur[a] = true; }); });
            const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
            if (ax < -0.5) cur.left = true; if (ax > 0.5) cur.right = true; if (ay < -0.55) cur.up = true; if (ay > 0.55) cur.down = true;
            if (Object.keys(cur).length) padUsed = 1;
        }
        queue = [];
        ACTIONS.forEach(a => {
            const was = prev[a], is = cur[a];
            if (is && !was) { queue.push(a); rep[a] = 0.38; }
            else if (is && was && (a === 'up' || a === 'down' || a === 'left' || a === 'right' || a === 'tabL' || a === 'tabR')) { rep[a] -= dt; if (rep[a] <= 0) { queue.push(a); rep[a] = 0.1; } }
        });
        battleFor(0, list); battleFor(1, list);
    }
    return {
        bind, update,
        held: (a) => !!cur[a] && !blocked,
        pressed: (a) => !blocked && queue.includes(a),
        justPressed: (a) => !blocked && !!cur[a] && !prev[a],
        player: (n) => (blocked ? {} : bout[n] || {}),
        takeClicks() { const c = clicks; clicks = []; return blocked ? [] : c; },
        takeWheel() { const w = wheel; wheel = 0; return w; },
        hover,
        get padOn() { return padOn; },
        get padCount() { return padCount; },
        get padActive() { return padOn && padUsed === 1; },
        block(b) { blocked = b; if (b) { cur = {}; prev = {}; queue = []; clicks = []; keys.clear(); taps.clear(); } },
        clear() { cur = {}; prev = {}; queue = []; clicks = []; keys.clear(); taps.clear(); }
    };
})();

/* ---------- Canvas interface toolkit ---------- */
const UI = {
    hits: [], toasts: [], t: 0,
    font(size, bold) { return (bold ? 'bold ' : '') + size + 'px ' + FONT; },
    text(c, s, x, y, o) {
        o = o || {};
        c.font = UI.font(o.size || 16, o.bold);
        c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'alphabetic';
        if (o.shadow !== false) { c.fillStyle = 'rgba(0,0,0,.65)'; c.fillText(s, x + 1, y + 1); }
        c.fillStyle = o.col || '#eef0f6';
        c.fillText(s, x, y);
    },
    wrap(c, s, w, size, bold) {
        c.font = UI.font(size, bold);
        const out = [];
        String(s).split('\n').forEach(par => {
            let line = '';
            par.split(' ').forEach(word => {
                const test = line ? line + ' ' + word : word;
                if (c.measureText(test).width > w && line) { out.push(line); line = word; } else line = test;
            });
            out.push(line);
        });
        return out;
    },
    para(c, s, x, y, w, o) {
        o = o || {};
        const size = o.size || 15, lh = o.lh || Math.round(size * 1.3);
        const lines = UI.wrap(c, s, w, size, o.bold);
        lines.forEach((l, i) => UI.text(c, l, x, y + i * lh, o));
        return lines.length * lh;
    },
    panel(c, x, y, w, h, o) {
        o = o || {};
        c.save();
        const g = c.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, o.top || 'rgba(24,32,58,.95)'); g.addColorStop(1, o.bot || 'rgba(10,14,30,.96)');
        c.fillStyle = g; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, 8); else c.rect(x, y, w, h); c.fill();
        c.strokeStyle = o.stroke || '#c9a85a'; c.lineWidth = 2; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; c.strokeRect(x + 4, y + 4, w - 8, h - 8);
        c.restore();
    },
    hit(x, y, w, h, fn, id) { UI.hits.push({ x, y, w, h, fn, id }); },
    button(c, label, x, y, w, h, o) {
        o = o || {};
        const dis = o.disabled;
        c.save();
        c.fillStyle = o.sel ? 'rgba(70,96,160,.95)' : 'rgba(22,30,54,.92)';
        c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, 6); else c.rect(x, y, w, h); c.fill();
        c.strokeStyle = o.sel ? '#f1d37a' : (dis ? '#4a4a5a' : '#8a7a46'); c.lineWidth = o.sel ? 2.5 : 1.5; c.stroke();
        c.restore();
        UI.text(c, label, x + (o.align === 'left' ? 12 : w / 2), y + h / 2 + (o.size || 16) * 0.34, { size: o.size || 16, align: o.align === 'left' ? 'left' : 'center', col: dis ? '#7d7d8a' : (o.col || '#f2ecd6'), bold: o.sel });
        if (o.sub) UI.text(c, o.sub, x + w - 10, y + h / 2 + 5, { size: 13, align: 'right', col: o.subCol || '#c9c09a' });
        if (o.fn) UI.hit(x, y, w, h, o.fn, o.id);
    },
    bar(c, x, y, w, h, frac, col, back) {
        c.fillStyle = back || 'rgba(0,0,0,.55)'; c.fillRect(x, y, w, h);
        c.fillStyle = col; c.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
        c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    },
    hpColor(f) { return f > 0.5 ? '#5ec24a' : f > 0.22 ? '#e0b23a' : '#d9473a'; },
    toast(msg, ms) { UI.toasts.push({ s: msg, t: (ms || 2600) / 1000 }); if (UI.toasts.length > 4) UI.toasts.shift(); },
    drawToasts(c, dt) {
        UI.toasts.forEach(t => { t.t -= dt; });
        UI.toasts = UI.toasts.filter(t => t.t > 0);
        UI.toasts.forEach((t, i) => {
            c.font = UI.font(15, true);
            const w = Math.min(780, c.measureText(t.s).width + 36), x = VW / 2 - w / 2, y = 14 + i * 38;
            c.globalAlpha = Math.min(1, t.t * 2.5);
            UI.panel(c, x, y, w, 32, { stroke: '#f1d37a' });
            UI.text(c, t.s, VW / 2, y + 21, { size: 15, bold: true, align: 'center' });
            c.globalAlpha = 1;
        });
    },
    nav(a, i, n, cols) {
        cols = cols || 1;
        if (!n) return 0;
        if (a === 'down') return i + cols < n ? i + cols : (cols === 1 ? 0 : i);
        if (a === 'up') return i - cols >= 0 ? i - cols : (cols === 1 ? n - 1 : i);
        if (a === 'right' && cols > 1) return i + 1 < n ? i + 1 : i;
        if (a === 'left' && cols > 1) return i - 1 >= 0 ? i - 1 : i;
        return i;
    }
};

/* ---------- Scenes ---------- */
const Game = {
    stack: [], pending: [],
    get top() { return this.stack[this.stack.length - 1]; },
    push(s) { this.pending.push(['push', s]); },
    pop() { this.pending.push(['pop']); },
    replace(s) { this.pending.push(['replace', s]); },
    reset(s) { this.pending.push(['reset', s]); },
    flush() {
        while (this.pending.length) {
            const [k, s] = this.pending.shift();
            if (k === 'push') { this.stack.push(s); if (s.enter) s.enter(); }
            else if (k === 'pop') { const o = this.stack.pop(); if (o && o.leave) o.leave(); const t = this.top; if (t && t.resume) t.resume(); }
            else if (k === 'replace') { const o = this.stack.pop(); if (o && o.leave) o.leave(); this.stack.push(s); if (s.enter) s.enter(); }
            else if (k === 'reset') { this.stack.forEach(o => o.leave && o.leave()); this.stack = [s]; if (s.enter) s.enter(); }
        }
    },
    update(dt) {
        this.flush();
        UI.t += dt;
        const top = this.top;
        if (!top) return;
        Inp.update(dt);
        const clicks = Inp.takeClicks();
        const wheel = Inp.takeWheel();
        if (top.update) top.update(dt);
        if (top.act) ACTIONS.forEach(a => { if (Inp.pressed(a)) top.act(a); });
        if (wheel && top.wheel) top.wheel(wheel);
        clicks.forEach(p => { Game.click(p); });
        this.flush();
    },
    click(p) {
        for (let i = UI.hits.length - 1; i >= 0; i--) {
            const h = UI.hits[i];
            if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) { h.fn(p); return true; }
        }
        const top = this.top;
        if (top && top.click) top.click(p);
        return false;
    },
    draw(c) {
        UI.hits = [];
        let from = this.stack.length - 1;
        while (from > 0 && this.stack[from].transparent) from--;
        for (let i = from; i < this.stack.length; i++) { c.save(); this.stack[i].draw(c); c.restore(); }
    }
};

/* ---------- Dialogue and choices ---------- */
function Dialogue(who, lines, opt) {
    opt = opt || {};
    const d = {
        transparent: true, i: 0, shown: 0, choice: 0, done: false,
        enter() { audio.sfx('valide'); },
        update(dt) { const l = lines[this.i] || ''; if (this.shown < l.length) { const before = Math.floor(this.shown); this.shown = Math.min(l.length, this.shown + dt * 55); if (Math.floor(this.shown) !== before && before % 3 === 0) audio.sfx('texte'); } },
        advance() {
            const l = lines[this.i] || '';
            if (this.shown < l.length) { this.shown = l.length; return; }
            if (this.i < lines.length - 1) { this.i++; this.shown = 0; audio.sfx('curseur'); return; }
            if (opt.choices) { this.done = true; return; }
            Game.pop(); if (opt.then) opt.then();
        },
        pick(k) { audio.sfx('valide'); Game.pop(); const ch = opt.choices[k]; if (ch.fn) ch.fn(); },
        act(a) {
            if (this.done) {
                if (a === 'up' || a === 'down') { this.choice = (this.choice + (a === 'down' ? 1 : opt.choices.length - 1)) % opt.choices.length; audio.sfx('curseur'); }
                else if (a === 'ok') this.pick(this.choice);
                else if (a === 'back' && opt.cancel !== false) { Game.pop(); }
                return;
            }
            if (a === 'ok') this.advance();
            else if (a === 'back' && opt.skippable !== false) { this.i = lines.length - 1; this.shown = (lines[this.i] || '').length; }
        },
        click() { if (!this.done) this.advance(); },
        draw(c) {
            const x = 40, y = VH - 170, w = VW - 80, h = 150;
            UI.hit(0, 0, VW, VH, () => { if (!this.done) this.advance(); });
            UI.panel(c, x, y, w, h);
            if (who) { UI.panel(c, x + 18, y - 18, Math.max(120, who.length * 11 + 36), 32, { stroke: '#f1d37a' }); UI.text(c, who, x + 36, y + 4, { size: 17, bold: true, col: '#f1d37a' }); }
            const l = (lines[this.i] || '').slice(0, Math.floor(this.shown));
            UI.para(c, l, x + 28, y + 42, w - 56, { size: 18, lh: 25 });
            if (this.done) {
                opt.choices.forEach((ch, k) => UI.button(c, ch.label, x + w - 330, y - 8 - (opt.choices.length - k) * 38 + 22 + 4, 320, 32, { sel: k === this.choice, fn: () => this.pick(k), size: 14 }));
            } else if (this.shown >= (lines[this.i] || '').length) {
                UI.text(c, '▼', x + w - 36, y + h - 18 + Math.sin(UI.t * 5) * 2, { size: 16, col: '#f1d37a' });
            }
        }
    };
    return d;
}
function speak(who, lines, then) { Game.push(Dialogue(who, Array.isArray(lines) ? lines : [lines], { then })); }

/* A menu in the middle of the screen. options: { label, sub, disabled, fn } */
function Choice(title, options, opt) {
    opt = opt || {};
    const s = {
        transparent: true, i: 0,
        act(a) {
            if (a === 'up' || a === 'down') { this.i = (this.i + (a === 'down' ? 1 : options.length - 1)) % options.length; audio.sfx('curseur'); }
            else if (a === 'ok') this.pick(this.i);
            else if (a === 'back' && opt.cancel !== false) { audio.sfx('retour'); Game.pop(); if (opt.onCancel) opt.onCancel(); }
        },
        pick(k) { const o = options[k]; if (o.disabled) { audio.sfx('erreur'); return; } audio.sfx('valide'); Game.pop(); if (o.fn) o.fn(); },
        draw(c) {
            UI.hit(0, 0, VW, VH, () => {});
            c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, VW, VH);
            const w = opt.w || 460, hh = 70 + options.length * 44 + (opt.text ? 60 : 0), x = (VW - w) / 2, y = (VH - hh) / 2;
            UI.panel(c, x, y, w, hh);
            UI.text(c, title, VW / 2, y + 36, { size: 20, bold: true, align: 'center', col: '#f1d37a' });
            let oy = y + 54;
            if (opt.text) oy += UI.para(c, opt.text, x + 24, oy + 6, w - 48, { size: 15 }) + 6;
            options.forEach((o, k) => UI.button(c, o.label, x + 30, oy + k * 44, w - 60, 36, { sel: k === this.i, disabled: o.disabled, sub: o.sub, fn: () => { this.i = k; this.pick(k); } }));
        }
    };
    return s;
}
