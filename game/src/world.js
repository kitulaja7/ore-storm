// ORE STORM — world.js
// One job: the whole simulation — ship, bullets, rocks, ore, mines,
// particles, waves, collisions and scoring. It knows nothing about pixels;
// render.js draws whatever state this produces.

import { VIEW, SHIP, SCORE, COMBO, ROCK_SIZES, waveSpec } from './config.js';
import { mulberry32, range, pick, chance } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const state = {
    mode: 'title', // title | play | waveclear | gameover
    paused: false,
    frozen: false,
    time: 0,
    score: 0,
    hi: 0,
    lives: SHIP.startLives,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    oreCollected: 0,
    rocksDestroyed: 0,
    nearMisses: 0,
    ship: null,
    bullets: [],
    rocks: [],
    ores: [],
    mines: [],
    parts: [],
    pops: [],
    stars: [],
    spawnQueue: 0,
    minesQueued: 0,
    spawnTimer: 0,
    banner: null, // { text, sub, t, dur }
    shake: 0,
    flash: 0,
    waveclearTimer: 0,
    killsThisWave: 0,
  };
  for (let i = 0; i < 130; i++) {
    state.stars.push({
      x: rng() * VIEW.w, y: rng() * VIEW.h,
      r: range(rng, 0.6, 2.2), tw: range(rng, 0.5, 2.5), ph: rng() * Math.PI * 2,
    });
  }
  return state;
}

function newShip() {
  return {
    x: SHIP.x, y: SHIP.y, vx: 0, vy: 0,
    angle: 0, fireCd: 0, dashCd: 0, dashTime: 0, invuln: 0, alive: true,
  };
}

function spawnRock(state, rng, sizeIdx, x, y, speedMul) {
  const spec = ROCK_SIZES[sizeIdx];
  const vx = -range(rng, spec.speed[0], spec.speed[1]) * speedMul;
  state.rocks.push({
    x: x ?? VIEW.w + spec.r + rng() * 60,
    y: y ?? range(rng, 70, VIEW.h - 70),
    vx, vy: range(rng, -40, 40) * speedMul,
    r: spec.r, size: sizeIdx, hp: spec.hp,
    rot: rng() * Math.PI * 2, vr: range(rng, -1.2, 1.2),
    seed: rng(), nearMissed: false,
  });
}

function spawnMine(state, rng, speedMul) {
  state.mines.push({
    x: VIEW.w + 30 + rng() * 80, y: range(rng, 80, VIEW.h - 80),
    vx: -range(rng, 35, 60) * speedMul, vy: range(rng, -20, 20),
    r: 20, pulse: rng() * Math.PI * 2, fuse: 0,
  });
}

function burst(state, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = range(Math.random, speed * 0.3, speed);
    state.parts.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: range(Math.random, 0.3, 0.8), maxLife: 0.8,
      color, size: range(Math.random, 2, 5),
    });
  }
}

function popup(state, x, y, text, color, size) {
  state.pops.push({ x, y, text, color, size: size || 20, life: 1.1, maxLife: 1.1 });
}

function addScore(state, base, x, y, label) {
  const pts = base * state.combo;
  state.score += pts;
  popup(state, x, y, `+${pts}${label ? ' ' + label : ''}`, '#ffe9a3', state.combo >= 4 ? 24 : 19);
  return pts;
}

function dropOre(state, rng, x, y, count) {
  for (let i = 0; i < count; i++) {
    state.ores.push({
      x: x + range(rng, -14, 14), y: y + range(rng, -14, 14),
      vx: range(rng, -30, 30), vy: range(rng, -30, 30),
      value: SCORE.ore, t: rng() * Math.PI * 2,
    });
  }
}

function splitRock(state, rng, rock, audio) {
  const spec = ROCK_SIZES[rock.size];
  state.rocksDestroyed++;
  addScore(state, SCORE[spec.score], rock.x, rock.y);
  burst(state, rock.x, rock.y, '#d8c49a', rock.size === 0 ? 18 : 12, 260);
  burst(state, rock.x, rock.y, '#ff9f43', 6, 180);
  dropOre(state, rng, rock.x, rock.y, rock.size === 0 ? 3 : rock.size === 1 ? 2 : 1);
  if (spec.split >= 0) {
    for (let i = 0; i < 2; i++) {
      const child = {
        x: rock.x + range(rng, -10, 10), y: rock.y + range(rng, -10, 10),
        vx: rock.vx * 1.25 + range(rng, -40, 40), vy: range(rng, -90, 90),
        r: ROCK_SIZES[spec.split].r, size: spec.split, hp: ROCK_SIZES[spec.split].hp,
        rot: rng() * Math.PI * 2, vr: range(rng, -2, 2), seed: rng(), nearMissed: false,
      };
      state.rocks.push(child);
    }
  }
  if (audio) audio.boom(rock.size === 0);
}

function explodeMine(state, rng, mine, audio, chain) {
  state.flash = Math.max(state.flash, 0.25);
  state.shake = Math.max(state.shake, 10);
  burst(state, mine.x, mine.y, '#ff6b6b', 22, 340);
  burst(state, mine.x, mine.y, '#ffd34d', 12, 260);
  if (audio) audio.boom(true);
  // Chain: nearby rocks take a hit, nearby mines blow too.
  for (const rock of [...state.rocks]) {
    const d = Math.hypot(rock.x - mine.x, rock.y - mine.y);
    if (d < 150 + rock.r) {
      rock.hp -= 2;
      if (rock.hp <= 0) {
        state.rocks.splice(state.rocks.indexOf(rock), 1);
        addScore(state, SCORE.mineChain, rock.x, rock.y, 'CHAIN');
        splitRock(state, rng, rock, null);
      }
    }
  }
  if (!chain) {
    for (const other of [...state.mines]) {
      if (other !== mine && Math.hypot(other.x - mine.x, other.y - mine.y) < 150) {
        state.mines.splice(state.mines.indexOf(other), 1);
        explodeMine(state, rng, other, audio, true);
      }
    }
  }
}

export function startWave(state, rng, audio) {
  const spec = waveSpec(state.wave);
  state.spawnQueue = spec.budget;
  state.minesQueued = spec.mineCount;
  state.spawnTimer = 0.6;
  state.killsThisWave = 0;
  state.banner = { text: `WAVE ${spec.n}`, sub: spec.name + (spec.mineCount ? ' — MINES INBOUND' : ''), t: 0, dur: 2.2 };
  if (audio) audio.waveHorn();
}

export function startGame(state, rng, audio) {
  state.mode = 'play';
  state.score = 0;
  state.lives = SHIP.startLives;
  state.wave = 1;
  state.combo = 1;
  state.comboTimer = 0;
  state.oreCollected = 0;
  state.rocksDestroyed = 0;
  state.nearMisses = 0;
  state.bullets = [];
  state.rocks = [];
  state.ores = [];
  state.mines = [];
  state.parts = [];
  state.pops = [];
  state.ship = newShip();
  state.ship.invuln = 1;
  startWave(state, rng, audio);
}

function killShip(state, rng, audio) {
  const s = state.ship;
  burst(state, s.x, s.y, '#8fd0ff', 26, 320);
  burst(state, s.x, s.y, '#ff5d5d', 16, 240);
  state.shake = 14;
  state.flash = 0.3;
  state.lives -= 1;
  state.combo = 1;
  state.comboTimer = 0;
  if (audio) audio.hit();
  if (state.lives <= 0) {
    state.mode = 'gameover';
    state.ship.alive = false;
    if (state.score > state.hi) state.hi = state.score;
  } else {
    state.ship = newShip();
    state.ship.invuln = SHIP.invulnAfterHit;
  }
}

export function update(state, input, audio, dt) {
  const rng = Math.random;
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.4);
  if (state.banner) {
    state.banner.t += dt;
    if (state.banner.t > state.banner.dur) state.banner = null;
  }
  for (const p of state.parts) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    p.vx *= 0.98; p.vy *= 0.98;
  }
  state.parts = state.parts.filter((p) => p.life > 0);
  for (const p of state.pops) { p.y -= 34 * dt; p.life -= dt; }
  state.pops = state.pops.filter((p) => p.life > 0);

  // Title screen: gentle drift so the backdrop is alive behind the menu.
  if (state.mode === 'title') {
    if (state.rocks.length < 7 && Math.random() < dt * 0.7) {
      spawnRock(state, Math.random, chance(Math.random, 0.5) ? 0 : 1);
    }
    driftRocks(state, dt);
    return;
  }
  if (state.mode === 'gameover') {
    driftRocks(state, dt);
    return;
  }
  if (state.mode !== 'play' && state.mode !== 'waveclear') return;

  const spec = waveSpec(state.wave);
  const ship = state.ship;

  // Combo decay: once the window lapses, lose one level every half second.
  if (state.combo > 1) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = Math.max(1, state.combo - 1);
      state.comboTimer = 0.5;
    }
  }

  // Spawning.
  if (state.mode === 'play') {
    state.spawnTimer -= dt;
    if (state.spawnQueue > 0 && state.spawnTimer <= 0) {
      const sizeIdx = Math.random() < spec.largeShare ? 0 : (Math.random() < 0.6 ? 1 : 2);
      spawnRock(state, Math.random, sizeIdx, undefined, undefined, spec.speedMul);
      state.spawnQueue--;
      state.spawnTimer = spec.spawnGap * range(Math.random, 0.7, 1.3);
    }
    if (state.minesQueued > 0 && state.spawnTimer <= 0 && Math.random() < dt * 0.5) {
      spawnMine(state, Math.random, spec.speedMul);
      state.minesQueued--;
    }
    if (state.spawnQueue === 0 && state.minesQueued === 0 && state.rocks.length === 0 && state.mines.length === 0) {
      const bonus = SCORE.waveClear * state.wave;
      state.score += bonus;
      popup(state, VIEW.w / 2, VIEW.h / 2 - 40, `WAVE CLEAR +${bonus}`, '#7dffd4', 30);
      state.mode = 'waveclear';
      state.wave++;
      state.banner = { text: 'WAVE CLEAR', sub: `BONUS +${bonus} — NEXT WAVE INCOMING`, t: 0, dur: 2.4 };
      state.waveclearTimer = 2.4;
    }
  } else if (state.mode === 'waveclear') {
    state.waveclearTimer -= dt;
    if (state.waveclearTimer <= 0) {
      state.mode = 'play';
      startWave(state, Math.random, audio);
    }
  }

  // Ship.
  if (ship && ship.alive) {
    const ax = input.axis();
    ship.vx += ax.x * SHIP.accel * dt;
    ship.vy += ax.y * SHIP.accel * dt;
    ship.vx *= Math.pow(SHIP.drag, dt * 60);
    ship.vy *= Math.pow(SHIP.drag, dt * 60);
    const sp = Math.hypot(ship.vx, ship.vy);
    const max = ship.dashTime > 0 ? SHIP.dashSpeed : SHIP.maxSpeed;
    if (sp > max) { ship.vx *= max / sp; ship.vy *= max / sp; }
    ship.x = Math.min(VIEW.w - 24, Math.max(24, ship.x + ship.vx * dt));
    ship.y = Math.min(VIEW.h - 24, Math.max(70, ship.y + ship.vy * dt));
    ship.angle = Math.atan2(ship.vy, ship.vx);
    if (ship.fireCd > 0) ship.fireCd -= dt;
    if (ship.dashCd > 0) ship.dashCd -= dt;
    if (ship.dashTime > 0) ship.dashTime -= dt;
    if (ship.invuln > 0) ship.invuln -= dt;
    if ((input.down('fire') || input.mouse().down) && ship.fireCd <= 0) {
      ship.fireCd = SHIP.fireInterval;
      state.bullets.push({
        x: ship.x + 22, y: ship.y - 4, vx: SHIP.bulletSpeed, vy: -14, life: 0.9,
      });
      state.bullets.push({
        x: ship.x + 22, y: ship.y + 4, vx: SHIP.bulletSpeed, vy: 14, life: 0.9,
      });
      if (audio) audio.shoot();
    }
    if (input.wasPressed('dash') && ship.dashCd <= 0) {
      const d = Math.hypot(ax.x, ax.y) > 0.1 ? Math.atan2(ax.y, ax.x) : 0;
      ship.vx = Math.cos(d) * SHIP.dashSpeed;
      ship.vy = Math.sin(d) * SHIP.dashSpeed;
      ship.dashTime = SHIP.dashTime;
      ship.dashCd = SHIP.dashCooldown;
      ship.invuln = Math.max(ship.invuln, 0.3);
      burst(state, ship.x, ship.y, '#8fd0ff', 8, 160);
      if (audio) audio.dash();
    }
  }

  // Bullets.
  for (const b of state.bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
  state.bullets = state.bullets.filter((b) => b.life > 0 && b.x < VIEW.w + 20);

  driftRocks(state, dt);

  // Mines drift + proximity fuse.
  for (const m of [...state.mines]) {
    m.x += m.vx * dt; m.y += m.vy * dt; m.pulse += dt * 5;
    if (m.y < 70 || m.y > VIEW.h - 20) m.vy *= -1;
    if (m.x < -40) { state.mines.splice(state.mines.indexOf(m), 1); continue; }
    if (ship && ship.alive && ship.invuln <= 0) {
      const d = Math.hypot(m.x - ship.x, m.y - ship.y);
      if (d < m.r + SHIP.radius + 26) {
        state.mines.splice(state.mines.indexOf(m), 1);
        explodeMine(state, Math.random, m, audio, false);
        killShip(state, Math.random, audio);
      }
    }
  }

  // Ore drift + magnet + collect.
  for (const o of [...state.ores]) {
    o.t += dt * 3;
    if (ship && ship.alive) {
      const d = Math.hypot(ship.x - o.x, ship.y - o.y);
      if (d < 150) {
        const pull = (1 - d / 150) * 520;
        o.vx += ((ship.x - o.x) / d) * pull * dt;
        o.vy += ((ship.y - o.y) / d) * pull * dt;
      }
      if (d < SHIP.radius + 14) {
        state.ores.splice(state.ores.indexOf(o), 1);
        state.oreCollected++;
        state.combo = Math.min(COMBO.max, state.combo + 1);
        state.comboTimer = COMBO.windowSec;
        addScore(state, SCORE.ore, o.x, o.y, `x${state.combo}`);
        if (audio) audio.pickup(state.combo);
        continue;
      }
    }
    o.x += o.vx * dt; o.y += o.vy * dt;
    o.vx *= 0.99; o.vy *= 0.99;
    if (o.x < -20) state.ores.splice(state.ores.indexOf(o), 1);
  }

  // Bullet vs rock / mine.
  for (const b of [...state.bullets]) {
    let spent = false;
    for (const rock of [...state.rocks]) {
      if (Math.hypot(b.x - rock.x, b.y - rock.y) < rock.r + 4) {
        rock.hp -= 1;
        state.bullets.splice(state.bullets.indexOf(b), 1);
        spent = true;
        burst(state, b.x, b.y, '#ffe9a3', 4, 120);
        if (rock.hp <= 0) {
          state.rocks.splice(state.rocks.indexOf(rock), 1);
          splitRock(state, Math.random, rock, audio);
        }
        break;
      }
    }
    if (spent) continue;
    for (const m of [...state.mines]) {
      if (Math.hypot(b.x - m.x, b.y - m.y) < m.r + 4) {
        state.bullets.splice(state.bullets.indexOf(b), 1);
        state.mines.splice(state.mines.indexOf(m), 1);
        explodeMine(state, Math.random, m, audio, false);
        break;
      }
    }
  }

  // Ship vs rock + near-miss bonus.
  if (ship && ship.alive && ship.invuln <= 0 && ship.dashTime <= 0) {
    for (const rock of [...state.rocks]) {
      const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
      if (d < rock.r + SHIP.radius - 2) {
        state.rocks.splice(state.rocks.indexOf(rock), 1);
        splitRock(state, Math.random, rock, null);
        killShip(state, Math.random, audio);
        break;
      }
      if (!rock.nearMissed && d < rock.r + SHIP.radius + 55 && rock.x < ship.x + 10) {
        rock.nearMissed = true;
        state.nearMisses++;
        state.score += SCORE.nearMiss * state.combo;
        popup(state, ship.x + 30, ship.y - 26, `CLOSE +${SCORE.nearMiss * state.combo}`, '#7dffd4', 18);
        if (audio) audio.nearMiss();
      }
    }
  }
}

function driftRocks(state, dt) {
  for (const rock of [...state.rocks]) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.vr * dt;
    if (rock.y < 60 || rock.y > VIEW.h - 10) rock.vy *= -1;
    if (rock.x < -rock.r - 40) state.rocks.splice(state.rocks.indexOf(rock), 1);
  }
}
