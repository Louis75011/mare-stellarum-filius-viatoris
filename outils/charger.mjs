/* Loads the data files (no DOM) into a vm context and returns their globals. */
import fs from "fs"; import vm from "vm"; import path from "path"; import { root } from "./base.mjs";
export function charger() {
  const src = ["donnees", "monstres", "cartes"].map((f) => fs.readFileSync(path.join(root, "js", f + ".js"), "utf8")).join("\n");
  const ctx = { G: { boss: {}, heros: {} }, console };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.__out = { CARTES, MONDES, MONSTRES, MONSTRE_IDS, BOSS_IDS, FOES_BY_WORLD, OBJETS, RECETTES, QUETES, VEILLEES, HEROES, COMPETENCES, COMP_COUT, ATELIERS, ARENES, TEXTES, xpNeed };", ctx);
  return ctx.__out;
}
