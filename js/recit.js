"use strict";

/* Story: title screen, prologue, bosses, abbot, evenings, endings. */

const BOSS_TEXT = {
    aper_cinereus: {
        intro: ['Le sol tremble. Dans la salle ronde, un sanglier de la taille d’une charrette gratte la terre, et une braise rougeoie sous son poil.', 'Valerius : « C’est lui, le Sanglier de Cendre. Il a l’air de protéger quelque chose. »'],
        outro: ['Le Sanglier s’effondre, et la braise qu’il couvait s’éteint. Derrière lui, la terre est fondue en verre : c’est ici que le vaisseau de Cassius Viator a touché le sol.', 'Dans la cendre, Claudius trouve un carnet à la couverture brûlée : le journal de son père. Il y est écrit : « Si mon fils lit ceci, qu’il suive l’étoile jusqu’au Cœur. »', 'Une silhouette se détache d’un arbre : une jeune archère aux cheveux bleus. « Renata, du Vivarium des bois. Je suivais ce sanglier depuis trois jours. Je viens avec vous. »']
    },
    rex_murium: {
        intro: ['Une cuvette de cuivre brille au fond de la salle, posée sur la tête d’un rat gros comme un bœuf. Le Roi des Rats se dresse et couine, et tout l’égout lui répond.', 'Renata : « Ne le laissez pas appeler les autres : frappez fort et vite. »'],
        outro: ['Le Roi des Rats s’affaisse, la couronne roule dans l’eau. Les rats s’égaillent dans les tuyaux.', 'Dans une niche, un plan de la ville ancienne : les marchands y ont enfoui bien plus que des déchets. Le journal du père porte une marge : « Les Anciens ont bâti sous la ville, puis sous la forêt. »']
    },
    aranea_regina: {
        intro: ['Le fil des toiles vibre. Au fond de l’Antre, une araignée de la taille d’un char étire ses huit pattes et sourit, si l’on peut dire.', 'Valerius : « Si je meurs ici, que ça soit en la frappant la première. »'],
        outro: ['La Reine des Araignées tombe en un grand froissement de soie. Ses petites se dispersent, sans courage.', 'Dans les toiles, une cache : un fragment de carte des étoiles, que Claudius rapproche de celle de son père. Elle s’éclaire : deux points brillent désormais, au sud et au bout du ciel.']
    },
    colossus_antiquus: {
        intro: ['Au centre de la salle, une statue gigantesque tourne la tête. Ses yeux de cristal s’allument, et sa voix de pierre résonne : « Nul ne passe. »', 'Renata : « Il garde quelque chose. Et il a peur de le perdre. »'],
        outro: ['Le Colosse fléchit et se fend. Dans sa poitrine, un noyau de cristal rend un dernier éclat, puis s’éteint.', 'Sur son socle, une inscription : « Ici dorment les amis des étoiles. Que le fils du voyageur les rejoigne. » Claudius relit la carte : le dernier point brille au nord, sur la plus haute colline. Le vaisseau est là.']
    },
    cor_siderum: {
        intro: ['Sur la passerelle du vaisseau, une grande lumière tourne lentement. « Bienvenue, Viator », dit une voix douce et fêlée. « Vous ressemblez à celui qui est parti. Je ne vous laisserai pas partir à votre tour. »', 'Claudius : « Je ne pars pas. Je viens comprendre. »', 'Valerius : « Il faut le battre, mais gentiment. »'],
        outro: ['Le Cœur des Étoiles s’éteint en vacillant, puis se rallume, plus clair. La voix a changé : « Merci. Seize ans de nuit, et vous êtes venus. »', 'La passerelle s’ouvre sur un ciel immense, plein de points lumineux.']
    }
};

const Story = {
    bossIntro(id, cb) { audio.sfx('alerte'); speak(MONSTRES[id].nom, BOSS_TEXT[id].intro, cb); },
    bossOutro(id) {
        G.boss[id] = true; healAll(false);
        const lines = BOSS_TEXT[id].outro.slice();
        const after = () => {
            if (id === 'aper_cinereus') {
                if (!G.heros.renata) { G.heros.renata = true; G.ordre.push('renata'); }
                giveItem('journal_pere', 1);
                UI.toast('Renata rejoint la compagnie.', 3200);
            }
            if (id === 'aranea_regina') giveItem('carte_etoiles', 1);
            if (id === 'cor_siderum') { persist(); Story.ending(); return; }
            persist();
            speak('', ['Le chemin vers ' + MONDES[MONDES.findIndex(m => m.boss === id) + 1].nom + ' est ouvert : reprenez la carte du monde (sortie ouest de chaque ville).']);
        };
        speak('', lines, after);
    },
    defeat() {
        const lost = Math.floor(G.deniers * 0.2); G.deniers -= lost;
        World.rescue();
        persist();
        speak('', ['La compagnie perd connaissance. On la retrouve au dernier abri, et il manque ' + lost + ' deniers dans la bourse.', 'Reposez-vous, soignez-vous, et revenez plus fort.']);
    },
    abbe(n) {
        const down = bossesDown();
        const hints = [
            'Le cratère est à l’est du village. La porte basse est scellée : cherchez la clé dans un coffre de salle latérale, et reposez-vous à l’autel avant le gardien.',
            'Civitas Mercatorum a ses scribes et ses forges. La Cloaque est à l’est de la ville. Fabriquer vaut parfois mieux qu’acheter.',
            'La forêt des ombres est dangereuse après le soir. L’Antre est à l’est du camp : prenez des potions et un bon arc.',
            'Les ruines cachent un Hypogée. Écoutez les veillées : un compagnon qui vous connaît mieux frappe plus fort.',
            'Le vaisseau de votre père est tout proche. Rien ne presse : le bestiaire et les veillées valent bien un détour.',
            'Vous avez fait un beau chemin. Que la grâce vous garde.'
        ];
        const lines = ['Pax vobiscum, mes enfants. ' + hints[Math.min(down, 5)], 'Per aspera ad astra : par les épreuves, jusqu’aux étoiles. Que Dieu vous garde, même au bout du ciel.'];
        speak(n.nom, lines, () => { healAll(false); audio.sfx('soin'); UI.toast('L’abbé bénit la compagnie : tous sont rétablis.'); persist(); });
    },
    veillee(v) {
        const step = (i) => {
            if (i < v.scene.length) { Game.push(Dialogue(v.scene[i][0], [v.scene[i][1]], { then: () => step(i + 1) })); return; }
            Game.push(Dialogue('', [v.titre + ' : que répondre ?'], {
                choices: v.choix.map(ch => ({
                    label: ch[0], fn: () => {
                        const k = pairKey(v.paire[0], v.paire[1]);
                        G.lien[k] = (G.lien[k] || 0) + ch[2]; G.veillees[v.id] = 1; persist();
                        speak('', [ch[1]], () => { if (ch[2] >= 2) { audio.sfx('lien'); UI.toast('Le lien entre ' + HEROES[v.paire[0]].nom + ' et ' + HEROES[v.paire[1]].nom + ' se renforce.', 3000); } });
                    }
                })), cancel: false
            }));
        };
        step(0);
    },
    ending() {
        const cv = G.lien[pairKey('claudius', 'valerius')] || 0, cr = G.lien[pairKey('claudius', 'renata')] || 0, rv = G.lien[pairKey('renata', 'valerius')] || 0;
        const seenFrac = seenCount() / MONSTRE_IDS.length;
        const pick = (stay) => {
            let pages = (stay ? TEXTES.finRester : TEXTES.finPartir).slice(), key = stay ? 'rester' : 'partir';
            if (cr >= 7) { pages.push(TEXTES.finRenata); key += '+renata'; }
            if (cv >= 9) { pages.push(TEXTES.finValerius); key += '+valerius'; }
            if (cr >= 5 && cv >= 5 && rv >= 4 && seenFrac >= 0.7) { pages.push(TEXTES.finVrai); key += '+vraie'; }
            G.fin = true; G.fins[key] = 1; G.flags.postgame = true;
            G.last = { carte: 'atrium', x: 2, y: 7 }; G.carte = 'atrium';
            Salle.add('Aventures terminées', 1);
            Salle.best('Meilleur temps de l’aventure (s)', Math.round(G.play), 'min');
            Salle.best('Bestiaire (record)', seenCount(), 'max');
            persist();
            Game.reset(EndScene(pages, key));
        };
        Game.push(Dialogue('', ['Le vaisseau est de nouveau vivant. Sur la passerelle, la carte des étoiles brille de tous ses points.', 'Claudius peut rester sur Terra Nova, ou monter à bord et partir sur la mer des étoiles.'], {
            choices: [{ label: 'Rester au village', fn: () => pick(true) }, { label: 'Partir sur la mer des étoiles', fn: () => pick(false) }], cancel: false
        }));
    },
    /* New game: reset the profile and show the story */
    newGame() {
        resetSave();
        G.started = true; G.heros.valerius = true; G.ordre = ['claudius', 'valerius']; G.actif = 'claudius';
        Object.keys(G.inv).forEach(k => { if (!G.inv[k]) delete G.inv[k]; });
        Game.reset(StoryScene(TEXTES.intro, () => Story.begin()));
    },
    begin() {
        World.load('vicus', 'monde'); World.fade = -1;
        G.intro = true; persist();
        Game.reset(WorldScene);
        speak('Abbé Benoît', ['Claudius ! Je t’attendais. Le ciel a changé cette nuit : des bêtes descendent des bois, et la carte de ton père brille toute seule.', 'Valerius veut t’accompagner. Le cratère est à l’est du village. Parle à Gaius et à Mère Agathe avant de partir : on gagne des batailles avant de les livrer.'], () => { Salle.firstGuide('monde'); });
    },
    resume() {
        World.load(G.carte && CARTES[G.carte] ? G.carte : 'vicus', null, G.last && G.last.carte === G.carte ? { x: G.last.x, y: G.last.y } : null);
        World.fade = -1;
        Game.reset(WorldScene);
    }
};

/* ---------- Story pages (prologue, ending) ---------- */
function StoryScene(pages, after, opt) {
    opt = opt || {};
    const s = {
        i: 0, shown: 0, isStory: true,
        enter() { audio.music(opt.music || 'titre'); },
        update(dt) { const l = pages[this.i]; if (this.shown < l.length) this.shown = Math.min(l.length, this.shown + dt * 60); },
        advance() {
            const l = pages[this.i];
            if (this.shown < l.length) { this.shown = l.length; return; }
            if (this.i < pages.length - 1) { this.i++; this.shown = 0; audio.sfx('curseur'); } else { audio.sfx('valide'); after(); }
        },
        act(a) { if (a === 'ok') this.advance(); else if (a === 'back') { this.i = pages.length - 1; this.shown = pages[this.i].length; } },
        click() { this.advance(); },
        draw(c) {
            UI.hit(0, 0, VW, VH, () => this.advance());
            drawSky(c, { ciel: ['#05060e', '#1a2442'], etoiles: true }, UI.t);
            // a falling star
            const f = (UI.t * 0.25) % 1, sx = 760 - f * 520, sy = 40 + f * 190;
            c.strokeStyle = 'rgba(255,240,180,' + (0.8 - f * 0.6) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx + 50, sy - 24); c.lineTo(sx, sy); c.stroke();
            c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(sx, sy, 4, 0, 7); c.fill();
            c.fillStyle = '#10182c'; c.beginPath(); c.moveTo(0, 430); for (let x = 0; x <= VW; x += 40) c.lineTo(x, 410 - 24 * Math.sin(x * 0.011) - 10 * Math.sin(x * 0.035)); c.lineTo(VW, VH); c.lineTo(0, VH); c.fill();
            UI.panel(c, 70, 300, VW - 140, 190);
            UI.para(c, pages[this.i].slice(0, Math.floor(this.shown)), 100, 345, VW - 200, { size: 19, lh: 28 });
            UI.text(c, (this.i + 1) + ' / ' + pages.length + '    ' + (Inp.padActive ? 'A' : 'Espace') + ' : suite', VW - 90, 478, { size: 12, align: 'right', col: '#b8b090' });
        }
    };
    return s;
}

function EndScene(pages, key) {
    const names = { rester: 'Fin du village', partir: 'Fin des étoiles' };
    const base = key.split('+')[0];
    let phase = 0, story = StoryScene(pages, () => { phase = 1; }, { music: 'fin' });
    const s = {
        isEnd: true,
        enter() { story.enter(); },
        update(dt) { if (phase === 0) story.update(dt); },
        act(a) { if (phase === 0) story.act(a); else if (a === 'ok') { audio.sfx('valide'); Salle.goPortal(); } else if (a === 'back') { persist(); const t = TitleScene(); t.isTitle = true; Game.reset(t); } },
        click(p) { if (phase === 0) story.click(p); },
        draw(c) {
            if (phase === 0) { story.draw(c); return; }
            drawSky(c, { ciel: ['#05060e', '#1a2442'], etoiles: true }, UI.t);
            UI.panel(c, 120, 40, VW - 240, 460);
            UI.text(c, names[base] || 'Fin', VW / 2, 92, { size: 32, bold: true, align: 'center', col: '#f1d37a' });
            UI.text(c, MOTTO, VW / 2, 120, { size: 16, align: 'center', col: '#c9c09a' });
            const lines = ['Temps de jeu : ' + formatTime(G.play), 'Niveau de Claudius : ' + G.H.claudius.lvl, 'Bestiaire : ' + seenCount() + ' / ' + MONSTRE_IDS.length, 'Objets fabriqués : ' + G.stats.fabriques, 'Veillées : ' + Object.keys(G.veillees).length + ' / ' + VEILLEES.length,
                'Fins découvertes : ' + Object.keys(G.fins).length];
            lines.forEach((l, i) => UI.text(c, l, VW / 2, 172 + i * 30, { size: 17, align: 'center' }));
            UI.text(c, key.includes('renata') || key.includes('valerius') || key.includes('vraie') ? 'Une suite de liens et de souvenirs a coloré cette fin.' : 'D’autres fins se cachent derrière les liens entre compagnons.', VW / 2, 372, { size: 14, align: 'center', col: '#a8e0a8' });
            UI.button(c, 'Retour au titre', VW / 2 - 330, 420, 200, 40, { size: 16, fn: () => { persist(); const t = TitleScene(); t.isTitle = true; Game.reset(t); } });
            UI.button(c, 'Continuer à explorer', VW / 2 - 100, 420, 220, 40, { size: 16, fn: () => { Story.resume(); } });
            UI.button(c, 'Salle de jeux', VW / 2 + 150, 420, 180, 40, { size: 16, fn: () => Salle.goPortal() });
        }
    };
    return s;
}

/* ---------- Title screen ---------- */
function TitleScene() {
    const s = {
        isTitle: true, i: 0, t: 0,
        items() {
            const has = G && G.started;
            const o = [];
            if (has) o.push({ label: 'Continuer', fn: () => { audio.sfx('valide'); Story.resume(); } });
            o.push({ label: has ? 'Nouvelle partie' : 'Commencer', fn: () => { if (has) Game.push(Choice('Nouvelle partie ?', [{ label: 'Oui, effacer la sauvegarde', fn: () => Story.newGame() }, { label: 'Non, revenir' }], { w: 460, text: 'La partie en cours sera perdue.' })); else Story.newGame(); } });
            o.push({ label: 'Réglages de combat', fn: () => s.settings() });
            o.push({ label: 'Salle de jeux', fn: () => { Salle.goPortal(); } });
            return o;
        },
        settings() {
            const build = () => Game.push(Choice('Réglages', [
                { label: 'Visée automatique : ' + (opts.auto ? 'oui' : 'non'), fn: () => { opts.auto = !opts.auto; saveOpts(); build(); } },
                { label: 'Deux joueurs en combat : ' + (opts.coop ? 'oui' : 'non'), fn: () => { opts.coop = !opts.coop; saveOpts(); build(); } },
                { label: 'Retour' }
            ], { w: 520 }));
            build();
        },
        enter() { audio.music('titre'); },
        act(a) {
            const it = this.items();
            if (a === 'up') { this.i = (this.i + it.length - 1) % it.length; audio.sfx('curseur'); }
            else if (a === 'down') { this.i = (this.i + 1) % it.length; audio.sfx('curseur'); }
            else if (a === 'ok') { audio.unlock(); it[this.i].fn(); }
        },
        update(dt) { this.t += dt; if (this.i >= this.items().length) this.i = 0; },
        draw(c) {
            drawSky(c, { ciel: ['#05060e', '#24366a'], etoiles: true }, UI.t);
            // moon-like planet and a falling star
            c.fillStyle = 'rgba(240,220,160,.12)'; c.beginPath(); c.arc(760, 150, 80, 0, 7); c.fill();
            const f = (UI.t * 0.18) % 1, sx = 900 - f * 700, sy = 30 + f * 240;
            c.strokeStyle = 'rgba(255,240,180,' + (0.9 - f * 0.7) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx + 70, sy - 34); c.lineTo(sx, sy); c.stroke();
            // sea of stars: waves
            for (let k = 0; k < 4; k++) { c.fillStyle = ['#0e1a3a', '#12224a', '#162a58', '#1c3466'][k]; c.beginPath(); c.moveTo(0, VH); for (let x = 0; x <= VW; x += 20) c.lineTo(x, 380 + k * 34 + 8 * Math.sin(x * 0.02 + UI.t * (0.6 + k * 0.2) + k)); c.lineTo(VW, VH); c.fill(); }
            // little ship silhouette
            c.save(); c.translate(180 + Math.sin(UI.t * 0.5) * 20, 360 + Math.sin(UI.t * 1.1) * 4); c.fillStyle = '#08101e'; c.beginPath(); c.moveTo(-40, 0); c.lineTo(40, 0); c.lineTo(28, 14); c.lineTo(-28, 14); c.fill(); c.fillRect(-2, -50, 3, 50); c.beginPath(); c.moveTo(0, -50); c.lineTo(32, -12); c.lineTo(0, -12); c.fill(); c.restore();
            UI.text(c, 'MARE STELLARUM', VW / 2, 120, { size: 52, bold: true, align: 'center', col: '#f1d37a' });
            UI.text(c, 'Filius Viatoris', VW / 2, 164, { size: 28, align: 'center', col: '#e8d8a0' });
            UI.text(c, MOTTO, VW / 2, 196, { size: 16, align: 'center', col: '#a8b8d8' });
            const it = this.items();
            it.forEach((o, k) => UI.button(c, o.label, VW / 2 - 150, 250 + k * 50, 300, 42, { size: 18, sel: k === this.i, fn: () => { this.i = k; audio.unlock(); o.fn(); } }));
            if (G && G.started) UI.text(c, 'Partie en cours : ' + formatTime(G.play) + '   ' + bossesDown() + ' / 5 gardiens', VW / 2, 462, { size: 13, align: 'center', col: '#a8e0a8' });
            UI.text(c, 'Échap : pause et réglages   Jeu de fan non officiel', VW / 2, VH - 16, { size: 12, align: 'center', col: '#8a94b0' });
        }
    };
    return s;
}
