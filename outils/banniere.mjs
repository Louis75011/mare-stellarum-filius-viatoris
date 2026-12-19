#!/usr/bin/env node
/*
 * Draws the share banner (img/partage.jpg, 1200x630) with the game's own art: heroes, monsters, village and starry sea.
 * Usage: node outils/banniere.mjs
 */
import fs from 'fs';
import path from 'path';
import { root, startServer, launch, openPage } from './base.mjs';

const { server, url } = await startServer();
const browser = await launch();
const { page, errors } = await openPage(browser, url, { viewport: { width: 1200, height: 630 } });
const data = await page.evaluate(() => {
  const cv = document.createElement('canvas');
  cv.width = 1200; cv.height = 630;
  const c = cv.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#05060e'); sky.addColorStop(0.6, '#1c2c5a'); sky.addColorStop(1, '#4a5c98');
  c.fillStyle = sky; c.fillRect(0, 0, 1200, 630);
  for (let i = 0; i < 140; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + (i % 7) * 0.1) + ')'; c.fillRect((i * 173) % 1200, (i * 97) % 400, 2, 2); }
  // falling star
  c.strokeStyle = 'rgba(255,236,170,.9)'; c.lineWidth = 5; c.beginPath(); c.moveTo(1130, 40); c.lineTo(900, 150); c.stroke();
  c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(900, 150, 7, 0, 7); c.fill();
  // sea of waves
  ['#0e1a3a', '#12224a', '#162a58', '#1c3466'].forEach((col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 630); for (let x = 0; x <= 1200; x += 20) c.lineTo(x, 450 + k * 46 + 10 * Math.sin(x * 0.02 + k)); c.lineTo(1200, 630); c.fill(); });
  // the three companions and the beasts, drawn by the game's own functions
  const k = 3.2;
  [['claudius', 760, 520], ['renata', 910, 540], ['valerius', 1060, 520]].forEach(([id, x, y]) => { const hd = HEROES[id]; drawFigure(c, x, y, k, { pal: HERO_PAL(id), ang: Math.PI / 2, walk: 0, wep: hd.arme === 'epee' ? 'epee' : hd.arme === 'arc' ? 'arc' : 'hache', col2: hd.col2 }); });
  drawMonster(c, 590, 560, 2.2, MONSTRES.aper_cinereus, { t: 0.4, ang: Math.PI / 2 });
  drawMonster(c, 400, 590, 3, MONSTRES.limax_viridis, { t: 0.4, ang: Math.PI / 2 });
  drawMonster(c, 580, 480, 1.6, MONSTRES.corvus_rapax, { t: 0.4, ang: Math.PI / 2 });
  // title
  c.textAlign = 'left'; c.lineJoin = 'round';
  c.font = 'bold 100px Georgia, serif'; c.lineWidth = 14; c.strokeStyle = '#05060e';
  c.strokeText('Mare Stellarum', 56, 140); c.fillStyle = '#f3dd8b'; c.fillText('Mare Stellarum', 56, 140);
  c.font = 'italic 46px Georgia, serif'; c.lineWidth = 9;
  c.strokeText('Filius Viatoris', 62, 202); c.fillStyle = '#f4ebd9'; c.fillText('Filius Viatoris', 62, 202);
  c.font = 'italic 30px Georgia, serif'; c.lineWidth = 7;
  ['Un village, cinq mondes, trois compagnons', 'et une mer d’étoiles à traverser'].forEach((t, i) => { c.strokeText(t, 64, 268 + i * 40); c.fillStyle = '#f4ebd9'; c.fillText(t, 64, 268 + i * 40); });
  c.strokeStyle = '#f3dd8b'; c.lineWidth = 8; c.strokeRect(14, 14, 1172, 602);
  return cv.toDataURL('image/jpeg', 0.9);
});
fs.mkdirSync(path.join(root, 'img'), { recursive: true });
fs.writeFileSync(path.join(root, 'img/partage.jpg'), Buffer.from(data.split(',')[1], 'base64'));
await browser.close();
server.close();
console.log(errors.length ? 'ERREURS ' + errors.join(' | ') : 'img/partage.jpg écrit');
