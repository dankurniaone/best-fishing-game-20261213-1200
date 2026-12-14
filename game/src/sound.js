// Synthesized river sounds: riffle water, the cast whoosh, a rise
// sip, reel clicks, the jump splash. No audio files, no network.

let ctx = null;
let master = null;
let muted = false;
let riverGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startRiver();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startRiver() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 720;
  filter.Q.value = 0.55;
  riverGain = ctx.createGain();
  riverGain.gain.value = 0.055;
  src.connect(filter).connect(riverGain).connect(master);
  src.start();
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 190;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
}

function blip(freq, dur, type, gain, slideTo) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g).connect(master);
  osc.start();
  osc.stop(ctx.currentTime + dur + 0.02);
}

function noiseBurst(dur, freq, gain, q) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q || 0.9;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter).connect(g).connect(master);
  src.start();
  src.stop(ctx.currentTime + dur + 0.05);
}

export const sfx = {
  cast() { noiseBurst(0.42, 1500, 0.16, 2.2); },
  land() { noiseBurst(0.14, 900, 0.1); blip(620, 0.09, 'sine', 0.05, 380); },
  mend() { noiseBurst(0.2, 1100, 0.07, 1.6); },
  rise() { blip(880, 0.16, 'sine', 0.12, 1320); noiseBurst(0.12, 2000, 0.08); },
  refuse() { blip(420, 0.22, 'sine', 0.09, 300); },
  strike() { noiseBurst(0.3, 700, 0.22); blip(240, 0.24, 'triangle', 0.14, 520); },
  jump() { noiseBurst(0.38, 1000, 0.24); },
  reelClick() { blip(1900, 0.03, 'square', 0.028); },
  net() { noiseBurst(0.5, 600, 0.22); blip(523, 0.3, 'triangle', 0.12); blip(784, 0.42, 'triangle', 0.1); },
  snap() { blip(1400, 0.18, 'sawtooth', 0.12, 220); },
  coin() { blip(1175, 0.12, 'sine', 0.1); blip(1568, 0.2, 'sine', 0.09); },
  buy() { blip(659, 0.14, 'triangle', 0.11); blip(988, 0.24, 'triangle', 0.1); },
  bird() { blip(2400 + Math.random() * 700, 0.14, 'sine', 0.035, 3100); },
};
