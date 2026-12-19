"use strict";

/* Menus: party, equipment, skills, bag, quests, bestiary, settings; shops and workshops; altar; world map. */

const TABS = ['Compagnons', 'Équipement', 'Compétences', 'Sac', 'Quêtes', 'Bestiaire', 'Réglages'];
const TACT_LABEL = { attaquer: 'Attaquer', defendre: 'Rester près du chef', soutien: 'Soutenir de loin' };
const SLOT_LABEL = { arme: 'Arme', armure: 'Armure', acc: 'Bijou' };

function statLine(id) {
    const st = heroStats(id);
    return 'PV ' + st.pv + '   Force ' + Math.round(st.atk) + '   Défense ' + Math.round(st.def) + '   Vitesse ' + Math.round(st.vit);
}
function itemInfo(o) {
    const bits = [];
    if (o.atk) bits.push('Force +' + o.atk); if (o.def) bits.push('Défense +' + o.def); if (o.pv && o.type !== 'conso') bits.push('PV +' + o.pv);
    if (o.vitp) bits.push('Vitesse +' + Math.round(o.vitp * 100) + ' %'); if (o.ardp) bits.push('Ardeur +' + Math.round(o.ardp * 100) + ' %');
    return bits.join('  ');
}
function healHero(id, v) { const st = heroStats(id); G.H[id].pv = Math.min(st.pv, heroHp(id) + v); }

function MenuScene() {
    const s = {
        tab: 0, focus: 'body', row: 0, hero: 0, scroll: 0, sub: {},
        enter() { this.hero = Math.max(0, party().indexOf(G.actif)); audio.sfx('valide'); },
        heroId() { const p = party(); return p[Math.min(this.hero, p.length - 1)]; },
        rows() {
            const t = TABS[this.tab];
            if (t === 'Compagnons') return party().length;
            if (t === 'Équipement') return 3;
            if (t === 'Compétences') return COMP_IDS.length;
            if (t === 'Sac') return this.bagList().length;
            if (t === 'Quêtes') return this.questList().length;
            if (t === 'Bestiaire') return MONSTRE_IDS.length;
            if (t === 'Réglages') return 5;
            return 0;
        },
        bagList() { return Object.keys(G.inv).filter(k => OBJETS[k]).sort((a, b) => { const o = { conso: 0, arme: 1, armure: 2, acc: 3, fab: 4, ingr: 5, cle: 6 }; return (o[OBJETS[a].type] - o[OBJETS[b].type]) || OBJETS[a].nom.localeCompare(OBJETS[b].nom); }); },
        questList() { return Object.keys(QUETES).filter(k => questState(k) > 0).sort((a, b) => questState(a) - questState(b)); },
        setTab(d) { this.tab = (this.tab + d + TABS.length) % TABS.length; this.row = 0; this.scroll = 0; audio.sfx('curseur'); },
        act(a) {
            if (a === 'back') { audio.sfx('retour'); Game.pop(); return; }
            if (a === 'tabL') return this.setTab(-1);
            if (a === 'tabR') return this.setTab(1);
            if (this.focus === 'tabs') {
                if (a === 'left') this.setTab(-1); else if (a === 'right') this.setTab(1); else if (a === 'down' || a === 'ok') { this.focus = 'body'; audio.sfx('curseur'); }
                return;
            }
            const n = this.rows(), t = TABS[this.tab];
            if (a === 'up') { if (this.row === 0) { this.focus = 'tabs'; audio.sfx('curseur'); } else { this.row--; audio.sfx('curseur'); } }
            else if (a === 'down') { if (this.row < n - 1) { this.row++; audio.sfx('curseur'); } }
            else if ((a === 'left' || a === 'right') && ['Compagnons', 'Équipement', 'Compétences'].includes(t) && t !== 'Compagnons') { const p = party(); this.hero = (this.hero + (a === 'right' ? 1 : p.length - 1)) % p.length; audio.sfx('curseur'); }
            else if (a === 'ok') this.pick();
            const vis = 9; if (this.row < this.scroll) this.scroll = this.row; if (this.row >= this.scroll + vis) this.scroll = this.row - vis + 1;
        },
        pick() {
            const t = TABS[this.tab], id = this.heroId();
            if (t === 'Compagnons') { const pid = party()[this.row]; G.actif = pid; audio.sfx('permute'); UI.toast(HEROES[pid].nom + ' prend la tête.'); }
            else if (t === 'Équipement') {
                const slot = ['arme', 'armure', 'acc'][this.row];
                const cands = Object.keys(G.inv).filter(k => OBJETS[k] && canEquip(id, k) && slotOf(k) === slot);
                const opts_ = cands.map(k => ({ label: OBJETS[k].nom, sub: itemInfo(OBJETS[k]), fn: () => { equip(id, slot, k); audio.sfx('valide'); persist(); } }));
                if (G.H[id].eq[slot] && slot !== 'arme') opts_.push({ label: 'Retirer', fn: () => { equip(id, slot, null); audio.sfx('retour'); persist(); } });
                if (!opts_.length) { audio.sfx('erreur'); UI.toast('Rien à équiper ici.'); return; }
                Game.push(Choice(HEROES[id].nom + ' : ' + SLOT_LABEL[slot], opts_, { w: 560 }));
            } else if (t === 'Compétences') {
                const cid = COMP_IDS[this.row];
                if (learnComp(id, cid)) { audio.sfx('niveau'); UI.toast(COMPETENCES[cid].nom + ' niveau ' + compLvl(id, cid)); persist(); } else { audio.sfx('erreur'); UI.toast(compLvl(id, cid) >= 4 ? 'Compétence au maximum.' : 'Points de compétence insuffisants.'); }
            } else if (t === 'Sac') {
                const k = this.bagList()[this.row]; if (!k) return; const o = OBJETS[k];
                if (o.type === 'conso' && !o.bataille) {
                    const targets = party();
                    if (o.groupe) { if (invCount(k) > 0) { takeItem(k, 1); targets.forEach(h => healHero(h, Math.round(heroStats(h).pv * (o.pvp || 0)))); audio.sfx('soin'); UI.toast(o.nom + ' : la compagnie est soignée.'); persist(); } }
                    else Game.push(Choice('Utiliser sur', targets.map(h => ({ label: HEROES[h].nom, sub: heroHp(h) + '/' + heroStats(h).pv, fn: () => this.useOn(k, h) })), { w: 420 }));
                } else if (o.bataille) { UI.toast('À utiliser en combat.'); audio.sfx('erreur'); }
                else if (o.type === 'arme' || o.type === 'armure' || o.type === 'acc') {
                    const who = party().filter(h => canEquip(h, k));
                    if (who.length) Game.push(Choice('Équiper ' + o.nom, who.map(h => ({ label: HEROES[h].nom, fn: () => { equip(h, slotOf(k), k); audio.sfx('valide'); persist(); } })), { w: 420 }));
                    else audio.sfx('erreur');
                }
            } else if (t === 'Réglages') {
                if (this.row === 0) { opts.auto = !opts.auto; saveOpts(); }
                else if (this.row === 1) { opts.coop = !opts.coop; saveOpts(); }
                else if (this.row === 2) { const id2 = this.heroId(); const ks = Object.keys(TACT_LABEL); const H = G.H[id2]; H.tact = ks[(ks.indexOf(H.tact || 'attaquer') + 1) % ks.length]; }
                else if (this.row === 3) { const p = party(); this.hero = (this.hero + 1) % p.length; }
                else if (this.row === 4) { persist(); UI.toast('Partie sauvegardée.'); }
                audio.sfx('valide');
            }
        },
        useOn(k, h) {
            const o = OBJETS[k];
            if (o.revive) { if (heroHp(h) > 0) { UI.toast('Il n’est pas tombé.'); audio.sfx('erreur'); return; } takeItem(k, 1); G.H[h].pv = Math.round(heroStats(h).pv * (o.pvp || 0.5)); audio.sfx('soin'); persist(); return; }
            const st = heroStats(h);
            if ((o.pv || o.pvp) && heroHp(h) >= st.pv) { UI.toast('Déjà en pleine forme.'); audio.sfx('erreur'); return; }
            if (heroHp(h) <= 0 && !o.revive) { UI.toast('Il faut un baume de vie.'); audio.sfx('erreur'); return; }
            takeItem(k, 1); healHero(h, (o.pv || 0) + Math.round(st.pv * (o.pvp || 0))); audio.sfx('soin'); persist();
        },
        click(p) { },
        draw(c) {
            menuBg(c, UI.t, 'atrium');
            // tab bar
            TABS.forEach((t, i) => { const w = 122, x = 52 + i * (w + 4); UI.button(c, t, x, 12, w, 32, { size: 14, sel: i === this.tab, fn: () => { this.tab = i; this.row = 0; this.scroll = 0; this.focus = 'body'; } }); });
            if (this.focus === 'tabs') { c.strokeStyle = '#f1d37a'; c.lineWidth = 2; c.strokeRect(50, 10, VW - 66, 36); }
            UI.text(c, G.deniers + ' deniers', VW - 18, 70, { size: 14, align: 'right', col: '#e8d8a0' });
            const t = TABS[this.tab], id = this.heroId();
            const sel = this.focus === 'body';
            if (t === 'Compagnons') this.drawParty(c, sel);
            else if (t === 'Équipement') this.drawEquip(c, id, sel);
            else if (t === 'Compétences') this.drawSkills(c, id, sel);
            else if (t === 'Sac') this.drawBag(c, sel);
            else if (t === 'Quêtes') this.drawQuests(c, sel);
            else if (t === 'Bestiaire') this.drawBestiary(c, sel);
            else this.drawSettings(c, sel);
            UI.text(c, 'Haut : onglets   Retour : fermer', 18, VH - 12, { size: 12, col: '#b8b090' });
            UI.button(c, 'Fermer', VW - 120, VH - 44, 104, 32, { size: 14, fn: () => { audio.sfx('retour'); Game.pop(); } });
        },
        heroHeader(c, id) {
            const hd = HEROES[id], H = G.H[id];
            UI.panel(c, 16, 80, 300, 300);
            c.save(); P(0, 0, 0); c.restore();
            drawFigure(c, 166, 250, 2.6, { pal: HERO_PAL(id), ang: Math.PI / 2 + Math.sin(UI.t) * 0.3, walk: 0, wep: hd.arme === 'epee' ? 'epee' : hd.arme === 'arc' ? 'arc' : 'hache', col2: hd.col2 });
            UI.text(c, hd.nom, 166, 112, { size: 22, bold: true, align: 'center', col: '#f1d37a' });
            UI.text(c, hd.role, 166, 134, { size: 13, align: 'center', col: '#c9c09a' });
            UI.text(c, 'Niveau ' + H.lvl + (H.lvl >= MAX_LVL ? ' (max)' : '   Exp. ' + H.xp + '/' + xpNeed(H.lvl)), 166, 340, { size: 14, align: 'center' });
            UI.text(c, 'Points de compétence : ' + H.sp, 166, 362, { size: 13, align: 'center', col: '#a8e0a8' });
        },
        drawParty(c, sel) {
            const p = party();
            p.forEach((id, i) => {
                const hd = HEROES[id], H = G.H[id], st = heroStats(id), y = 80 + i * 150, x = 16;
                UI.panel(c, x, y, VW - 32, 140, { stroke: sel && i === this.row ? '#f1d37a' : '#6a5a36' });
                UI.hit(x, y, VW - 32, 140, () => { this.row = i; this.pick(); });
                drawFigure(c, x + 70, y + 112, 1.7, { pal: HERO_PAL(id), ang: Math.PI / 2, walk: 0, wep: hd.arme === 'epee' ? 'epee' : hd.arme === 'arc' ? 'arc' : 'hache', col2: hd.col2 });
                UI.text(c, hd.nom + (id === G.actif ? '  (au premier rang)' : ''), x + 140, y + 30, { size: 20, bold: true, col: '#f1d37a' });
                UI.text(c, 'Niveau ' + H.lvl + '   ' + hd.role, x + 140, y + 52, { size: 14, col: '#c9c09a' });
                UI.text(c, statLine(id), x + 140, y + 76, { size: 14 });
                UI.bar(c, x + 140, y + 86, 300, 8, heroHp(id) / st.pv, UI.hpColor(heroHp(id) / st.pv));
                UI.text(c, heroHp(id) + '/' + st.pv + ' PV', x + 450, y + 94, { size: 12, col: '#e8d8a0' });
                UI.text(c, 'Techniques : ' + (techsOf(id).map(t => t.nom).join(', ') || 'aucune'), x + 140, y + 116, { size: 13, col: '#bfe4ff' });
                const bonds = PAIRS.filter(q => q.includes(id) && G.heros[q[0]] && G.heros[q[1]]).map(q => { const o = q[0] === id ? q[1] : q[0]; return HEROES[o].nom + ' ' + (G.lien[pairKey(q[0], q[1])] || 0); }).join('   ');
                UI.text(c, bonds ? 'Liens : ' + bonds : '', x + 560, y + 30, { size: 13, col: '#f0a0b8' });
                UI.text(c, 'Ordres : ' + (TACT_LABEL[H.tact] || 'Attaquer'), x + 560, y + 52, { size: 13, col: '#c9c09a' });
            });
        },
        drawEquip(c, id, sel) {
            this.heroHeader(c, id);
            ['arme', 'armure', 'acc'].forEach((slot, i) => {
                const it = eqItem(id, slot), y = 90 + i * 80;
                UI.panel(c, 332, y, 612, 70, { stroke: sel && this.row === i ? '#f1d37a' : '#6a5a36' });
                UI.hit(332, y, 612, 70, () => { this.row = i; this.pick(); });
                UI.text(c, SLOT_LABEL[slot], 348, y + 26, { size: 13, col: '#c9c09a' });
                UI.text(c, it ? it.nom : 'aucun', 348, y + 52, { size: 19, bold: true });
                if (it) UI.text(c, itemInfo(it), 940 - 16, y + 52, { size: 14, align: 'right', col: '#a8e0a8' });
            });
            UI.panel(c, 332, 340, 612, 150);
            UI.text(c, 'Totaux', 348, 366, { size: 14, bold: true, col: '#f1d37a' });
            UI.text(c, statLine(id), 348, 392, { size: 15 });
            UI.para(c, 'Gauche et droite : changer de compagnon. Une arme n’est portée que par son propriétaire ; armures et bijoux se partagent.', 348, 420, 580, { size: 13, col: '#b8b090' });
        },
        drawSkills(c, id, sel) {
            this.heroHeader(c, id);
            COMP_IDS.forEach((cid, i) => {
                const y = 80 + i * 50, lv = compLvl(id, cid), cost = COMP_COUT[Math.min(lv, 3)];
                UI.panel(c, 332, y, 612, 44, { stroke: sel && this.row === i ? '#f1d37a' : '#6a5a36' });
                UI.hit(332, y, 612, 44, () => { this.row = i; this.pick(); });
                UI.text(c, COMPETENCES[cid].nom, 346, y + 27, { size: 16, bold: true });
                for (let k = 0; k < 4; k++) { c.fillStyle = k < lv ? '#f1d37a' : 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(470 + k * 20, y + 22, 7, 0, 7); c.fill(); }
                UI.text(c, lv >= 4 ? 'max' : 'coût ' + cost, 940 - 14, y + 27, { size: 13, align: 'right', col: lv >= 4 ? '#a8e0a8' : (G.H[id].sp >= cost ? '#f1d37a' : '#8a8a96') });
            });
            UI.panel(c, 332, 484, 612, 44);
            UI.para(c, COMPETENCES[COMP_IDS[this.row]].desc, 346, 502, 590, { size: 13, col: '#d8d0b0' });
        },
        drawBag(c, sel) {
            const l = this.bagList();
            UI.panel(c, 16, 80, 520, 400);
            const vis = 9;
            l.slice(this.scroll, this.scroll + vis).forEach((k, j) => {
                const i = j + this.scroll, o = OBJETS[k], y = 92 + j * 42;
                UI.button(c, o.nom, 26, y, 500, 36, { size: 15, sel: sel && i === this.row, align: 'left', sub: 'x' + invCount(k), fn: () => { this.row = i; this.pick(); } });
            });
            if (!l.length) UI.text(c, 'Le sac est vide.', 276, 280, { size: 16, align: 'center', col: '#9a9a88' });
            UI.panel(c, 548, 80, 396, 400);
            const k = l[this.row];
            if (k) { const o = OBJETS[k]; UI.text(c, o.nom, 566, 116, { size: 20, bold: true, col: '#f1d37a' }); UI.para(c, o.desc || '', 566, 144, 360, { size: 15 }); const info = itemInfo(o); if (info) UI.text(c, info, 566, 226, { size: 14, col: '#a8e0a8' }); if (o.prix) UI.text(c, 'Valeur : ' + o.prix + ' deniers', 566, 252, { size: 13, col: '#c9c09a' }); UI.text(c, o.type === 'conso' ? 'Entrée : utiliser' : (o.type === 'arme' || o.type === 'armure' || o.type === 'acc') ? 'Entrée : équiper' : '', 566, 460, { size: 13, col: '#b8b090' }); }
            UI.text(c, 'Pistage ' + bestComp('pistage'), 566, 280, { size: 12, col: '#8a8a76' });
        },
        drawQuests(c, sel) {
            const l = this.questList();
            UI.panel(c, 16, 80, VW - 32, 400);
            if (!l.length) UI.text(c, 'Aucune quête pour l’instant. Parlez aux gens des villages.', VW / 2, 280, { size: 16, align: 'center', col: '#9a9a88' });
            l.slice(this.scroll, this.scroll + 7).forEach((id, j) => {
                const q = QUETES[id], y = 92 + j * 55, done = questState(id) === 2, ok = !done && questDone(q, id), i = j + this.scroll;
                UI.panel(c, 28, y, VW - 56, 50, { stroke: sel && i === this.row ? '#f1d37a' : '#4a4030' });
                UI.text(c, q.nom, 44, y + 22, { size: 16, bold: true, col: done ? '#8a9a88' : '#fff' });
                UI.text(c, done ? 'Accomplie' : (ok ? 'À rapporter à ' + (q.giver || '') : questProgress(q, id)), 44, y + 42, { size: 13, col: done ? '#6a7a68' : (ok ? '#a8e0a8' : '#c9c09a') });
                UI.text(c, MONDES[q.monde].nom, VW - 44, y + 22, { size: 12, align: 'right', col: '#8a8a76' });
            });
        },
        drawBestiary(c, sel) {
            const ids = MONSTRE_IDS, cols = 5, per = 20, page = Math.floor(this.row / per);
            UI.panel(c, 16, 80, 500, 400);
            UI.text(c, 'Découvertes : ' + seenCount() + ' / ' + ids.length, 266, 102, { size: 14, align: 'center', col: '#e8d8a0' });
            ids.slice(page * per, page * per + per).forEach((id, j) => {
                const i = page * per + j, x = 28 + (j % cols) * 96, y = 114 + Math.floor(j / cols) * 88, seen = G.seen[id];
                c.fillStyle = sel && i === this.row ? 'rgba(80,100,170,.8)' : 'rgba(20,26,50,.7)'; c.fillRect(x, y, 90, 82);
                c.strokeStyle = sel && i === this.row ? '#f1d37a' : '#4a4030'; c.lineWidth = 1.5; c.strokeRect(x, y, 90, 82);
                UI.hit(x, y, 90, 82, () => { this.row = i; audio.sfx('curseur'); });
                if (seen) { c.save(); c.beginPath(); c.rect(x, y, 90, 82); c.clip(); drawMonster(c, x + 45, y + 70, 0.78 / Math.max(1, MONSTRES[id].taille * 0.8), MONSTRES[id], { t: UI.t, ang: Math.PI / 2, moving: false, seed: i }); c.restore(); }
                else UI.text(c, '?', x + 45, y + 50, { size: 30, align: 'center', col: '#4a4a5a' });
            });
            UI.panel(c, 528, 80, 416, 400);
            const m = MONSTRES[ids[this.row]];
            if (G.seen[m.id]) {
                UI.text(c, m.nom, 546, 114, { size: 20, bold: true, col: '#f1d37a' });
                UI.text(c, MONDES[m.monde].nom + '  niveau ' + m.lvl + (m.boss ? '  (gardien)' : ''), 546, 138, { size: 13, col: '#c9c09a' });
                UI.para(c, m.desc, 546, 168, 380, { size: 14 });
                UI.text(c, 'PV ' + m.pv + '   Force ' + m.atk + '   Défense ' + m.def, 546, 262, { size: 14 });
                UI.text(c, 'Vaincu : ' + (G.kills[m.id] || 0) + ' fois', 546, 288, { size: 14, col: '#a8e0a8' });
                const dr = (m.drops || []).map(d => OBJETS[d[0]].nom).join(', ');
                UI.para(c, 'Butin : ' + (G.kills[m.id] ? (dr || 'rien') : '???'), 546, 316, 380, { size: 14, col: '#d8d0b0' });
            } else UI.text(c, 'Pas encore rencontré.', 736, 280, { size: 16, align: 'center', col: '#8a8a96' });
        },
        drawSettings(c, sel) {
            const id = this.heroId();
            const rows = [
                ['Visée automatique en combat', opts.auto ? 'oui' : 'non'],
                ['Deux joueurs en combat', opts.coop ? 'oui' : 'non'],
                ['Ordres de ' + HEROES[id].nom + ' quand il est dirigé par l’ordinateur', TACT_LABEL[G.H[id].tact || 'attaquer']],
                ['Compagnon concerné par les ordres', HEROES[id].nom],
                ['Sauvegarder maintenant', '']
            ];
            UI.panel(c, 16, 80, VW - 32, 250);
            rows.forEach((r, i) => UI.button(c, r[0], 28, 92 + i * 44, VW - 56, 38, { size: 15, align: 'left', sel: sel && i === this.row, sub: r[1], fn: () => { this.row = i; this.pick(); } }));
            UI.panel(c, 16, 340, VW - 32, 140);
            const lines = ['Temps de jeu : ' + formatTime(G.play), 'Combats : ' + G.stats.combats + '   Défaites : ' + G.stats.defaites + '   Techniques : ' + G.stats.techniques, 'Objets fabriqués : ' + G.stats.fabriques + '   Gardiens vaincus : ' + bossesDown() + ' / 5', 'Bestiaire : ' + seenCount() + ' / ' + MONSTRE_IDS.length + '   Veillées : ' + Object.keys(G.veillees).length + ' / ' + VEILLEES.length];
            lines.forEach((l, i) => UI.text(c, l, 36, 368 + i * 26, { size: 14, col: '#e8d8a0' }));
        }
    };
    return s;
}

/* ---------- Shops ---------- */
function ShopScene(lieu) {
    const s = {
        mode: 0, row: 0, scroll: 0,
        list() { return this.mode === 0 ? lieu.stock : Object.keys(G.inv).filter(k => OBJETS[k] && OBJETS[k].type !== 'cle' && OBJETS[k].prix > 0 && invCount(k) > 0); },
        price(k) { return this.mode === 0 ? OBJETS[k].prix : Math.max(1, Math.floor(OBJETS[k].prix * 0.5)); },
        act(a) {
            const n = this.list().length;
            if (a === 'back') { audio.sfx('retour'); Game.pop(); return; }
            if (a === 'left' || a === 'right' || a === 'tabL' || a === 'tabR') { this.mode = 1 - this.mode; this.row = 0; this.scroll = 0; audio.sfx('curseur'); return; }
            if (a === 'up' && this.row > 0) { this.row--; audio.sfx('curseur'); }
            else if (a === 'down' && this.row < n - 1) { this.row++; audio.sfx('curseur'); }
            else if (a === 'ok') this.pick();
            if (this.row < this.scroll) this.scroll = this.row; if (this.row >= this.scroll + 9) this.scroll = this.row - 8;
        },
        pick() {
            const l = this.list(), k = l[this.row]; if (!k) return;
            const p = this.price(k);
            if (this.mode === 0) { if (G.deniers < p) { audio.sfx('erreur'); UI.toast('Pas assez de deniers.'); return; } G.deniers -= p; giveItem(k, 1); audio.sfx('achat'); }
            else { takeItem(k, 1); G.deniers += p; audio.sfx('vente'); if (this.row >= this.list().length) this.row = Math.max(0, this.list().length - 1); }
            persist();
        },
        draw(c) {
            menuBg(c, UI.t, 'civitas');
            UI.text(c, lieu.nom, VW / 2, 40, { size: 24, bold: true, align: 'center', col: '#f1d37a' });
            UI.button(c, 'Acheter', 20, 56, 140, 32, { size: 14, sel: this.mode === 0, fn: () => { this.mode = 0; this.row = 0; this.scroll = 0; } });
            UI.button(c, 'Vendre', 166, 56, 140, 32, { size: 14, sel: this.mode === 1, fn: () => { this.mode = 1; this.row = 0; this.scroll = 0; } });
            UI.text(c, G.deniers + ' deniers', VW - 24, 78, { size: 16, align: 'right', col: '#e8d8a0', bold: true });
            UI.panel(c, 16, 98, 520, 400);
            const l = this.list();
            l.slice(this.scroll, this.scroll + 9).forEach((k, j) => {
                const i = j + this.scroll, o = OBJETS[k], y = 108 + j * 42, ok = this.mode === 1 || G.deniers >= o.prix;
                UI.button(c, o.nom + (this.mode === 1 ? '  x' + invCount(k) : (invCount(k) ? '  (' + invCount(k) + ')' : '')), 26, y, 500, 36, { size: 15, align: 'left', sel: i === this.row, sub: this.price(k) + ' d.', subCol: ok ? '#f1d37a' : '#a06a6a', fn: () => { this.row = i; this.pick(); } });
            });
            if (!l.length) UI.text(c, 'Rien à vendre.', 276, 290, { size: 16, align: 'center', col: '#9a9a88' });
            UI.panel(c, 548, 98, 396, 400);
            const k = l[this.row];
            if (k) {
                const o = OBJETS[k]; UI.text(c, o.nom, 566, 132, { size: 20, bold: true, col: '#f1d37a' }); UI.para(c, o.desc || '', 566, 160, 360, { size: 15 });
                const info = itemInfo(o); if (info) UI.text(c, info, 566, 240, { size: 14, col: '#a8e0a8' });
                if (o.type === 'arme') UI.text(c, 'Pour : ' + HEROES[o.qui].nom, 566, 266, { size: 14, col: '#bfe4ff' });
                const eq = party().filter(h => canEquip(h, k)).map(h => { const cur = eqItem(h, slotOf(k)); return HEROES[h].nom + ' : ' + (cur ? cur.nom : 'rien'); });
                if (eq.length && ['arme', 'armure', 'acc'].includes(o.type)) UI.para(c, 'Porte actuellement : ' + eq.join(' ; '), 566, 300, 360, { size: 12, col: '#b8b090' });
                UI.text(c, (this.mode === 0 ? 'Prix : ' : 'Rachat : ') + this.price(k) + ' deniers', 566, 470, { size: 14, col: '#f1d37a' });
            }
            UI.text(c, 'Gauche/droite : acheter ou vendre   Entrée : valider   Retour : sortir', 24, VH - 16, { size: 12, col: '#b8b090' });
            UI.button(c, 'Sortir', VW - 120, VH - 40, 104, 30, { size: 14, fn: () => { audio.sfx('retour'); Game.pop(); } });
        }
    };
    return s;
}

/* ---------- Workshops ---------- */
function craftMakers(r) { return party().filter(h => compLvl(h, ATELIERS[r.atelier].comp) >= r.niv); }
function canCraftNow(r) { return Object.keys(r.ingr).every(k => invCount(k) >= r.ingr[k]); }
/* Makes the recipe with the given hero. Returns { qty, master } */
function craftWith(r, hid) {
    Object.keys(r.ingr).forEach(k => takeItem(k, r.ingr[k]));
    const lv = compLvl(hid, ATELIERS[r.atelier].comp);
    const partner = party().some(h => h !== hid && compLvl(h, ATELIERS[r.atelier].comp) >= 1);
    const master = Math.random() < 0.08 + 0.08 * (lv - r.niv) + (partner ? 0.04 : 0);
    const qty = r.qte * (master ? 2 : 1);
    giveItem(r.out, qty);
    G.crafted[r.out] = (G.crafted[r.out] || 0) + qty; G.stats.fabriques += qty;
    return { qty, master };
}
function CraftScene(atelierId) {
    const at = ATELIERS[atelierId];
    const recs = RECETTES.filter(r => r.atelier === atelierId);
    const s = {
        row: 0, scroll: 0,
        act(a) {
            if (a === 'back') { audio.sfx('retour'); Game.pop(); return; }
            if (a === 'up' && this.row > 0) { this.row--; audio.sfx('curseur'); }
            else if (a === 'down' && this.row < recs.length - 1) { this.row++; audio.sfx('curseur'); }
            else if (a === 'ok') this.pick();
            if (this.row < this.scroll) this.scroll = this.row; if (this.row >= this.scroll + 8) this.scroll = this.row - 7;
        },
        pick() {
            const r = recs[this.row], makers = craftMakers(r);
            if (!makers.length) { audio.sfx('erreur'); UI.toast(COMPETENCES[at.comp].nom + ' niveau ' + r.niv + ' requis : améliorez la compétence d’un compagnon.'); return; }
            if (!canCraftNow(r)) { audio.sfx('erreur'); UI.toast('Il manque des ingrédients.'); return; }
            const go = (hid) => {
                const res = craftWith(r, hid);
                audio.sfx(atelierId); if (res.master) audio.sfx('chefdoeuvre');
                UI.toast(HEROES[hid].nom + ' fabrique ' + OBJETS[r.out].nom + (res.qty > 1 ? ' x' + res.qty : '') + (res.master ? ' : chef-d’œuvre !' : '.'), 2600);
                persist();
            };
            if (makers.length === 1) go(makers[0]);
            else Game.push(Choice('Qui fabrique ?', makers.map(h => ({ label: HEROES[h].nom, sub: COMPETENCES[at.comp].nom + ' ' + compLvl(h, at.comp), fn: () => go(h) })), { w: 440 }));
        },
        draw(c) {
            menuBg(c, UI.t, 'castra');
            UI.text(c, at.nom, VW / 2, 40, { size: 24, bold: true, align: 'center', col: '#f1d37a' });
            UI.text(c, 'Meilleur niveau de la compagnie : ' + COMPETENCES[at.comp].nom + ' ' + bestComp(at.comp), 24, 76, { size: 14, col: '#c9c09a' });
            UI.panel(c, 16, 90, 520, 410);
            recs.slice(this.scroll, this.scroll + 8).forEach((r, j) => {
                const i = j + this.scroll, y = 100 + j * 49, mk = craftMakers(r).length > 0, ing = canCraftNow(r);
                UI.button(c, OBJETS[r.out].nom + (r.qte > 1 ? ' x' + r.qte : ''), 26, y, 500, 43, { size: 15, align: 'left', sel: i === this.row, sub: 'niv. ' + r.niv, subCol: mk ? (ing ? '#a8e0a8' : '#e8d8a0') : '#a06a6a', col: mk && ing ? '#f2ecd6' : '#9a9aa6', fn: () => { this.row = i; this.pick(); } });
            });
            UI.panel(c, 548, 90, 396, 410);
            const r = recs[this.row], o = OBJETS[r.out];
            UI.text(c, o.nom, 566, 124, { size: 20, bold: true, col: '#f1d37a' });
            UI.para(c, o.desc || '', 566, 150, 360, { size: 14 });
            const info = itemInfo(o); if (info) UI.text(c, info, 566, 214, { size: 14, col: '#a8e0a8' });
            UI.text(c, 'Ingrédients', 566, 250, { size: 14, bold: true, col: '#f1d37a' });
            Object.keys(r.ingr).forEach((k, i) => UI.text(c, OBJETS[k].nom + '   ' + invCount(k) + ' / ' + r.ingr[k], 566, 276 + i * 24, { size: 14, col: invCount(k) >= r.ingr[k] ? '#a8e0a8' : '#e08a8a' }));
            const mk = craftMakers(r);
            UI.text(c, mk.length ? 'Peut fabriquer : ' + mk.map(h => HEROES[h].nom).join(', ') : 'Personne n’a ' + COMPETENCES[at.comp].nom + ' niveau ' + r.niv, 566, 440, { size: 13, col: mk.length ? '#bfe4ff' : '#e08a8a' });
            UI.text(c, 'Chef-d’œuvre possible : quantité doublée', 566, 464, { size: 12, col: '#b8b090' });
            UI.button(c, 'Sortir', VW - 120, VH - 36, 104, 28, { size: 14, fn: () => { audio.sfx('retour'); Game.pop(); } });
        }
    };
    return s;
}

/* ---------- Places in towns ---------- */
function openLieu(lieu) {
    const o = [];
    if (lieu.kind === 'auberge') {
        const cost = (lieu.prix || 8) * party().length;
        o.push({ label: 'Dormir', sub: cost + ' deniers', fn: () => {
            if (G.deniers < cost) { audio.sfx('erreur'); UI.toast('Pas assez de deniers.'); return; }
            G.deniers -= cost; healAll(); persist(); audio.sfx('soin');
            speak('', ['Une nuit de sommeil, un bon déjeuner : la compagnie est rétablie.']);
        } });
        o.push({ label: 'Cuisine de l’auberge', fn: () => Game.push(CraftScene('cuisine')) });
    }
    if (lieu.stock) o.push({ label: 'Marchandises', fn: () => Game.push(ShopScene(lieu)) });
    if (lieu.atelier && lieu.kind !== 'auberge') o.push({ label: lieu.kind === 'chapelle' ? 'Orgue : composer' : (lieu.kind === 'scriptorium' ? 'Écrire' : (lieu.kind === 'forge' ? 'Forger' : 'Distiller')), fn: () => Game.push(CraftScene(lieu.atelier)) });
    if (lieu.abbe) o.push({ label: 'Parler à l’abbé', fn: () => { const n = (World.npcs || []).find(x => x.abbe) || { nom: 'Abbé Benoît', abbe: true }; Story.abbe(n); } });
    o.push({ label: 'Sortir' });
    audio.sfx('porte');
    Game.push(Choice(lieu.nom, o, { w: 480 }));
}

/* ---------- Altar: rest, save, evening talks ---------- */
function veilleeDispo() {
    const w = CARTES[G.carte] ? (CARTES[G.carte].monde || 0) : 0;
    return VEILLEES.find(v => v.monde <= w && !G.veillees[v.id] && v.paire.every(h => G.heros[h]) && (!v.cond || v.cond()));
}
function AltarScene(o) {
    const s = {
        transparent: true,
        enter() {
            const v = veilleeDispo();
            const opts_ = [{ label: 'Se reposer et sauvegarder', fn: () => { healAll(); G.last = { carte: World.id, x: o.tx, y: o.ty + 1 }; persist(); audio.sfx('soin'); UI.toast('La compagnie se repose. Partie sauvegardée.'); } }];
            if (v) opts_.push({ label: 'Veillée : ' + v.titre, sub: 'nouveau', fn: () => Story.veillee(v) });
            opts_.push({ label: 'Équipement et sac', fn: () => Game.push(MenuScene()) });
            opts_.push({ label: 'Quitter' });
            Game.pop(); Game.push(Choice('Autel de la compagnie', opts_, { w: 500 }));
        },
        update() { }, draw() { }
    };
    return s;
}

/* ---------- World map ---------- */
function WorldMapScene() {
    const s = {
        i: 0,
        enter() { this.i = Math.max(0, CARTES[World.id] ? (CARTES[World.id].monde || 0) : 0); audio.music('village'); },
        unlocked(w) { return w === 0 || !!G.boss[MONDES[w - 1].boss]; },
        act(a) {
            if (a === 'left' && this.i > 0) { this.i--; audio.sfx('curseur'); }
            else if (a === 'right' && this.i < MONDES.length - 1) { this.i++; audio.sfx('curseur'); }
            else if (a === 'ok') this.pick(this.i);
            else if (a === 'back') this.cancel();
        },
        cancel() { audio.sfx('retour'); Game.pop(); World.load(World.id, 'monde'); World.fade = -1; },
        pick(w) {
            if (!this.unlocked(w)) { audio.sfx('erreur'); UI.toast('Ce chemin est fermé : vainquez le gardien de ' + MONDES[w - 1].nom + '.'); return; }
            const hub = MONDES[w].hub;
            Game.pop();
            if (hub === World.id) { World.load(World.id, 'monde'); World.fade = -1; } else World.go(hub, 'monde');
        },
        draw(c) {
            menuBg(c, UI.t, 'atrium');
            UI.text(c, 'Terra Nova', VW / 2, 52, { size: 28, bold: true, align: 'center', col: '#f1d37a' });
            UI.text(c, 'Choisissez une destination', VW / 2, 78, { size: 14, align: 'center', col: '#c9c09a' });
            // path
            c.strokeStyle = 'rgba(241,211,122,.5)'; c.lineWidth = 3; c.setLineDash([8, 8]); c.beginPath();
            MONDES.forEach((m, k) => { if (k) c.lineTo(m.pos[0], m.pos[1]); else c.moveTo(m.pos[0], m.pos[1]); }); c.stroke(); c.setLineDash([]);
            MONDES.forEach((m, k) => {
                const un = this.unlocked(k), here = k === this.i, x = m.pos[0], y = m.pos[1];
                c.fillStyle = un ? (here ? '#f1d37a' : '#d9b84a') : '#4a4a58'; c.beginPath(); c.arc(x, y, here ? 22 : 16, 0, 7); c.fill();
                c.strokeStyle = '#fff'; c.lineWidth = here ? 3 : 1.5; c.stroke();
                UI.text(c, String(k + 1), x, y + 6, { size: 17, bold: true, align: 'center', col: un ? '#2a2010' : '#9a9aa6', shadow: false });
                if (G.boss[m.boss]) UI.text(c, '✦', x, y - 30, { size: 16, align: 'center', col: '#a8e0a8' });
                UI.hit(x - 24, y - 24, 48, 48, () => { this.i = k; this.pick(k); });
            });
            const m = MONDES[this.i];
            UI.panel(c, 160, 410, 640, 100);
            UI.text(c, m.nom, VW / 2, 440, { size: 22, bold: true, align: 'center', col: '#f1d37a' });
            UI.text(c, m.sous + '   (niveaux ' + m.niv + ')', VW / 2, 466, { size: 14, align: 'center' });
            UI.text(c, this.unlocked(this.i) ? 'Entrée : s’y rendre' : 'Chemin fermé', VW / 2, 492, { size: 13, align: 'center', col: this.unlocked(this.i) ? '#a8e0a8' : '#e08a8a' });
            UI.button(c, 'Rester ici', 20, VH - 44, 130, 30, { size: 14, fn: () => this.cancel() });
        }
    };
    return s;
}
