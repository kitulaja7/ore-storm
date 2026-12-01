// ORE STORM — audio.js
// One job: synthesized sound effects with plain WebAudio — no audio files,
// no network. Everything is guarded: silence is always acceptable.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch { ctx = null; }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), c.currentTime + dur);
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur);
    } catch { /* silence is fine */ }
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lowpass;
      const g = c.createGain();
      g.gain.value = vol;
      src.connect(f).connect(g).connect(c.destination);
      src.start();
    } catch { /* silence is fine */ }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    shoot() { tone(720, 0.07, 'square', 0.05, 240); },
    boom(big) { noise(big ? 0.5 : 0.25, big ? 0.22 : 0.12, big ? 900 : 1600); tone(90, 0.3, 'sine', 0.16, 40); },
    pickup(combo) { tone(520 + combo * 60, 0.09, 'sine', 0.09, 880 + combo * 60); },
    nearMiss() { tone(1320, 0.06, 'triangle', 0.06, 1760); },
    hit() { noise(0.4, 0.2, 700); tone(160, 0.4, 'sawtooth', 0.12, 50); },
    waveHorn() { tone(196, 0.35, 'triangle', 0.12, 392); tone(294, 0.35, 'triangle', 0.08, 392); },
    dash() { noise(0.12, 0.08, 2400); },
  };
}
