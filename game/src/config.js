// ORE STORM — config.js
// One job: every tunable number of the game in one place. No logic here,
// so balancing a wave or a score value never means touching the world code.

export const VIEW = { w: 1280, h: 720 };

export const COLORS = {
  spaceTop: '#0b1030',
  spaceBottom: '#05060f',
  star: '#dfe8ff',
  hudBar: 'rgba(6, 10, 28, 0.72)',
  hudLine: 'rgba(140, 180, 255, 0.35)',
  text: '#f2f6ff',
  dim: '#9fb2dd',
  gold: '#ffd34d',
  ore: '#7dffd4',
  danger: '#ff5d5d',
  ship: '#8fd0ff',
  bullet: '#ffe9a3',
  rock: '#8d7d6b',
  rockDark: '#5d5348',
  mine: '#ff6b6b',
  combo: '#ff9f43',
};

export const SHIP = {
  x: 220,
  y: 360,
  radius: 16,
  accel: 2600,
  maxSpeed: 430,
  drag: 0.86,
  fireInterval: 0.16,
  bulletSpeed: 780,
  dashSpeed: 900,
  dashTime: 0.18,
  dashCooldown: 1.1,
  invulnAfterHit: 2.0,
  startLives: 3,
};

// Points before the combo multiplier is applied.
export const SCORE = {
  rockLarge: 100,
  rockMedium: 150,
  rockSmall: 200,
  mineChain: 250,
  ore: 50,
  nearMiss: 25,
  waveClear: 500,
};

export const COMBO = {
  max: 8, // combo level x1..x8; each ore collected raises it one step
  windowSec: 4.0, // seconds before the combo starts falling
  fallPerSec: 2, // levels lost per second once the window lapses
};

// Rock sizes: radius, hit points, score key, split target.
export const ROCK_SIZES = [
  { r: 46, hp: 3, score: 'rockLarge', split: 1, speed: [55, 95] },
  { r: 28, hp: 2, score: 'rockMedium', split: 2, speed: [85, 140] },
  { r: 16, hp: 1, score: 'rockSmall', split: -1, speed: [130, 200] },
];

// What a wave throws at the player. Budget = rocks to spawn; every third
// wave seeds mines too; speed and size mix shift as waves climb.
export function waveSpec(n) {
  const budget = 10 + n * 4;
  const mineCount = n >= 3 ? Math.min(2 + Math.floor((n - 3) / 2), 8) : 0;
  const speedMul = 1 + (n - 1) * 0.09;
  const largeShare = Math.max(0.55 - n * 0.04, 0.2);
  const spawnGap = Math.max(0.9 - n * 0.06, 0.38);
  const names = [
    'FIRST DRIFT', 'ROCK RUSH', 'MINEFIELD', 'HEAVY BELT',
    'ORE RUSH', 'METEOR SWARM', 'DEEP BELT', 'STORM SURGE',
  ];
  return {
    n, budget, mineCount, speedMul, largeShare, spawnGap,
    name: names[(n - 1) % names.length],
  };
}
