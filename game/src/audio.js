// Synthesized sound: gentle plucks, chimes and thuds from WebAudio only.
// No audio files, so the game stays a handful of static text files.
export function createAudio() {
  let ctx = null, muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0, delay = 0) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    step() { tone(140 + Math.random() * 40, 0.07, 'triangle', 0.03); },
    swing() { tone(620, 0.12, 'sawtooth', 0.035, -420); },
    hit() { tone(180, 0.14, 'square', 0.07, -90); },
    hurt() { tone(220, 0.2, 'square', 0.08, -120); },
    shard() { tone(880, 0.16, 'sine', 0.1); tone(1318, 0.24, 'sine', 0.09, 0, 0.07); },
    herb() { tone(523, 0.14, 'triangle', 0.09); tone(784, 0.2, 'triangle', 0.08, 0, 0.06); },
    chest() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, 0, i * 0.08)); },
    quest() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, 0, i * 0.1)); },
    bell() { tone(392, 1.4, 'sine', 0.16); tone(587, 1.1, 'sine', 0.07, 0, 0.02); tone(784, 0.8, 'sine', 0.05, 0, 0.04); },
    fire() { tone(320, 0.3, 'triangle', 0.08, 260); },
    cart() { tone(96, 0.09, 'triangle', 0.05); },
    talk() { tone(660, 0.08, 'triangle', 0.05); tone(880, 0.1, 'triangle', 0.05, 0, 0.07); },
  };
}
