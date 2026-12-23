"use strict";

/* Pause menu of the hall, touch controls, canvas sizing, service worker, version and main loop. */

const canvas = document.getElementById('jeu');
const ctx2d = canvas.getContext('2d');
Inp.bind(canvas);

function fitCanvas() {
    const frame = document.getElementById('app-frame');
    const w = frame.clientWidth, h = frame.clientHeight;
    const k = Math.min(w / VW, h / VH);
    canvas.style.width = Math.max(120, Math.floor(VW * k)) + 'px';
    canvas.style.height = Math.max(68, Math.floor(VH * k)) + 'px';
}
window.addEventListener('resize', fitCanvas);
window.addEventListener('orientationchange', () => setTimeout(fitCanvas, 120));

function showRecords() {
    const best = Salle.stat('Meilleur temps de l’aventure (s)', null);
    const rows = [
        ['Aventures terminées', Salle.stat('Aventures terminées', 0)],
        ['Meilleur temps de l’aventure', best === null ? 'aucun' : formatTime(best)],
        ['Bestiaire (record)', Salle.stat('Bestiaire (record)', 0) + ' / ' + MONSTRE_IDS.length]
    ];
    if (G && G.started) {
        rows.unshift(['Partie en cours : temps', formatTime(G.play)], ['Partie en cours : gardiens', bossesDown() + ' / 5'], ['Partie en cours : bestiaire', seenCount() + ' / ' + MONSTRE_IDS.length], ['Partie en cours : veillées', Object.keys(G.veillees).length + ' / ' + VEILLEES.length]);
    }
    return rows;
}

loadOpts();
loadGame();

Salle.init({
        rotation: true,
    id: 'mare-stellarum-filius-viatoris',
    music: true,
    sfx: true,
    onVolume: ({ music, sfx }) => { audio.musicVol = music; audio.sfxVol = sfx; },
    difficulty: true,
    onDifficulty: () => { },
    toggles: [
        { label: 'Son', get: () => !audio.muted, set: (on) => audio.setMuted(!on) },
        { label: 'Deux joueurs en combat', get: () => opts.coop, set: (on) => { opts.coop = !!on; saveOpts(); } },
        { label: 'Visée automatique', get: () => opts.auto, set: (on) => { opts.auto = !!on; saveOpts(); } }
    ],
    controls: CONTROLS,
    onPause: () => { Inp.block(true); },
    onResume: () => { Inp.block(false); Inp.clear(); },
    onTitle: () => { persist(); const t = TitleScene(); Game.reset(t); },
    canTitle: () => !!Game.top && !(Game.top.isTitle),
    onLeave: () => { persist(); audio.shutdown(); },
    leaveWarning: 'Votre partie est sauvegardée aux autels, dans les auberges et après chaque combat. Une exploration en cours sans repos peut être perdue.',
    canOpenByKey: () => !!Game.top,
    button: { top: '8px', left: '8px' },
    saveKeys: [SAVE_KEY, SOUND_KEY, OPTS_KEY],
    records: showRecords,
    guide: guideSteps
});

Tactile.init({
    keys: { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS' },
    buttons: [
        { id: 'a', label: 'ACTION', code: 'Space' },
        { id: 'b', label: 'TECH', code: 'KeyK' },
        { id: 'c', label: 'GARDE', code: 'KeyL' },
        { id: 'd', label: 'MENU', code: 'Tab', at: '1/1' }
    ],
    active: () => !!Game.top && (Game.top === WorldScene || !!Game.top.B)
});

window.addEventListener('pagehide', () => { persist(); audio.shutdown(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });

document.getElementById('app-version').textContent = 'Mare Stellarum : Filius Viatoris v' + GAME_VERSION;
fitCanvas();

let lastT = performance.now();
function mainLoop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const paused = Salle.isOpen() || (window.SalleIntro && window.SalleIntro.active());
    if (!paused) {
        try { Game.update(dt); } catch (e) { console.error(e); window.__lastError = String(e && e.stack || e); }
    } else Inp.clear();
    try {
        ctx2d.clearRect(0, 0, VW, VH);
        Game.draw(ctx2d);
        UI.drawToasts(ctx2d, dt);
    } catch (e) { console.error(e); window.__lastError = String(e && e.stack || e); }
    requestAnimationFrame(mainLoop);
}
const title = TitleScene();
Game.reset(title);
Game.flush();
requestAnimationFrame(mainLoop);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
}
