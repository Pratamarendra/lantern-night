// Tiny WebAudio beeps — no audio files, so the game stays offline and small.
let ctx = null;

export function unlockSound() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // Sound is garnish: a browser without audio still plays.
  }
}

function tone(freq, seconds, type = 'sine', gain = 0.08) {
  try {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Ignore audio errors.
  }
}

export function playGather() { tone(520, 0.12, 'triangle'); }
export function playBuild() { tone(220, 0.2, 'sawtooth', 0.06); tone(330, 0.25, 'triangle'); }
export function playEat() { tone(660, 0.1, 'sine'); }
export function playBite() { tone(140, 0.3, 'sawtooth', 0.12); }
export function playDay() { tone(523, 0.15, 'sine'); tone(784, 0.3, 'sine'); }
export function playWin() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3), i * 140)); }
export function playCook() { tone(392, 0.15, 'triangle'); tone(587, 0.2, 'triangle'); }
