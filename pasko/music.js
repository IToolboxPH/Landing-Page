// "Jingle Bells" (1857, public domain) as a small music box, made with Web Audio.
const NOTE = { G4: 392, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
const TUNE = 'E5 1 E5 1 E5 2 E5 1 E5 1 E5 2 E5 1 G5 1 C5 1.5 D5 .5 E5 4 F5 1 F5 1 F5 1.5 F5 .5 F5 1 E5 1 E5 1 E5 .5 E5 .5 E5 1 D5 1 D5 1 E5 1 D5 2 G5 2 ' +
  'E5 1 E5 1 E5 2 E5 1 E5 1 E5 2 E5 1 G5 1 C5 1.5 D5 .5 E5 4 F5 1 F5 1 F5 1.5 F5 .5 F5 1 E5 1 E5 1 E5 .5 E5 .5 G5 1 G5 1 F5 1 D5 1 C5 4';
const BEAT = 0.36;
let ctx, out, timer;

function pluck(freq, at, loud) {
  for (const [mult, level, len] of [[1, 1, 1.4], [3, 0.22, 0.5], [0.5, 0.35, 1.1]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud * level, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + len);
  }
}

function round() {
  const parts = TUNE.split(' ');
  let at = ctx.currentTime + 0.15;
  const start = at;
  for (let i = 0; i < parts.length; i += 2) {
    pluck(NOTE[parts[i]], at, 0.2);
    at += parts[i + 1] * BEAT;
  }
  timer = setTimeout(round, (at - start + 1.2) * 1000);
}

export function playCarol() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain();
      out.gain.value = 0.55;
      out.connect(ctx.destination);
      document.addEventListener('visibilitychange', () => document.hidden ? ctx.suspend() : ctx.resume());
    }
    ctx.resume();
    if (!timer) round();
  } catch { /* no sound on this browser */ }
}

export function setMuted(muted) { if (out) out.gain.value = muted ? 0 : 0.55; }
