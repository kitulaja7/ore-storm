// ORE STORM — main.js
// One job: wire input + world + render into a frame loop, and own the
// mode transitions (title -> play -> game over, pause, restart).
// With ?shot=start|play|dense|end in the URL it stages one frozen scene
// for screenshots instead of playing.

import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startGame, update } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const input = createInput();
input.attach(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const shotSeed = Number(params.get('seed') || '1');

let state;
if (shotMode) {
  state = stageShot(shotMode, shotSeed);
} else {
  state = createWorld((Math.random() * 1e9) | 0);
  state.hi = Number(localStorage.getItem('ore-storm-hi') || '0');
}
window.__game = state; // lets a play-test probe read score / mode / lives

function saveHi() {
  try {
    if (state.score > state.hi) {
      state.hi = state.score;
      localStorage.setItem('ore-storm-hi', String(state.hi));
    }
  } catch { /* storage may be unavailable; the game plays on */ }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;

  if (!state.frozen) {
    // Global keys, handled here so the world never sees menus.
    if (input.wasPressed('mute')) audio.toggleMute();
    if (state.mode === 'title' && (input.wasPressed('start') || input.mouse().down)) {
      audio.unlock();
      startGame(state, Math.random, audio);
    } else if (state.mode === 'gameover' && input.wasPressed('restart')) {
      audio.unlock();
      saveHi();
      startGame(state, Math.random, audio);
    } else if (state.mode === 'play' || state.mode === 'waveclear') {
      if (input.wasPressed('pause')) state.paused = !state.paused;
      if (!state.paused) update(state, input, audio, dt);
      if (state.mode === 'gameover') saveHi();
    }
    if (input.wasPressed('start') && state.mode === 'title') audio.unlock();
  }

  render(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
