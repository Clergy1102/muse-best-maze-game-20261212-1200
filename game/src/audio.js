// Tiny WebAudio chimes, made in code: no audio files, no network.
let context = null;
let enabled = true;

export function setSoundEnabled(value) {
  enabled = value;
}

export function isSoundEnabled() {
  return enabled;
}

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

function tone(freq, start, length, type, volume) {
  const ctx = ensureContext();
  if (!ctx || !enabled) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ctx.currentTime + start;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

export function playStep() {
  tone(620, 0, 0.09, "sine", 0.05);
}

export function playBump() {
  tone(150, 0, 0.12, "triangle", 0.07);
}

export function playDew() {
  tone(1046, 0, 0.22, "sine", 0.09);
  tone(1568, 0.09, 0.3, "sine", 0.08);
}

export function playWin() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.13, 0.42, "sine", 0.1));
}
