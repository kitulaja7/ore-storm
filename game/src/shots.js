// ORE STORM — shots.js
// One job: stage the exact scenes the screenshots show. Each scene is built
// from the same world + render code the live game uses, with a fixed seed,
// then frozen — so a screenshot is a real render of the game's own code,
// caught at its densest moment.

import { VIEW, SHIP } from './config.js';
import { mulberry32, range } from './random.js';
import { createWorld, startGame } from './world.js';

function placeRock(state, rng, size, x, y, vx, vy) {
  const r = [46, 28, 16][size];
  const hp = [3, 2, 1][size];
  state.rocks.push({
    x, y, vx, vy, r, size, hp,
    rot: rng() * Math.PI * 2, vr: range(rng, -1, 1),
    seed: rng(), nearMissed: false,
  });
}

function placeOre(state, rng, x, y) {
  state.ores.push({ x, y, vx: range(rng, -20, 20), vy: range(rng, -20, 20), value: 50, t: rng() * 6 });
}

function placeBullet(state, x, y) {
  state.bullets.push({ x, y, vx: 780, vy: 0, life: 0.9 });
}

function placeBurst(state, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 60 + Math.random() * 220;
    state.parts.push({
      x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 12,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.5, maxLife: 0.8, color, size: 2 + Math.random() * 3,
    });
  }
}

export function stageShot(mode, seed) {
  const rng = mulberry32(seed);
  const state = createWorld(seed);
  state.frozen = true;
  state.hi = 99100;

  if (mode === 'start') {
    state.mode = 'title';
    state.time = 1.4;
    // A lively belt drifting behind the title card.
    placeRock(state, rng, 0, 1050, 130, -40, 10);
    placeRock(state, rng, 1, 180, 560, -70, -12);
    placeRock(state, rng, 2, 1140, 620, -90, 8);
    placeRock(state, rng, 1, 950, 480, -55, -6);
    placeOre(state, rng, 880, 300);
    placeOre(state, rng, 330, 210);
    return state;
  }

  if (mode === 'end') {
    startGame(state, rng, null);
    state.mode = 'gameover';
    state.score = 48200;
    state.lives = 0;
    state.wave = 5;
    state.oreCollected = 41;
    state.rocksDestroyed = 86;
    state.nearMisses = 12;
    state.ship.alive = false;
    state.time = 2.0;
    placeRock(state, rng, 0, 1120, 140, -40, 8);
    placeRock(state, rng, 1, 150, 600, -60, -10);
    placeBurst(state, 220, 360, '#8fd0ff', 14);
    placeBurst(state, 220, 360, '#ff5d5d', 10);
    return state;
  }

  // Live-play scenes: a real game mid-wave, staged dense.
  startGame(state, rng, null);
  state.mode = 'play';
  state.ship.x = 300;
  state.ship.y = 380;
  state.ship.invuln = 0;
  state.time = 1.0;

  if (mode === 'play') {
    state.score = 12450;
    state.wave = 3;
    state.lives = 3;
    state.combo = 4;
    state.comboTimer = 3.1;
    state.oreCollected = 18;
    state.banner = { text: 'WAVE 3', sub: 'MINEFIELD — MINES INBOUND', t: 0.9, dur: 2.2 };
    placeRock(state, rng, 0, 980, 180, -70, 12);
    placeRock(state, rng, 0, 1120, 480, -60, -8);
    placeRock(state, rng, 1, 820, 300, -110, 20);
    placeRock(state, rng, 1, 700, 560, -95, -14);
    placeRock(state, rng, 1, 1050, 330, -120, 6);
    placeRock(state, rng, 2, 620, 210, -160, 24);
    placeRock(state, rng, 2, 760, 430, -150, -18);
    placeRock(state, rng, 2, 1180, 620, -170, 10);
    placeRock(state, rng, 2, 900, 620, -140, -10);
    state.mines.push({ x: 1010, y: 250, vx: -45, vy: 8, r: 20, pulse: 1.2, fuse: 0 });
    state.mines.push({ x: 850, y: 520, vx: -38, vy: -6, r: 20, pulse: 2.6, fuse: 0 });
    placeBullet(state, 420, 372);
    placeBullet(state, 470, 388);
    placeBullet(state, 520, 360);
    placeOre(state, rng, 560, 300);
    placeOre(state, rng, 640, 470);
    placeOre(state, rng, 480, 520);
    placeBurst(state, 980, 180, '#d8c49a', 10);
    placeBurst(state, 980, 180, '#ff9f43', 6);
    state.pops.push({ x: 980, y: 140, text: '+400', color: '#ffe9a3', size: 22, life: 0.9, maxLife: 1.1 });
    state.pops.push({ x: 330, y: 330, text: 'CLOSE +100', color: '#7dffd4', size: 18, life: 0.8, maxLife: 1.1 });
    return state;
  }

  // 'dense': wave 5, combo maxed, a mine chain going off mid-field.
  state.score = 48200;
  state.wave = 5;
  state.lives = 2;
  state.combo = 8;
  state.comboTimer = 3.6;
  state.oreCollected = 41;
  state.banner = { text: 'WAVE 5', sub: 'ORE RUSH', t: 1.1, dur: 2.2 };
  placeRock(state, rng, 0, 900, 150, -85, 14);
  placeRock(state, rng, 0, 1080, 300, -75, -10);
  placeRock(state, rng, 0, 1150, 560, -70, 12);
  placeRock(state, rng, 1, 700, 180, -130, 18);
  placeRock(state, rng, 1, 780, 420, -120, -16);
  placeRock(state, rng, 1, 980, 620, -135, 8);
  placeRock(state, rng, 1, 1180, 420, -125, -6);
  placeRock(state, rng, 2, 600, 280, -180, 22);
  placeRock(state, rng, 2, 660, 520, -175, -20);
  placeRock(state, rng, 2, 880, 480, -190, 12);
  placeRock(state, rng, 2, 1040, 200, -165, -14);
  placeRock(state, rng, 2, 1220, 300, -185, 10);
  state.mines.push({ x: 950, y: 380, vx: -40, vy: 5, r: 20, pulse: 0.6, fuse: 0 });
  state.mines.push({ x: 890, y: 170, vx: -35, vy: -8, r: 20, pulse: 2.1, fuse: 0 });
  placeBullet(state, 430, 372);
  placeBullet(state, 490, 388);
  placeBullet(state, 550, 362);
  placeBullet(state, 610, 396);
  placeOre(state, rng, 520, 260);
  placeOre(state, rng, 600, 480);
  placeOre(state, rng, 700, 330);
  placeOre(state, rng, 460, 560);
  placeBurst(state, 950, 380, '#ff6b6b', 18);
  placeBurst(state, 950, 380, '#ffd34d', 12);
  placeBurst(state, 1080, 300, '#d8c49a', 10);
  state.pops.push({ x: 950, y: 330, text: '+2000 CHAIN', color: '#ffe9a3', size: 26, life: 0.9, maxLife: 1.1 });
  state.pops.push({ x: 560, y: 150, text: '+400', color: '#ffe9a3', size: 20, life: 0.8, maxLife: 1.1 });
  state.flash = 0.12;
  return state;
}
