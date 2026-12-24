// Fireworks, a torotot, and "Auld Lang Syne" (traditional, public domain), made with Web Audio.
const NOTE = { G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 };
const TUNE = 'G4 1 C5 1.5 C5 .5 C5 1 E5 1 D5 1.5 C5 .5 D5 1 E5 1 C5 1.5 C5 .5 E5 1 G5 1 A5 3 ' +
  'A5 1 G5 1.5 E5 .5 E5 1 C5 1 D5 1.5 C5 .5 D5 1 E5 1 C5 1.5 A4 .5 A4 1 G4 1 C5 3 ' +
  'A5 1 G5 1.5 E5 .5 E5 1 C5 1 D5 1.5 C5 .5 D5 1 A5 1 G5 1.5 E5 .5 E5 1 G5 1 A5 3 ' +
  'C6 1 G5 1.5 E5 .5 E5 1 C5 1 D5 1.5 C5 .5 D5 1 E5 1 C5 1.5 A4 .5 A4 1 G4 1 C5 3';
const BEAT = 0.46, LEVEL = 0.55;
let ctx, out, hiss, timer, muted = false;

const safe = fn => (...args) => { try { if (ctx) fn(...args); } catch { /* sound is a bonus */ } };

export function startSound() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain();
      out.gain.value = muted ? 0 : LEVEL;
      out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      document.addEventListener('visibilitychange', () => document.hidden ? ctx.suspend() : ctx.resume());
    }
    ctx.resume();
  } catch { ctx = null; }
}

function noise(from, to, len, loud, type) {
  const at = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = hiss; s.loop = true;
  f.type = type;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(loud, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(f).connect(g).connect(out);
  s.start(at); s.stop(at + len);
}

export const whistle = safe(() => noise(700, 3800, 1.7, 0.35, 'bandpass'));
export const boom = safe((loud = 0.6) => { noise(900, 60, 0.9, loud, 'lowpass'); });

export const honk = safe(() => {
  const at = ctx.currentTime, f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8;
  g.gain.value = 0;
  for (const [start, len] of [[0, 0.22], [0.3, 0.85]]) {
    g.gain.setTargetAtTime(0.4, at + start, 0.015);
    g.gain.setTargetAtTime(0, at + start + len, 0.03);
  }
  for (const freq of [233, 236]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq * 0.9, at);
    o.frequency.linearRampToValueAtTime(freq, at + 0.08);
    o.connect(f);
    o.start(at); o.stop(at + 1.4);
  }
  f.connect(g).connect(out);
});

function pluck(freq, at) {
  for (const [mult, level, len] of [[1, 0.2, 1.6], [3, 0.04, 0.5], [0.5, 0.07, 1.2]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(out);
    o.start(at); o.stop(at + len);
  }
}

export const playTune = safe(() => {
  if (timer) return;
  const parts = TUNE.split(' '), start = ctx.currentTime + 0.2;
  let at = start;
  for (let i = 0; i < parts.length; i += 2) {
    pluck(NOTE[parts[i]], at);
    at += parts[i + 1] * BEAT;
  }
  timer = setTimeout(() => { timer = 0; playTune(); }, (at - start + 1.2) * 1000);
});

export function setMuted(on) { muted = on; if (out) out.gain.value = on ? 0 : LEVEL; }
