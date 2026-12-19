"use strict";

/* The profile: one save slot in localStorage (the Pause menu adds a save code that carries it to another device). */

let G = null;

function newHero(id) {
    const h = HEROES[id];
    return { lvl: 1, xp: 0, pv: null, ard: 0, sp: 3, comps: {}, eq: { arme: h.arme0, armure: h.armure0, acc: null }, tact: 'attaquer' };
}
function defaultState() {
    return {
        v: 1, started: false, play: 0, intro: false, fin: false, deniers: 60,
        heros: { claudius: true, valerius: false, renata: false },
        H: { claudius: newHero('claudius'), valerius: newHero('valerius'), renata: newHero('renata') },
        ordre: ['claudius'], actif: 'claudius',
        inv: { potion: 3, pain: 3, gladius_novitius: 0 }, carte: 'vicus', px: null, py: null, last: { carte: 'vicus', at: 'monde' },
        boss: {}, coffres: {}, quetes: {}, qbase: {}, kills: {}, seen: {}, crafted: {}, lien: {}, veillees: {}, flags: {},
        fins: {}, stats: { combats: 0, fabriques: 0, defaites: 0, techniques: 0 }, bestiaire: {}
    };
}

function loadGame() {
    G = defaultState();
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return false;
        const d = JSON.parse(raw);
        if (!d || typeof d !== 'object') return false;
        const base = defaultState();
        Object.keys(base).forEach(k => {
            if (d[k] === undefined) return;
            if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) G[k] = Object.assign({}, base[k], d[k]);
            else G[k] = d[k];
        });
        HERO_IDS.forEach(id => { G.H[id] = Object.assign(newHero(id), G.H[id] || {}); G.H[id].eq = Object.assign({ arme: HEROES[id].arme0, armure: HEROES[id].armure0, acc: null }, G.H[id].eq || {}); });
        G.ordre = (G.ordre || []).filter(id => G.heros[id]);
        if (!G.ordre.length) G.ordre = ['claudius'];
        if (!G.heros[G.actif]) G.actif = G.ordre[0];
        if (!CARTES[G.carte]) G.carte = 'vicus';
        return G.started;
    } catch (e) { return false; }
}
function loadOpts() {
    try { const o = JSON.parse(localStorage.getItem(OPTS_KEY) || '{}'); if (typeof o.coop === 'boolean') opts.coop = o.coop; if (typeof o.auto === 'boolean') opts.auto = o.auto; } catch (e) { /* ignore */ }
}
function saveOpts() { try { localStorage.setItem(OPTS_KEY, JSON.stringify(opts)); } catch (e) { /* ignore */ } }

function persist() {
    if (!G || !G.started) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) { /* private mode */ }
}
function resetSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    G = defaultState();
    HERO_IDS.forEach(id => { const eq = G.H[id].eq; G.inv[eq.arme] = (G.inv[eq.arme] || 0); });
}

/* ---------- Helpers on the profile ---------- */
const invCount = (id) => G.inv[id] || 0;
function giveItem(id, n) { G.inv[id] = (G.inv[id] || 0) + (n === undefined ? 1 : n); if (G.inv[id] <= 0) delete G.inv[id]; }
function takeItem(id, n) { if (invCount(id) < n) return false; G.inv[id] -= n; if (G.inv[id] <= 0) delete G.inv[id]; return true; }
function party() { return G.ordre.filter(id => G.heros[id]); }
function compLvl(id, comp) { return (G.H[id].comps[comp] || 0); }
function bestComp(comp) { return Math.max(0, ...party().map(id => compLvl(id, comp))); }
function eqItem(id, slot) { const k = G.H[id].eq[slot]; return k ? OBJETS[k] : null; }
function liensOf(id) { return PAIRS.filter(p => p.includes(id)).reduce((s, p) => s + (G.lien[pairKey(p[0], p[1])] || 0), 0); }

function heroStats(id) {
    const hd = HEROES[id], H = G.H[id], L = H.lvl;
    const w = eqItem(id, 'arme'), a = eqItem(id, 'armure'), x = eqItem(id, 'acc');
    const pvBase = hd.base.pv + hd.grow.pv * (L - 1) + (a ? a.pv || 0 : 0) + (x ? x.pv || 0 : 0);
    const bond = 1 + 0.008 * liensOf(id);
    return {
        pv: Math.round(pvBase * (1 + 0.08 * compLvl(id, 'endurance'))),
        atk: (hd.base.atk + hd.grow.atk * (L - 1) + (w ? w.atk || 0 : 0) + (x ? x.atk || 0 : 0)) * bond,
        def: hd.base.def + hd.grow.def * (L - 1) + (a ? a.def || 0 : 0) + (x ? x.def || 0 : 0),
        vit: hd.base.vit * (1 + (x ? x.vitp || 0 : 0)),
        ard: 1 + 0.12 * compLvl(id, 'fougue') + (x ? x.ardp || 0 : 0)
    };
}
function heroHp(id) { const H = G.H[id]; return H.pv === null || H.pv === undefined ? heroStats(id).pv : Math.min(H.pv, heroStats(id).pv); }
function healAll(full) { HERO_IDS.forEach(id => { G.H[id].pv = heroStats(id).pv; G.H[id].ard = 0; }); }
function partyAlive() { return party().some(id => heroHp(id) > 0); }

/* Experience: returns the list of new levels reached. */
function addXp(id, n) {
    const H = G.H[id], out = [];
    if (H.lvl >= MAX_LVL) return out;
    H.xp += n;
    while (H.lvl < MAX_LVL && H.xp >= xpNeed(H.lvl)) {
        H.xp -= xpNeed(H.lvl); H.lvl++; H.sp += 2; out.push(H.lvl);
        const st = heroStats(id); H.pv = Math.min(st.pv, (H.pv === null ? st.pv : H.pv) + Math.round(st.pv * 0.3));
    }
    return out;
}
function techsOf(id) { return HEROES[id].techs.filter(t => G.H[id].lvl >= t.lvl); }

/* Equipment: the item leaves the bag and the previous one comes back. */
function equip(id, slot, item) {
    const H = G.H[id], old = H.eq[slot];
    if (item) { if (!takeItem(item, 1)) return false; }
    if (old) giveItem(old, 1);
    H.eq[slot] = item || null;
    const st = heroStats(id); if (H.pv !== null && H.pv > st.pv) H.pv = st.pv;
    return true;
}
function canEquip(id, itemId) { const o = OBJETS[itemId]; if (!o) return false; if (o.type === 'arme') return o.qui === id; return o.type === 'armure' || o.type === 'acc'; }
function slotOf(itemId) { const t = OBJETS[itemId].type; return t === 'arme' ? 'arme' : t === 'armure' ? 'armure' : 'acc'; }

function learnComp(id, comp) {
    const H = G.H[id], lvl = H.comps[comp] || 0;
    if (lvl >= 4) return false;
    const cost = COMP_COUT[lvl];
    if (H.sp < cost) return false;
    H.sp -= cost; H.comps[comp] = lvl + 1;
    return true;
}

function formatTime(s) { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + ' h ' : '') + String(m).padStart(h ? 2 : 1, '0') + ' min'; }
const monstersBase = () => MONSTRE_IDS.filter(id => !MONSTRES[id].boss);
const seenCount = () => MONSTRE_IDS.filter(id => G.seen[id]).length;
const killedCount = () => MONSTRE_IDS.filter(id => G.kills[id] > 0).length;
const bossesDown = () => BOSS_IDS.filter(id => G.boss[id]).length;

/* Quests */
function questState(id) { return G.quetes[id] || 0; }
function questDone(q, id) {
    if (q.need) return Object.keys(q.need).every(k => invCount(k) >= q.need[k]);
    if (q.kill) return Object.keys(q.kill).every(k => (G.kills[k] || 0) - ((G.qbase[id] || {})[k] || 0) >= q.kill[k]);
    if (q.craft) return (G.crafted[q.craft] || 0) > ((G.qbase[id] || {})[q.craft] || 0);
    return false;
}
function questAccept(id) {
    const q = QUETES[id]; G.quetes[id] = 1; G.qbase[id] = {};
    if (q.kill) Object.keys(q.kill).forEach(k => { G.qbase[id][k] = G.kills[k] || 0; });
    if (q.craft) G.qbase[id][q.craft] = G.crafted[q.craft] || 0;
}
function questReward(id) {
    const q = QUETES[id];
    if (q.need) Object.keys(q.need).forEach(k => takeItem(k, q.need[k]));
    G.quetes[id] = 2;
    G.deniers += q.rec.den || 0;
    Object.keys(q.rec.items || {}).forEach(k => giveItem(k, q.rec.items[k]));
    const lv = [];
    party().forEach(h => addXp(h, q.rec.xp || 0).forEach(l => lv.push(HEROES[h].nom + ' niveau ' + l)));
    return lv;
}
