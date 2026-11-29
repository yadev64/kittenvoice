// Gap-free streaming playback of PCM chunks with a live analyser for lip-sync.
// Graph: source → analyser → gain(mute) → destination. The analyser sits before the gain so the
// mouth still moves when muted.

function b64ToFloat32(b64) {
  const bin = atob(b64);
  const n = bin.length >> 1;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8);
    if (v >= 0x8000) v -= 0x10000;
    out[i] = v / 32768;
  }
  return out;
}

export class VoicePlayer {
  constructor({ onStart, onEnd } = {}) {
    this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.2;
    this.gain = this.ctx.createGain();
    this.analyser.connect(this.gain).connect(this.ctx.destination);
    this.time = new Float32Array(this.analyser.fftSize);
    this.freq = new Uint8Array(this.analyser.frequencyBinCount);
    this.onStart = onStart;
    this.onEnd = onEnd;
    this.reset();
  }

  reset() {
    this.id = null;
    this.sources = new Set();
    this.nextTime = 0;
    this.eos = false;
    this.started = false;
  }

  setMuted(m) {
    this.gain.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.02);
  }

  begin(id) {
    this.halt();
    this.id = id;
    this.ctx.resume().catch(() => {});
  }

  push(id, b64, sampleRate) {
    if (id !== this.id) return;
    const data = b64ToFloat32(b64);
    if (!data.length) return;
    const buf = this.ctx.createBuffer(1, data.length, sampleRate || 24000);
    buf.copyToChannel(data, 0);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.analyser);
    const now = this.ctx.currentTime;
    const at = Math.max(this.nextTime, now + 0.03);
    src.start(at);
    this.nextTime = at + buf.duration;
    this.sources.add(src);
    if (!this.started) {
      this.started = true;
      const delay = Math.max(0, (at - now) * 1000);
      setTimeout(() => this.id === id && this.onStart?.(id), delay);
    }
    src.onended = () => {
      this.sources.delete(src);
      this.#maybeEnd(id);
    };
  }

  end(id) {
    if (id !== this.id) return;
    this.eos = true;
    this.#maybeEnd(id);
  }

  #maybeEnd(id) {
    if (id === this.id && this.eos && this.sources.size === 0) {
      this.reset();
      this.onEnd?.(id);
    }
  }

  halt(id) {
    if (id && id !== this.id) return;
    for (const s of this.sources) {
      s.onended = null;
      try {
        s.stop();
      } catch {}
    }
    this.reset();
  }

  get playing() {
    return this.sources.size > 0 && this.ctx.currentTime < this.nextTime + 0.05;
  }

  /** {rms, centroid} of what is being heard right now. */
  levels() {
    if (!this.sources.size) return { rms: 0, centroid: 1500 };
    this.analyser.getFloatTimeDomainData(this.time);
    let sum = 0;
    for (let i = 0; i < this.time.length; i++) sum += this.time[i] * this.time[i];
    const rms = Math.sqrt(sum / this.time.length);
    this.analyser.getByteFrequencyData(this.freq);
    const hz = this.ctx.sampleRate / this.analyser.fftSize;
    let num = 0;
    let den = 0;
    for (let i = 2; i < this.freq.length; i++) {
      const f = i * hz;
      if (f > 6000) break;
      num += f * this.freq[i];
      den += this.freq[i];
    }
    return { rms, centroid: den ? num / den : 1500 };
  }

  /** Small UI sounds synthesised on the fly (no audio assets). */
  chime(kind = 'boot') {
    const ctx = this.ctx;
    ctx.resume().catch(() => {});
    const t0 = ctx.currentTime + 0.02;
    const notes = { boot: [523.25, 783.99, 1046.5], blip: [880], poke: [660, 990], catch: [784, 1175, 1568] }[kind] || [880];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = t0 + i * 0.09;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(this.gain);
      o.start(t);
      o.stop(t + 0.4);
    });
  }
}
