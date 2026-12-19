"use strict";

/* Bestiary: the creatures, five guardians and the final guardian. Names are original (Latin or invented). */

const MONSTRES = {};
const BOSS_IDS = ['aper_cinereus', 'rex_murium', 'aranea_regina', 'colossus_antiquus', 'cor_siderum'];

/*
 * Stats derive from the level: pv = (18 + 11 L) * k.pv, atk = (5 + 1.9 L) * k.atk, def = (1 + 0.9 L) * k.def.
 * ia: chase (walks up, strikes), charge (winds up then dashes), ranged (keeps distance, shoots), swarm (fast, weak),
 *     caster (slow orbs in a fan), tank (slow, heavy slam). Bosses use a list of patterns (see combat.js).
 */
function mon(id, nom, forme, col, col2, lvl, ia, k, taille, drops, monde, desc, extra) {
    const kk = Object.assign({ pv: 1, atk: 1, def: 1, vit: 1 }, k || {});
    MONSTRES[id] = Object.assign({
        id, nom, forme, col, col2, lvl, ia, taille: taille || 1, monde, desc,
        pv: Math.round((18 + 11 * lvl) * kk.pv), atk: Math.round((5 + 1.9 * lvl) * kk.atk), def: Math.round((1 + 0.9 * lvl) * kk.def),
        vit: Math.round(((ia === 'swarm' ? 120 : ia === 'tank' ? 50 : ia === 'charge' ? 85 : 72) + lvl * 1.4) * kk.vit),
        xp: Math.round(6 + Math.pow(lvl, 1.9) * 0.55), den: Math.round(3 + lvl * 1.7), drops: drops || [], boss: false
    }, extra || {});
}

/* world 0: the village and the Crater */
mon('limax_viridis', 'Limax viridis', 'blob', '#6fc254', '#3d8a3a', 1, 'chase', { pv: 0.9, atk: 0.8 }, 0.8, [['herbe', 0.5], ['oeuf', 0.1]], 0, 'Une limace verte et luisante, qui aime la rosée.');
mon('lupus_minor', 'Lupus minor', 'quad', '#8a8a92', '#5a5a64', 2, 'charge', { pv: 0.9 }, 0.95, [['viande', 0.4], ['cuir', 0.2]], 0, 'Un louveteau maigre qui chasse en maraude.', { cornes: 0, queue: 1, oreilles: 1 });
mon('corvus_rapax', 'Corvus rapax', 'flyer', '#26262e', '#6a6a7a', 3, 'swarm', { pv: 0.8, atk: 0.9 }, 0.8, [['plume', 0.6]], 0, 'Un corbeau hardi qui vole tout ce qui brille.');
mon('vespa_gigas', 'Vespa gigas', 'flyer', '#e8c23a', '#3a2a10', 3, 'swarm', { pv: 0.7, atk: 1.1 }, 0.75, [['miel', 0.4]], 0, 'Une guêpe de la taille d’un poing, au dard prompt.', { rayures: 1 });
mon('sus_ferus', 'Sus ferus', 'quad', '#6a4a36', '#3a2a1e', 4, 'charge', { pv: 1.2, atk: 1.1, def: 1.2 }, 1.1, [['viande', 0.5], ['cuir', 0.3]], 0, 'Un sanglier hargneux, la défense en avant.', { defense: 1 });
/* world 1: the merchant city and the Cloaca */
mon('mus_cloacae', 'Mus cloacae', 'quad', '#7a6a5a', '#4a3a2a', 5, 'swarm', { pv: 0.8, atk: 0.9 }, 0.8, [['cuir', 0.2], ['farine', 0.2]], 1, 'Un rat des égouts, plus gros que la moyenne.', { queue: 2 });
mon('blatta_maxima', 'Blatta maxima', 'spider', '#6a3a1a', '#3a1c0a', 6, 'chase', { pv: 1.0, def: 1.3 }, 0.9, [['resine', 0.35]], 1, 'Un blatte cuirassée qui sent la cave.', { pattes: 6 });
mon('limus_immundus', 'Limus immundus', 'blob', '#a05ac0', '#6a2e88', 6, 'ranged', { pv: 1.0, atk: 0.9 }, 0.95, [['herbe', 0.4], ['cristal', 0.08]], 1, 'Une vase qui crache à distance.');
mon('latro_urbis', 'Latro urbis', 'humanoide', '#7a4a4a', '#c8b078', 7, 'chase', { pv: 1.1, atk: 1.1 }, 1.0, [['minerai', 0.25], ['fil', 0.2]], 1, 'Un voleur de ruelle, qui ne vole que ce qui est lourd.', { cagoule: 1 });
mon('custos_ferreus', 'Custos ferreus', 'mech', '#8a96a8', '#4a5666', 8, 'tank', { pv: 1.4, def: 1.4 }, 1.15, [['minerai', 0.4], ['charbon', 0.3], ['ferraille', 0.08]], 1, 'Un gardien d’entrepôt de fer, qui n’a jamais été relevé de sa faction.');
/* world 2: the forest and the Lair */
mon('aranea_silvae', 'Aranea silvae', 'spider', '#3a3a2a', '#a05a2a', 9, 'chase', { pv: 1.0, atk: 1.1 }, 1.0, [['fil', 0.45]], 2, 'Une araignée de sous-bois, fileuse patiente.', { pattes: 8 });
mon('lupus_niger', 'Lupus niger', 'quad', '#2a2a32', '#9a1a1a', 10, 'charge', { pv: 1.1, atk: 1.15 }, 1.05, [['viande', 0.5], ['cuir', 0.35]], 2, 'Un loup noir aux yeux rouges, qui chasse en silence.', { queue: 1, oreilles: 1 });
mon('ursus_spinosus', 'Ursus spinosus', 'quad', '#5a4630', '#c8c0a0', 11, 'tank', { pv: 1.5, atk: 1.2, def: 1.2 }, 1.35, [['viande', 0.6], ['cuir', 0.5]], 2, 'Un ours hérissé d’épines de pin.', { epines: 1 });
mon('fungus_saltans', 'Fungus saltans', 'plant', '#d86a3a', '#f0e0b0', 10, 'caster', { pv: 0.9, atk: 0.9 }, 0.9, [['champignon', 0.7]], 2, 'Un champignon qui bondit et lance ses spores.');
mon('dryas_irata', 'Dryas irata', 'plant', '#4a7a3a', '#2a4a1e', 12, 'caster', { pv: 1.3, atk: 1.15 }, 1.25, [['bois', 0.6], ['resine', 0.4]], 2, 'Un esprit de chêne furieux, qu’on a trop fait brûler.');
/* world 3: the ruins and the Hypogeum */
mon('statua_vigil', 'Statua vigil', 'golem', '#b8b2a0', '#7a7466', 13, 'tank', { pv: 1.4, def: 1.4 }, 1.25, [['ferraille', 0.25], ['cristal', 0.12]], 3, 'Une statue de garde qui a oublié qui elle servait.');
mon('scarabaeus_aureus', 'Scarabaeus aureus', 'spider', '#d8b040', '#7a5a14', 14, 'swarm', { pv: 0.9, atk: 1.0 }, 0.9, [['cristal', 0.15], ['ferraille', 0.15]], 3, 'Un scarabée doré, qui roule des boules de poussière d’or.', { pattes: 6 });
mon('basiliscus_minor', 'Basiliscus minor', 'serpent', '#5a8a4a', '#d8d070', 15, 'ranged', { pv: 1.1, atk: 1.1 }, 1.1, [['cuir', 0.3], ['cristal', 0.1]], 3, 'Un petit basilic, dont le regard pique plus que la morsure.');
mon('imago_umbrae', 'Imago umbrae', 'ghost', '#6a5a9a', '#cfc8ff', 15, 'caster', { pv: 1.0, atk: 1.2 }, 1.0, [['cristal', 0.2], ['encre', 0.3]], 3, 'Un reflet d’ombre qui hante les corridors.');
mon('harpyia', 'Harpyia ruinarum', 'flyer', '#9a5a4a', '#e8d8b0', 16, 'charge', { pv: 1.0, atk: 1.2 }, 1.15, [['plume', 0.7], ['cristal', 0.1]], 3, 'Une rapace à visage de pierre, qui plonge sur les marcheurs.', { ailes: 1 });
/* world 4: the wreck */
mon('automaton_naufragus', 'Automaton naufragus', 'mech', '#7a8a9a', '#d8c040', 17, 'chase', { pv: 1.2, atk: 1.1, def: 1.2 }, 1.1, [['circuit', 0.2], ['ferraille', 0.3]], 4, 'Un automate d’entretien, resté seul à bord.');
mon('drone_vigil', 'Drone vigil', 'drone', '#9aa8b8', '#e84a4a', 18, 'ranged', { pv: 0.9, atk: 1.2 }, 0.85, [['circuit', 0.3]], 4, 'Un œil volant qui tire sans prévenir.');
mon('parasitus_stellaris', 'Parasitus stellaris', 'blob', '#5ad8c8', '#1a7a88', 18, 'swarm', { pv: 0.9, atk: 1.1 }, 0.85, [['essence', 0.08], ['cristal', 0.2]], 4, 'Une chose gluante tombée d’une autre étoile.');
mon('aranea_ferrea', 'Aranea ferrea', 'spider', '#8a96a8', '#e8a030', 19, 'charge', { pv: 1.1, atk: 1.2, def: 1.2 }, 1.1, [['circuit', 0.3], ['ferraille', 0.35]], 4, 'Une machine à huit pattes, rapide comme l’éclair.', { pattes: 8 });
mon('umbra_siderea', 'Umbra siderea', 'ghost', '#2a2a5a', '#6a8aff', 20, 'caster', { pv: 1.1, atk: 1.25 }, 1.1, [['essence', 0.1], ['circuit', 0.2]], 4, 'Une ombre qui a vu trop de nuits sans soleil.');

/* ---------- Guardians ---------- */
/* patterns: slam, charge, rain, fan, summon, beam, spin, orbs. phases: hp fraction under which the boss adds patterns and speeds up. */
function boss(id, nom, forme, col, col2, lvl, k, taille, drops, monde, desc, patterns, adds, extra) {
    mon(id, nom, forme, col, col2, lvl, 'boss', k, taille, drops, monde, desc, Object.assign({ boss: true, patterns, adds: adds || [], xp: Math.round(30 + Math.pow(lvl, 1.9) * 2.2), den: 60 + lvl * 14, vit: 70 + lvl }, extra || {}));
}
boss('aper_cinereus', 'Aper cinereus', 'quad', '#807a72', '#e05a2a', 6, { pv: 7.5, atk: 1.15, def: 1.1 }, 2.3, [['viande', 1.0, 3], ['cuir', 1.0, 2]], 0, 'Le Sanglier de Cendre, qui garde le cratère où est tombé le vaisseau. Il couve une braise sous le poil.', ['charge', 'slam', 'fan'], [], { defense: 1, epines: 1, queue: 1 });
boss('rex_murium', 'Rex murium', 'quad', '#6a5a4a', '#c8a050', 10, { pv: 7.5, atk: 1.15 }, 2.2, [['cristal', 1.0, 1], ['minerai', 1.0, 3]], 1, 'Le Roi des Rats, couronné d’une cuvette de cuivre, maître de toute la Cloaque.', ['charge', 'summon', 'slam', 'rain'], ['mus_cloacae'], { couronne: 1, queue: 2 });
boss('aranea_regina', 'Aranea regina', 'spider', '#4a2a4a', '#e0a0e8', 14, { pv: 8, atk: 1.15 }, 2.4, [['fil', 1.0, 3]], 2, 'La Reine des Araignées, tapie au fond de l’Antre, entourée de ses petites.', ['fan', 'summon', 'charge', 'rain'], ['aranea_silvae'], { pattes: 8, couronne: 1 });
boss('colossus_antiquus', 'Colossus antiquus', 'golem', '#c8c0a8', '#e8b030', 18, { pv: 9, atk: 1.2, def: 1.2 }, 2.6, [['ferraille', 1.0, 3]], 3, 'Le Colosse de l’Hypogée, dernier gardien d’une cité dont personne ne sait plus le nom.', ['slam', 'rain', 'beam', 'spin'], ['statua_vigil'], { noyau: 1 });
boss('cor_siderum', 'Cor siderum', 'mech', '#9aa8d8', '#f0d860', 22, { pv: 11, atk: 1.2, def: 1.15 }, 2.8, [['essence', 1.0, 2]], 4, 'Le Cœur des Étoiles : l’esprit du vaisseau du père, devenu fou de solitude. Il veut garder tout ce qui voyage.', ['beam', 'fan', 'orbs', 'summon', 'rain', 'spin'], ['drone_vigil'], { noyau: 1, final: true });

const MONSTRE_IDS = Object.keys(MONSTRES);
const FOES_BY_WORLD = [0, 1, 2, 3, 4].map(w => MONSTRE_IDS.filter(id => MONSTRES[id].monde === w && !MONSTRES[id].boss));

/* Arena themes: ground colours and decoration */
const ARENES = {
    prairie: { sol: ['#5a8a3e', '#527f38'], bord: '#3a5a2a', ciel: ['#9fd0f0', '#e8f0c8'], deco: 'arbres' },
    cratere: { sol: ['#6a5a4a', '#5e5042'], bord: '#3a2a22', ciel: ['#4a3028', '#a06a3a'], deco: 'roches' },
    cloaque: { sol: ['#5a6a5a', '#4e5e4e'], bord: '#2a3a2e', ciel: ['#1a2420', '#34463c'], deco: 'briques' },
    foret: { sol: ['#3e6a38', '#366030'], bord: '#1e3a1e', ciel: ['#2a4a38', '#7aa868'], deco: 'arbres' },
    antre: { sol: ['#4a4254', '#423a4c'], bord: '#241e2e', ciel: ['#18141e', '#3a3050'], deco: 'roches' },
    ruines: { sol: ['#b0a484', '#a29878'], bord: '#6a604a', ciel: ['#e0c890', '#f6e8c0'], deco: 'colonnes' },
    hypogee: { sol: ['#8a8068', '#7c725c'], bord: '#4a4234', ciel: ['#2a2418', '#5a4a30'], deco: 'colonnes' },
    epave: { sol: ['#56627a', '#4c586e'], bord: '#2a3244', ciel: ['#10141e', '#2a3a58'], deco: 'machines' },
    espace: { sol: ['#2a3058', '#242a4e'], bord: '#10142a', ciel: ['#05060e', '#141a3a'], deco: 'etoiles' }
};

// Balance pass (tuned with outils/simuler.mjs): raw stats above are scaled once here.
(function tune() {
    const BOSS = { aper_cinereus: [12, 2.5], rex_murium: [12, 2.5], aranea_regina: [12, 2.5], colossus_antiquus: [9, 1.9], cor_siderum: [11, 2.3] };
    Object.keys(MONSTRES).forEach((id) => {
        const m = MONSTRES[id], b = BOSS[id];
        m.pv = Math.round(m.pv * (b ? b[0] : 3));
        m.atk = Math.round(m.atk * (b ? b[1] : 2.5));
    });
})();
