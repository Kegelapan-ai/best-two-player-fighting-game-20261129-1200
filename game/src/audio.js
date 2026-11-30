// Synthesised sounds only (WebAudio, no audio files, no network). The
// context is created on the first user gesture; before that every call is
// a silent no-op, so staged screenshots stay silent.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx || muted) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur);
    } catch { /* sound is cosmetic */ }
  }

  function noise(dur, vol, freq) {
    const c = ensure();
    if (!c) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = freq;
      const g = c.createGain();
      g.gain.value = vol;
      src.connect(f).connect(g).connect(c.destination);
      src.start();
    } catch { /* sound is cosmetic */ }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    play(name) {
      if (muted) return;
      if (name === 'hit') { noise(0.09, 0.5, 900); tone(160, 0.1, 'sine', 0.5, 60); }
      else if (name === 'kick') { noise(0.12, 0.55, 600); tone(110, 0.14, 'sine', 0.55, 45); }
      else if (name === 'block') { tone(880, 0.06, 'square', 0.18, 620); tone(1320, 0.05, 'square', 0.1, 900); }
      else if (name === 'special') { noise(0.25, 0.35, 2400); tone(320, 0.25, 'sawtooth', 0.16, 900); }
      else if (name === 'jump') { tone(280, 0.09, 'sine', 0.18, 520); }
      else if (name === 'ko') { noise(0.5, 0.7, 400); tone(90, 0.5, 'sine', 0.7, 30); }
      else if (name === 'round') { tone(660, 0.12, 'triangle', 0.35); tone(990, 0.2, 'triangle', 0.3); }
      else if (name === 'select') { tone(520, 0.07, 'triangle', 0.3, 780); }
    },
  };
}
