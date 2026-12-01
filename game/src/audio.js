// Synthesised sounds only: short WebAudio blips and chimes, no audio files and no
// network. The garden answers at once — a plip when a seed goes in, a splash for the
// can, a chime for a harvest, a little jingle when the day turns.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, start, duration, type, volume) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + duration + 0.02);
  }

  function noise(start, duration, volume, cutoff) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(ctx.currentTime + start);
  }

  return {
    /** M toggles this; the game starts sounding. */
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    plant() {
      tone(520, 0, 0.09, 'sine', 0.16);
      tone(780, 0.05, 0.1, 'sine', 0.12);
    },
    water() {
      noise(0, 0.28, 0.22, 1400);
      tone(300, 0, 0.12, 'sine', 0.05);
    },
    harvest() {
      tone(660, 0, 0.12, 'triangle', 0.18);
      tone(880, 0.08, 0.16, 'triangle', 0.18);
      tone(1320, 0.16, 0.2, 'sine', 0.1);
    },
    coin() {
      tone(990, 0, 0.08, 'square', 0.07);
      tone(1320, 0.06, 0.12, 'square', 0.06);
    },
    buy() {
      tone(440, 0, 0.07, 'triangle', 0.12);
      tone(587, 0.06, 0.09, 'triangle', 0.12);
    },
    error() {
      tone(180, 0, 0.14, 'sawtooth', 0.08);
    },
    day() {
      tone(523, 0, 0.12, 'triangle', 0.14);
      tone(659, 0.1, 0.12, 'triangle', 0.14);
      tone(784, 0.2, 0.2, 'triangle', 0.14);
    },
    season() {
      tone(392, 0, 0.14, 'triangle', 0.15);
      tone(523, 0.12, 0.14, 'triangle', 0.15);
      tone(659, 0.24, 0.14, 'triangle', 0.15);
      tone(784, 0.36, 0.26, 'triangle', 0.15);
    },
  };
}
