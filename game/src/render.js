// ORE STORM — render.js
// One job: draw everything the world describes — starfield, ship, rocks,
// ore, mines, bullets, particles, HUD, banners and the title / game-over
// screens. No game logic here; it only reads state.

import { VIEW, COLORS, SHIP, COMBO } from './config.js';

function fmt(n) {
  return n.toLocaleString('en-US');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, COLORS.spaceTop);
  g.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Two soft nebulae so the field is never flat black.
  const neb = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(1020, 130, 260, 'rgba(90, 60, 160, 0.20)');
  neb(240, 600, 300, 'rgba(20, 90, 120, 0.18)');
  neb(700, 80, 180, 'rgba(160, 70, 60, 0.10)');

  for (const s of state.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(state.time * s.tw + s.ph));
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  const blink = ship.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.rotate(Math.sin(time * 2) * 0.04);
  // Hull: a dart pointing right, with a gold cockpit and twin engines.
  ctx.fillStyle = COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(22, 0); ctx.lineTo(-12, -13); ctx.lineTo(-6, 0); ctx.lineTo(-12, 13);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1b3a5c';
  ctx.beginPath();
  ctx.moveTo(14, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath(); ctx.arc(6, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  // Engine flame, flickering.
  const fl = 10 + Math.sin(time * 31) * 4 + Math.random() * 3;
  const fg = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
  fg.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
  fg.addColorStop(1, 'rgba(255, 80, 40, 0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-13, -5); ctx.lineTo(-14 - fl, 0); ctx.lineTo(-13, 5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.fillStyle = rock.size === 0 ? COLORS.rock : rock.size === 1 ? '#7d6f60' : '#6b5f54';
  ctx.strokeStyle = COLORS.rockDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = rock.r * (0.82 + 0.18 * Math.sin(rock.seed * 20 + i * 2.7));
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Craters + a glint so the rock reads as a rock, not a blob.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.arc(-rock.r * 0.3, -rock.r * 0.2, rock.r * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(rock.r * 0.35, rock.r * 0.3, rock.r * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 160, 0.5)';
  ctx.beginPath(); ctx.arc(-rock.r * 0.15, -rock.r * 0.45, rock.r * 0.07, 0, Math.PI * 2); ctx.fill();
  // Hit-point pips on big rocks: the player can read how tough it is.
  if (rock.size === 0) {
    ctx.fillStyle = '#ffd34d';
    for (let i = 0; i < rock.hp; i++) {
      ctx.beginPath(); ctx.arc(-8 + i * 9, rock.r * 0.55, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawMine(ctx, mine) {
  ctx.save();
  ctx.translate(mine.x, mine.y);
  const pulse = 1 + Math.sin(mine.pulse) * 0.12;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#3a0d0d';
  ctx.strokeStyle = COLORS.mine;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, mine.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Spikes.
  ctx.strokeStyle = '#ff8a8a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * mine.r * 0.8, Math.sin(a) * mine.r * 0.8);
    ctx.lineTo(Math.cos(a) * (mine.r + 9), Math.sin(a) * (mine.r + 9));
    ctx.stroke();
  }
  // Blinking core.
  ctx.fillStyle = Math.floor(mine.pulse * 2) % 2 === 0 ? '#ff2d2d' : '#ffd34d';
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawOre(ctx, ore) {
  ctx.save();
  ctx.translate(ore.x, ore.y);
  ctx.rotate(Math.sin(ore.t) * 0.5);
  const s = 9 + Math.sin(ore.t * 2) * 1.5;
  ctx.fillStyle = COLORS.ore;
  ctx.shadowColor = COLORS.ore;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.7, 0);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.3, 0); ctx.lineTo(0, s * 0.55); ctx.lineTo(-s * 0.3, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawLives(ctx, lives) {
  for (let i = 0; i < 3; i++) {
    const x = VIEW.w - 30 - i * 34;
    const y = 34;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = i < lives ? 1 : 0.22;
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(11, 0); ctx.lineTo(-8, -8); ctx.lineTo(-4, 0); ctx.lineTo(-8, 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawHUD(ctx, state) {
  // Top bar: score dead centre, wave left, lives right — readable at a glance.
  ctx.fillStyle = COLORS.hudBar;
  ctx.fillRect(0, 0, VIEW.w, 56);
  ctx.fillStyle = COLORS.hudLine;
  ctx.fillRect(0, 56, VIEW.w, 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('WAVE', 22, 20);
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(state.wave), 22, 40);

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.w / 2, 15);
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(fmt(state.score), VIEW.w / 2, 38);

  // Combo meter under the score.
  if (state.combo > 1) {
    const w = 150;
    const frac = state.comboTimer / COMBO.windowSec;
    ctx.fillStyle = 'rgba(255,159,67,0.25)';
    roundRect(ctx, VIEW.w / 2 - w / 2, 52, w, 5, 2); ctx.fill();
    ctx.fillStyle = COLORS.combo;
    roundRect(ctx, VIEW.w / 2 - w / 2, 52, w * Math.max(0, frac), 5, 2); ctx.fill();
    ctx.fillStyle = COLORS.combo;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, VIEW.w / 2 + w / 2 + 58, 54);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('LIVES', VIEW.w - 118, 15);
  drawLives(ctx, state.lives);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`HI ${fmt(Math.max(state.hi, state.score))}`, VIEW.w - 22, 48);

  // Bottom strip: ore count + dash readiness + the one-line control reminder.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ore;
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(`◆ ORE ${state.oreCollected}`, 22, VIEW.h - 22);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 14px system-ui, sans-serif';
  const dashReady = !state.ship || state.ship.dashCd <= 0;
  ctx.fillStyle = dashReady ? '#9fd8ff' : COLORS.dim;
  ctx.fillText(dashReady ? 'DASH READY [SHIFT]' : 'DASH…', 150, VIEW.h - 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('MOVE WASD / ARROWS · FIRE SPACE · DASH SHIFT · P PAUSE', VIEW.w - 22, VIEW.h - 22);
}

function drawBanner(ctx, banner) {
  const a = banner.t < 0.25 ? banner.t / 0.25 : banner.t > banner.dur - 0.4 ? Math.max(0, (banner.dur - banner.t) / 0.4) : 1;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 58px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 211, 77, 0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText(banner.text, VIEW.w / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(banner.sub, VIEW.w / 2, 292);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 92px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 211, 77, 0.8)';
  ctx.shadowBlur = 30;
  ctx.fillText('ORE STORM', VIEW.w / 2, 190);
  ctx.shadowBlur = 0;
  // Escort ships flanking the title so the cover shows the player craft.
  drawShip(ctx, { x: 165, y: 160, invuln: 0 }, state.time);
  drawShip(ctx, { x: 1115, y: 160, invuln: 0 }, state.time);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText('BLAST THE BELT · GRAB THE ORE · CHAIN THE COMBO', VIEW.w / 2, 238);

  // How-to-play card: the whole game in four lines.
  ctx.fillStyle = 'rgba(10, 16, 40, 0.85)';
  roundRect(ctx, VIEW.w / 2 - 330, 280, 660, 190, 14); ctx.fill();
  ctx.strokeStyle = COLORS.hudLine;
  ctx.lineWidth = 2;
  roundRect(ctx, VIEW.w / 2 - 330, 280, 660, 190, 14); ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 21px system-ui, sans-serif';
  const lines = [
    'MOVE — WASD or ARROW KEYS',
    'FIRE — SPACE (or hold MOUSE)',
    'DASH — SHIFT, through the rocks, brief shield',
    'ORE — collect it to raise COMBO up to x8 · near-miss +25',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, 316 + i * 36));
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('ROCKS SPLIT WHEN SHOT · MINES CHAIN-EXPLODE · 3 LIVES · WAVES KEEP COMING', VIEW.w / 2, 492);

  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.w / 2, 552);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(state.hi > 0 ? `BEST SCORE  ${fmt(state.hi)}` : 'NO PILOT HAS FLOWN YET — BE THE FIRST', VIEW.w / 2, 600);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('SCORE TOP · LIVES TOP-RIGHT · WAVE TOP-LEFT · GAME OVER SHOWS FINAL SCORE', VIEW.w / 2, 668);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 8, 0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 93, 93, 0.8)';
  ctx.shadowBlur = 28;
  ctx.fillText('GAME OVER', VIEW.w / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.w / 2, 286);
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(fmt(state.score), VIEW.w / 2, 348);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(`WAVE REACHED  ${state.wave}    ·    ORE COLLECTED  ${state.oreCollected}    ·    ROCKS BLASTED  ${state.rocksDestroyed}`, VIEW.w / 2, 410);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`BEST  ${fmt(Math.max(state.hi, state.score))}    ·    NEAR-MISSES  ${state.nearMisses}`, VIEW.w / 2, 448);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = COLORS.text;
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillText('PRESS R TO FLY AGAIN', VIEW.w / 2, 520);
  }
}

export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);

  for (const b of state.bullets) {
    ctx.fillStyle = COLORS.bullet;
    ctx.shadowColor = COLORS.bullet;
    ctx.shadowBlur = 8;
    ctx.fillRect(b.x - 7, b.y - 2, 14, 4);
    ctx.shadowBlur = 0;
  }
  for (const o of state.ores) drawOre(ctx, o);
  for (const m of state.mines) drawMine(ctx, m);
  for (const r of state.rocks) drawRock(ctx, r);
  for (const p of state.parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  if (state.ship && state.ship.alive && state.mode !== 'title' && state.mode !== 'gameover') {
    drawShip(ctx, state.ship, state.time);
  }
  // Floating score popups.
  ctx.textAlign = 'center';
  for (const p of state.pops) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.font = `800 ${p.size}px system-ui, sans-serif`;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 200, ${state.flash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }

  if (state.mode === 'title') { drawTitle(ctx, state); return; }
  drawHUD(ctx, state);
  if (state.banner) drawBanner(ctx, state.banner);
  if (state.mode === 'gameover') drawGameOver(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = '800 56px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2);
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('PRESS P TO RESUME', VIEW.w / 2, VIEW.h / 2 + 44);
  }
  ctx.restore();
}
