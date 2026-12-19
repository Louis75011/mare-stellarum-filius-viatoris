/* Loads the live site in the invisible browser: node outils/en_ligne.mjs [url] */
import { launch, openPage } from './base.mjs';
const url = process.argv[2] || 'https://mare-stellarum-filius-viatoris.vercel.app/';
const browser = await launch();
const { page, errors } = await openPage(browser, url, { serviceWorkers: 'allow' });
await page.waitForTimeout(800);
const r = await page.evaluate(() => ({ scene: Game.top.isTitle ? 'titre' : 'autre', items: Game.top.items().map((i) => i.label), v: GAME_VERSION, err: window.__lastError || null }));
console.log(JSON.stringify(r), 'erreurs de page :', errors.length ? errors : 'aucune');
const img = await page.evaluate(async (u) => { const res = await fetch(new URL('img/partage.jpg', location.href)); return res.status; }, url);
console.log('img/partage.jpg :', img);
await browser.close();
