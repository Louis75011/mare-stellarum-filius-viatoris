"use strict";

/*
 * Maps: five hubs (village, city, forest camp, ruined camp, wreck camp) drawn by code, and five dungeons generated from a fixed seed.
 * Tile letters: . ground  , path  # wall  T tree or pillar  ~ water  H building  G tomb  + altar
 *               i f a s c m  doors (inn, forge, laboratory, scriptorium, chapel, market)  X locked gate  < > warps
 */

function prng(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
function grid(w, h, ch) { return Array.from({ length: h }, () => Array(w).fill(ch)); }
function rect(g, x, y, w, h, ch) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && g[j][i] !== undefined) g[j][i] = ch; }
function border(g, ch) { const h = g.length, w = g[0].length; for (let i = 0; i < w; i++) { g[0][i] = ch; g[h - 1][i] = ch; } for (let j = 0; j < h; j++) { g[j][0] = ch; g[j][w - 1] = ch; } }
function house(g, x, y, w, h, door) { rect(g, x, y, w, h, 'H'); if (door) g[y + h - 1][x + (w >> 1)] = door; }
function road(g, x0, y0, x1, y1) { for (let j = Math.min(y0, y1); j <= Math.max(y0, y1); j++) for (let i = Math.min(x0, x1); i <= Math.max(x0, x1); i++) if (g[j][i] === '.') g[j][i] = ','; }

const MONDES = [
    { id: 0, nom: 'Vicus Cadentis', sous: 'Le village de l’étoile tombée', hub: 'vicus', donjon: 'cratere', boss: 'aper_cinereus', cle: 'cle_cratere', pos: [150, 330], niv: '1 à 6', musique: 'village', musiqueD: 'cratere' },
    { id: 1, nom: 'Civitas Mercatorum', sous: 'La ville marchande et sa Cloaque', hub: 'civitas', donjon: 'cloaque', boss: 'rex_murium', cle: 'cle_cloaque', pos: [330, 220], niv: '5 à 10', musique: 'ville', musiqueD: 'cloaque' },
    { id: 2, nom: 'Silva Umbrarum', sous: 'La forêt des ombres et l’Antre', hub: 'statio', donjon: 'antre', boss: 'aranea_regina', cle: 'cle_antre', pos: [520, 340], niv: '9 à 14', musique: 'foret', musiqueD: 'antre' },
    { id: 3, nom: 'Urbs Antiqua', sous: 'Les ruines d’une cité ancienne', hub: 'castra', donjon: 'hypogee', boss: 'colossus_antiquus', cle: 'cle_hypogee', pos: [700, 220], niv: '13 à 18', musique: 'ruines', musiqueD: 'hypogee' },
    { id: 4, nom: 'Navis Naufraga', sous: 'Le vaisseau échoué', hub: 'atrium', donjon: 'epave', boss: 'cor_siderum', cle: 'cle_epave', pos: [830, 340], niv: '17 à 22', musique: 'epave', musiqueD: 'epave' }
];

/* ---------- Hubs ---------- */
function buildHub(id) {
    let g, w, h, M;
    if (id === 'vicus') {
        w = 32; h = 22; g = grid(w, h, '.'); border(g, 'T');
        road(g, 1, 7, 30, 7); road(g, 1, 13, 30, 13); road(g, 15, 7, 16, 13);
        house(g, 11, 3, 7, 4, 'i'); house(g, 3, 3, 6, 4, 'f'); house(g, 21, 3, 7, 4, 'c');
        house(g, 4, 9, 6, 4, 'm'); house(g, 21, 9, 6, 4, 'a');
        rect(g, 9, 16, 6, 3, '~'); g[16][24] = 'T'; g[17][24] = 'G'; g[18][27] = 'T'; g[19][4] = 'T'; g[17][3] = 'T';
        g[10][13] = '+'; g[13][0] = '<'; g[13][31] = '>';
        M = {
            id, nom: 'Vicus Cadentis', monde: 0, theme: 'vicus', type: 'ville', musique: 'village', g, w, h,
            spawns: { monde: [2, 13], retour: [30, 13] },
            warps: { '0,13': { to: '@monde' }, '31,13': { to: 'cratere', at: 'depart' } },
            lieux: {
                i: { kind: 'auberge', nom: 'Auberge du Grand Chêne', prix: 8, cuisine: true },
                f: { kind: 'forge', nom: 'Forge de Gaius', atelier: 'forge', stock: ['gladius_ferri', 'arcus_compositus', 'securis_dentata', 'lorica_corii', 'fibula_aenea', 'minerai', 'charbon', 'bois', 'cuir', 'corde_boyau', 'fil'] },
                m: { kind: 'marche', nom: 'Étal de Livia', stock: ['potion', 'pain', 'herbe', 'farine', 'oeuf', 'miel', 'viande'] },
                a: { kind: 'alchimie', nom: 'Herboristerie de Mère Agathe', atelier: 'alchimie', stock: ['potion', 'herbe', 'resine', 'cire'] },
                c: { kind: 'chapelle', nom: 'Chapelle Saint-Michel', abbe: true }
            },
            npcs: [
                { id: 'agathe', nom: 'Mère Agathe', x: 22, y: 14, pal: ['#8a5a8a', '#c8c0b0', '#e8c8a8'], quete: 'q_herbes' },
                { id: 'gaius', nom: 'Gaius le forgeron', x: 7, y: 8, pal: ['#7a5a3a', '#4a3a2a', '#d8a880'], quete: 'q_forge' },
                { id: 'tom', nom: 'Petit Tom', x: 18, y: 15, pal: ['#c8a030', '#8a5a2a', '#f0cfa8'], t: () => ['Claudius, tu sais, la nuit de l’étoile, ma grand-mère a vu la lumière depuis son lit !', G.boss.aper_cinereus ? 'Le Sanglier de Cendre est vaincu ? Tu es plus fort que tous les gardes !' : 'On dit qu’un sanglier énorme habite maintenant le cratère. Je n’y vais pas, moi.'] },
                { id: 'pecheur', nom: 'Le pêcheur', x: 8, y: 17, pal: ['#4a6a8a', '#aaa', '#e0b890'], t: () => ['Rien ne mord depuis que la terre a tremblé. Les poissons sentent le fer, je crois.', 'Une plume de corbeau, un œuf frais et un peu de miel : voilà ce qui fait une bonne omelette ou une bonne tarte, si tu as la Cuisine.'] },
                { id: 'garde', nom: 'Garde Rufus', x: 28, y: 14, pal: ['#6a6a7a', '#4a3a2a', '#e8c8a0'], t: () => G.boss.aper_cinereus ? ['La route de l’est est libre : tu peux gagner Civitas Mercatorum par la carte du monde, à l’ouest du village.', 'Reviens quand tu veux. Il y aura toujours une soupe pour toi.'] : ['L’est, c’est le Cratère. Le vaisseau de ton père y a laissé sa trace, et le Sanglier de Cendre y rôde.', 'Prends la clé de la trappe au fond, et soigne-toi à l’autel de la place avant d’aller plus loin.'] },
                { id: 'abbe', nom: 'Abbé Benoît', x: 20, y: 8, pal: ['#222', '#ccc', '#e8c8a8'], abbe: true }
            ],
            coffres: [
                { id: 'v1', x: 2, y: 19, loot: { herbe: 3 }, den: 30 }, { id: 'v2', x: 29, y: 19, loot: { potion: 2 } }, { id: 'v3', x: 26, y: 16, loot: { fibula_aenea: 1 } }
            ]
        };
    } else if (id === 'civitas') {
        w = 38; h = 26; g = grid(w, h, ','); border(g, '#');
        for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) g[j][i] = '.';
        road(g, 1, 7, 36, 7); road(g, 1, 13, 36, 13); road(g, 17, 7, 20, 13); road(g, 1, 19, 36, 19); road(g, 22, 13, 23, 19);
        house(g, 4, 3, 7, 4, 'f'); house(g, 14, 3, 7, 4, 's'); house(g, 24, 3, 7, 4, 'c'); house(g, 32, 3, 5, 4, 'a');
        house(g, 4, 9, 7, 4, 'i'); house(g, 14, 9, 7, 4, 'm'); house(g, 24, 9, 7, 4, null); house(g, 32, 9, 5, 4, null);
        rect(g, 17, 15, 3, 2, '~'); g[16][27] = 'T'; g[16][9] = 'T'; g[21][6] = 'T'; g[21][30] = 'T'; g[22][12] = 'T';
        g[15][22] = '+'; g[13][0] = '<'; g[13][37] = '>';
        M = {
            id, nom: 'Civitas Mercatorum', monde: 1, theme: 'civitas', type: 'ville', musique: 'ville', g, w, h,
            spawns: { monde: [2, 13], retour: [36, 13] },
            warps: { '0,13': { to: '@monde' }, '37,13': { to: 'cloaque', at: 'depart' } },
            lieux: {
                f: { kind: 'forge', nom: 'Forge du Cinabre', atelier: 'forge', stock: ['lorica_ferri', 'gladius_acieri', 'arcus_cornu', 'securis_gravis', 'bracelet_celeritatis', 'anulus_fortitudinis', 'minerai', 'charbon', 'cuir', 'bois', 'corde_boyau', 'fil', 'cristal'] },
                s: { kind: 'scriptorium', nom: 'Scriptorium des Marchands', atelier: 'ecriture', stock: ['parchemin_vierge', 'encre', 'cire', 'plume', 'parchemin_feu'] },
                c: { kind: 'chapelle', nom: 'Chapelle des Marchands', atelier: 'musique', abbe: true },
                a: { kind: 'alchimie', nom: 'Officine du Cristal', atelier: 'alchimie', stock: ['potion', 'grande_potion', 'elixir', 'herbe', 'resine', 'cire', 'cristal', 'poudre_soin'] },
                i: { kind: 'auberge', nom: 'Auberge des Quatre Vents', prix: 15, cuisine: true },
                m: { kind: 'marche', nom: 'Grand Marché', stock: ['potion', 'grande_potion', 'pain', 'viande', 'farine', 'oeuf', 'miel', 'champignon', 'poisson', 'parchemin_vierge', 'encre', 'plume', 'baume'] }
            },
            npcs: [
                { id: 'gabinius', nom: 'Maître Gabinius', x: 12, y: 15, pal: ['#8a3a3a', '#6a6a6a', '#e0b890'], quete: 'q_rats' },
                { id: 'lucilla', nom: 'Lucilla la scribe', x: 22, y: 8, pal: ['#3a5a8a', '#7a3a2a', '#f0cfa8'], quete: 'q_lettre' },
                { id: 'mercator', nom: 'Un marchand', x: 9, y: 15, pal: ['#c8a030', '#2a2a2a', '#d8a880'], t: () => ['Les affaires vont bien, merci ! Ici on achète, on vend, on fabrique : tout se règle en deniers.', 'Les bons artisans font fortune : une forge, une plume, une casserole bien tenue valent un trésor.'] },
                { id: 'garde2', nom: 'Capitaine Maxime', x: 35, y: 14, pal: ['#6a6a7a', '#6a3a2a', '#e8c8a0'], t: () => G.boss.rex_murium ? ['Plus un rat dans la Cloaque, et la grille est ouverte à tous. Les marchands vous doivent une fière chandelle.'] : ['La Cloaque est au bout de la rue, à l’est. Un roi des rats y règne, dit-on. Prenez la clé de la grille au fond.'] },
                { id: 'enfant2', nom: 'Une petite fille', x: 25, y: 18, pal: ['#c85a8a', '#4a2a1a', '#f0cfa8'], t: () => ['Mon papa dit qu’au-delà de la forêt, il y a une cité de pierre où personne ne va.', 'Moi je veux voir les étoiles de plus près !'] },
                { id: 'abbe', nom: 'Abbé Benoît', x: 26, y: 16, pal: ['#222', '#ccc', '#e8c8a8'], abbe: true }
            ],
            coffres: [{ id: 'c1', x: 2, y: 22, loot: { grande_potion: 1, minerai: 3 }, den: 60 }, { id: 'c2', x: 35, y: 22, loot: { cristal: 1, cuir: 2 } }, { id: 'c3', x: 18, y: 22, loot: { parchemin_vierge: 2, encre: 2 }, den: 40 }]
        };
    } else if (id === 'statio') {
        w = 30; h = 22; g = grid(w, h, '.'); border(g, 'T');
        road(g, 1, 8, 28, 8); road(g, 15, 8, 15, 15);
        house(g, 5, 4, 7, 4, 'i'); house(g, 14, 4, 5, 4, 'm'); house(g, 21, 4, 6, 4, 'a');
        for (const [x, y] of [[3, 11], [4, 14], [8, 17], [12, 12], [18, 13], [22, 12], [25, 17], [27, 13], [20, 18], [6, 19], [14, 18], [2, 17]]) g[y][x] = 'T';
        rect(g, 22, 15, 3, 2, '~'); g[12][15 + 3] = '.'; g[11][15] = '+'; g[8][0] = '<'; g[8][29] = '>';
        M = {
            id, nom: 'Statio Lignatorum', monde: 2, theme: 'statio', type: 'ville', musique: 'foret', g, w, h,
            spawns: { monde: [2, 8], retour: [28, 8] },
            warps: { '0,8': { to: '@monde' }, '29,8': { to: 'antre', at: 'depart' } },
            lieux: {
                i: { kind: 'auberge', nom: 'Gîte des Bûcherons', prix: 20, cuisine: true },
                m: { kind: 'marche', nom: 'Réserve du camp', stock: ['potion', 'grande_potion', 'pain', 'viande', 'champignon', 'miel', 'oeuf', 'farine', 'poisson', 'bois'] },
                a: { kind: 'alchimie', nom: 'Cabane de l’herboriste', atelier: 'alchimie', stock: ['herbe', 'resine', 'cire', 'plume', 'grande_potion', 'elixir', 'cristal'] }
            },
            npcs: [
                { id: 'chasseur', nom: 'Marcus le chasseur', x: 20, y: 11, pal: ['#4a6a3a', '#4a3a2a', '#d8a880'], quete: 'q_araignees' },
                { id: 'cuisiniere', nom: 'Dame Pomona', x: 10, y: 11, pal: ['#c8a05a', '#aaa', '#f0cfa8'], quete: 'q_champis' },
                { id: 'bucheron', nom: 'Un bûcheron', x: 24, y: 10, pal: ['#a05a3a', '#2a2a2a', '#d8a880'], t: () => ['La forêt est belle, mais l’Antre, au fond, ne vaut rien. Les araignées y font la loi.', 'Si tu cherches de la soie, c’est là. Si tu veux vivre vieux, passe ton chemin.'] },
                { id: 'ermite', nom: 'Frère Ambroise', x: 6, y: 14, pal: ['#6a5a3a', '#ddd', '#e0b890'], t: () => ['Je lis le ciel depuis quarante ans, et je ne l’ai jamais vu si brillant.', 'Ton père ? Un homme joyeux, qui chantait faux. Sa carte dit que la cité ancienne garde une porte vers les étoiles.'] },
                { id: 'abbe', nom: 'Abbé Benoît', x: 16, y: 13, pal: ['#222', '#ccc', '#e8c8a8'], abbe: true }
            ],
            coffres: [{ id: 's1', x: 2, y: 20, loot: { champignon: 3, herbe: 3 } }, { id: 's2', x: 27, y: 19, loot: { grande_potion: 2 }, den: 70 }, { id: 's3', x: 10, y: 17, loot: { cristal: 1, fil: 2 } }]
        };
    } else if (id === 'castra') {
        w = 32; h = 22; g = grid(w, h, '.'); border(g, '#');
        road(g, 1, 8, 30, 8); road(g, 15, 8, 16, 15);
        house(g, 3, 4, 6, 4, 'f'); house(g, 12, 4, 6, 4, 's'); house(g, 21, 4, 7, 4, 'c'); house(g, 4, 10, 6, 4, 'm');
        for (const [x, y] of [[13, 11], [18, 11], [22, 11], [26, 12], [9, 17], [20, 17], [25, 17], [3, 18], [28, 18], [12, 19], [16, 19]]) g[y][x] = 'T';
        g[14][16] = '+'; g[8][0] = '<'; g[8][31] = '>';
        M = {
            id, nom: 'Castra Ruinarum', monde: 3, theme: 'castra', type: 'ville', musique: 'ruines', g, w, h,
            spawns: { monde: [2, 8], retour: [30, 8] },
            warps: { '0,8': { to: '@monde' }, '31,8': { to: 'hypogee', at: 'depart' } },
            lieux: {
                f: { kind: 'forge', nom: 'Forge du Camp', atelier: 'forge', stock: ['gladius_acieri', 'arcus_cornu', 'securis_gravis', 'lorica_acieri', 'ferraille', 'charbon', 'minerai', 'cuir', 'bois', 'corde_boyau', 'fil'] },
                s: { kind: 'scriptorium', nom: 'Tente des copistes', atelier: 'ecriture', stock: ['parchemin_vierge', 'encre', 'cire', 'plume', 'parchemin_feu', 'parchemin_glace', 'cristal'] },
                c: { kind: 'chapelle', nom: 'Chapelle de pierre', atelier: 'musique', abbe: true },
                m: { kind: 'marche', nom: 'Cantine des fouilleurs', stock: ['grande_potion', 'potion_royale', 'baume', 'elixir', 'poudre_soin', 'pain', 'viande', 'herbe', 'miel', 'resine'] }
            },
            npcs: [
                { id: 'archeologue', nom: 'Dame Cornelia', x: 20, y: 14, pal: ['#6a8a5a', '#8a5a3a', '#f0cfa8'], quete: 'q_fragments' },
                { id: 'moine', nom: 'Frère Ambros', x: 10, y: 16, pal: ['#8a7a5a', '#ccc', '#e8c8a8'], quete: 'q_musique' },
                { id: 'fouilleur', nom: 'Un fouilleur', x: 26, y: 9, pal: ['#a08a5a', '#4a3a2a', '#d8a880'], t: () => ['Cette cité a plus de deux mille ans. On dit que ses rues descendaient jusqu’aux étoiles.', G.boss.colossus_antiquus ? 'Le Colosse est tombé : l’Hypogée est calme. Le dernier chemin est ouvert.' : 'L’Hypogée est gardé par un colosse de pierre. Ne vous y risquez pas sans une bonne armure.'] },
                { id: 'garde3', nom: 'Sentinelle Aurelia', x: 29, y: 10, pal: ['#6a6a7a', '#6a3a2a', '#e8c8a0'], t: () => ['Le chemin de l’est descend sous la cité. Prenez la clé de bronze au fond avant d’aller voir le Colosse.', 'Et soyez prudent : la porte des étoiles de votre père est derrière.'] },
                { id: 'abbe', nom: 'Abbé Benoît', x: 17, y: 12, pal: ['#222', '#ccc', '#e8c8a8'], abbe: true }
            ],
            coffres: [{ id: 'r1', x: 2, y: 19, loot: { ferraille: 2, cristal: 1 }, den: 80 }, { id: 'r2', x: 29, y: 20, loot: { potion_royale: 1 } }, { id: 'r3', x: 24, y: 19, loot: { parchemin_glace: 2, elixir: 1 } }]
        };
    } else {
        w = 28; h = 18; g = grid(w, h, '.'); border(g, '#');
        road(g, 1, 7, 26, 7); road(g, 13, 7, 14, 12);
        house(g, 4, 3, 6, 4, 'm'); house(g, 18, 3, 6, 4, 'a');
        for (const [x, y] of [[4, 11], [8, 14], [20, 12], [23, 14], [6, 15]]) g[y][x] = '#';
        g[11][13] = '+'; g[7][0] = '<'; g[7][27] = '>';
        M = {
            id, nom: 'Atrium Navis', monde: 4, theme: 'atrium', type: 'ville', musique: 'epave', g, w, h,
            spawns: { monde: [2, 7], retour: [26, 7] },
            warps: { '0,7': { to: '@monde' }, '27,7': { to: 'epave', at: 'depart' } },
            lieux: {
                m: { kind: 'marche', nom: 'Distributeur de bord', stock: ['grande_potion', 'potion_royale', 'baume', 'elixir', 'poudre_soin', 'pain', 'viande', 'miel', 'oeuf', 'farine'] },
                a: { kind: 'alchimie', nom: 'Laboratoire de bord', atelier: 'alchimie', stock: ['herbe', 'resine', 'cire', 'cristal', 'potion_royale', 'elixir'] }
            },
            npcs: [
                { id: 'fidus', nom: 'Fidus, automate', x: 10, y: 9, pal: ['#8a96a8', '#e8c040', '#9aa8b8'], quete: 'q_circuits' },
                { id: 'voix', nom: 'Voix du vaisseau', x: 20, y: 10, pal: ['#6a8aff', '#cfc8ff', '#cfd8ff'], t: () => ['« Bienvenue, fils du capitaine Viator. Le Cœur vous attend à la passerelle. »', 'Il ne vous veut pas de mal : il veut seulement que personne ne parte. C’est tout ce qu’il sait encore faire.'] },
                { id: 'abbe', nom: 'Abbé Benoît', x: 15, y: 12, pal: ['#222', '#ccc', '#e8c8a8'], abbe: true }
            ],
            coffres: [{ id: 'a1', x: 2, y: 15, loot: { circuit: 1, grande_potion: 2 }, den: 100 }, { id: 'a2', x: 25, y: 15, loot: { essence: 1, baume: 1 } }]
        };
    }
    M.depart = M.spawns.monde;
    return M;
}

/* ---------- Dungeons, generated with a fixed seed ---------- */
const DONJONS = {
    cratere: { seed: 101, w: 38, h: 26, rooms: 7, monde: 0, nom: 'Le Cratère', loot: [{ herbe: 2 }, { potion: 2 }, { minerai: 2, charbon: 1 }, { viande: 2 }, { cuir: 2 }, { bois: 2 }], den: 30, retourHub: 'vicus' },
    cloaque: { seed: 202, w: 42, h: 28, rooms: 8, monde: 1, nom: 'La Cloaque', loot: [{ grande_potion: 1 }, { minerai: 3, charbon: 2 }, { cuir: 2, fil: 1 }, { parchemin_vierge: 2, encre: 1 }, { resine: 2 }, { cristal: 1 }], den: 60, retourHub: 'civitas' },
    antre: { seed: 303, w: 44, h: 28, rooms: 8, monde: 2, nom: 'L’Antre de la Reine', loot: [{ champignon: 3 }, { fil: 3 }, { grande_potion: 1, elixir: 1 }, { viande: 2, herbe: 3 }, { cristal: 1 }, { bois: 3 }], den: 80, retourHub: 'statio' },
    hypogee: { seed: 404, w: 46, h: 30, rooms: 9, monde: 3, nom: 'L’Hypogée', loot: [{ ferraille: 2 }, { cristal: 2 }, { potion_royale: 1 }, { parchemin_glace: 1, encre: 1 }, { charbon: 3 }, { plume: 3 }], den: 100, retourHub: 'castra' },
    epave: { seed: 505, w: 48, h: 30, rooms: 9, monde: 4, nom: 'L’épave du père', loot: [{ circuit: 1 }, { ferraille: 2, circuit: 1 }, { essence: 1 }, { potion_royale: 1, baume: 1 }, { cristal: 2 }, { fil: 2 }], den: 120, retourHub: 'atrium' }
};

function genDonjon(id) {
    const D = DONJONS[id];
    for (let attempt = 0; attempt < 200; attempt++) {
        const r = prng(D.seed + attempt * 7919);
        const W = D.w, H = D.h, g = grid(W, H, '#');
        const rooms = [];
        for (let k = 0, guard = 0; rooms.length < D.rooms && guard < 800; guard++) {
            const last = rooms.length === D.rooms - 1;
            const rw = last ? 9 : 5 + Math.floor(r() * 4), rh = last ? 7 : 4 + Math.floor(r() * 3);
            const rx = 2 + Math.floor(r() * (W - rw - 4)), ry = 2 + Math.floor(r() * (H - rh - 4));
            if (rooms.every(o => rx > o.x + o.w + 2 || rx + rw + 2 < o.x || ry > o.y + o.h + 2 || ry + rh + 2 < o.y)) rooms.push({ x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1) });
        }
        if (rooms.length < D.rooms) continue;
        rooms.forEach(o => rect(g, o.x, o.y, o.w, o.h, '.'));
        const boss = rooms[rooms.length - 1];
        const inBoss = (x, y) => x >= boss.x - 1 && x <= boss.x + boss.w && y >= boss.y - 1 && y <= boss.y + boss.h;
        const path = (a, b, horizFirst) => {
            const pts = []; let x = a.cx, y = a.cy;
            const stepX = () => { while (x !== b.cx) { x += Math.sign(b.cx - x); pts.push([x, y]); } };
            const stepY = () => { while (y !== b.cy) { y += Math.sign(b.cy - y); pts.push([x, y]); } };
            if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
            return pts;
        };
        let ok = true;
        const carve = (a, b, toBoss) => {
            for (const hf of [true, false]) {
                const pts = path(a, b, hf);
                if (!toBoss && pts.some(p => inBoss(p[0], p[1]))) continue;
                pts.forEach(p => { if (g[p[1]][p[0]] === '#') g[p[1]][p[0]] = '.'; });
                return pts;
            }
            ok = false; return [];
        };
        for (let i = 0; i < rooms.length - 2; i++) carve(rooms[i], rooms[i + 1], false);
        for (let i = 0; i < rooms.length - 3; i += 2) carve(rooms[i], rooms[i + 2], false);
        const finalPts = carve(rooms[rooms.length - 2], boss, true);
        if (!ok) continue;
        // locked gate: the last corridor tile before entering the boss room
        let gate = null;
        for (let i = finalPts.length - 1; i >= 0; i--) { const p = finalPts[i]; if (!(p[0] >= boss.x && p[0] < boss.x + boss.w && p[1] >= boss.y && p[1] < boss.y + boss.h)) { gate = p; break; } }
        if (!gate) continue;
        // the gate must be outside every other room, with walls on both sides
        const sides = (g[gate[1]][gate[0] - 1] === '#' && g[gate[1]][gate[0] + 1] === '#') || (g[gate[1] - 1][gate[0]] === '#' && g[gate[1] + 1][gate[0]] === '#');
        if (!sides || rooms.some(o => o !== boss && gate[0] >= o.x - 1 && gate[0] <= o.x + o.w && gate[1] >= o.y - 1 && gate[1] <= o.y + o.h)) continue;
        g[gate[1]][gate[0]] = 'X';
        return { g, rooms, gate, boss, r, W, H };
    }
    throw new Error('dungeon generation failed: ' + id);
}

function buildDonjon(id) {
    const D = DONJONS[id], { g, rooms, gate, boss, r, W, H } = genDonjon(id);
    const mondeInfo = MONDES[D.monde];
    const start = rooms[0];
    const sx = start.x + 1, sy = start.y + (start.h >> 1);
    g[sy][start.x] = '<';
    const spot = (o) => [o.x + 1 + Math.floor(r() * (o.w - 2)), o.y + 1 + Math.floor(r() * (o.h - 2))];
    const used = new Set([sx + ',' + sy]);
    const free = (o) => { for (let k = 0; k < 40; k++) { const p = spot(o); const key = p[0] + ',' + p[1]; if (g[p[1]][p[0]] === '.' && !used.has(key)) { used.add(key); return p; } } return null; };
    const mons = [], coffres = [];
    const pool = FOES_BY_WORLD[D.monde];
    rooms.forEach((o, i) => {
        if (i === 0 || i === rooms.length - 1) return;
        const n = 2 + (i % 2) + (i > rooms.length / 2 ? 1 : 0);
        for (let k = 0; k < n; k++) { const p = free(o); if (p) mons.push({ x: p[0], y: p[1], sp: pool[Math.floor(r() * pool.length)], room: i }); }
    });
    // altar in the room before the boss room
    const pre = rooms[rooms.length - 2];
    g[pre.y][pre.x] = '+';
    // key chest in a middle room, other chests elsewhere
    const keyRoom = rooms[Math.max(1, Math.floor((rooms.length - 2) / 2) + 1)];
    const kp = free(keyRoom); coffres.push({ id: id + '_cle', x: kp[0], y: kp[1], loot: { [mondeInfo.cle]: 1 }, cle: true });
    let nc = 0;
    rooms.forEach((o, i) => {
        if (i === 0 || i === rooms.length - 1 || o === keyRoom) return;
        if (i % 2 === 1 || i === rooms.length - 2) { const p = free(o); if (p) { coffres.push({ id: id + '_' + (nc++), x: p[0], y: p[1], loot: D.loot[(nc + i) % D.loot.length], den: D.den }); } }
    });
    // exit portal in the boss room, active once the guardian has fallen
    const ex = boss.x + boss.w - 2, ey = boss.y + 1;
    g[ey][ex] = '>';
    const bp = [boss.cx - 1, boss.cy];
    const warps = {};
    warps[start.x + ',' + sy] = { to: D.retourHub, at: 'retour' };
    warps[ex + ',' + ey] = { to: D.retourHub, at: 'retour', needBoss: mondeInfo.boss, finale: D.monde === 4 };
    return {
        id, nom: D.nom, monde: D.monde, theme: id, type: 'donjon', musique: mondeInfo.musiqueD, g, w: W, h: H,
        spawns: { depart: [sx, sy] }, warps, monstres: mons, coffres, boss: { id: mondeInfo.boss, x: bp[0], y: bp[1] },
        gate: { x: gate[0], y: gate[1], cle: mondeInfo.cle }, rooms, npcs: [], lieux: {}, altar: [pre.x, pre.y], salleBoss: boss
    };
}

const CARTES = {};
['vicus', 'civitas', 'statio', 'castra', 'atrium'].forEach(id => { CARTES[id] = buildHub(id); });
['cratere', 'cloaque', 'antre', 'hypogee', 'epave'].forEach(id => { CARTES[id] = buildDonjon(id); });

/* ---------- Quests ---------- */
/* need: items to hand in; kill: { species: n } counted from acceptance; craft: item made after acceptance */
const QUETES = {
    q_herbes: { nom: 'Des herbes pour Mère Agathe', giver: 'agathe', monde: 0, offre: ['J’ai le dos en bouillie, mon garçon, et plus une herbe au séchoir. Les limaces du chemin en traînent partout.', 'Rapporte-moi trois herbes médicinales : une tisane, des potions, et ma gratitude.'], need: { herbe: 3 }, merci: ['Voilà qui fera un bon remède ! Prends ces potions, tu les as bien gagnées.'], rec: { den: 40, items: { potion: 3 }, xp: 30 } },
    q_forge: { nom: 'Le glaive de Gaius', giver: 'gaius', monde: 0, offre: ['Si tu veux me convaincre que Valerius n’a pas perdu son temps chez moi, forge-moi un gladius de fer à l’atelier.', 'Il faut de la Forge (une compétence, niveau 1) : trois minerais et deux charbons. Achète le tout chez moi.'], craft: 'gladius_ferri', merci: ['Beau travail, bien droit ! Tiens, mon vieux bracelet : il portera mieux ta main que la mienne.'], rec: { den: 60, items: { bracelet_celeritatis: 1 }, xp: 50 } },
    q_rats: { nom: 'Les rats de la Cloaque', giver: 'gabinius', monde: 1, offre: ['Mes entrepôts grouillent de rats venus de la Cloaque ! Quelqu’un doit y descendre.', 'Six rats d’égout, et je vous en serai éternellement reconnaissant. Et très généreux.'], kill: { mus_cloacae: 6 }, merci: ['Quel soulagement ! Voici votre salaire, et un peu de miel d’en haut.'], rec: { den: 150, items: { miel: 3, potion: 2 }, xp: 90 } },
    q_lettre: { nom: 'Une belle lettre', giver: 'lucilla', monde: 1, offre: ['J’ai promis une lettre d’amour scellée à un client pressé, et ma plume saigne. Écrivez-la à ma place ?', 'Il faut l’Écriture niveau 1 : un parchemin, de l’encre, un peu de cire. Au Scriptorium ou chez moi, tout est sous la main.'], craft: 'lettre_sceau', merci: ['Magnifique, une écriture de chancelier ! Prenez cette plume : elle est trop belle pour une scribe.'], rec: { den: 120, items: { plume: 3, parchemin_vierge: 2 }, xp: 90 } },
    q_champis: { nom: 'Champignons pour le camp', giver: 'cuisiniere', monde: 2, offre: ['Mon ragoût du soir manque de champignons, et mes bûcherons font la tête.', 'Rapportez-m’en quatre : les cèpes sautent dans l’Antre, ou chez les petits champignons de la lisière.'], need: { champignon: 4 }, merci: ['Mes bûcherons vous aimeront ! Voici une grosse part de gigot, et quelques pièces.'], rec: { den: 160, items: { gigot: 2 }, xp: 120 } },
    q_araignees: { nom: 'Chasse aux araignées', giver: 'chasseur', monde: 2, offre: ['Les araignées de sous-bois sont de plus en plus nombreuses, signe que la Reine s’agite.', 'Chassez-en cinq, ça lui apprendra la prudence.'], kill: { aranea_silvae: 5 }, merci: ['Bien tiré ! Voici de quoi vous équiper pour la suite.'], rec: { den: 200, items: { cuir: 3, fil: 3 }, xp: 140 } },
    q_fragments: { nom: 'Fragments de mosaïque', giver: 'archeologue', monde: 3, offre: ['Les statues de l’Hypogée portent des morceaux de mosaïque incrustés de cristal. Elles les gardent jalousement.', 'Rapportez-moi trois cristaux bruts, de ceux qui luisent : je reconstitue la salle des consuls.'], need: { cristal: 3 }, merci: ['Extraordinaire ! On peut lire le nom de la cité, enfin. Prenez ces ferrailles, elles datent d’avant vous.'], rec: { den: 220, items: { ferraille: 3, elixir: 2 }, xp: 180 } },
    q_musique: { nom: 'Une musique pour les pierres', giver: 'moine', monde: 3, offre: ['Ces ruines manquent de chant. Composez une partition de courage, que je la joue à l’orgue sur le seuil de l’Hypogée.', 'C’est de la Musique niveau 2 : un parchemin, de l’encre et une corde de boyau. À l’orgue de la chapelle.'], craft: 'partition_courage', merci: ['Quelle douceur ! Les pierres elles-mêmes vous remercient. Prenez cette amulette, elle appartenait à ma mère.'], rec: { den: 150, items: { amuletum_ardoris: 1 }, xp: 200 } },
    q_circuits: { nom: 'Pièces pour Fidus', giver: 'fidus', monde: 4, offre: ['Bip. Mes servos sont usés. Il me faudrait trois circuits du vaisseau, que les automates et drones portent encore.', 'Rapportez-les, et je vous livre ce que je garde depuis seize ans : le pendentif de votre père.'], need: { circuit: 3 }, merci: ['Bip. Merci. Voici le pendentif du capitaine Viator, qu’il m’a confié avant le choc.'], rec: { den: 250, items: { sigillum_viatoris: 1, essence: 1 }, xp: 260 } }
};

/* ---------- Veillées: private conversations between two companions (affinity) ---------- */
const VEILLEES = [
    { id: 'v1', monde: 0, paire: ['claudius', 'valerius'], titre: 'Sur le banc de la forge', scene: [['Valerius', 'Quand Gaius m’a recueilli, j’avais ton âge. Je ne savais même pas tenir un marteau.'], ['Valerius', 'Ça m’a fait drôle, ce matin, de te voir partir vers le cratère comme si la terre te réclamait. Moi je ne sais pas d’où je viens non plus.']], choix: [['« Alors on cherche ensemble. »', 'Valerius rit : « Je préférais que tu dises ça. »', 3], ['« Je me contente d’avancer. »', 'Il hoche la tête, sans rien ajouter.', 2], ['« Tu me ralentiras. »', 'Il hausse les épaules, un peu froissé.', 0]] },
    { id: 'v2', monde: 0, paire: ['claudius', 'renata'], titre: 'Le chant sous les étoiles', cond: () => G.heros.renata, scene: [['Renata', 'Chez nous, au Vivarium des bois, on chante pour les bêtes avant la nuit. Ça les calme. Ça me calme aussi.'], ['Renata', 'Toi, tu regardes le ciel comme si quelqu’un devait t’y répondre.']], choix: [['« Chante-moi quelque chose. »', 'Elle chante, très bas. Ni l’un ni l’autre ne dit plus rien pendant longtemps.', 3], ['« Peut-être qu’on me répond. »', 'Elle sourit : « Alors on écoutera. »', 2], ['« Tu parles trop. »', 'Renata se tait, un peu plus loin.', 0]] },
    { id: 'v3', monde: 1, paire: ['renata', 'valerius'], titre: 'Une soupe et des mots', scene: [['Renata', 'Valerius, tu as marchandé dix minutes pour une hache et tu n’as rien acheté.'], ['Valerius', 'J’ai appris à ne jamais payer plein tarif. Gaius disait qu’un forgeron qui ne marchande pas est un forgeron qui ne lit pas.']], choix: [['Elle : « Alors apprends-moi. »', 'Valerius lui montre un tour de comptoir. Elle rit pour de bon.', 3], ['Elle : « Tu es avare. »', 'Il fait la moue, mais pas méchamment.', 1], ['Elle : « C’est ennuyeux. »', 'Il se tait, et mange sa soupe.', 0]] },
    { id: 'v4', monde: 1, paire: ['claudius', 'valerius'], titre: 'La forge et le ciel', scene: [['Claudius', 'Tu crois que mon père serait fier de ce que je fais ?'], ['Valerius', 'Je crois qu’un homme qui traverse le ciel pour mourir au pied d’un village n’a pas dû beaucoup rire. Mais il t’a laissé là, et on t’a bien élevé.']], choix: [['« Merci d’être là. »', 'Valerius se frotte la nuque, gêné et heureux.', 3], ['« Il ne m’a rien laissé. »', 'Valerius : « Si. Moi. » Il ne dit plus rien.', 2], ['« Laisse tomber. »', 'La conversation s’éteint.', 0]] },
    { id: 'v5', monde: 2, paire: ['claudius', 'renata'], titre: 'Le chant des grillons', scene: [['Renata', 'Les grillons font mieux que nous : ils n’ont jamais peur du silence.'], ['Renata', 'Si tu retrouves ton père dans les étoiles, tu reviendras ? Ou tu resteras là-haut ?']], choix: [['« Je reviendrai. »', 'Renata baisse les yeux, puis sourit.', 3], ['« Je ne sais pas encore. »', 'Elle prend la réponse comme elle vient.', 2], ['« Je serai déjà parti. »', 'Elle ne dit rien, et la musique des grillons semble plus forte.', 0]] },
    { id: 'v6', monde: 2, paire: ['renata', 'valerius'], titre: 'Une hache et un archet', scene: [['Valerius', 'Je n’ai jamais su jouer de rien. Même le tambour des fêtes, je le casse.'], ['Renata', 'Viens. On commence par un rythme. Tu frappes, je suis.']], choix: [['Lui : « D’accord, mais pas devant les autres. »', 'Ils jouent à voix basse. Valerius ne casse rien.', 3], ['Lui : « Plus tard. »', 'Elle range son archet en riant.', 1], ['Lui : « C’est pour les enfants. »', 'Renata croise les bras.', 0]] },
    { id: 'v7', monde: 3, paire: ['claudius', 'valerius'], titre: 'Les pages abîmées', scene: [['Claudius', 'Le journal de mon père parle d’une porte, d’un cœur qui garde le vaisseau, et d’un fils “qui portera son nom”. Je ne sais pas ce que ça veut dire.'], ['Valerius', 'Ça veut dire que tu es son fils, benêt. Quant au reste, on verra sur place.']], choix: [['« Tu m’accompagneras jusqu’au bout ? »', 'Valerius : « Évidemment. J’ai déjà prévenu Gaius. »', 3], ['« J’aurais dû venir seul. »', 'Valerius lui tape l’épaule : « Trop tard. »', 1], ['« Tu ne comprendrais pas. »', 'Valerius se détourne.', 0]] },
    { id: 'v8', monde: 3, paire: ['claudius', 'renata'], titre: 'Une colonne et un refrain', scene: [['Renata', 'Ces ruines chantent, tu l’entends ? Quand le vent passe dans les colonnes, on dirait un orgue.'], ['Claudius', 'Mon père aimait la musique, dit le journal. Il chantait faux.']], choix: [['« Chante avec moi, je chante faux aussi. »', 'Ils chantent faux, ensemble. Les pierres en tremblent.', 3], ['« J’aimerais l’entendre. »', 'Renata fredonne l’air, doucement.', 2], ['« Ça ne sert à rien. »', 'Renata soupire.', 0]] },
    { id: 'v9', monde: 4, paire: ['renata', 'valerius'], titre: 'Dans la coque', scene: [['Valerius', 'Je n’aime pas ce vaisseau. Trop de silence. Trop de choses qui font tic dans le noir.'], ['Renata', 'Moi non plus. Mais on est trois. C’est ça que tu as appris au village, non ?']], choix: [['Lui : « On est trois. Oui. »', 'Ils se serrent la main, comme deux vieux compagnons.', 3], ['Lui : « Je tiens quand même ma hache. »', 'Renata sourit, tire sur la corde de son arc.', 2], ['Lui : « J’ai peur. »', 'Elle pose la main sur son épaule. C’est mieux ainsi.', 3]] },
    { id: 'v10', monde: 4, paire: ['claudius', 'valerius'], titre: 'La veille de la passerelle', scene: [['Claudius', 'Demain on affronte quelque chose que mon père n’a pas pu battre.'], ['Valerius', 'Ton père était seul. Toi, tu as une forge, une chanteuse et un benêt de forgeron.']], choix: [['« Je n’ai pas besoin d’autre chose. »', 'Valerius : « Voilà un discours de frère. » Le feu crépite.', 3], ['« Alors à demain. »', 'Valerius : « À demain. »', 2], ['« Dormons. »', 'Chacun se tourne de son côté.', 1]] }
];
