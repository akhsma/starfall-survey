// Tiny original WebAudio synth: soft blips and chimes made from oscillators,
// no audio files. Sound starts only after the player's first gesture, and the
// toggle (button or M key) silences it.

export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (ctx) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, at, dur, type = 'sine', gain = 0.05) {
    if (!enabled || !ensure()) return;
    const t0 = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; return enabled; },
    course() { tone(392, 0, 0.12, 'sine', 0.035); tone(587, 0.07, 0.14, 'sine', 0.03); },
    arrive() { tone(523, 0, 0.12); tone(784, 0.09, 0.18); },
    survey() { tone(659, 0, 0.1, 'triangle', 0.045); tone(880, 0.08, 0.16, 'triangle', 0.04); },
    beacon() { tone(523, 0, 0.16, 'triangle', 0.05); tone(659, 0.11, 0.16, 'triangle', 0.05); tone(784, 0.22, 0.2, 'triangle', 0.05); tone(1046, 0.33, 0.3, 'triangle', 0.045); },
    hazard() { tone(196, 0, 0.25, 'sawtooth', 0.035); tone(185, 0.16, 0.3, 'sawtooth', 0.03); },
    trade() { tone(440, 0, 0.09, 'square', 0.025); tone(554, 0.07, 0.12, 'square', 0.022); },
    end(win) { if (win) [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.34, 'triangle', 0.05)); else { tone(330, 0, 0.3, 'sine', 0.04); tone(262, 0.22, 0.45, 'sine', 0.04); } },
  };
}
