/*
 * Reachability of every town and dungeon: node outils/acces.mjs [carte]
 * From the spawn point: doors, people, chests, altar, warps; dungeons: key chest before the gate, boss and exit after it.
 */
import { charger } from "./charger.mjs";
const { CARTES, MONDES } = charger();
const SOLID = new Set(["#", "T", "~", "H", "G", "+", "i", "f", "a", "s", "c", "m", "X"]);
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
let bad = 0;
const only = process.argv[2];
function flood(m, start, gateOpen) {
  const g = m.g, npcs = new Set((m.npcs || []).map((n) => n.x + "," + n.y)), chests = new Set((m.coffres || []).map((c) => c.x + "," + c.y));
  const seen = new Set([start.join()]), q = [start];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of D4) {
      const nx = x + dx, ny = y + dy; if (!g[ny] || !g[ny][nx]) continue;
      const ch = g[ny][nx]; const k = nx + "," + ny;
      if (SOLID.has(ch) && !(ch === "X" && gateOpen)) continue;
      if (npcs.has(k) || chests.has(k)) continue;
      if (!seen.has(k)) { seen.add(k); q.push([nx, ny]); }
    }
  }
  return seen;
}
const adj = (seen, x, y) => D4.some(([dx, dy]) => seen.has((x + dx) + "," + (y + dy)));
const fail = (id, msg) => { bad++; console.log("  ECHEC  " + id + " : " + msg); };
for (const id of Object.keys(CARTES)) {
  if (only && only !== id) continue;
  const m = CARTES[id], sp = m.spawns.depart || m.spawns.monde;
  const closed = flood(m, sp, false), open = flood(m, sp, true);
  const issues = [];
  (m.npcs || []).forEach((n) => { if (!adj(closed, n.x, n.y)) issues.push("pnj " + n.id); });
  // doors: one walkable neighbour (the player bumps into the door tile)
  m.g.forEach((row, y) => [...row].forEach((ch, x) => { if ("ifascm".includes(ch) && !adj(closed, x, y)) issues.push("porte " + ch + " " + x + "," + y); }));
  (m.coffres || []).forEach((c) => { const set = c.cle ? closed : open; if (!adj(set, c.x, c.y)) issues.push("coffre " + c.id + (c.cle ? " (clé, avant la porte)" : "")); });
  if (m.type === "donjon") {
    const [ax, ay] = m.altar; if (!adj(closed, ax, ay) && !adj(open, ax, ay)) issues.push("autel");
    if (!adj(open, m.boss.x, m.boss.y) && !open.has(m.boss.x + "," + m.boss.y)) issues.push("boss");
    if (closed.has(m.boss.x + "," + m.boss.y)) issues.push("le boss est atteignable sans clé");
    if (!adj(closed, m.gate.x, m.gate.y)) issues.push("la porte scellée n est pas atteignable");
  }
  for (const k of Object.keys(m.warps || {})) {
    const [x, y] = k.split(",").map(Number);
    if (!(open.has(k) || adj(open, x, y))) issues.push("warp " + k);
    const w = m.warps[k];
    if (w.to !== "@monde") { const t = CARTES[w.to]; if (!t) issues.push("warp vers carte inconnue " + w.to); else if (w.at && !(t.spawns || {})[w.at]) issues.push("spawn " + w.at + " absent de " + w.to); }
  }
  // monsters standing on solid tiles
  (m.monstres || []).forEach((o) => { if (SOLID.has(m.g[o.y][o.x])) issues.push("monstre dans un mur " + o.x + "," + o.y); else if (!open.has(o.x + "," + o.y)) issues.push("monstre inatteignable " + o.x + "," + o.y); });
  console.log((issues.length ? "  ECHEC  " : "  ok  ") + id + " (" + m.w + "x" + m.h + ", " + open.size + " cases, " + (m.coffres || []).length + " coffres, " + (m.npcs || []).length + " pnj)" + (issues.length ? " : " + issues.join("; ") : ""));
  bad += issues.length ? 1 : 0;
}
if (MONDES.some((w) => !CARTES[w.hub] || !CARTES[w.donjon])) { bad++; console.log("  ECHEC  monde sans carte"); }
console.log(bad ? "\nAccessibilité : " + bad + " problème(s)" : "\nTout est accessible comme prévu");
process.exit(bad ? 1 : 0);
