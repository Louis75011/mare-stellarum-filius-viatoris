/* Quick smoke test: load the page, start a new game, walk, open menus. node outils/fumee.mjs */
import { startServer, launch, openPage } from "./base.mjs";
const { server, url } = await startServer();
const browser = await launch();
const { page, errors } = await openPage(browser, url, { query: "?nointro" });
const wait = (ms) => page.waitForTimeout(ms);
const err = async (label) => { const e = await page.evaluate(() => window.__lastError); console.log(label, e ? "ERREUR " + e : "ok", errors.length ? JSON.stringify(errors.slice(0, 3)) : ""); };
await wait(600); await err("titre");
await page.evaluate(() => Story.newGame()); await wait(400);
for (let i = 0; i < 3; i++) { await page.keyboard.press("Space"); await wait(120); }
await page.evaluate(() => { Game.top.advance && Game.top.advance(); }); await wait(300);
console.log("scene:", await page.evaluate(() => Game.top === WorldScene ? "monde" : Object.keys(Game.top).slice(0, 5).join(",")));
await err("debut");
for (let i = 0; i < 6; i++) { await page.keyboard.press("Space"); await wait(120); }
console.log("scene:", await page.evaluate(() => Game.top === WorldScene ? "monde" : "autre"));
await page.keyboard.down("ArrowRight"); await wait(1500); await page.keyboard.up("ArrowRight");
await err("marche");
console.log(await page.evaluate(() => JSON.stringify({ carte: World.id, x: Math.round(World.px), y: Math.round(World.py) })));
await page.keyboard.press("Tab"); await wait(400); await err("menu");
for (let i = 0; i < 7; i++) { await page.keyboard.press("ArrowUp"); await page.keyboard.press("ArrowRight"); await wait(150); await err("onglet " + i); }
await page.keyboard.press("Backspace"); await wait(300);
// battle
await page.evaluate(() => { World.startBattle([{ sp: "limax_viridis" }, { sp: "lupus_minor" }], null); }); await wait(1800);
await err("combat");
await page.keyboard.down("Space"); await wait(1500); await page.keyboard.up("Space");
await page.keyboard.press("KeyK"); await wait(500); await err("combat actions");
console.log(await page.evaluate(() => JSON.stringify(Game.top.B ? Game.top.B.heroes.map(h => [h.id, Math.round(h.hp), Math.round(h.ard)]) : "pas de combat")));
await browser.close(); server.close();
