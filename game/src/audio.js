// Every sound is made here from oscillators and noise, so the game ships no audio files and
// asks the network for nothing. Sound starts on the first click or key, as browsers require.
export function createSound() {
  let context = null;
  let muted = false;
  let music = null;

  function ensure() {
    if (muted) return null;
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      try {
        context = new Audio();
      } catch {
        return null;
      }
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(frequency, seconds, { type = 'sine', gain = 0.1, slideTo = null, delay = 0 } = {}) {
    const audio = ensure();
    if (!audio) return;
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  function hiss(seconds, { gain = 0.08, from = 2400, to = 700, delay = 0 } = {}) {
    const audio = ensure();
    if (!audio) return;
    const start = audio.currentTime + delay;
    const frames = Math.max(1, Math.floor(audio.sampleRate * seconds));
    const buffer = audio.createBuffer(1, frames, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < frames; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / frames);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + seconds);
    const volume = audio.createGain();
    volume.gain.value = gain;
    source.connect(filter).connect(volume).connect(audio.destination);
    source.start(start);
  }

  const voices = {
    draw: () => hiss(0.16, { gain: 0.06, from: 3200, to: 1200 }),
    pick: () => tone(520, 0.08, { type: 'triangle', gain: 0.07 }),
    play: () => { hiss(0.12, { gain: 0.07, from: 1800, to: 600 }); tone(196, 0.16, { type: 'triangle', gain: 0.1, delay: 0.03 }); },
    strike: () => tone(320, 0.14, { type: 'sawtooth', gain: 0.07, slideTo: 120 }),
    hurt: () => { tone(110, 0.2, { type: 'square', gain: 0.08, slideTo: 55 }); hiss(0.1, { gain: 0.05, from: 900, to: 300 }); },
    heart: () => tone(150, 0.32, { type: 'sawtooth', gain: 0.1, slideTo: 48 }),
    heal: () => { tone(523, 0.18, { gain: 0.07 }); tone(784, 0.26, { gain: 0.07, delay: 0.09 }); },
    buff: () => tone(660, 0.16, { type: 'triangle', gain: 0.07, slideTo: 990 }),
    fall: () => hiss(0.3, { gain: 0.06, from: 1200, to: 200 }),
    ward: () => tone(880, 0.2, { type: 'triangle', gain: 0.08, slideTo: 440 }),
    turn: () => { tone(392, 0.16, { gain: 0.06 }); tone(587, 0.22, { gain: 0.06, delay: 0.1 }); },
    refuse: () => tone(160, 0.12, { type: 'square', gain: 0.05 }),
    victory: () => [523, 659, 784, 1047].forEach((note, index) => tone(note, 0.5, { type: 'triangle', gain: 0.09, delay: index * 0.12 })),
    defeat: () => [392, 330, 262, 196].forEach((note, index) => tone(note, 0.55, { type: 'sawtooth', gain: 0.06, delay: index * 0.16 })),
  };

  return {
    /** Play a named sound; unknown names are ignored. */
    play(name) {
      const voice = voices[name];
      if (voice && !muted) voice();
    },
    /** Start the quiet drone under the table, once. */
    startMusic() {
      if (music || muted) return;
      const audio = ensure();
      if (!audio) return;
      const master = audio.createGain();
      master.gain.value = 0.028;
      master.connect(audio.destination);
      const notes = [110, 164.8, 220];
      const oscillators = notes.map((frequency, index) => {
        const oscillator = audio.createOscillator();
        oscillator.type = index === 2 ? 'triangle' : 'sine';
        oscillator.frequency.value = frequency;
        oscillator.detune.value = index * 6 - 6;
        oscillator.connect(master);
        oscillator.start();
        return oscillator;
      });
      music = { master, oscillators };
    },
    toggleMute() {
      muted = !muted;
      if (muted && music) {
        music.oscillators.forEach((oscillator) => oscillator.stop());
        music = null;
      }
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
