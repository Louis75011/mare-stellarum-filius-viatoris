/*
 * Nine captures for the portal (1280x720) into .tmp/photos/1..9.png: node outils/captures.mjs
 * Then: bash outils/vers_portail.sh
 */
import fs from 'fs';
import path from 'path';
import { root, startServer, launch, openPage } from './base.mjs';

const out = path.join(root, '.tmp/photos');
fs.mkdirSync(out, { recursive: true });
const { server, url } = await startServer();
const browser = await launch();
const { page, errors } = await openPage(browser, url, { viewport: { width: 1280, height: 720 } });
await page.evaluate(() => { audio.sfx = () => { }; audio.music = () => { }; });
const wait = (ms) => page.waitForTimeout(ms);
const shot = async (n) => { await wait(450); await page.locator('#jeu').screenshot({ path: path.join(out, n + '.png') }); };
const prep = () => page.evaluate(() => {
  resetSave(); G.started = true; G.heros = { claudius: true, renata: true, valerius: true }; G.ordre = ['claudius', 'renata', 'valerius']; G.actif = 'claudius';
  HERO_IDS.forEach((id) => { const H = G.H[id]; H.lvl = 12; H.pv = null; H.comps = { cuisine: 1, forge: 2, alchimie: 2, ecriture: 1, musique: 1, endurance: 1, fougue: 1 }; H.sp = 6; });
  G.deniers = 640; G.inv = { potion: 4, grande_potion: 2, pain: 3, herbe: 5, minerai: 4, charbon: 3, cuir: 3, miel: 2, oeuf: 3, farine: 3, elixir: 1, parchemin_feu: 2, baume: 1, cristal: 2 };
  G.boss = { aper_cinereus: true, rex_murium: true }; G.seen = {}; MONSTRE_IDS.slice(0, 18).forEach((k) => { G.seen[k] = 1; G.kills[k] = 2 + (k.length % 4); });
  G.veillees = { v1: 1, v2: 1, v3: 1 }; G.lien = { claudius_valerius: 5, claudius_renata: 4 };
});
await wait(700); await shot(1);                                                     // title
await prep();
await page.evaluate(() => { Game.reset(StoryScene(TEXTES.intro, () => { })); }); await wait(2600); await shot(2);   // prologue
await page.evaluate(() => { World.load('vicus', null, { x: 15, y: 11 }); World.fade = -1; Game.reset(WorldScene); G.carte = 'vicus'; }); await wait(1200); await shot(3);   // village
await page.evaluate(() => { World.load('civitas', null, { x: 18, y: 14 }); World.fade = -1; Game.reset(WorldScene); }); await wait(1000); await shot(4);   // merchant city
await page.evaluate(() => { World.load('cratere', 'depart'); World.fade = -1; Game.reset(WorldScene); World.px += 220; }); await wait(1000); await shot(5);   // dungeon
await page.evaluate(() => { Game.reset(WorldScene); World.startBattle([{ sp: 'sus_ferus' }, { sp: 'lupus_minor' }, { sp: 'corvus_rapax' }], null); }); await wait(2300);
await page.evaluate(() => { const B = Game.top.B; B.heroes.forEach((h) => { h.ard = 100; }); });
await page.keyboard.press('KeyK'); await wait(320); await shot(6);                  // battle, technique
await page.evaluate(() => { Game.reset(WorldScene); World.startBattle([{ sp: 'rex_murium' }], 'rex_murium'); }); await wait(5200); await shot(7);   // boss
await page.evaluate(() => { Game.reset(WorldScene); Game.push(CraftScene('forge')); }); await wait(500); await page.keyboard.press('ArrowDown'); await shot(8);   // forge
await page.evaluate(() => { Game.reset(WorldScene); Game.push(WorldMapScene()); }); await wait(500); await shot(9);   // world map
await browser.close();
server.close();
console.log(errors.length ? 'ERREURS ' + errors.join(' | ') : 'neuf captures dans .tmp/photos');
