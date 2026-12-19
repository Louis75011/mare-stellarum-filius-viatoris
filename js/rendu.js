"use strict";

/*
 * 2.5D rendering in Canvas 2D: a perspective projection of the ground plane (x right, y depth, z height),
 * boxes for walls and houses, and characters and monsters drawn by code. Used by the map and by the arena.
 */
const Cam = { x: 0, y: 0, zoom: 1, shake: 0 };
const PQ = 0.00075, PA = 0.62, PB = 0.92, CX = VW / 2, CY = 310;
let _x = 0, _y = 0, _k = 1;
function P(x, y, z) {
    const r = Math.max(-900, Math.min(900, y - Cam.y));
    const k = Cam.zoom / (1 - r * PQ);
    _k = k; _x = CX + (x - Cam.x) * k; _y = CY + r * k * PA - (z || 0) * k * PB;
}
function poly(c, pts, fill, stroke) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
}
function quadGround(c, x0, y0, x1, y1, z, fill, stroke) {
    P(x0, y0, z); const ax = _x, ay = _y; P(x1, y0, z); const bx = _x, by = _y; P(x1, y1, z); const cx = _x, cy = _y; P(x0, y1, z); poly(c, [ax, ay, bx, by, cx, cy, _x, _y], fill, stroke);
}
function shade(hex, f) {
    if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
    if (hex[0] !== '#' || hex.length !== 7) return hex;
    const n = parseInt(hex.slice(1), 16), r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * f))), g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f))), b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
}
const hash2 = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function groundBox(c, x0, y0, x1, y1, h, top, front, side) {
    if (Cam.x < x0) { P(x0, y0, 0); const a = [_x, _y]; P(x0, y1, 0); const b = [_x, _y]; P(x0, y1, h); const d = [_x, _y]; P(x0, y0, h); poly(c, [a[0], a[1], b[0], b[1], d[0], d[1], _x, _y], side); }
    if (Cam.x > x1) { P(x1, y0, 0); const a = [_x, _y]; P(x1, y1, 0); const b = [_x, _y]; P(x1, y1, h); const d = [_x, _y]; P(x1, y0, h); poly(c, [a[0], a[1], b[0], b[1], d[0], d[1], _x, _y], side); }
    P(x0, y1, 0); const a = [_x, _y]; P(x1, y1, 0); const b = [_x, _y]; P(x1, y1, h); const d = [_x, _y]; P(x0, y1, h); poly(c, [a[0], a[1], b[0], b[1], d[0], d[1], _x, _y], front);
    quadGround(c, x0, y0, x1, y1, h, top);
}

/* ---------- Colour themes for the maps ---------- */
const THEMES_MAP = {
    vicus: { sol: ['#6aa040', '#62963a'], chemin: '#b8a070', mur: ['#8a8478', '#6a655a', '#5a554c'], toit: '#a8452e', facade: '#d8c8a0', feuille: '#2f7a34', tronc: '#6a4a2a', eau: '#4a8ad0', ciel: ['#8cc6ee', '#e8f2d0'], herbe: true },
    civitas: { sol: ['#a89c84', '#9e927a'], chemin: '#c8b89a', mur: ['#8a8070', '#6a6050', '#5a5040'], toit: '#7a3a3a', facade: '#e0cfa8', feuille: '#3a7a38', tronc: '#6a4a2a', eau: '#4a90c8', ciel: ['#8cb8e0', '#f0e8d0'], herbe: false },
    statio: { sol: ['#3e7a3a', '#367034'], chemin: '#9a8456', mur: ['#4a5a3a', '#3a4a2a', '#2e3a22'], toit: '#7a5a2e', facade: '#b8946a', feuille: '#1f5a2a', tronc: '#5a3a1e', eau: '#3a7ab0', ciel: ['#2a5a48', '#a8c890'], herbe: true },
    castra: { sol: ['#c0b088', '#b4a47c'], chemin: '#d4c49c', mur: ['#a09474', '#807458', '#6a5e46'], toit: '#9a6a3a', facade: '#e8d8b0', feuille: '#6a8a3a', tronc: '#7a6a4a', eau: '#4a8ac0', ciel: ['#e8c890', '#faeccc'], herbe: false },
    atrium: { sol: ['#56627a', '#4e5a72'], chemin: '#7a8aa4', mur: ['#8a96ae', '#5e6a84', '#4a566e'], toit: '#7a8aa4', facade: '#aab4c8', feuille: '#2f7a34', tronc: '#6a4a2a', eau: '#4a8ad0', ciel: ['#0a0e1c', '#2a3a60'], herbe: false, etoiles: true },
    cratere: { sol: ['#6e5a48', '#645240'], chemin: '#8a7258', mur: ['#7a5a46', '#523a2c', '#42302a'], toit: '#7a5a46', facade: '#9a7a5a', feuille: '#2f7a34', tronc: '#6a4a2a', eau: '#4a8ad0', ciel: ['#2a1a14', '#7a4a2a'], herbe: false, pierres: true },
    cloaque: { sol: ['#5a6a5c', '#4e5e50'], chemin: '#6a7a6c', mur: ['#4a5a4e', '#34423a', '#2a362e'], toit: '#4a5a4e', facade: '#6a7a6c', feuille: '#2f7a34', tronc: '#6a4a2a', eau: '#3a6a4a', ciel: ['#0e1612', '#24342c'], herbe: false, pierres: true },
    antre: { sol: ['#4e4458', '#463c50'], chemin: '#605670', mur: ['#4a3e5a', '#30263e', '#261e32'], toit: '#4a3e5a', facade: '#5a4e6a', feuille: '#2f7a34', tronc: '#6a4a2a', eau: '#3a4a8a', ciel: ['#0c0a12', '#241c34'], herbe: false, pierres: true },
    hypogee: { sol: ['#8c826a', '#80765e'], chemin: '#a09478', mur: ['#7a6e56', '#564c3a', '#443c2e'], toit: '#7a6e56', facade: '#9a8e72', feuille: '#2f7a34', tronc: '#6a4a2a', eau: '#4a8ad0', ciel: ['#14100a', '#3a2e1c'], herbe: false, pierres: true },
    epave: { sol: ['#56627a', '#4c586e'], chemin: '#6a7894', mur: ['#7a869e', '#4a566e', '#363f54'], toit: '#7a869e', facade: '#8a96ae', feuille: '#2f7a34', tronc: '#6a4a2a', eau: '#3a6a9a', ciel: ['#06080f', '#1a2442'], herbe: false, pierres: true, etoiles: true }
};
const SOLID_TILES = new Set(['#', 'T', '~', 'H', 'G', '+', 'i', 'f', 'a', 's', 'c', 'm', 'X']);

function drawSky(c, th, t) {
    const g = c.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, th.ciel[0]); g.addColorStop(0.55, th.ciel[1]); g.addColorStop(1, th.ciel[1]);
    c.fillStyle = g; c.fillRect(0, 0, VW, VH);
    if (th.etoiles) {
        for (let i = 0; i < 70; i++) { const x = (hash2(i, 1) * VW + t * 2 * (1 + (i % 3))) % VW, y = hash2(i, 2) * VH * 0.7; c.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.6 * hash2(i, 3) * (0.6 + 0.4 * Math.sin(t * 2 + i))) + ')'; c.fillRect(x, y, 1.6, 1.6); }
    }
}

/* Draws the ground, the walls and the entities of a map. ents: [{ y, draw(c) }] sorted here. */
function drawMapView(c, M, ents, t, state) {
    const th = THEMES_MAP[M.theme] || THEMES_MAP.vicus;
    const g = M.g, T = TILE;
    const r0 = Math.max(0, Math.floor((Cam.y - 520) / T)), r1 = Math.min(M.h - 1, Math.ceil((Cam.y + 340) / T));
    const c0 = Math.max(0, Math.floor((Cam.x - 640) / T)), c1 = Math.min(M.w - 1, Math.ceil((Cam.x + 640) / T));
    drawSky(c, th, t);
    // ground
    for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) {
        const ch = g[r][q];
        if (ch === '#' || ch === 'H' || ch === 'T' && M.type === 'donjon') continue;
        let col;
        if (ch === ',' ) col = th.chemin;
        else if (ch === '~') col = th.eau;
        else col = th.sol[(q + r) & 1];
        if (ch !== '~') { const v = hash2(q, r); col = shade(col.length === 7 ? col : '#808080', 0.94 + v * 0.1); }
        quadGround(c, q * T, r * T, (q + 1) * T, (r + 1) * T, 0, col, M.type === 'donjon' ? 'rgba(0,0,0,.18)' : null);
        if (ch === '~') { P((q + 0.5) * T, (r + 0.5) * T, 0); const k = _k; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; c.beginPath(); const w = Math.sin(t * 2 + q + r) * 4 * k; c.moveTo(_x - 10 * k, _y + w * 0.3); c.lineTo(_x + 10 * k, _y - w * 0.3); c.stroke(); }
        else if ((ch === '.' ) && th.herbe && hash2(q + 9, r + 3) < 0.35) { P((q + hash2(q, r + 5)) * T, (r + hash2(q + 3, r)) * T, 0); const k = _k; c.strokeStyle = shade(th.sol[0], 0.75); c.lineWidth = 1.4; c.beginPath(); c.moveTo(_x, _y); c.lineTo(_x - 2 * k, _y - 7 * k); c.moveTo(_x, _y); c.lineTo(_x + 3 * k, _y - 6 * k); c.stroke(); }
        else if (ch === '<' || ch === '>') {
            const act = !(state && state.warpOff && state.warpOff(q, r));
            P((q + 0.5) * T, (r + 0.5) * T, 0); const k = _k;
            const pulse = 0.6 + 0.4 * Math.sin(t * 4);
            c.fillStyle = act ? 'rgba(130,200,255,' + (0.35 * pulse + 0.15) + ')' : 'rgba(120,120,130,.25)';
            c.beginPath(); c.ellipse(_x, _y, 20 * k, 20 * k * PA, 0, 0, 7); c.fill();
            c.strokeStyle = act ? '#bfe4ff' : '#667'; c.lineWidth = 2; c.stroke();
            UI.text(c, ch === '<' ? '◄' : '►', _x, _y + 5, { size: 14 * k, align: 'center', col: act ? '#eaf6ff' : '#99a' });
        }
    }
    // boxes and entities, far to near
    ents = ents.slice().sort((a, b) => a.y - b.y);
    let ei = 0;
    for (let r = r0; r <= r1 + 1; r++) {
        for (let q = c0; q <= c1; q++) {
            if (r > r1) break;
            const ch = g[r][q];
            if (!SOLID_TILES.has(ch)) continue;
            const x0 = q * T, y0 = r * T, x1 = x0 + T, y1 = y0 + T;
            const n = (dx, dy) => { const row = g[r + dy]; return row === undefined || row[q + dx] === undefined ? '#' : row[q + dx]; };
            const dungeon = M.type === 'donjon';
            if (ch === '#') {
                if (n(-1, 0) === '#' && n(1, 0) === '#' && n(0, 1) === '#' && n(0, -1) === '#' && n(1, 1) === '#' && n(-1, 1) === '#') continue;
                const v = hash2(q, r);
                groundBox(c, x0, y0, x1, y1, dungeon ? 74 : 56, shade(th.mur[0], 0.95 + v * 0.1), shade(th.mur[1], 0.95 + v * 0.1), th.mur[2]);
                if (dungeon && hash2(q + 4, r + 4) < 0.2) { P(x0 + T / 2, y1, 36); const k = _k; c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(_x - 8 * k, _y - 7 * k, 16 * k, 12 * k); }
            } else if (ch === 'H' || 'ifascmX'.includes(ch)) {
                const isDoor = ch !== 'H' && ch !== 'X';
                const hh = ch === 'X' ? 56 : 96;
                if (ch === 'X') { groundBox(c, x0, y0, x1, y1, hh, '#6a5a3a', '#5a4a2e', '#4a3c26'); P(x0 + T / 2, y1, 28); const k = _k; c.strokeStyle = '#2a2014'; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(_x + i * 7 * k, _y - 22 * k); c.lineTo(_x + i * 7 * k, _y + 24 * k); c.stroke(); } }
                else {
                    groundBox(c, x0, y0, x1, y1, hh, th.toit, th.facade, shade(th.facade, 0.8));
                    P(x0 + T / 2, y1, 46); const k = _k;
                    if (!isDoor && (q + r) % 2 === 0) { c.fillStyle = '#34445e'; c.fillRect(_x - 7 * k, _y - 8 * k, 14 * k, 16 * k); c.strokeStyle = '#2a2018'; c.strokeRect(_x - 7 * k, _y - 8 * k, 14 * k, 16 * k); }
                    if (isDoor) {
                        P(x0 + T / 2, y1, 0); const bx = _x, by = _y; P(x0 + T / 2, y1, 44);
                        c.fillStyle = '#4a3220'; c.beginPath(); c.moveTo(bx - 14 * _k, by); c.lineTo(bx - 14 * _k, _y + 6 * _k); c.quadraticCurveTo(bx, _y - 8 * _k, bx + 14 * _k, _y + 6 * _k); c.lineTo(bx + 14 * _k, by); c.fill();
                        c.strokeStyle = '#c9a85a'; c.lineWidth = 1.5; c.stroke();
                        const icon = { i: '☾', f: '⚒', a: '⚗', s: '✎', c: '✚', m: '⚖' }[ch];
                        P(x0 + T / 2, y1, 70); UI.text(c, icon, _x, _y + 4, { size: 15 * _k, align: 'center', col: '#ffe8a0' });
                    }
                }
            } else if (ch === 'T') {
                P(x0 + T / 2, y0 + T / 2, 0); const k = _k, bx = _x, by = _y;
                c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(bx, by + 2 * k, 20 * k, 8 * k, 0, 0, 7); c.fill();
                if (M.theme === 'castra') { c.fillStyle = '#bcb090'; c.fillRect(bx - 8 * k, by - 62 * k, 16 * k, 62 * k); c.fillStyle = '#d4c8a8'; c.fillRect(bx - 11 * k, by - 66 * k, 22 * k, 7 * k); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(bx + 2 * k, by - 62 * k, 6 * k, 62 * k); }
                else {
                    c.fillStyle = th.tronc; c.fillRect(bx - 4 * k, by - 40 * k, 8 * k, 40 * k);
                    const sway = Math.sin(t + q) * 1.5 * k;
                    c.fillStyle = shade(th.feuille, 0.8); c.beginPath(); c.arc(bx + sway, by - 52 * k, 22 * k, 0, 7); c.fill();
                    c.fillStyle = th.feuille; c.beginPath(); c.arc(bx - 5 * k + sway, by - 58 * k, 17 * k, 0, 7); c.fill();
                    c.fillStyle = shade(th.feuille, 1.2); c.beginPath(); c.arc(bx - 9 * k + sway, by - 63 * k, 8 * k, 0, 7); c.fill();
                }
            } else if (ch === 'G') {
                groundBox(c, x0 + 10, y0 + 14, x1 - 10, y1 - 10, 22, '#b0aca0', '#908c82', '#7a766c');
                P(x0 + T / 2, y1 - 10, 12); UI.text(c, '✚', _x, _y + 4, { size: 13 * _k, align: 'center', col: '#4a463e', shadow: false });
            } else if (ch === '+') {
                groundBox(c, x0 + 8, y0 + 8, x1 - 8, y1 - 8, 24, '#d8d0b8', '#b0a890', '#8a8270');
                P(x0 + T / 2, y0 + T / 2, 40); const k = _k, pulse = 0.5 + 0.5 * Math.sin(t * 3);
                const gr = c.createRadialGradient(_x, _y, 2, _x, _y, 22 * k); gr.addColorStop(0, 'rgba(255,240,170,' + (0.55 + 0.3 * pulse) + ')'); gr.addColorStop(1, 'rgba(255,240,170,0)');
                c.fillStyle = gr; c.beginPath(); c.arc(_x, _y, 22 * k, 0, 7); c.fill();
                c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(_x, _y, 5 * k, 0, 7); c.fill();
            } else if (ch === '~') { /* water drawn on the ground */ }
        }
        while (ei < ents.length && (ents[ei].y < (r + 1) * T)) { ents[ei].draw(c); ei++; }
    }
    while (ei < ents.length) { ents[ei].draw(c); ei++; }
}

/* ---------- Characters ---------- */
function ellShadow(c, x, y, rx, ry, a) { c.fillStyle = 'rgba(0,0,0,' + (a || 0.3) + ')'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
/* o: { pal:[body, hair, skin], ang, walk, swing, wep:'epee|arc|hache', robe, scale, hurt, ko, glow, col2 } */
function drawFigure(c, x, y, k, o) {
    const s = k * (o.scale || 1), ang = o.ang === undefined ? Math.PI / 2 : o.ang;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const side = Math.abs(cs) > 0.55, back = !side && sn < 0, flip = cs < 0 ? -1 : 1;
    const pal = o.pal, walk = o.walk || 0;
    c.save(); c.translate(x, y);
    ellShadow(c, 0, 1 * s, 13 * s, 5 * s, 0.3);
    if (o.glow) { c.fillStyle = o.glow; c.beginPath(); c.arc(0, -24 * s, 28 * s, 0, 7); c.fill(); }
    if (o.ko) { c.rotate(-1.2); c.globalAlpha = 0.85; }
    if (o.hurt) c.globalAlpha = 0.55 + 0.45 * Math.sin(UI.t * 40);
    const sw = Math.sin(walk) * 4 * s;
    // legs or robe
    if (o.robe) { c.fillStyle = shade(pal[0], 0.85); c.beginPath(); c.moveTo(-10 * s, -26 * s); c.lineTo(10 * s, -26 * s); c.lineTo(13 * s, 0); c.lineTo(-13 * s, 0); c.fill(); }
    else {
        c.fillStyle = '#3a3040';
        if (side) { c.fillRect(-3 * s + sw * flip, -15 * s, 6 * s, 15 * s); c.fillRect(-3 * s - sw * flip, -15 * s, 6 * s, 15 * s); }
        else { c.fillRect(-7 * s, -15 * s + Math.max(0, -sw) * 0.5, 5 * s, 15 * s - Math.max(0, -sw) * 0.5); c.fillRect(2 * s, -15 * s + Math.max(0, sw) * 0.5, 5 * s, 15 * s - Math.max(0, sw) * 0.5); }
    }
    // weapon behind (bow back, sword when facing away)
    const handX = side ? 9 * s * flip : (cs >= 0 ? 11 * s : -11 * s), handY = -22 * s;
    const swingA = o.swing !== undefined ? o.swing : 0;
    function weapon() {
        if (!o.wep) return;
        c.save(); c.translate(handX, handY);
        const base = Math.atan2(sn * PA, cs);
        const a = o.swing !== undefined ? base - 1.0 + swingA * 2.0 * (flip > 0 ? 1 : -1) : base - 0.3;
        c.rotate(a);
        if (o.wep === 'epee') { c.fillStyle = '#d8dce8'; c.fillRect(2 * s, -1.6 * s, 26 * s, 3.2 * s); c.fillStyle = '#c9a85a'; c.fillRect(0, -4 * s, 3 * s, 8 * s); c.fillStyle = '#6a4a2a'; c.fillRect(-5 * s, -1.4 * s, 6 * s, 2.8 * s); }
        else if (o.wep === 'hache') { c.fillStyle = '#6a4a2a'; c.fillRect(-4 * s, -1.6 * s, 30 * s, 3.2 * s); c.fillStyle = '#b8bcc8'; c.beginPath(); c.moveTo(20 * s, -3 * s); c.lineTo(30 * s, -11 * s); c.lineTo(32 * s, 9 * s); c.lineTo(20 * s, 3 * s); c.fill(); }
        else if (o.wep === 'arc') { c.strokeStyle = '#8a5a2a'; c.lineWidth = 2.4 * s; c.beginPath(); c.arc(8 * s, 0, 14 * s, -1.2, 1.2); c.stroke(); c.strokeStyle = '#ddd'; c.lineWidth = 0.9 * s; c.beginPath(); c.moveTo(8 * s + 14 * s * Math.cos(-1.2), 14 * s * Math.sin(-1.2)); c.lineTo(8 * s + 14 * s * Math.cos(1.2), 14 * s * Math.sin(1.2)); c.stroke(); }
        c.restore();
    }
    if (back) weapon();
    // torso
    c.fillStyle = pal[0]; c.beginPath(); if (c.roundRect) c.roundRect(-9 * s, -34 * s, 18 * s, 21 * s, 5 * s); else c.rect(-9 * s, -34 * s, 18 * s, 21 * s); c.fill();
    c.fillStyle = o.col2 || shade(pal[0], 1.35); c.fillRect(-9 * s, -20 * s, 18 * s, 3 * s);
    if (!side) { c.fillStyle = o.col2 || shade(pal[0], 1.35); c.fillRect(-2 * s, -34 * s, 4 * s, 21 * s); }
    // arms
    c.fillStyle = shade(pal[0], 0.9);
    if (side) c.fillRect(-2 * s, -32 * s, 5 * s, 14 * s); else { c.fillRect(-13 * s, -32 * s, 5 * s, 14 * s); c.fillRect(8 * s, -32 * s, 5 * s, 14 * s); }
    c.fillStyle = pal[2]; if (!side) { c.beginPath(); c.arc(-10.5 * s, -17 * s, 2.7 * s, 0, 7); c.arc(10.5 * s, -17 * s, 2.7 * s, 0, 7); c.fill(); }
    // head
    c.fillStyle = pal[2]; c.beginPath(); c.arc(0, -42 * s, 9 * s, 0, 7); c.fill();
    c.fillStyle = pal[1];
    if (back) { c.beginPath(); c.arc(0, -43 * s, 9.6 * s, 0, 7); c.fill(); }
    else { c.beginPath(); c.arc(0, -44 * s, 9.6 * s, Math.PI, 0); c.fill(); if (side) { c.fillRect(-9.4 * s * (flip > 0 ? 1 : 0) - 1 * s, -45 * s, 5 * s, 8 * s); } else { c.fillRect(-9.6 * s, -45 * s, 3 * s, 7 * s); c.fillRect(6.6 * s, -45 * s, 3 * s, 7 * s); } }
    if (o.cagoule) { c.fillStyle = '#3a2a2a'; c.fillRect(-9 * s, -42 * s, 18 * s, 6 * s); }
    c.fillStyle = '#1e1a22';
    if (!back) { if (side) { c.beginPath(); c.arc(4.5 * s * flip, -41 * s, 1.3 * s, 0, 7); c.fill(); } else { c.beginPath(); c.arc(-3.4 * s, -41 * s, 1.3 * s, 0, 7); c.arc(3.4 * s, -41 * s, 1.3 * s, 0, 7); c.fill(); } }
    if (!back) weapon();
    c.restore();
}

/* ---------- Monsters ---------- */
function drawMonster(c, x, y, k, m, o) {
    o = o || {};
    const t = o.t || 0, ang = o.ang === undefined ? Math.PI / 2 : o.ang, s = k * (m.taille || 1) * (o.scale || 1);
    const flip = Math.cos(ang) < 0 ? -1 : 1;
    const col = o.flash ? '#ffffff' : (o.tint || m.col), col2 = o.flash ? '#ffffff' : m.col2;
    const bob = Math.sin(t * 5 + (o.seed || 0)) * 1.5 * s;
    c.save(); c.translate(x, y);
    if (m.boss) { const p = 0.5 + 0.5 * Math.sin(t * 3); ellShadow(c, 0, 2 * s, 24 * s, 9 * s, 0.35); c.fillStyle = 'rgba(' + (m.final ? '180,200,255' : '255,120,60') + ',' + (0.12 + 0.08 * p) + ')'; c.beginPath(); c.ellipse(0, 0, 34 * s, 13 * s, 0, 0, 7); c.fill(); }
    else ellShadow(c, 0, 2 * s, 15 * s, 6 * s, 0.3);
    if (o.ko) { c.globalAlpha = Math.max(0, 1 - (o.ko || 0)); c.scale(1, Math.max(0.1, 1 - (o.ko || 0) * 0.8)); }
    if (o.windup) { c.fillStyle = 'rgba(255,60,40,' + (0.15 + 0.2 * Math.sin(t * 30)) + ')'; c.beginPath(); c.arc(0, -16 * s, 26 * s, 0, 7); c.fill(); }
    const f = m.forme;
    const eye = (ex, ey, r) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, (r || 3) * s, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(ex + 0.8 * s * flip, ey, (r || 3) * 0.5 * s, 0, 7); c.fill(); };
    if (f === 'blob') {
        const sq = 1 + Math.sin(t * 4 + (o.seed || 0)) * 0.07;
        c.fillStyle = col; c.beginPath(); c.ellipse(0, -12 * s, 17 * s * sq, 13 * s / sq, 0, Math.PI, 0); c.lineTo(17 * s * sq, -2 * s); c.quadraticCurveTo(0, 6 * s, -17 * s * sq, -2 * s); c.fill();
        c.save(); c.fillStyle = col2; c.globalAlpha *= 0.5; c.beginPath(); c.ellipse(-5 * s, -17 * s, 6 * s, 3 * s, -0.5, 0, 7); c.fill(); c.restore();
        eye(-5 * s, -10 * s, 3); eye(5 * s, -10 * s, 3);
    } else if (f === 'quad') {
        const lg = Math.sin(t * 9) * 3 * s * (o.moving ? 1 : 0.2);
        c.fillStyle = shade(col, 0.7); [-12, -5, 6, 13].forEach((lx, i) => c.fillRect(lx * s - 2 * s, -9 * s, 4.5 * s, 10 * s + (i % 2 ? lg : -lg)));
        if (m.queue) { c.strokeStyle = col; c.lineWidth = 3.5 * s; c.beginPath(); c.moveTo(-17 * flip * s, -17 * s); c.quadraticCurveTo(-27 * flip * s, -26 * s, -25 * flip * s, -8 * s - (m.queue === 2 ? 14 * s : 0)); c.stroke(); }
        c.fillStyle = col; c.beginPath(); c.ellipse(0, -15 * s + bob * 0.3, 19 * s, 11 * s, 0, 0, 7); c.fill();
        if (m.epines) { c.fillStyle = col2; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 5 * s - 2.5 * s, -24 * s); c.lineTo(i * 5 * s, -32 * s); c.lineTo(i * 5 * s + 2.5 * s, -24 * s); c.fill(); } }
        c.fillStyle = col; c.beginPath(); c.ellipse(17 * flip * s, -19 * s, 10 * s, 8.5 * s, 0, 0, 7); c.fill();
        if (m.oreilles) { c.beginPath(); c.moveTo(14 * flip * s, -26 * s); c.lineTo(16 * flip * s, -35 * s); c.lineTo(20 * flip * s, -26 * s); c.fill(); }
        if (m.defense) { c.fillStyle = '#f4efe0'; c.beginPath(); c.moveTo(23 * flip * s, -17 * s); c.lineTo(31 * flip * s, -23 * s); c.lineTo(26 * flip * s, -14 * s); c.fill(); }
        if (m.couronne) { c.fillStyle = '#e8c040'; c.fillRect(11 * flip * s - 6 * s, -33 * s, 12 * s, 4 * s); }
        c.fillStyle = col2; c.beginPath(); c.ellipse(24 * flip * s, -17 * s, 3.2 * s, 2.4 * s, 0, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(19 * flip * s, -22 * s, 2.4 * s, 0, 7); c.fill(); c.fillStyle = '#1a1010'; c.beginPath(); c.arc(19.6 * flip * s, -22 * s, 1.2 * s, 0, 7); c.fill();
    } else if (f === 'flyer') {
        const fl = Math.sin(t * 22 + (o.seed || 0));
        c.translate(0, -26 * s + bob * 2);
        ellShadow(c, 0, 26 * s - bob * 2, 11 * s, 4 * s, 0.0);
        c.fillStyle = col2 === '#3a2a10' ? '#e8e0c0' : col2; c.globalAlpha *= 0.85;
        c.beginPath(); c.moveTo(0, -4 * s); c.lineTo(-20 * s, -14 * s - fl * 8 * s); c.lineTo(-6 * s, 4 * s); c.fill();
        c.beginPath(); c.moveTo(0, -4 * s); c.lineTo(20 * s, -14 * s - fl * 8 * s); c.lineTo(6 * s, 4 * s); c.fill();
        c.globalAlpha = c.globalAlpha / 0.85;
        c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 9 * s, 12 * s, 0, 0, 7); c.fill();
        if (m.rayures) { c.fillStyle = col2; c.fillRect(-9 * s, -3 * s, 18 * s, 3 * s); c.fillRect(-8 * s, 4 * s, 16 * s, 3 * s); }
        c.fillStyle = col; c.beginPath(); c.arc(0, -11 * s, 6 * s, 0, 7); c.fill();
        eye(-2.5 * s, -12 * s, 2); eye(2.5 * s, -12 * s, 2);
        c.fillStyle = '#e8b040'; c.beginPath(); c.moveTo(-2 * s, -8 * s); c.lineTo(0, -4 * s); c.lineTo(2 * s, -8 * s); c.fill();
    } else if (f === 'spider') {
        const n = m.pattes || 8, lg = Math.sin(t * 12) * 3 * s;
        c.strokeStyle = shade(col, 0.7); c.lineWidth = 2.2 * s;
        for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2) - (n / 4 - 0.5); c.beginPath(); c.moveTo(side * 6 * s, -12 * s); c.lineTo(side * 18 * s, (-22 + row * 8) * s + (i % 2 ? lg : -lg)); c.lineTo(side * 26 * s, (0 + row * 6) * s); c.stroke(); }
        c.fillStyle = col; c.beginPath(); c.ellipse(0, -13 * s, 12 * s, 9 * s, 0, 0, 7); c.fill();
        c.fillStyle = col2; c.beginPath(); c.ellipse(0, -15 * s, 5 * s, 3 * s, 0, 0, 7); c.fill();
        c.fillStyle = shade(col, 1.15); c.beginPath(); c.arc(0, -22 * s, 6.5 * s, 0, 7); c.fill();
        c.fillStyle = '#ff5a5a'; [-3, -1, 1, 3].forEach(ex => { c.beginPath(); c.arc(ex * s, -24 * s, 1.2 * s, 0, 7); c.fill(); });
        if (m.couronne) { c.fillStyle = '#e8c040'; c.fillRect(-6 * s, -31 * s, 12 * s, 3 * s); }
    } else if (f === 'golem') {
        c.fillStyle = shade(col, 0.7); c.fillRect(-12 * s, -14 * s, 9 * s, 14 * s); c.fillRect(3 * s, -14 * s, 9 * s, 14 * s);
        c.fillStyle = col; c.fillRect(-16 * s, -40 * s, 32 * s, 28 * s);
        c.fillStyle = shade(col, 1.15); c.fillRect(-16 * s, -40 * s, 32 * s, 5 * s);
        c.fillStyle = shade(col, 0.85); c.fillRect(-24 * s, -38 * s, 8 * s, 24 * s); c.fillRect(16 * s, -38 * s, 8 * s, 24 * s);
        c.fillStyle = col; c.fillRect(-9 * s, -52 * s, 18 * s, 13 * s);
        c.fillStyle = col2; c.fillRect(-6 * s, -48 * s, 4 * s, 3 * s); c.fillRect(2 * s, -48 * s, 4 * s, 3 * s);
        if (m.noyau) { const p = 0.6 + 0.4 * Math.sin(t * 4); c.fillStyle = col2; c.globalAlpha *= p; c.beginPath(); c.arc(0, -27 * s, 6 * s, 0, 7); c.fill(); c.globalAlpha = c.globalAlpha / p; }
    } else if (f === 'ghost') {
        c.translate(0, -8 * s + bob * 2); c.globalAlpha *= 0.8;
        c.fillStyle = col; c.beginPath(); c.moveTo(-14 * s, 8 * s); c.lineTo(-14 * s, -14 * s); c.quadraticCurveTo(0, -40 * s, 14 * s, -14 * s); c.lineTo(14 * s, 8 * s);
        for (let i = 0; i < 4; i++) c.quadraticCurveTo(10 * s - i * 7 * s, (i % 2 ? 4 : 14) * s, 7 * s - i * 7 * s, 8 * s);
        c.fill();
        c.fillStyle = col2; c.beginPath(); c.ellipse(-5 * s, -14 * s, 3 * s, 5 * s, 0, 0, 7); c.ellipse(5 * s, -14 * s, 3 * s, 5 * s, 0, 0, 7); c.fill();
    } else if (f === 'plant') {
        c.fillStyle = shade(col2, 0.9); c.fillRect(-4 * s, -16 * s, 8 * s, 16 * s);
        c.fillStyle = col; c.beginPath(); c.ellipse(0, -24 * s + bob * 0.3, 18 * s, 12 * s, 0, Math.PI, 0); c.lineTo(18 * s, -22 * s); c.lineTo(-18 * s, -22 * s); c.fill();
        c.fillStyle = col2; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((-9 + i * 6) * s, (-30 + (i % 2) * 5) * s, 2 * s, 0, 7); c.fill(); }
        eye(-4 * s, -18 * s, 2.4); eye(4 * s, -18 * s, 2.4);
    } else if (f === 'serpent') {
        for (let i = 5; i >= 0; i--) { c.fillStyle = i % 2 ? col : shade(col, 1.12); c.beginPath(); c.arc(Math.sin(t * 5 + i * 0.9) * 8 * s - i * 6 * flip * s, (-8 - (i === 0 ? 8 : 0)) * s + (i % 2) * 2 * s, (9 - i * 0.7) * s, 0, 7); c.fill(); }
        c.fillStyle = col2; c.beginPath(); c.arc(0, -16 * s, 3 * s, 0, 7); c.fill();
        eye(3 * flip * s, -17 * s, 2.2);
    } else if (f === 'mech' || f === 'drone') {
        if (f === 'drone') { c.translate(0, -26 * s + bob * 2); const rr = Math.sin(t * 40); c.fillStyle = 'rgba(200,220,255,.5)'; c.fillRect(-18 * s, -9 * s - 1, 36 * s * (0.7 + 0.3 * rr), 2 * s); }
        else { c.fillStyle = shade(col, 0.6); c.fillRect(-12 * s, -10 * s, 7 * s, 10 * s); c.fillRect(5 * s, -10 * s, 7 * s, 10 * s); }
        c.fillStyle = col; c.beginPath(); if (c.roundRect) c.roundRect(-15 * s, (f === 'drone' ? -8 : -36) * s, 30 * s, (f === 'drone' ? 16 : 28) * s, 5 * s); else c.rect(-15 * s, (f === 'drone' ? -8 : -36) * s, 30 * s, 26 * s); c.fill();
        c.fillStyle = shade(col, 0.7); c.fillRect(-15 * s, (f === 'drone' ? 2 : -14) * s, 30 * s, 3 * s);
        const p = 0.6 + 0.4 * Math.sin(t * 6);
        c.fillStyle = col2; c.globalAlpha *= p; c.beginPath(); c.arc(4 * flip * s, (f === 'drone' ? 0 : -26) * s, 4.5 * s, 0, 7); c.fill(); c.globalAlpha = c.globalAlpha / p;
        if (f === 'mech') { c.strokeStyle = shade(col, 0.7); c.lineWidth = 2 * s; c.beginPath(); c.moveTo(-8 * s, -36 * s); c.lineTo(-8 * s, -46 * s); c.stroke(); c.fillStyle = col2; c.beginPath(); c.arc(-8 * s, -47 * s, 2.5 * s, 0, 7); c.fill(); }
        if (m.noyau) { c.strokeStyle = col2; c.lineWidth = 2 * s; c.beginPath(); c.arc(0, -40 * s, 16 * s + Math.sin(t * 3) * 2 * s, 0, 7); c.stroke(); }
    } else if (f === 'humanoide') {
        drawFigure(c, 0, 0, s, { pal: [col, '#222', '#e0b890'], ang, walk: (o.moving ? t * 10 : 0), col2, cagoule: m.cagoule, wep: 'epee' });
    }
    c.restore();
}

function drawChest(c, x, y, k, open) {
    c.save(); c.translate(x, y);
    ellShadow(c, 0, 1 * k, 15 * k, 5 * k, 0.3);
    c.fillStyle = open ? '#6a4a24' : '#8a5a2a'; c.fillRect(-13 * k, -14 * k, 26 * k, 14 * k);
    c.fillStyle = open ? '#2a1a0e' : '#a0703a'; if (open) c.fillRect(-12 * k, -14 * k, 24 * k, 4 * k); else { c.beginPath(); c.ellipse(0, -14 * k, 13 * k, 6 * k, 0, Math.PI, 0); c.fill(); }
    c.fillStyle = '#e8c040'; c.fillRect(-2 * k, -12 * k, 4 * k, 5 * k); c.fillRect(-13 * k, -8 * k, 26 * k, 1.6 * k);
    if (!open) { const p = 0.5 + 0.5 * Math.sin(UI.t * 4); c.fillStyle = 'rgba(255,230,120,' + (0.2 + 0.3 * p) + ')'; c.beginPath(); c.arc(8 * k, -20 * k - p * 3 * k, 2 * k, 0, 7); c.fill(); }
    c.restore();
}

/* Menu backgrounds: a themed sky with soft shapes. */
function menuBg(c, t, theme) {
    const th = THEMES_MAP[theme || 'atrium'] || THEMES_MAP.atrium;
    drawSky(c, th, t);
    c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(0, 0, VW, VH);
}
