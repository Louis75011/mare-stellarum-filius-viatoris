"use strict";

/*
 * Mare Stellarum : Filius Viatoris. Static data: heroes, techniques, items, equipment, skills, recipes.
 * Everything here is original: no name, place or ability is taken from another game.
 */

const VW = 960, VH = 540;
const TILE = 48;
const MOTTO = 'Per aspera ad astra';
const SAVE_KEY = 'arcade_mare_stellarum_save';
const SOUND_KEY = 'arcade_mare_stellarum_son';
const OPTS_KEY = 'arcade_mare_stellarum_opts';
const GAME_VERSION = '1.0.1';

/* Difficulty: factors on the foes, deniers and healing of the inn. */
const DIFFICULTES = {
    facile: { pv: 0.8, deg: 0.75, den: 1.2 },
    normal: { pv: 1.0, deg: 1.0, den: 1.0 },
    difficile: { pv: 1.25, deg: 1.3, den: 0.85 }
};

const xpNeed = (lv) => Math.round(14 + 9 * Math.pow(lv, 1.5));
const MAX_LVL = 30;

/* ---------- Heroes (three, played in turn; a second player may take one) ---------- */
/* kind of attack: melee arc or arrow. tech kinds are handled in combat.js */
const HEROES = {
    claudius: {
        id: 'claudius', nom: 'Claudius', role: 'Épée et bravoure', arme: 'epee', col: '#3f7fd0', col2: '#e8c15a', hair: '#c98a3a', skin: '#f0c9a0',
        base: { pv: 70, atk: 10, def: 4, vit: 168 }, grow: { pv: 10, atk: 2.2, def: 1.1 },
        reach: 64, arc: 1.9, cd: 0.34, mult: 1.0, combo: 3, ranged: false,
        techs: [
            { id: 'ictus', nom: 'Ictus Celer', lvl: 1, cout: 30, kind: 'dash', mult: 2.2, desc: 'Une botte éclair qui traverse les ennemis en ligne.' },
            { id: 'vortex', nom: 'Vortex Gladii', lvl: 6, cout: 50, kind: 'spin', mult: 2.4, rayon: 100, desc: 'Un tourbillon d’acier tout autour de soi.' },
            { id: 'lux', nom: 'Lux Stellarum', lvl: 12, cout: 80, kind: 'beam', mult: 5.2, desc: 'Un trait de lumière stellaire, long et dévastateur.' }
        ],
        arme0: 'gladius_novitius', armure0: 'tunica_lini'
    },
    renata: {
        id: 'renata', nom: 'Renata', role: 'Arc et chant', arme: 'arc', col: '#3aa6a0', col2: '#f4efe0', hair: '#4aa3d8', skin: '#f3d2b2',
        base: { pv: 56, atk: 8, def: 3, vit: 178 }, grow: { pv: 8, atk: 1.9, def: 0.9 },
        reach: 0, arc: 0, cd: 0.52, mult: 0.95, combo: 1, ranged: true, portee: 520,
        techs: [
            { id: 'cantus', nom: 'Cantus Sanans', lvl: 1, cout: 35, kind: 'heal', mult: 0.32, desc: 'Un chant qui soigne toute la compagnie.' },
            { id: 'sagitta', nom: 'Sagitta Triplex', lvl: 6, cout: 45, kind: 'volley', mult: 1.7, desc: 'Trois flèches en éventail.' },
            { id: 'hymnus', nom: 'Hymnus Pacis', lvl: 12, cout: 75, kind: 'stun', mult: 1.8, rayon: 190, desc: 'Un hymne qui étourdit les ennemis proches et protège la compagnie.' }
        ],
        arme0: 'arcus_ligni', armure0: 'tunica_lini'
    },
    valerius: {
        id: 'valerius', nom: 'Valerius', role: 'Hache et forge', arme: 'hache', col: '#b0623a', col2: '#d9d0b8', hair: '#6b4a2a', skin: '#e6b88e',
        base: { pv: 92, atk: 12, def: 6, vit: 142 }, grow: { pv: 12, atk: 2.5, def: 1.4 },
        reach: 76, arc: 2.5, cd: 0.7, mult: 1.7, combo: 1, ranged: false,
        techs: [
            { id: 'ictus_terrae', nom: 'Ictus Terrae', lvl: 1, cout: 35, kind: 'slam', mult: 2.4, rayon: 110, desc: 'Un coup au sol qui secoue et repousse.' },
            { id: 'clamor', nom: 'Clamor Fortis', lvl: 6, cout: 45, kind: 'taunt', mult: 0, rayon: 220, desc: 'Un cri qui attire les ennemis et durcit la peau.' },
            { id: 'securis', nom: 'Securis Volans', lvl: 12, cout: 70, kind: 'throw', mult: 4.2, desc: 'La hache est lancée et traverse tout.' }
        ],
        arme0: 'securis_ferri', armure0: 'tunica_lini'
    }
};
const HERO_IDS = ['claudius', 'renata', 'valerius'];
const PAIRS = [['claudius', 'renata'], ['claudius', 'valerius'], ['renata', 'valerius']];
const pairKey = (a, b) => [a, b].sort().join('_');

/* ---------- Skills (bought with skill points, four levels each) ---------- */
const COMPETENCES = {
    cuisine: { nom: 'Cuisine', desc: 'Apprête des plats qui soignent et fortifient.', atelier: 'cuisine' },
    forge: { nom: 'Forge', desc: 'Forge armes, armures et bijoux.', atelier: 'forge' },
    alchimie: { nom: 'Alchimie', desc: 'Distille potions, élixirs et poudres.', atelier: 'alchimie' },
    ecriture: { nom: 'Écriture', desc: 'Copie lettres et parchemins aux effets puissants.', atelier: 'ecriture' },
    musique: { nom: 'Musique', desc: 'Compose des partitions et accorde des instruments.', atelier: 'musique' },
    pistage: { nom: 'Pistage', desc: 'Plus de butin sur les bêtes et de deniers dans les coffres (+12 % par niveau).' },
    endurance: { nom: 'Endurance', desc: '+8 % de points de vie par niveau.' },
    fougue: { nom: 'Fougue', desc: 'La jauge d’ardeur se remplit plus vite (+12 % par niveau).' }
};
const COMP_IDS = Object.keys(COMPETENCES);
const COMP_COUT = [2, 3, 5, 8];          // skill points for level 1, 2, 3, 4
const ATELIERS = {
    cuisine: { nom: 'Cuisine de l’auberge', comp: 'cuisine' },
    forge: { nom: 'Forge', comp: 'forge' },
    alchimie: { nom: 'Laboratoire', comp: 'alchimie' },
    ecriture: { nom: 'Scriptorium', comp: 'ecriture' },
    musique: { nom: 'Orgue de la chapelle', comp: 'musique' }
};

/* ---------- Items ---------- */
/* type: conso (used in the menu or in battle), ingr, arme, armure, acc, cle, fab (crafted, sold or used for quests) */
const OBJETS = {
    /* consumables */
    potion: { nom: 'Potion', type: 'conso', prix: 30, pv: 70, desc: 'Rend 70 PV.' },
    grande_potion: { nom: 'Grande potion', type: 'conso', prix: 90, pv: 180, desc: 'Rend 180 PV.' },
    potion_royale: { nom: 'Potion royale', type: 'conso', prix: 220, pv: 420, desc: 'Rend 420 PV.' },
    elixir: { nom: 'Élixir d’ardeur', type: 'conso', prix: 60, ard: 60, desc: 'Rend 60 d’ardeur.' },
    baume: { nom: 'Baume de vie', type: 'conso', prix: 140, revive: true, pvp: 0.5, desc: 'Relève un compagnon tombé, à demi en forme.' },
    pain: { nom: 'Pain de seigle', type: 'conso', prix: 12, pv: 35, desc: 'Rend 35 PV.' },
    omelette: { nom: 'Omelette aux herbes', type: 'conso', prix: 28, pv: 90, desc: 'Rend 90 PV.' },
    ragout: { nom: 'Ragoût du voyageur', type: 'conso', prix: 55, pv: 160, buff: { def: 0.25, t: 60 }, desc: 'Rend 160 PV et durcit la défense (60 s de combat).' },
    tarte: { nom: 'Tarte au miel', type: 'conso', prix: 70, pv: 120, ard: 35, desc: 'Rend 120 PV et 35 d’ardeur.' },
    gigot: { nom: 'Gigot rôti', type: 'conso', prix: 120, pv: 300, buff: { atk: 0.2, t: 60 }, desc: 'Rend 300 PV et aiguise la force (60 s).' },
    bouillon_stellaire: { nom: 'Bouillon d’étoile', type: 'conso', prix: 260, pv: 500, ard: 60, buff: { atk: 0.15, def: 0.15, t: 90 }, desc: 'Rend 500 PV, 60 d’ardeur, force et défense accrues.' },
    parchemin_feu: { nom: 'Parchemin de feu', type: 'conso', prix: 80, bataille: 'feu', desc: 'En combat : brûle tous les ennemis (dégâts fixes).' },
    parchemin_glace: { nom: 'Parchemin de givre', type: 'conso', prix: 100, bataille: 'givre', desc: 'En combat : fige les ennemis quelques secondes.' },
    lettre_sceau: { nom: 'Lettre scellée', type: 'fab', prix: 150, desc: 'Un beau pli au sceau de cire. Se vend bien.' },
    partition_vigueur: { nom: 'Partition de vigueur', type: 'conso', prix: 90, bataille: 'vigueur', desc: 'En combat : la compagnie regagne des PV peu à peu.' },
    partition_courage: { nom: 'Partition de courage', type: 'conso', prix: 130, bataille: 'courage', desc: 'En combat : la jauge d’ardeur de tous se remplit vite.' },
    poudre_soin: { nom: 'Poudre de soin', type: 'conso', prix: 45, pvp: 0.3, groupe: true, desc: 'Soigne toute la compagnie de 30 % de ses PV.' },
    /* ingredients */
    herbe: { nom: 'Herbe médicinale', type: 'ingr', prix: 6, desc: 'Une poignée d’herbe qui sent bon.' },
    miel: { nom: 'Pot de miel', type: 'ingr', prix: 14, desc: 'Du miel de montagne.' },
    viande: { nom: 'Viande fraîche', type: 'ingr', prix: 16, desc: 'Un beau morceau.' },
    oeuf: { nom: 'Œuf', type: 'ingr', prix: 5, desc: 'Un œuf du matin.' },
    farine: { nom: 'Sac de farine', type: 'ingr', prix: 8, desc: 'De la farine de blé.' },
    champignon: { nom: 'Champignon', type: 'ingr', prix: 9, desc: 'Un cèpe bien ferme.' },
    poisson: { nom: 'Poisson', type: 'ingr', prix: 11, desc: 'Pêché ce matin.' },
    minerai: { nom: 'Minerai de fer', type: 'ingr', prix: 18, desc: 'Un caillou lourd et rouge.' },
    charbon: { nom: 'Charbon', type: 'ingr', prix: 10, desc: 'Pour tenir la forge.' },
    cuir: { nom: 'Cuir tanné', type: 'ingr', prix: 15, desc: 'Souple et solide.' },
    bois: { nom: 'Bois dur', type: 'ingr', prix: 8, desc: 'Du chêne ou du frêne.' },
    plume: { nom: 'Plume', type: 'ingr', prix: 7, desc: 'Une grande plume.' },
    cristal: { nom: 'Cristal brut', type: 'ingr', prix: 40, desc: 'Il garde un reste de lumière.' },
    parchemin_vierge: { nom: 'Parchemin vierge', type: 'ingr', prix: 10, desc: 'Prêt pour l’encre.' },
    encre: { nom: 'Encre de noix', type: 'ingr', prix: 8, desc: 'Noire comme la nuit.' },
    fil: { nom: 'Fil de soie', type: 'ingr', prix: 12, desc: 'Fin et résistant.' },
    cire: { nom: 'Cire d’abeille', type: 'ingr', prix: 9, desc: 'Pour les sceaux et les cierges.' },
    resine: { nom: 'Résine', type: 'ingr', prix: 8, desc: 'Collante et parfumée.' },
    ferraille: { nom: 'Ferraille antique', type: 'ingr', prix: 30, desc: 'Un métal ancien, très dur.' },
    circuit: { nom: 'Circuit du vaisseau', type: 'ingr', prix: 45, desc: 'Une plaquette qui garde un reste de courant.' },
    essence: { nom: 'Essence stellaire', type: 'ingr', prix: 120, desc: 'Une goutte d’étoile, tiède au toucher.' },
    corde_boyau: { nom: 'Corde de boyau', type: 'ingr', prix: 10, desc: 'Pour les instruments.' },
    /* weapons */
    gladius_novitius: { nom: 'Gladius de novice', type: 'arme', qui: 'claudius', atk: 4, prix: 0, desc: 'Un glaive de bonne taille pour commencer.' },
    gladius_ferri: { nom: 'Gladius de fer', type: 'arme', qui: 'claudius', atk: 10, prix: 160, desc: 'Fer bien battu.' },
    gladius_acieri: { nom: 'Gladius d’acier', type: 'arme', qui: 'claudius', atk: 18, prix: 420, desc: 'Acier trempé à l’huile.' },
    gladius_stellaris: { nom: 'Gladius stellaire', type: 'arme', qui: 'claudius', atk: 30, prix: 0, desc: 'Une lame qui chante sous la main.' },
    arcus_ligni: { nom: 'Arc de frêne', type: 'arme', qui: 'renata', atk: 3, prix: 0, desc: 'Un arc léger.' },
    arcus_compositus: { nom: 'Arc composite', type: 'arme', qui: 'renata', atk: 9, prix: 150, desc: 'Bois, corne et nerf.' },
    arcus_cornu: { nom: 'Arc de corne', type: 'arme', qui: 'renata', atk: 17, prix: 400, desc: 'Une corde tendue comme une promesse.' },
    arcus_lucis: { nom: 'Arc de lumière', type: 'arme', qui: 'renata', atk: 28, prix: 0, desc: 'Ses flèches laissent une traînée d’étoile.' },
    securis_ferri: { nom: 'Hache de fer', type: 'arme', qui: 'valerius', atk: 5, prix: 0, desc: 'Une hache de forgeron.' },
    securis_dentata: { nom: 'Hache dentée', type: 'arme', qui: 'valerius', atk: 12, prix: 170, desc: 'Le tranchant mord.' },
    securis_gravis: { nom: 'Hache lourde', type: 'arme', qui: 'valerius', atk: 21, prix: 430, desc: 'Un tronc de fer au bout d’un manche.' },
    malleus_siderum: { nom: 'Marteau des astres', type: 'arme', qui: 'valerius', atk: 33, prix: 0, desc: 'Un marteau forgé d’essence stellaire.' },
    /* armour (everyone) */
    tunica_lini: { nom: 'Tunique de lin', type: 'armure', def: 0, pv: 0, prix: 0, desc: 'Ce que portent les gens du village.' },
    lorica_corii: { nom: 'Cuirasse de cuir', type: 'armure', def: 3, pv: 12, prix: 90, desc: 'Cuir bouilli.' },
    lorica_ferri: { nom: 'Cuirasse de fer', type: 'armure', def: 7, pv: 26, prix: 260, desc: 'Plaques de fer rivées.' },
    lorica_acieri: { nom: 'Cuirasse d’acier', type: 'armure', def: 12, pv: 42, prix: 520, desc: 'Légère et dure.' },
    vestis_stellaris: { nom: 'Vêtement stellaire', type: 'armure', def: 19, pv: 64, prix: 0, desc: 'Un tissu qui boit les coups.' },
    /* accessories */
    fibula_aenea: { nom: 'Fibule de bronze', type: 'acc', def: 2, prix: 70, desc: '+2 défense.' },
    anulus_fortitudinis: { nom: 'Anneau de vigueur', type: 'acc', pv: 24, prix: 140, desc: '+24 PV.' },
    bracelet_celeritatis: { nom: 'Bracelet de vitesse', type: 'acc', vitp: 0.08, prix: 180, desc: '+8 % de vitesse.' },
    amuletum_ardoris: { nom: 'Amulette d’ardeur', type: 'acc', ardp: 0.25, prix: 220, desc: 'L’ardeur se remplit 25 % plus vite.' },
    sigillum_viatoris: { nom: 'Sceau du voyageur', type: 'acc', atk: 6, def: 3, prix: 0, desc: 'Un sceau ancien, gravé d’une étoile. Il vient du père.' },
    pendentif_stellaire: { nom: 'Pendentif stellaire', type: 'acc', atk: 8, pv: 30, prix: 0, desc: 'Il pulse doucement.' },
    /* keys and quest items */
    cle_cratere: { nom: 'Clé de la trappe', type: 'cle', desc: 'Ouvre la porte basse du Cratère.' },
    cle_cloaque: { nom: 'Clé de la grille', type: 'cle', desc: 'Ouvre la grille de la Cloaque.' },
    cle_antre: { nom: 'Clé de pierre', type: 'cle', desc: 'Ouvre la roche de l’Antre.' },
    cle_hypogee: { nom: 'Clé de bronze', type: 'cle', desc: 'Ouvre la porte de l’Hypogée.' },
    cle_epave: { nom: 'Carte d’accès', type: 'cle', desc: 'Ouvre la porte étanche de l’épave.' },
    journal_pere: { nom: 'Journal du père', type: 'cle', desc: 'Le carnet de bord de Cassius Viator. Les dernières pages sont abîmées.' },
    carte_etoiles: { nom: 'Carte des étoiles', type: 'cle', desc: 'Une carte du ciel que personne au village ne sait lire.' }
};

/* ---------- Recipes (the skill level is required; the maker is chosen among the three) ---------- */
const RECETTES = [
    /* cuisine */
    { id: 'r_pain', atelier: 'cuisine', niv: 1, ingr: { farine: 2 }, out: 'pain', qte: 2 },
    { id: 'r_omelette', atelier: 'cuisine', niv: 1, ingr: { oeuf: 2, herbe: 1 }, out: 'omelette', qte: 1 },
    { id: 'r_ragout', atelier: 'cuisine', niv: 2, ingr: { viande: 1, champignon: 1, herbe: 1 }, out: 'ragout', qte: 1 },
    { id: 'r_tarte', atelier: 'cuisine', niv: 2, ingr: { miel: 1, farine: 1, oeuf: 1 }, out: 'tarte', qte: 1 },
    { id: 'r_gigot', atelier: 'cuisine', niv: 3, ingr: { viande: 2, herbe: 2, resine: 1 }, out: 'gigot', qte: 1 },
    { id: 'r_bouillon', atelier: 'cuisine', niv: 4, ingr: { viande: 2, essence: 1, miel: 1 }, out: 'bouillon_stellaire', qte: 1 },
    /* forge */
    { id: 'r_gladius_ferri', atelier: 'forge', niv: 1, ingr: { minerai: 3, charbon: 2 }, out: 'gladius_ferri', qte: 1 },
    { id: 'r_arcus_compositus', atelier: 'forge', niv: 1, ingr: { bois: 2, corde_boyau: 1, cuir: 1 }, out: 'arcus_compositus', qte: 1 },
    { id: 'r_securis_dentata', atelier: 'forge', niv: 1, ingr: { minerai: 3, bois: 1, charbon: 1 }, out: 'securis_dentata', qte: 1 },
    { id: 'r_lorica_corii', atelier: 'forge', niv: 1, ingr: { cuir: 3, fil: 1 }, out: 'lorica_corii', qte: 1 },
    { id: 'r_fibula', atelier: 'forge', niv: 1, ingr: { minerai: 1, charbon: 1 }, out: 'fibula_aenea', qte: 1 },
    { id: 'r_lorica_ferri', atelier: 'forge', niv: 2, ingr: { minerai: 5, charbon: 3, cuir: 1 }, out: 'lorica_ferri', qte: 1 },
    { id: 'r_gladius_acieri', atelier: 'forge', niv: 3, ingr: { minerai: 4, charbon: 4, ferraille: 1 }, out: 'gladius_acieri', qte: 1 },
    { id: 'r_arcus_cornu', atelier: 'forge', niv: 3, ingr: { bois: 3, corde_boyau: 2, ferraille: 1 }, out: 'arcus_cornu', qte: 1 },
    { id: 'r_securis_gravis', atelier: 'forge', niv: 3, ingr: { minerai: 4, ferraille: 2, charbon: 3 }, out: 'securis_gravis', qte: 1 },
    { id: 'r_lorica_acieri', atelier: 'forge', niv: 3, ingr: { ferraille: 3, cuir: 2, charbon: 3 }, out: 'lorica_acieri', qte: 1 },
    { id: 'r_anulus', atelier: 'forge', niv: 2, ingr: { minerai: 2, cristal: 1 }, out: 'anulus_fortitudinis', qte: 1 },
    { id: 'r_bracelet', atelier: 'forge', niv: 2, ingr: { fil: 2, cristal: 1, plume: 1 }, out: 'bracelet_celeritatis', qte: 1 },
    { id: 'r_gladius_stellaris', atelier: 'forge', niv: 4, ingr: { ferraille: 4, essence: 2, circuit: 1 }, out: 'gladius_stellaris', qte: 1 },
    { id: 'r_arcus_lucis', atelier: 'forge', niv: 4, ingr: { ferraille: 3, essence: 2, fil: 2 }, out: 'arcus_lucis', qte: 1 },
    { id: 'r_malleus', atelier: 'forge', niv: 4, ingr: { ferraille: 5, essence: 2, charbon: 3 }, out: 'malleus_siderum', qte: 1 },
    { id: 'r_vestis', atelier: 'forge', niv: 4, ingr: { circuit: 3, fil: 3, essence: 2 }, out: 'vestis_stellaris', qte: 1 },
    /* alchimie */
    { id: 'r_potion', atelier: 'alchimie', niv: 1, ingr: { herbe: 2 }, out: 'potion', qte: 2 },
    { id: 'r_elixir', atelier: 'alchimie', niv: 2, ingr: { herbe: 2, cristal: 1 }, out: 'elixir', qte: 1 },
    { id: 'r_grande_potion', atelier: 'alchimie', niv: 2, ingr: { herbe: 3, miel: 1, resine: 1 }, out: 'grande_potion', qte: 1 },
    { id: 'r_poudre', atelier: 'alchimie', niv: 2, ingr: { herbe: 2, champignon: 1 }, out: 'poudre_soin', qte: 2 },
    { id: 'r_baume', atelier: 'alchimie', niv: 3, ingr: { herbe: 3, cire: 1, plume: 1 }, out: 'baume', qte: 1 },
    { id: 'r_potion_royale', atelier: 'alchimie', niv: 4, ingr: { herbe: 4, cristal: 1, essence: 1 }, out: 'potion_royale', qte: 1 },
    /* ecriture */
    { id: 'r_lettre', atelier: 'ecriture', niv: 1, ingr: { parchemin_vierge: 1, encre: 1, cire: 1 }, out: 'lettre_sceau', qte: 1 },
    { id: 'r_parchemin_feu', atelier: 'ecriture', niv: 2, ingr: { parchemin_vierge: 1, encre: 1, charbon: 1 }, out: 'parchemin_feu', qte: 2 },
    { id: 'r_parchemin_glace', atelier: 'ecriture', niv: 3, ingr: { parchemin_vierge: 1, encre: 1, cristal: 1 }, out: 'parchemin_glace', qte: 2 },
    /* musique */
    { id: 'r_partition_vigueur', atelier: 'musique', niv: 1, ingr: { parchemin_vierge: 1, encre: 1, plume: 1 }, out: 'partition_vigueur', qte: 1 },
    { id: 'r_partition_courage', atelier: 'musique', niv: 2, ingr: { parchemin_vierge: 1, encre: 1, corde_boyau: 1 }, out: 'partition_courage', qte: 1 },
    { id: 'r_pendentif', atelier: 'musique', niv: 4, ingr: { essence: 1, cristal: 2, fil: 1 }, out: 'pendentif_stellaire', qte: 1 },
    { id: 'r_amulette', atelier: 'musique', niv: 3, ingr: { cristal: 1, fil: 1, plume: 2 }, out: 'amuletum_ardoris', qte: 1 }
];

/* ---------- Story texts ---------- */
const TEXTES = {
    intro: [
        'Il y a seize ans, une étoile a traversé le ciel de Terra Nova et s’est abattue dans la forêt, derrière le village de Vicus Cadentis. C’était un vaisseau. Dans la carcasse fumante, un homme mourait : Cassius Viator, aventurier de la mer des étoiles.',
        'Le village a creusé sa tombe sous le grand chêne. Dans les bras du mort, il y avait un nourrisson. Les gens de Vicus Cadentis l’ont appelé Claudius et l’ont élevé comme le leur, sous l’aile de l’abbé Benoît, sans rien lui cacher de ce qu’on savait.',
        'Aujourd’hui Claudius a seize ans. Le ciel a de nouveau changé de couleur, des bêtes descendent des bois et la carte des étoiles de son père s’éclaire toute seule. Pour comprendre d’où il vient, il va falloir marcher.'
    ],
    finRester: [
        'Claudius referme le journal de son père et regarde le village. Il n’a pas besoin des étoiles pour savoir qui il est : ses amis, une forge, un banc devant l’église.',
        'Il rapporte le sceau du voyageur sous le grand chêne. L’abbé Benoît bénit la tombe, et les cloches sonnent pour celui qui est enfin rentré, avec son fils. Sub umbra alarum tuarum.'
    ],
    finPartir: [
        'Claudius monte à bord. Le vaisseau, réparé de ses mains et de celles de ses amis, s’arrache de la terre en tremblant, puis la mer des étoiles s’ouvre devant lui.',
        'Derrière, le village devient un point doré. Devant, il y a un père à comprendre, et un monde à saluer. Sub umbra alarum tuarum, partout où l’on va.'
    ],
    finRenata: 'Renata chante sur le pont, et pour la première fois Claudius entend la musique qu’il portait sans le savoir. Entre eux, on n’a plus besoin de mots.',
    finValerius: 'Valerius pose son marteau sur l’établi du père et rit : « Un forgeron et un fils d’étoile, on ira loin. » Deux frères, à défaut de sang.',
    finVrai: 'Les trois amis regardent la carte des étoiles se couvrir de points lumineux : chaque bête rencontrée, chaque objet forgé, chaque soirée au coin du feu y brille. La mer des étoiles a trouvé ses voyageurs.'
};
