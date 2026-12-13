// Small WebAudio sounds, all synthesized: the jig tick, the bite splash,
// the reel clicks and the coin chime when a fish lands in the tub.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

function noise(dur, gain = 0.1, freq = 900) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  cast: () => noise(0.35, 0.08, 1400),
  splash: () => noise(0.3, 0.14, 700),
  jigPerfect: () => tone(880, 0.14, 'sine', 0.1),
  jigGood: () => tone(620, 0.12, 'sine', 0.08),
  jigWeak: () => tone(340, 0.1, 'triangle', 0.06),
  spooked: () => tone(220, 0.25, 'triangle', 0.09, -120),
  bite: () => { tone(1180, 0.16, 'square', 0.06); noise(0.25, 0.16, 600); },
  reelClick: () => tone(1500 + Math.random() * 500, 0.03, 'square', 0.025),
  snap: () => { tone(1400, 0.2, 'sawtooth', 0.1, -1100); noise(0.2, 0.12, 2000); },
  land: () => { noise(0.4, 0.16, 500); tone(523, 0.18, 'sine', 0.1); setTimeout(() => tone(784, 0.22, 'sine', 0.1), 110); },
  coin: () => { tone(1320, 0.1, 'sine', 0.09); setTimeout(() => tone(1760, 0.16, 'sine', 0.09), 70); },
  buy: () => tone(990, 0.15, 'triangle', 0.1),
};
