// Sound, synthesized live with WebAudio — no audio files, nothing to fetch.
// A soft thrust hum, a scan ping, a discovery chime, a hull alarm.
let ctx = null;
let hum = null;
let humGain = null;

function ensure() {
  if (ctx) return ctx;
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return null;
  ctx = new AudioContext();
  return ctx;
}

function tone(freq, dur, type, gainValue, when = 0) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ac.currentTime + when);
  gain.gain.linearRampToValueAtTime(gainValue, ac.currentTime + when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur + 0.05);
}

export function unlockAudio() {
  const ac = ensure();
  if (ac && ac.state === 'suspended') ac.resume();
}

export function setThrust(on, muted) {
  if (muted) on = false;
  const ac = ensure();
  if (!ac) return;
  if (on && !hum) {
    hum = ac.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.value = 52;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    humGain = ac.createGain();
    humGain.gain.value = 0.05;
    hum.connect(filter);
    filter.connect(humGain);
    humGain.connect(ac.destination);
    hum.start();
  } else if (!on && hum) {
    try { hum.stop(); } catch { /* already stopped */ }
    hum.disconnect();
    hum = null;
    humGain = null;
  }
}

export function playScanPing(muted) {
  if (muted) return;
  tone(880, 0.5, 'sine', 0.12);
  tone(1318, 0.6, 'sine', 0.08, 0.08);
}

export function playDiscovery(muted) {
  if (muted) return;
  tone(523, 0.35, 'triangle', 0.14);
  tone(659, 0.35, 'triangle', 0.14, 0.1);
  tone(784, 0.6, 'triangle', 0.16, 0.2);
  tone(1046, 0.8, 'sine', 0.1, 0.32);
}

export function playHit(muted) {
  if (muted) return;
  tone(140, 0.3, 'square', 0.12);
  tone(90, 0.4, 'sawtooth', 0.1, 0.05);
}

export function playWin(muted) {
  if (muted) return;
  [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.7, 'triangle', 0.13, i * 0.13));
}
