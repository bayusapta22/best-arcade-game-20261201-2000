// WebAudio synth: every sound is an oscillator (or two) shaped by a gain
// envelope. No audio files, no network — and nothing is created until the
// first user gesture, so a headless screenshot run stays silent.
export function createAudio() {
  return {
    context: null,
    master: null,
    enabled: true,
  };
}

function ensureContext(audio) {
  if (audio.context) return audio.context;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.context = new Ctx();
    audio.master = audio.context.createGain();
    audio.master.gain.value = 0.16;
    audio.master.connect(audio.context.destination);
  } catch {
    audio.context = null;
  }
  return audio.context;
}

// Call from a key/pointer handler: the one place an AudioContext may start.
export function unlockAudio(audio) {
  const ctx = ensureContext(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function tone(audio, { freq, freqEnd, type, seconds, delay = 0, volume = 1 }) {
  if (!audio.enabled) return;
  const ctx = ensureContext(audio);
  if (!ctx || !audio.master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

// A bright two-note blip, rising with the combo so streaks sound better.
export function playPickup(audio, combo) {
  const lift = Math.min(combo, 5) * 40;
  tone(audio, { freq: 620 + lift, freqEnd: 940 + lift, type: 'sine', seconds: 0.12 });
  tone(audio, { freq: 1240 + lift, type: 'triangle', seconds: 0.09, delay: 0.05, volume: 0.6 });
}

// A low thud for taking a hit: scrap is heavy and it should feel like it.
export function playHit(audio) {
  tone(audio, { freq: 180, freqEnd: 55, type: 'sawtooth', seconds: 0.28, volume: 0.9 });
  tone(audio, { freq: 90, freqEnd: 40, type: 'square', seconds: 0.22, volume: 0.5 });
}

// The RISKY near-miss: a quick high sparkle, barely there.
export function playRisky(audio) {
  tone(audio, { freq: 1560, freqEnd: 2100, type: 'sine', seconds: 0.08, volume: 0.5 });
}

// Shield cell: a warm major arpeggio.
export function playShield(audio) {
  tone(audio, { freq: 523, type: 'sine', seconds: 0.14 });
  tone(audio, { freq: 659, type: 'sine', seconds: 0.14, delay: 0.07 });
  tone(audio, { freq: 784, type: 'sine', seconds: 0.2, delay: 0.14 });
}

// Surge star: a rising sweep that says "go get them".
export function playSurge(audio) {
  tone(audio, { freq: 440, freqEnd: 1760, type: 'triangle', seconds: 0.45, volume: 0.8 });
}

// Wave fanfare: three rising notes.
export function playWave(audio) {
  tone(audio, { freq: 392, type: 'square', seconds: 0.12, volume: 0.4 });
  tone(audio, { freq: 523, type: 'square', seconds: 0.12, delay: 0.1, volume: 0.4 });
  tone(audio, { freq: 659, type: 'square', seconds: 0.22, delay: 0.2, volume: 0.4 });
}

// Game over: a short descending sting.
export function playGameOver(audio) {
  tone(audio, { freq: 392, freqEnd: 370, type: 'triangle', seconds: 0.25 });
  tone(audio, { freq: 311, freqEnd: 294, type: 'triangle', seconds: 0.25, delay: 0.22 });
  tone(audio, { freq: 233, freqEnd: 196, type: 'triangle', seconds: 0.5, delay: 0.44 });
}
