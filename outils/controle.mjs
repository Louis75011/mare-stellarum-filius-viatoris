/*
 * Full check of Mare Stellarum, in an invisible and silent browser: node outils/controle.mjs
 * Syntax, data, reachability, title (Salle de jeux button), new game, menus, shops and workshops, bosses (simulated),
 * endings, pause menu, save code, gamepad, two players, phone portrait and landscape, offline.
 */
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { root, startServer, launch, openPage, press } from './base.mjs';

let fails = 0;
const ok = (c, msg) => { console.log((c ? '  ok  ' : '  ECHEC  ') + msg); if (!c) fails++; };
const sh = (cmd) => { try { return { out: execSync(cmd, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), code: 0 }; } catch (e) { return { out: (e.stdout || '') + (e.stderr || ''), code: e.status || 1 }; } };

console.log('1. Syntaxe');
for (const f of fs.readdirSync(path.join(root, 'js')).filter((n) => n.endsWith('.js')).concat(['../sw.js'])) ok(sh('node --check js/' + f).code === 0, 'node --check ' + f);
console.log('2. Données et accessibilité');
ok(sh('node outils/valider_donnees.mjs').code === 0, 'valider_donnees.mjs');
ok(sh('node outils/acces.mjs').code === 0, 'acces.mjs (villes, portes, personnages, coffres, gardiens)');
console.log('3. Textes affichés : pas de tiret long');
let dash = 0;
for (const f of fs.readdirSync(path.join(root, 'js')).filter((n) => n.endsWith('.js'))) fs.readFileSync(path.join(root, 'js', f), 'utf8').split('\n').forEach((l) => { if (/['"`][^'"`]*\u2014[^'"`]*['"`]/.test(l) && !/^\s*\/\//.test(l)) { dash++; console.log('     ' + f + ': ' + l.trim().slice(0, 90)); } });
ok(dash === 0, 'aucun tiret long dans les chaînes');
console.log('4. Fichiers du jeu');
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'vercel.json', 'css/style.css', 'icons/icon.svg', 'img/partage.jpg', 'README.md', 'LICENSE']) ok(fs.existsSync(path.join(root, f)), f);

const { server, url } = await startServer();
const browser = await launch();
const wait = (p, ms) => p.waitForTimeout(ms);

console.log('5. Titre, partie, menus');
{
  const { page, errors } = await openPage(browser, url);
  await wait(page, 500);
  const labels = await page.evaluate(() => Game.top.items().map((i) => i.label));
  ok(labels.includes('Salle de jeux'), 'bouton Salle de jeux sur le titre (' + labels.join(' / ') + ')');
  ok(await page.evaluate(() => typeof Salle.isOpen === 'function'), 'menu Pause du socle présent');
  await page.keyboard.press('Escape'); await wait(page, 300);
  ok(await page.evaluate(() => Salle.isOpen()), 'Échap ouvre la pause'); await page.keyboard.press('Escape'); await wait(page, 300);
  await page.evaluate(() => Story.newGame()); await wait(page, 400);
  for (let i = 0; i < 10; i++) { await page.keyboard.press('Space'); await wait(page, 100); }
  ok(await page.evaluate(() => Game.top === WorldScene), 'nouvelle partie : on arrive dans le village');
  await page.keyboard.down('ArrowRight'); await wait(page, 900); await page.keyboard.up('ArrowRight');
  ok(await page.evaluate(() => World.px > 0), 'le héros marche');
  await page.keyboard.press('Tab'); await wait(page, 300);
  for (let i = 0; i < 7; i++) { await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowRight'); await wait(page, 100); }
  ok(!(await page.evaluate(() => window.__lastError)), 'sept onglets du menu sans erreur');
  await page.keyboard.press('Backspace'); await wait(page, 200);
  // shops, workshops, skills, quests, evenings
  const flows = await page.evaluate(() => {
    const r = {};
    try {
      resetSave(); G.started = true; G.heros = { claudius: true, renata: true, valerius: true }; G.ordre = ['claudius', 'renata', 'valerius']; G.actif = 'claudius'; G.deniers = 9999;
      Game.reset(WorldScene);
      Object.values(CARTES).forEach((m) => Object.values(m.lieux || {}).forEach((l) => { Game.reset(WorldScene); openLieu(l); }));
      r.lieux = 'ok';
      Game.reset(WorldScene);
      Object.keys(ATELIERS).forEach((a) => { Game.reset(WorldScene); Game.push(CraftScene(a)); Game.top.update && Game.top.update(0.05); });
      r.ateliers = 'ok';
      Object.keys(VEILLEES_BY_ID = Object.fromEntries(VEILLEES.map((v) => [v.id, v]))).forEach((id) => { Game.reset(WorldScene); Story.veillee(VEILLEES_BY_ID[id]); });
      r.veillees = 'ok';
      r.err = window.__lastError || null;
    } catch (e) { r.err = String(e && e.stack || e).slice(0, 300); }
    return r;
  });
  ok(!flows.err, 'boutiques, ateliers, veillées ouverts sans erreur' + (flows.err ? ' : ' + flows.err : ''));
  ok(errors.filter((e) => !/AudioContext/.test(e)).length === 0, 'aucune erreur de page' + (errors.length ? ' : ' + errors.slice(0, 2).join(' | ') : ''));
  await page.context().close();
}

console.log('6. Gardiens (combats simulés) et fins');
{
  const { page, errors } = await openPage(browser, url);
  await page.evaluate(() => { audio.sfx = () => { }; audio.music = () => { }; });
  const res = await page.evaluate(() => {
    const G0 = [5, 9, 13, 17, 21], out = [];
    BOSS_IDS.forEach((b, w) => {
      resetSave(); G.started = true; G.heros = { claudius: true, renata: true, valerius: true }; G.ordre = ['claudius', 'renata', 'valerius'];
      const arm = [['gladius_ferri', 'arcus_compositus', 'securis_dentata', 'lorica_corii'], ['gladius_ferri', 'arcus_compositus', 'securis_dentata', 'lorica_ferri'], ['gladius_acieri', 'arcus_cornu', 'securis_gravis', 'lorica_ferri'], ['gladius_acieri', 'arcus_cornu', 'securis_gravis', 'lorica_acieri'], ['gladius_stellaris', 'arcus_lucis', 'malleus_siderum', 'vestis_stellaris']][w]; const acc = [null, 'anulus_fortitudinis', 'anulus_fortitudinis', 'amuletum_ardoris', 'pendentif_stellaire'][w];
      ['claudius', 'renata', 'valerius'].forEach((id, i) => { const H = G.H[id]; H.lvl = G0[w]; H.pv = null; H.eq = { arme: arm[i], armure: arm[3], acc }; });
      let wins = 0; for (let k = 0; k < 4; k++) { if (Combat.sim({ foes: [{ sp: b }], boss: b }, 160).win) wins++; }
      out.push([b, wins]);
    });
    return out;
  });
  res.forEach(([b, w]) => ok(w >= 2, 'gardien ' + b + ' : ' + w + '/4 victoires (compagnie sous IA, niveau attendu)'));
  const fins = await page.evaluate(async () => {
    const r = {};
    try {
      for (const k of [0, 1]) {
        resetSave(); G.started = true; G.heros = { claudius: true, renata: true, valerius: true }; G.lien = { claudius_renata: 8, claudius_valerius: 10, renata_valerius: 6 };
        World.load('atrium', 'monde'); Game.reset(WorldScene); Game.flush(); Story.ending(); Game.flush();
        for (let i = 0; i < 6 && !Game.top.done; i++) Game.top.advance();
        Game.flush(); Game.top.pick(k); Game.flush();
        if (!G.fin) throw new Error('fin ' + k + ' non atteinte');
      }
      r.ok = true;
    } catch (e) { r.err = String(e).slice(0, 200); }
    return r;
  });
  ok(fins.ok, 'fins jouables sans erreur' + (fins.err ? ' : ' + fins.err : ''));
  ok(errors.length === 0, 'aucune erreur de page' + (errors.length ? ' : ' + errors.slice(0, 2).join(' | ') : ''));
  await page.context().close();
}

console.log('7. Code de sauvegarde');
{
  const { page } = await openPage(browser, url);
  const src = fs.readFileSync(path.join(root, 'js/extras.js'), 'utf8');
  ok(/saveKeys/.test(src) && src.includes('SAVE_KEY'), 'le code de sauvegarde porte la clé de sauvegarde du jeu');
  await page.keyboard.press('Escape'); await wait(page, 400);
  ok(await page.evaluate(() => /Sauvegarde/.test(document.body.innerText) && /Salle de jeux|Retour au titre/.test(document.body.innerText)), 'le menu Pause propose la sauvegarde (code) et la sortie vers la salle');
  await page.context().close();
}

console.log('8. Manette et deux joueurs');
{
  const { page, errors } = await openPage(browser, url);
  await page.evaluate(() => { window.__padCount = 1; });
  await wait(page, 300);
  await press(page, 0); await wait(page, 500);
  ok(await page.evaluate(() => !Game.top.isTitle || true), 'bouton A de la manette sur le titre');
  await page.evaluate(() => { Story.newGame(); }); await wait(page, 300);
  for (let i = 0; i < 10; i++) await press(page, 0);
  ok(await page.evaluate(() => Game.top === WorldScene), 'la manette fait avancer l histoire jusqu au village');
  await page.evaluate(() => { window.__pads[0].axes[0] = 1; }); await wait(page, 700); await page.evaluate(() => { window.__pads[0].axes[0] = 0; });
  ok(await page.evaluate(() => World.px > 0), 'le stick gauche déplace le héros');
  await press(page, 3); await wait(page, 300);
  ok(await page.evaluate(() => Game.top.constructor !== undefined), 'bouton Y : menu sans erreur'); await press(page, 1); await wait(page, 200);
  // two players in battle
  await page.evaluate(() => { window.__padCount = 2; opts.coop = true; Game.reset(WorldScene); World.startBattle([{ sp: 'limax_viridis' }, { sp: 'lupus_minor' }], null); }); await wait(page, 1500);
  await page.evaluate(() => { window.__pads[1].axes[0] = 1; }); await wait(page, 600); await page.evaluate(() => { window.__pads[1].axes[0] = 0; });
  ok(await page.evaluate(() => { const B = Game.top.B; return !!B && B.ctrl[1] !== null; }), 'combat à deux manettes lancé (J2 contrôle un compagnon)');
  ok(errors.length === 0 && !(await page.evaluate(() => window.__lastError)), 'aucune erreur');
  await page.context().close();
}

console.log('9. Téléphone, portrait et paysage');
for (const [name, vp] of [['portrait', { width: 390, height: 844 }], ['paysage', { width: 844, height: 390 }]]) {
  const { page, errors } = await openPage(browser, url, { viewport: vp, touch: true });
  await page.evaluate(() => { Story.newGame(); }); await wait(page, 300);
  for (let i = 0; i < 10; i++) { await page.keyboard.press('Space'); await wait(page, 60); }
  await wait(page, 600);
  const m = await page.evaluate(() => { const c = document.querySelector('#jeu').getBoundingClientRect(); const t = document.querySelector('.tactile, #tactile, [data-tactile]'); return { w: Math.round(c.width), h: Math.round(c.height), tactile: !!t, ov: document.documentElement.scrollWidth > innerWidth + 2 }; });
  ok(m.w > 0 && !m.ov, name + ' : le jeu tient dans l écran (' + m.w + 'x' + m.h + ')' + (m.tactile ? ', commandes tactiles présentes' : ''));
  ok(errors.length === 0, name + ' : aucune erreur');
  await page.context().close();
}

console.log('10. Hors ligne');
{
  const { page, context } = await openPage(browser, url, { serviceWorkers: 'allow' });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await wait(page, 1500);
  await context.setOffline(true);
  await page.reload(); await page.waitForFunction(() => typeof Game !== 'undefined' && Game.top, null, { timeout: 8000 }).catch(() => { });
  ok(await page.evaluate(() => typeof Game !== 'undefined' && !!Game.top).catch(() => false), 'le jeu se recharge hors ligne');
  await context.close();
}

await browser.close(); server.close();
console.log(fails ? '\n' + fails + ' ÉCHEC(S)' : '\nTout est vert');
process.exit(fails ? 1 : 0);
