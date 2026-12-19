/* Consistency of the data: items, recipes, skills, quests, shops, monsters, evenings. node outils/valider_donnees.mjs */
import { charger } from "./charger.mjs";
const D = charger();
const { OBJETS, RECETTES, QUETES, MONSTRES, MONSTRE_IDS, BOSS_IDS, CARTES, MONDES, VEILLEES, HEROES, COMP_COUT, COMPETENCES, ATELIERS } = D;
const errs = [];
const e = (m) => errs.push(m);
const PAT = ["slam", "charge", "rain", "fan", "summon", "beam", "spin", "orbs"];
// items referenced everywhere exist
const ref = (id, where) => { if (!OBJETS[id]) e("objet inconnu " + id + " (" + where + ")"); };
RECETTES.forEach((r) => { ref(r.out, r.id); Object.keys(r.ingr).forEach((k) => ref(k, r.id)); if (!ATELIERS[r.atelier]) e("atelier inconnu " + r.atelier); if (r.niv < 1 || r.niv > 4) e("niveau de recette " + r.id); });
MONSTRE_IDS.forEach((id) => { (MONSTRES[id].drops || []).forEach((d) => ref(d[0], "butin " + id)); (MONSTRES[id].adds || []).forEach((a) => { if (!MONSTRES[a]) e("invocation inconnue " + a); }); (MONSTRES[id].patterns || []).forEach((p) => { if (!PAT.includes(p)) e("motif inconnu " + p + " (" + id + ")"); }); });
Object.keys(QUETES).forEach((q) => { const Q = QUETES[q]; Object.keys(Q.need || {}).forEach((k) => ref(k, q)); Object.keys(Q.kill || {}).forEach((k) => { if (!MONSTRES[k]) e("monstre de quête inconnu " + k); }); if (Q.craft) { ref(Q.craft, q); if (!RECETTES.some((r) => r.out === Q.craft)) e("quête " + q + " : aucune recette pour " + Q.craft); } Object.keys(Q.rec.items || {}).forEach((k) => ref(k, q)); });
Object.values(CARTES).forEach((m) => { Object.values(m.lieux || {}).forEach((l) => (l.stock || []).forEach((k) => ref(k, "boutique " + l.nom))); (m.coffres || []).forEach((c) => Object.keys(c.loot || {}).forEach((k) => ref(k, "coffre " + c.id))); });
// every quest giver exists in the right town
Object.keys(QUETES).forEach((q) => { const Q = QUETES[q], hub = CARTES[MONDES[Q.monde].hub]; if (!(hub.npcs || []).some((n) => n.quete === q)) e("quête " + q + " sans donneur dans " + hub.id); });
// sources of items
const sources = new Set();
Object.values(CARTES).forEach((m) => { Object.values(m.lieux || {}).forEach((l) => (l.stock || []).forEach((k) => sources.add(k))); (m.coffres || []).forEach((c) => Object.keys(c.loot || {}).forEach((k) => sources.add(k))); });
MONSTRE_IDS.forEach((id) => (MONSTRES[id].drops || []).forEach((d) => sources.add(d[0])));
Object.values(QUETES).forEach((Q) => Object.keys(Q.rec.items || {}).forEach((k) => sources.add(k)));
RECETTES.forEach((r) => sources.add(r.out));
RECETTES.forEach((r) => Object.keys(r.ingr).forEach((k) => { if (!sources.has(k)) e("ingrédient sans source : " + k + " (" + r.id + ")"); }));
// each hero can reach every weapon upgrade and every armour
Object.keys(HEROES).forEach((h) => Object.keys(OBJETS).filter((k) => OBJETS[k].type === "arme" && OBJETS[k].qui === h).forEach((k) => { if (!sources.has(k) && !HEROES[h].arme0.includes(k) && HEROES[h].arme0 !== k) e("arme sans source : " + k); }));
Object.keys(OBJETS).filter((k) => ["armure", "acc"].includes(OBJETS[k].type)).forEach((k) => { if (!sources.has(k) && OBJETS[k].prix > 0) e("équipement sans source : " + k); });
// skill budget: a hero earns 3 + 2*(lvl-1) points; skill level 4 costs 18 in total
const cost = (n) => COMP_COUT.slice(0, n).reduce((a, b) => a + b, 0);
const pts = (lv) => 3 + 2 * (lv - 1);
const maxCraftNiv = Math.max(...RECETTES.map((r) => r.niv));
if (cost(maxCraftNiv) * 1 > pts(22) * 3) e("budget de compétences insuffisant");
const need = { cuisine: 0, forge: 0, alchimie: 0, ecriture: 0, musique: 0 }; RECETTES.forEach((r) => { need[r.atelier] = Math.max(need[r.atelier], r.niv); });
const total = Object.values(need).reduce((a, n) => a + cost(n), 0);
console.log("  compétences : maîtriser tous les ateliers coûte " + total + " points ; trois compagnons niveau 22 en gagnent " + pts(22) * 3);
if (total > pts(22) * 3) e("tous les ateliers ne sont pas atteignables à trois");
// world progression: levels
MONDES.forEach((w, i) => { if (!MONSTRES[w.boss]) e("gardien inconnu " + w.boss); if (D.FOES_BY_WORLD[i].length < 4) e("monde " + i + " : moins de 4 bêtes"); });
BOSS_IDS.forEach((b) => { if (!MONSTRES[b].boss) e(b + " non boss"); });
// evenings: both heroes exist
VEILLEES.forEach((v) => { v.paire.forEach((h) => { if (!HEROES[h]) e("veillée " + v.id + " héros inconnu"); }); if (!v.choix || v.choix.length < 2) e("veillée " + v.id + " : choix"); });
const bondMax = {}; VEILLEES.forEach((v) => { const k = v.paire.slice().sort().join("_"); bondMax[k] = (bondMax[k] || 0) + Math.max(...v.choix.map((c) => c[2])); });
console.log("  liens maximaux : " + JSON.stringify(bondMax));
if ((bondMax["claudius_renata"] || 0) < 7) e("fin Renata inaccessible (lien max " + bondMax["claudius_renata"] + ")");
if ((bondMax["claudius_valerius"] || 0) < 9) e("fin Valerius inaccessible (lien max " + bondMax["claudius_valerius"] + ")");
if ((bondMax["renata_valerius"] || 0) < 4) e("fin vraie : lien Renata/Valerius trop faible");
console.log("  " + MONSTRE_IDS.length + " créatures dont " + BOSS_IDS.length + " gardiens ; " + RECETTES.length + " recettes ; " + Object.keys(QUETES).length + " quêtes ; " + VEILLEES.length + " veillées ; " + Object.keys(OBJETS).length + " objets");
if (errs.length) { console.log("\nERREUR : " + errs.length); errs.forEach((m) => console.log("  - " + m)); process.exit(1); }
console.log("\nDonnées cohérentes (0 erreur)");
