// All audio generated via Web Audio API — no external files needed.
// Call audio.startMusic() on first user gesture; all SFX call init() lazily.

class AudioManager {
  constructor() {
    this._ctx          = null;
    this._master       = null;
    this._musicPlaying = false;
    this._loopHandle   = null;
  }

  // Creates AudioContext. Must be triggered by a user gesture (keydown, click).
  init() {
    if (this._ctx) return;
    this._ctx    = new (window.AudioContext || window.webkitAudioContext)();
    this._master = this._ctx.createGain();
    this._master.gain.value = 0.4;
    this._master.connect(this._ctx.destination);
  }

  // ── Primitive builders ────────────────────────────────────────────────────

  // Oscillator with ADSR envelope. `when` is an absolute AudioContext time; 0 = now.
  _tone(freq, type, vol, atk, dec, sus, rel, when = 0) {
    const ctx = this._ctx;
    if (!ctx) return;
    const t    = when || ctx.currentTime;
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + atk);
    gain.gain.linearRampToValueAtTime(sus * vol, t + atk + dec);
    gain.gain.linearRampToValueAtTime(0, t + atk + dec + rel);
    osc.connect(gain);
    gain.connect(this._master);
    osc.start(t);
    osc.stop(t + atk + dec + rel + 0.01);
  }

  // White noise burst through a bandpass filter.
  _noise(vol, dur, filterFreq, when = 0) {
    const ctx  = this._ctx;
    if (!ctx) return;
    const t    = when || ctx.currentTime;
    const buf  = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src  = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type  = 'bandpass';
    filt.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filt); filt.connect(gain); gain.connect(this._master);
    src.start(t); src.stop(t + dur);
  }

  // Oscillator with exponential frequency sweep (descending pitch effect).
  _freqSweep(type, startF, endF, vol, dur, when = 0) {
    const ctx  = this._ctx;
    if (!ctx) return;
    const t    = when || ctx.currentTime;
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(endF, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(this._master);
    osc.start(t); osc.stop(t + dur + 0.01);
  }

  // ── Sound effects ─────────────────────────────────────────────────────────

  playShoot() {
    if (!this._ctx) return;
    // Quick electronic pistol-crack pluck
    this._tone(300, 'triangle', 0.22, 0.002, 0.04, 0, 0.03);
    this._tone(190, 'square',   0.08, 0.001, 0.02, 0, 0.02);
  }

  playEnemyDeath(type = 'runner') {
    if (!this._ctx) return;
    if (type === 'tank') {
      // Heavy explosion thump
      this._noise(0.50, 0.22, 300);
      this._noise(0.30, 0.18, 700);
      this._freqSweep('sawtooth', 100, 25, 0.35, 0.22);
    } else {
      // Sharp pop with descending pitch
      this._noise(0.35, 0.10, 800);
      this._freqSweep('square', 200, 45, 0.25, 0.12);
    }
  }

  playPlayerHit() {
    if (!this._ctx) return;
    this._tone(130, 'sawtooth', 0.4, 0.002, 0.12, 0.1, 0.15);
    this._noise(0.25, 0.14, 400);
  }

  playCoinPickup() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    // Short rising double-ping
    this._tone(880,  'triangle', 0.18, 0.002, 0.04, 0, 0.07, t);
    this._tone(1320, 'triangle', 0.13, 0.002, 0.04, 0, 0.07, t + 0.05);
  }

  playLevelClear() {
    if (!this._ctx) return;
    // Ascending western fanfare (major pentatonic: E4 G4 A4 C5 E5)
    const t = this._ctx.currentTime;
    [330, 392, 440, 523, 659].forEach((f, i) => {
      this._tone(f, 'triangle', 0.28, 0.01, 0.08, 0.4, 0.25, t + i * 0.1);
    });
  }

  playShopOpen() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    this._tone(440, 'triangle', 0.22, 0.01, 0.08, 0.1, 0.15, t);
    this._tone(554, 'triangle', 0.22, 0.01, 0.08, 0.1, 0.15, t + 0.1);
  }

  playBuy() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    [523, 659, 784].forEach((f, i) => {
      this._tone(f, 'triangle', 0.22, 0.005, 0.07, 0.1, 0.12, t + i * 0.065);
    });
  }

  playGameOver() {
    if (!this._ctx) return;
    // Slow descending western lament
    const t = this._ctx.currentTime;
    [440, 415, 392, 349, 330, 220].forEach((f, i) => {
      this._tone(f, 'triangle', 0.32, 0.02, 0.25, 0.2, 0.4, t + i * 0.28);
    });
  }

  playVictory() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    // Rising run then triumphant chord sting
    [330, 392, 440, 523, 659, 784].forEach((f, i) => {
      this._tone(f, 'triangle', 0.28, 0.01, 0.08, 0.5, 0.35, t + i * 0.07);
    });
    [523, 659, 784].forEach(f => {
      this._tone(f, 'triangle', 0.25, 0.01, 0.05, 0.7, 0.6, t + 0.55);
    });
  }

  // ── Background music ──────────────────────────────────────────────────────

  startMusic() {
    this.init();
    if (this._musicPlaying) return;
    this._musicPlaying = true;
    this._scheduleMusic(this._ctx.currentTime + 0.05);
  }

  stopMusic() {
    this._musicPlaying = false;
    clearTimeout(this._loopHandle);
  }

  _scheduleMusic(startAt) {
    if (!this._musicPlaying || !this._ctx) return;
    const ctx = this._ctx;
    const B   = 60 / 110;   // one beat at 110 BPM ≈ 0.545 s

    // Bass line — A2 / E2 alternating every 2 beats (western oom-pah feel)
    [[110, 0], [82, 2], [110, 4], [82, 6]].forEach(([f, beat]) => {
      this._tone(f, 'sawtooth', 0.18, 0.01, 0.08, 0.05, B * 1.2, startAt + beat * B);
    });

    // Melody — 8-beat western riff, A minor pentatonic (A C D E G)
    [
      [440, 0  ], [392, 1  ], [329, 1.5], [440, 2  ],
      [523, 3  ], [440, 4  ], [392, 4.5], [329, 5  ],
      [294, 6  ], [329, 7  ],
    ].forEach(([f, beat]) => {
      this._tone(f, 'triangle', 0.15, 0.01, 0.04, 0.25, B * 0.45, startAt + beat * B);
    });

    const loopLen = B * 8;
    const delay   = (startAt + loopLen - ctx.currentTime - 0.05) * 1000;
    this._loopHandle = setTimeout(
      () => { if (this._musicPlaying) this._scheduleMusic(startAt + loopLen); },
      Math.max(10, delay)
    );
  }
}

export const audio = new AudioManager();
