"use strict";

/* "Comment jouer": bubbles for the screen in front of the player, and the controls table. */

const GUIDES = {
    monde: [
        { title: 'Explorer', text: 'Flèches ou ZQSD pour marcher, Espace ou Entrée devant une personne, un coffre, une porte ou un autel. Heurtez la porte d’une maison pour y entrer.', at: '#jeu' },
        { title: 'Rencontres', text: 'Les bêtes visibles vous poursuivent : le combat se joue dans une arène. Au fond de chaque donjon, un gardien veille. Cherchez la clé dans un coffre latéral.', at: '#jeu' },
        { title: 'Atelier et compétences', text: 'Cuisine, forge, alchimie, écriture et musique se gagnent avec les points de compétence du menu. Les recettes se fabriquent dans les maisons des villes.', at: '#jeu' },
        { title: 'Menu et autels', text: 'Tab (ou le bouton Menu) ouvre l’équipe, le sac, les quêtes et le bestiaire. Les autels soignent, sauvegardent et ouvrent les veillées entre compagnons.', at: '#jeu' }
    ],
    combat: [
        { title: 'Attaquer et esquiver', text: 'Espace ou J : frapper (jusqu’à trois coups en chaîne). L ou Maj : garde, ou esquive en bougeant. Les zones rouges au sol annoncent les coups : sortez-en !', at: '#jeu' },
        { title: 'Ardeur et techniques', text: 'Frapper et se faire frapper remplit la jauge d’ardeur. K lance la technique choisie (touches 1, 2, 3, ou clic sur la technique). Elle se débloque aux niveaux 1, 6 et 12.', at: '#jeu' },
        { title: 'Compagnons', text: 'Tab (ou R) change de personnage. Les autres agissent seuls : donnez-leur des ordres dans le menu de bataille (bouton Menu ou B). À deux joueurs, J2 joue avec les flèches.', at: '#jeu' }
    ]
};
function guideSteps() {
    const top = Game.top;
    const inFight = top && top.B;
    return (inFight ? GUIDES.combat : GUIDES.monde).map(s => Object.assign({}, s));
}
const CONTROLS = [
    ['Se déplacer', 'Flèches / ZQSD', 'Stick gauche / croix'],
    ['Parler, ouvrir, valider', 'Espace / Entrée / E', 'A'],
    ['Retour, annuler', 'Retour arrière / X', 'B'],
    ['Menu (équipe, sac, quêtes, bestiaire)', 'Tab / M', 'Y ou Select'],
    ['Changer de chef (carte)', 'Crochets / PageUp, PageDown', 'LB / RB'],
    ['Combat : frapper', 'Espace / J', 'A ou gâchette droite'],
    ['Combat : technique (touches 1, 2, 3 pour choisir)', 'K / E', 'X'],
    ['Combat : garde et esquive', 'L / Maj gauche', 'B ou gâchette gauche'],
    ['Combat : changer de personnage', 'Tab / R', 'Y / LB / RB'],
    ['Combat : menu (objets, ordres, fuite)', 'B / M / clic sur Menu', 'Select'],
    ['Deux joueurs : joueur 2', 'Flèches, Entrée, Maj droite, Ctrl droit', 'Deuxième manette'],
    ['Pause et réglages', 'Échap', 'Start']
];
