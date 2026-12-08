// Tiny WebAudio beeper: no audio files, just short oscillator blips for the
// kick, the goal cheer and the referee's whistle. Everything is guarded so a
// browser that refuses audio (no gesture yet, demo mode) stays silent.

export function createSound() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, seconds, type, volume, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac || ac.state !== 'running') return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  return {
    /** Call from a user gesture so the context is allowed to run. */
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume();
    },
    kick() {
      tone(180, 0.07, 'square', 0.12, 0, 90);
    },
    goal() {
      tone(523, 0.12, 'triangle', 0.2);
      tone(659, 0.12, 'triangle', 0.2, 0.1);
      tone(784, 0.22, 'triangle', 0.22, 0.2);
    },
    whistle(times = 1) {
      for (let i = 0; i < times; i += 1) tone(2350, 0.16, 'square', 0.06, i * 0.22, 2100);
    },
  };
}
