/*
 * Simulated fights, whole party under the allied AI (a modest player): node outils/simuler.mjs [N] [difficulty]
 * For each guardian: expected level and gear of the world, win rate and average duration. Also three-foe groups.
 */
import { startServer, launch, openPage } from "./base.mjs";
const N = Number(process.argv[2] || 20), DIFF = process.argv[3] || "normal";
const F = { bpv: Number(process.argv[4] || 1), tpv: Number(process.argv[5] || 1), batk: Number(process.argv[6] || 1), tatk: Number(process.argv[7] || 1) };
const { server, url } = await startServer();
const browser = await launch();
const { page, errors } = await openPage(browser, url, { query: "?nointro" });
const GEAR = [
  { lvl: 5, arme: ["gladius_ferri", "arcus_compositus", "securis_dentata"], armure: "lorica_corii" },
  { lvl: 9, arme: ["gladius_ferri", "arcus_compositus", "securis_dentata"], armure: "lorica_ferri", acc: "anulus_fortitudinis" },
  { lvl: 13, arme: ["gladius_acieri", "arcus_cornu", "securis_gravis"], armure: "lorica_ferri", acc: "anulus_fortitudinis" },
  { lvl: 17, arme: ["gladius_acieri", "arcus_cornu", "securis_gravis"], armure: "lorica_acieri", acc: "amuletum_ardoris" },
  { lvl: 21, arme: ["gladius_stellaris", "arcus_lucis", "malleus_siderum"], armure: "vestis_stellaris", acc: "pendentif_stellaire" }
];
await page.evaluate((F) => { audio.sfx = () => {}; audio.music = () => {}; MONSTRE_IDS.forEach((id) => { const m = MONSTRES[id]; m.pv = Math.round(m.pv * (m.boss ? F.bpv : F.tpv)); m.atk = Math.round(m.atk * (m.boss ? F.batk : F.tatk)); }); }, F);
const out = await page.evaluate(({ GEAR, N }) => {
  const rows = [];
  const setup = (w, lvOff) => {
    resetSave(); G.started = true; G.heros = { claudius: true, renata: true, valerius: true }; G.ordre = ["claudius", "renata", "valerius"];
    const g = GEAR[w];
    HERO_IDS.forEach((id, i) => { const H = G.H[id]; H.lvl = Math.max(1, g.lvl + (lvOff || 0)); H.xp = 0; H.pv = null; H.eq = { arme: g.arme[["claudius", "renata", "valerius"].indexOf(id)], armure: g.armure, acc: g.acc || null }; H.comps = { endurance: Math.min(2, Math.floor(w / 2)), fougue: 1 }; });
  };
  BOSS_IDS.forEach((b, w) => {
    let wins = 0, tsum = 0, hpSum = 0;
    for (let i = 0; i < N; i++) { setup(w); const r = Combat.sim({ foes: [{ sp: b }], boss: b }, 120); if (r.win) { wins++; tsum += r.t; hpSum += r.hp.reduce((a, c) => a + c, 0) / HERO_IDS.reduce((a, id) => a + heroStats(id).pv, 0); } }
    rows.push({ cible: "gardien " + b, niveau: GEAR[w].lvl, victoires: wins + "/" + N, duree: wins ? Math.round(tsum / wins) + " s" : "-", pvRestants: wins ? Math.round(100 * hpSum / wins) + " %" : "-" });
  });
  [0, 1, 2, 3, 4].forEach((w) => {
    const pool = FOES_BY_WORLD[w];
    let wins = 0, hpSum = 0;
    for (let i = 0; i < N; i++) { setup(w, -1 - Math.floor(w / 2)); const foes = [0, 1, 2].map(() => ({ sp: pool[Math.floor(Math.random() * pool.length)] })); const r = Combat.sim({ foes }, 90); if (r.win) { wins++; hpSum += r.hp.reduce((a, c) => a + c, 0) / HERO_IDS.reduce((a, id) => a + heroStats(id).pv, 0); } }
    rows.push({ cible: "trois bêtes du monde " + w, niveau: GEAR[w].lvl - 1 - Math.floor(w / 2), victoires: wins + "/" + N, duree: "", pvRestants: wins ? Math.round(100 * hpSum / wins) + " %" : "-" });
  });
  return rows;
}, { GEAR, N });
console.table(out);
console.log("difficulté :", DIFF, " erreurs :", JSON.stringify(errors.slice(0, 3)), await page.evaluate(() => window.__lastError || ""));
await browser.close(); server.close();
